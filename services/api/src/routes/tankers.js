const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const db = require('../db');
const cache = require('../cache');
const ws = require('../realtime/ws');
const fastapi = require('../services/fastapi');
const { haversineMeters } = require('../services/geo');
const { normalizePhone } = require('../services/routing');
const { queueWhatsApp } = require('../services/notifications');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();
let simulationEnabled = true;

async function stepTankerSimulation() {
  if (!simulationEnabled) return;
  const active = await db.query(
    `SELECT td.id AS delivery_id, td.request_code, td.dest_lat, td.dest_lng, td.tanker_id, td.status AS d_status,
            wt.vehicle_no, wt.current_lat, wt.current_lng, wt.speed_kmph
     FROM tanker_deliveries td
     JOIN water_tankers wt ON wt.id = td.tanker_id
     WHERE td.status IN ('IN_TRANSIT', 'DISPATCHED')`
  );
  const nowIso = db.nowSql();
  for (const row of active) {
    const curLat = Number(row.current_lat);
    const curLng = Number(row.current_lng);
    const dstLat = Number(row.dest_lat);
    const dstLng = Number(row.dest_lng);
    const distM = haversineMeters(curLat, curLng, dstLat, dstLng);
    if (distM < 120) {
      await db.execute("UPDATE water_tankers SET speed_kmph = 0, last_gps_at = ? WHERE id = ?", [nowIso, row.tanker_id]);
      await db.execute("UPDATE tanker_deliveries SET eta_minutes = 1, status = 'DELIVERED', updated_at = ? WHERE id = ?", [nowIso, row.delivery_id]);
      continue;
    }
    const step = 0.08; // move 8% closer per tick for smooth live telemetry
    const nextLat = Number((curLat + (dstLat - curLat) * step).toFixed(6));
    const nextLng = Number((curLng + (dstLng - curLng) * step).toFixed(6));
    const speed = Number((18 + Math.random() * 10).toFixed(1));
    const eta = Math.max(2, Math.round((distM / 1000 / speed) * 60));
    await db.execute(
      `UPDATE water_tankers SET current_lat = ?, current_lng = ?, speed_kmph = ?, status = 'IN_TRANSIT', last_gps_at = ? WHERE id = ?`,
      [nextLat, nextLng, speed, nowIso, row.tanker_id]
    );
    await db.execute(
      `UPDATE tanker_deliveries SET eta_minutes = ?, status = 'IN_TRANSIT', updated_at = ? WHERE id = ?`,
      [eta, nowIso, row.delivery_id]
    );
    ws.broadcast(
      'TANKER_LOCATION',
      { tanker_id: row.tanker_id, vehicle_no: row.vehicle_no, lat: nextLat, lng: nextLng, speed_kmph: speed, eta_minutes: eta, request_code: row.request_code },
      ['global', 'tankers', 'admin']
    );
  }
}

router.get('/', optionalAuth, async (req, res) => {
  const tankers = await db.query(
    `SELECT wt.*, w.name_en AS home_ward_name FROM water_tankers wt JOIN wards w ON w.id = wt.home_ward_id ORDER BY wt.id`
  );
  const isStaff = req.user && ['FIELD_STAFF', 'WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'].includes(req.user.role);
  const deliveries = await db.query(
    `SELECT td.*, w.name_en AS ward_name_en, wt.vehicle_no, wt.driver_name, wt.driver_phone
     FROM tanker_deliveries td
     JOIN wards w ON w.id = td.ward_id
     LEFT JOIN water_tankers wt ON wt.id = td.tanker_id
     ORDER BY td.created_at DESC`
  );
  const sanitized = deliveries.map((d) => {
    const isOwner = req.user && req.user.phone === d.requester_phone;
    return isStaff || isOwner ? d : { ...d, delivery_otp: undefined, requester_phone: `******${String(d.requester_phone || '').slice(-4)}` };
  });
  res.json({ tankers, deliveries: sanitized, simulationEnabled });
});

