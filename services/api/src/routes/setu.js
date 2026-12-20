const express = require('express');
const QRCode = require('qrcode');
const { z } = require('zod');
const db = require('../db');
const cache = require('../cache');
const { normalizePhone } = require('../services/routing');
const { queueWhatsApp } = require('../services/notifications');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const TIME_SLOTS = [
  '09:30 - 10:30',
  '10:30 - 11:30',
  '11:30 - 12:30',
  '12:30 - 13:30',
  '14:30 - 15:30',
  '15:30 - 16:30',
  '16:30 - 17:30',
];
const SLOT_CAPACITY = 10;

router.get('/centers', async (_req, res) => {
  const rows = await db.query(
    `SELECT sc.*, w.name_en AS ward_name_en FROM setu_centers sc JOIN wards w ON w.id = sc.ward_id ORDER BY sc.id`
  );
  res.json({ centers: rows });
});

router.get('/services', async (_req, res) => {
  const rows = await db.query('SELECT * FROM setu_services ORDER BY id');
  res.json({ services: rows.map((s) => ({ ...s, documents: JSON.parse(s.documents_json || '[]') })) });
});

router.get('/slots', async (req, res) => {
  const centerId = Number(req.query.center_id);
  const date = String(req.query.date || '').slice(0, 10);
  if (!centerId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'center_id and date (YYYY-MM-DD) required.' });
  }
  const booked = await db.query(
    `SELECT time_slot, COUNT(*) AS cnt FROM setu_appointments
     WHERE center_id = ? AND appointment_date = ? AND status != 'CANCELLED'
     GROUP BY time_slot`,
    [centerId, date]
  );
  const map = Object.fromEntries(booked.map((b) => [b.time_slot, Number(b.cnt)]));
  const slots = TIME_SLOTS.map((slot) => ({
    slot,
    booked: map[slot] || 0,
    capacity: SLOT_CAPACITY,
    available: Math.max(0, SLOT_CAPACITY - (map[slot] || 0)),
  }));
  res.json({ center_id: centerId, date, slots });
});

router.get('/appointments', optionalAuth, async (req, res) => {
  const isStaff = req.user && ['WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'].includes(req.user.role);
  const phone = req.query.phone ? normalizePhone(req.query.phone) : null;
  const where = [];
  const params = [];

  if (phone) {
    where.push('sa.applicant_phone = ?');
    params.push(phone);
  } else if (req.user && !isStaff) {
    where.push('sa.applicant_phone = ?');
    params.push(req.user.phone);
  } else if (!isStaff) {
    return res.status(401).json({ error: 'Provide phone number or sign in to view bookings.' });
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const rows = await db.query(
    `SELECT sa.*, sc.name_en AS center_name_en, sc.address AS center_address, sc.code AS center_code,
            ss.name_en AS service_name_en, ss.name_mr AS service_name_mr, ss.name_hi AS service_name_hi, ss.fee_inr
     FROM setu_appointments sa
     JOIN setu_centers sc ON sc.id = sa.center_id
     LEFT JOIN setu_services ss ON ss.code = sa.service_code
     ${whereSql}
     ORDER BY sa.appointment_date DESC, sa.created_at DESC`,
    params
  );
  res.json({ appointments: rows });
});

router.post('/appointments', optionalAuth, async (req, res) => {
  const parsed = z
    .object({
      center_id: z.coerce.number().int(),
      service_code: z.string().min(2).max(32),
      applicant_name: z.string().min(2).max(120),
      applicant_phone: z.string().min(10).max(20),
      appointment_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      time_slot: z.string().min(5).max(32),
      language: z.string().trim().min(2).max(16).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid appointment booking details.' });

  const center = await db.queryOne('SELECT * FROM setu_centers WHERE id = ?', [parsed.data.center_id]);
  const service = await db.queryOne('SELECT * FROM setu_services WHERE code = ?', [parsed.data.service_code]);
  if (!center || !service) return res.status(404).json({ error: 'Setu center or service not found.' });

  const countRow = await db.queryOne(
    `SELECT COUNT(*) AS cnt FROM setu_appointments
     WHERE center_id = ? AND appointment_date = ? AND time_slot = ? AND status != 'CANCELLED'`,
    [center.id, parsed.data.appointment_date, parsed.data.time_slot]
  );
  if (Number(countRow?.cnt || 0) >= SLOT_CAPACITY) {
    return res.status(409).json({ error: 'Selected time slot is full. Please pick another slot.' });
  }

  const totalRow = await db.queryOne('SELECT COUNT(*) AS cnt FROM setu_appointments');
  const seq = Number(totalRow?.cnt || 0) + 101;
  const dateCompact = parsed.data.appointment_date.replace(/-/g, '');
  const tokenNo = `SETU-${center.code}-${dateCompact}-${String(seq).padStart(3, '0')}`;
  const qrPayload = `NAG360:SETU:${tokenNo}`;
  const counterNo = ((seq - 1) % Number(center.counters_count || 6)) + 1;
  const phone = normalizePhone(parsed.data.applicant_phone);
  const nowIso = db.nowSql();

  const ins = await db.execute(
    `INSERT INTO setu_appointments
     (token_no, center_id, service_code, applicant_name, applicant_phone, appointment_date, time_slot, status, counter_no, qr_payload, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, 'BOOKED', ?, ?, ?, ?)`,
    [tokenNo, center.id, service.code, parsed.data.applicant_name.trim(), phone, parsed.data.appointment_date, parsed.data.time_slot, counterNo, qrPayload, nowIso, nowIso]
  );

  queueWhatsApp({
    phone,
    templateName: 'SETU_BOOKED',
    lang: parsed.data.language || 'en',
    data: { tokenNo, service: service.name_en, center: center.name_en, date: parsed.data.appointment_date, slot: parsed.data.time_slot },
    relatedEntity: 'SETU',
    relatedId: tokenNo,
  });

  await cache.del('public:stats');
  await cache.delPrefix('analytics:');

  const appointment = await db.queryOne(
    `SELECT sa.*, sc.name_en AS center_name_en, sc.address AS center_address, ss.name_en AS service_name_en, ss.fee_inr
     FROM setu_appointments sa
     JOIN setu_centers sc ON sc.id = sa.center_id
     LEFT JOIN setu_services ss ON ss.code = sa.service_code
     WHERE sa.id = ?`,
    [ins.insertId]
  );
  const qr_data_url = await QRCode.toDataURL(qrPayload, { margin: 1, width: 220 });
  res.status(201).json({ appointment, qr_data_url });
});

router.patch('/appointments/:id/status', optionalAuth, async (req, res) => {
  const id = Number(req.params.id);
  const status = String(req.body?.status || '').toUpperCase();
  if (!['BOOKED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'NO_SHOW'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  const appt = await db.queryOne('SELECT * FROM setu_appointments WHERE id = ?', [id]);
  if (!appt) return res.status(404).json({ error: 'Appointment not found.' });

  const isStaff = req.user && ['WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'].includes(req.user.role);
  if (status !== 'CANCELLED' && !isStaff) {
    return res.status(403).json({ error: 'Only Setu staff can check-in or complete appointments.' });
  }
  await db.execute('UPDATE setu_appointments SET status = ?, updated_at = ? WHERE id = ?', [status, db.nowSql(), id]);
  const updated = await db.queryOne('SELECT * FROM setu_appointments WHERE id = ?', [id]);
  await cache.del('public:stats');
  res.json({ appointment: updated });
});

module.exports = router;
