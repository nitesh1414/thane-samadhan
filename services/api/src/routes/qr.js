const express = require('express');
const QRCode = require('qrcode');
const { z } = require('zod');
const db = require('../db');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

router.get('/assets', async (_req, res) => {
  const rows = await db.query(
    `SELECT a.*, w.code AS ward_code, w.name_en AS ward_name_en, w.name_mr AS ward_name_mr, w.name_hi AS ward_name_hi
     FROM qr_assets a JOIN wards w ON w.id = a.ward_id
     WHERE a.is_active = 1
     ORDER BY a.id ASC`
  );
  res.json({ assets: rows });
});

router.post('/assets', requireAuth, requireRole('ADMIN', 'COMMISSIONER', 'WARD_OFFICER', 'DEPT_OFFICER'), async (req, res) => {
  const parsed = z
    .object({
      qr_code: z.string().min(5).max(100),
      asset_type: z.enum(['WASTE_BIN', 'STREETLIGHT', 'ROAD_POINT', 'DRAIN_NODE', 'WATER_POINT', 'TRAFFIC_SIGNAL', 'PUBLIC_TOILET', 'SETU_DESK', 'TREE_FALL']),
      label: z.string().min(3).max(160),
      ward_id: z.coerce.number().int(),
      default_category_code: z.string().min(2).max(32),
      address: z.string().min(3).max(255),
      lat: z.coerce.number(),
      lng: z.coerce.number(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid QR asset fields.' });

  const code = parsed.data.qr_code.toUpperCase().startsWith('NAG360:ASSET:')
    ? parsed.data.qr_code.toUpperCase()
    : `NAG360:ASSET:${parsed.data.qr_code.toUpperCase()}`;

  try {
    const ins = await db.execute(
      `INSERT INTO qr_assets (qr_code, asset_type, label, ward_id, default_category_code, address, lat, lng, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [code, parsed.data.asset_type, parsed.data.label, parsed.data.ward_id, parsed.data.default_category_code, parsed.data.address, parsed.data.lat, parsed.data.lng, db.nowSql()]
    );
    const asset = await db.queryOne('SELECT * FROM qr_assets WHERE id = ?', [ins.insertId]);
    res.status(201).json({ asset });
  } catch (err) {
    res.status(409).json({ error: `QR code ${code} already exists.` });
  }
});

router.get('/resolve', async (req, res) => {
  const raw = String(req.query.code || '').trim();
  if (!raw) return res.status(400).json({ error: 'code query parameter required.' });
  const upper = raw.toUpperCase();

  if (upper.startsWith('NAG360:COMPLAINT:') || /^NAG-\d{4}-\d+$/.test(upper)) {
    const ticket = upper.replace('NAG360:COMPLAINT:', '');
    const comp = await db.queryOne(
      `SELECT c.id, c.ticket_no, c.title, c.status, c.category_code, c.address, c.lat, c.lng, w.name_en AS ward_name_en
       FROM complaints c JOIN wards w ON w.id = c.ward_id WHERE c.ticket_no = ?`,
      [ticket]
    );
    if (!comp) return res.status(404).json({ error: `Complaint ${ticket} not found.` });
    return res.json({ kind: 'COMPLAINT', complaint: comp });
  }

  if (upper.startsWith('NAG360:TANKER:') || /^TNK-(?:NAG-)?\d{4}-\d+$/.test(upper)) {
    const rcode = upper.replace('NAG360:TANKER:', '');
    const del = await db.queryOne('SELECT * FROM tanker_deliveries WHERE request_code = ?', [rcode]);
    if (!del) return res.status(404).json({ error: `Tanker request ${rcode} not found.` });
    return res.json({ kind: 'TANKER', delivery: del });
  }

  if (upper.startsWith('NAG360:SETU:') || upper.startsWith('SETU-')) {
    const tok = upper.replace('NAG360:SETU:', '');
    const appt = await db.queryOne('SELECT * FROM setu_appointments WHERE token_no = ?', [tok]);
    if (!appt) return res.status(404).json({ error: `Setu token ${tok} not found.` });
    return res.json({ kind: 'SETU', appointment: appt });
  }

  const assetCode = upper.startsWith('NAG360:ASSET:') ? upper : `NAG360:ASSET:${upper}`;
  const asset = await db.queryOne(
    `SELECT a.*, w.code AS ward_code, w.name_en AS ward_name_en FROM qr_assets a JOIN wards w ON w.id = a.ward_id WHERE a.qr_code = ?`,
    [assetCode]
  );
  if (!asset) return res.status(404).json({ error: `QR code "${raw}" is not registered in NAGPUR asset directory.` });
  return res.json({ kind: 'ASSET', asset });
});

router.get('/image', async (req, res) => {
  const payload = String(req.query.payload || 'NAG360').slice(0, 300);
  const svg = await QRCode.toString(payload, { type: 'svg', margin: 1, width: 220, color: { dark: '#0F2D52', light: '#FFFFFF' } });
  res.setHeader('Content-Type', 'image/svg+xml');
  res.send(svg);
});

module.exports = router;