router.post('/requests', optionalAuth, async (req, res) => {
  const parsed = z
    .object({
      requester_name: z.string().min(2).max(120),
      requester_phone: z.string().min(10).max(20),
      society_or_area: z.string().min(2).max(180),
      address: z.string().min(3).max(255),
      ward_id: z.coerce.number().optional(),
      dest_lat: z.coerce.number().default(21.1458),
      dest_lng: z.coerce.number().default(79.0882),
      quantity_liters: z.coerce.number().int().min(5000).max(20000).default(10000),
      notes: z.string().max(400).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid water tanker request fields.' });

  const phone = normalizePhone(parsed.data.requester_phone);
  let wardId = parsed.data.ward_id;
  if (!wardId) {
    const w = await fastapi.resolveWard(parsed.data.dest_lat, parsed.data.dest_lng);
    wardId = w?.ward_id || null;
  }
  if (!wardId) {
    const fallbackWard = await db.queryOne('SELECT id FROM wards ORDER BY zone_number ASC LIMIT 1');
    wardId = fallbackWard?.id || null;
  }
  if (!wardId) return res.status(400).json({ error: 'No Nagpur districts are configured in the database.' });
  const cnt = await db.queryOne('SELECT COUNT(*) AS c FROM tanker_deliveries');
  const code = `TNK-NAG-${new Date().getUTCFullYear()}-${String(Number(cnt?.c || 0) + 301).padStart(4, '0')}`;
  const otp = String(crypto.randomInt(1000, 9999));
  const nowIso = db.nowSql();

  const ins = await db.execute(
    `INSERT INTO tanker_deliveries
     (request_code, ward_id, requester_name, requester_phone, society_or_area, address, dest_lat, dest_lng, quantity_liters, delivery_otp, status, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'REQUESTED', ?, ?, ?)`,
    [code, wardId, parsed.data.requester_name, phone, parsed.data.society_or_area, parsed.data.address, parsed.data.dest_lat, parsed.data.dest_lng, parsed.data.quantity_liters, otp, parsed.data.notes || null, nowIso, nowIso]
  );

  const delivery = await db.queryOne(
    `SELECT td.*, w.name_en AS ward_name_en FROM tanker_deliveries td JOIN wards w ON w.id = td.ward_id WHERE td.id = ?`,
    [ins.insertId]
  );
  ws.broadcast('TANKER_REQUESTED', { request_code: code, society: delivery.society_or_area }, ['global', 'admin', 'tankers']);
  res.status(201).json({ delivery });
});

router.post('/requests/:id/dispatch', requireAuth, requireRole('WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'), async (req, res) => {
  const id = Number(req.params.id);
  const tankerId = Number(req.body?.tanker_id);
  const del = await db.queryOne('SELECT * FROM tanker_deliveries WHERE id = ?', [id]);
  const tanker = await db.queryOne('SELECT * FROM water_tankers WHERE id = ?', [tankerId]);
  if (!del || !tanker) return res.status(404).json({ error: 'Delivery request or tanker not found.' });

  const distKm = haversineMeters(tanker.current_lat, tanker.current_lng, del.dest_lat, del.dest_lng) / 1000;
  const eta = Math.max(8, Math.round((distKm / 20) * 60));
  const nowIso = db.nowSql();

  await db.execute(
    `UPDATE tanker_deliveries SET tanker_id = ?, status = 'IN_TRANSIT', eta_minutes = ?, dispatched_at = ?, updated_at = ? WHERE id = ?`,
    [tankerId, eta, nowIso, nowIso, id]
  );
  await db.execute(
    `UPDATE water_tankers SET status = 'IN_TRANSIT', speed_kmph = 22, last_gps_at = ? WHERE id = ?`,
    [nowIso, tankerId]
  );

  queueWhatsApp({
    phone: del.requester_phone,
    templateName: 'TANKER_DISPATCHED',
    data: { vehicleNo: tanker.vehicle_no, liters: del.quantity_liters, area: del.society_or_area, requestCode: del.request_code, eta, otp: del.delivery_otp },
    relatedEntity: 'TANKER',
    relatedId: del.request_code,
  });

  await cache.del('public:stats');
  ws.broadcast('TANKER_DISPATCHED', { request_code: del.request_code, vehicle_no: tanker.vehicle_no }, ['global', 'tankers', 'admin']);
  const updated = await db.queryOne(
    `SELECT td.*, w.name_en AS ward_name_en, wt.vehicle_no, wt.driver_name FROM tanker_deliveries td JOIN wards w ON w.id = td.ward_id LEFT JOIN water_tankers wt ON wt.id = td.tanker_id WHERE td.id = ?`,
    [id]
  );
  res.json({ delivery: updated });
});

router.post('/requests/:id/verify', requireAuth, requireRole('FIELD_STAFF', 'WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'), upload.single('photo'), async (req, res) => {
  const id = Number(req.params.id);
  const del = await db.queryOne('SELECT * FROM tanker_deliveries WHERE id = ?', [id]);
  if (!del) return res.status(404).json({ error: 'Delivery request not found.' });

  const { otp, qr_code, lat, lng, notes } = req.body || {};
  const otpOk = !otp ? false : String(otp).trim() === String(del.delivery_otp);
  if (!otpOk) {
    return res.status(400).json({ error: 'Invalid 4-digit delivery OTP. Ask the society requester for their OTP.' });
  }
  const qrOk = Boolean(qr_code && String(qr_code).trim());
  const distM = lat && lng ? haversineMeters(Number(lat), Number(lng), del.dest_lat, del.dest_lng) : null;
  const photoUrl = req.file ? `/uploads/${req.file.filename}` : del.delivery_photo_url;
  const nowIso = db.nowSql();

  await db.execute(
    `UPDATE tanker_deliveries
     SET status = 'VERIFIED', delivered_at = ?, verified_by = ?, verified_qr = ?, verified_otp = 1,
         verified_gps_distance_m = ?, delivery_photo_url = ?, notes = ?, eta_minutes = 0, updated_at = ?
     WHERE id = ?`,
    [nowIso, req.user.id, qrOk ? 1 : 0, distM, photoUrl, notes || del.notes, nowIso, id]
  );
  if (del.tanker_id) {
    await db.execute(
      `UPDATE water_tankers SET status = 'IDLE', speed_kmph = 0, last_gps_at = ? WHERE id = ?`,
      [nowIso, del.tanker_id]
    );
  }

  queueWhatsApp({
    phone: del.requester_phone,
    templateName: 'TANKER_VERIFIED',
    data: { requestCode: del.request_code, liters: del.quantity_liters, area: del.society_or_area },
    relatedEntity: 'TANKER',
    relatedId: del.request_code,
  });

  await cache.del('public:stats');
  await cache.delPrefix('analytics:');
  ws.broadcast('TANKER_VERIFIED', { request_code: del.request_code }, ['global', 'tankers', 'admin']);
  const updated = await db.queryOne(
    `SELECT td.*, w.name_en AS ward_name_en, wt.vehicle_no FROM tanker_deliveries td JOIN wards w ON w.id = td.ward_id LEFT JOIN water_tankers wt ON wt.id = td.tanker_id WHERE td.id = ?`,
    [id]
  );
  res.json({ delivery: updated });
});

router.post('/:id/gps', requireAuth, requireRole('FIELD_STAFF', 'ADMIN', 'WARD_OFFICER', 'COMMISSIONER'), async (req, res) => {
  const id = Number(req.params.id);
  const { lat, lng, speed_kmph = 0 } = req.body || {};
  await db.execute(
    `UPDATE water_tankers SET current_lat = ?, current_lng = ?, speed_kmph = ?, last_gps_at = ? WHERE id = ?`,
    [Number(lat), Number(lng), Number(speed_kmph), db.nowSql(), id]
  );
  ws.broadcast('TANKER_LOCATION', { tanker_id: id, lat: Number(lat), lng: Number(lng), speed_kmph: Number(speed_kmph) }, ['global', 'tankers', 'admin']);
  res.json({ ok: true });
});

router.post('/simulation', requireAuth, requireRole('ADMIN', 'COMMISSIONER', 'WARD_OFFICER', 'DEPT_OFFICER'), (req, res) => {
  simulationEnabled = Boolean(req.body?.enabled);
  res.json({ simulationEnabled });
});

router.stepTankerSimulation = stepTankerSimulation;
module.exports = router;
