const express = require('express');
const db = require('../db');
const cache = require('../cache');
const ws = require('../realtime/ws');
const { runSlaSweep } = require('../services/sla');
const { requireAuth, requireRole, writeAudit } = require('../middleware/auth');

const router = express.Router();
const ADMIN_ROLES = ['ADMIN', 'COMMISSIONER', 'WARD_OFFICER', 'DEPT_OFFICER'];
const STAFF_ROLES = ['FIELD_STAFF', ...ADMIN_ROLES];

router.get('/staff', requireAuth, requireRole(...STAFF_ROLES), async (req, res) => {
  const role = req.query.role;
  const where = ["u.role != 'CITIZEN'"];
  const params = [];
  if (role && role !== 'ALL') {
    where.push('u.role = ?');
    params.push(role);
  }
  const rows = await db.query(
    `SELECT u.id, u.full_name, u.phone, u.email, u.role, u.ward_id, u.department, u.designation,
            u.employee_code, u.is_active, u.is_on_duty, u.last_lat, u.last_lng, u.last_seen_at,
            w.name_en AS ward_name,
            (SELECT COUNT(*) FROM complaints c
             WHERE (c.assigned_field_id = u.id OR c.assigned_officer_id = u.id)
               AND c.status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED')) AS open_load
     FROM users u LEFT JOIN wards w ON w.id = u.ward_id
     WHERE ${where.join(' AND ')}
     ORDER BY u.role, u.full_name`,
    params
  );
  res.json({ staff: rows });
});

router.post('/tracking/heartbeat', requireAuth, requireRole(...STAFF_ROLES), async (req, res) => {
  const { lat, lng, is_on_duty = true } = req.body || {};
  if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
    return res.status(400).json({ error: 'Valid lat/lng required.' });
  }
  const nowIso = db.nowSql();
  await db.execute(
    'UPDATE users SET last_lat = ?, last_lng = ?, is_on_duty = ?, last_seen_at = ?, updated_at = ? WHERE id = ?',
    [Number(lat), Number(lng), is_on_duty ? 1 : 0, nowIso, nowIso, req.user.id]
  );
  ws.broadcast(
    'STAFF_LOCATION',
    { user_id: req.user.id, full_name: req.user.full_name, lat: Number(lat), lng: Number(lng), is_on_duty: Boolean(is_on_duty) },
    ['admin']
  );
  res.json({ ok: true, timestamp: nowIso });
});

router.get('/routing-rules', requireAuth, requireRole(...ADMIN_ROLES), async (_req, res) => {
  const rows = await db.query(
    `SELECT rr.*, w.code AS ward_code, w.name_en AS ward_name, u.full_name AS officer_name
     FROM routing_rules rr
     JOIN wards w ON w.id = rr.ward_id
     LEFT JOIN users u ON u.id = rr.ward_officer_id
     ORDER BY w.zone_number, rr.department`
  );
  res.json({ rules: rows });
});

router.patch('/routing-rules/:id', requireAuth, requireRole('ADMIN', 'COMMISSIONER'), async (req, res) => {
  const id = Number(req.params.id);
  const { ward_officer_id, auto_assign_field } = req.body || {};
  await db.execute(
    'UPDATE routing_rules SET ward_officer_id = ?, auto_assign_field = ?, updated_at = ? WHERE id = ?',
    [ward_officer_id || null, auto_assign_field ? 1 : 0, db.nowSql(), id]
  );
  await writeAudit(req, 'UPDATE_ROUTING_RULE', 'ROUTING_RULE', id, req.body);
  res.json({ ok: true });
});

router.patch('/categories/:id/sla', requireAuth, requireRole('ADMIN', 'COMMISSIONER'), async (req, res) => {
  const id = Number(req.params.id);
  const hours = Math.max(1, Math.min(720, Number(req.body?.sla_hours || 24)));
  const priority = req.body?.default_priority;
  await db.execute(
    'UPDATE categories SET sla_hours = ?, default_priority = COALESCE(?, default_priority) WHERE id = ?',
    [hours, priority || null, id]
  );
  await cache.delPrefix('analytics:');
  await writeAudit(req, 'UPDATE_SLA_POLICY', 'CATEGORY', id, { sla_hours: hours });
  res.json({ ok: true });
});

router.post('/sla/sweep', requireAuth, requireRole(...ADMIN_ROLES), async (_req, res) => {
  const result = await runSlaSweep();
  res.json(result);
});

router.get('/escalations', requireAuth, requireRole(...ADMIN_ROLES), async (_req, res) => {
  const rows = await db.query(
    `SELECT e.*, c.ticket_no, c.title, c.status, c.category_code, w.name_en AS ward_name
     FROM escalation_logs e
     JOIN complaints c ON c.id = e.complaint_id
     JOIN wards w ON w.id = c.ward_id
     ORDER BY e.created_at DESC
     LIMIT 100`
  );
  res.json({ escalations: rows });
});

router.get('/feedback', requireAuth, requireRole(...ADMIN_ROLES), async (_req, res) => {
  const rows = await db.query(
    `SELECT f.*, c.ticket_no, c.title, c.category_code, c.citizen_name, w.name_en AS ward_name, uf.full_name AS field_staff
     FROM citizen_feedback f
     JOIN complaints c ON c.id = f.complaint_id
     JOIN wards w ON w.id = c.ward_id
     LEFT JOIN users uf ON uf.id = c.assigned_field_id
     ORDER BY f.created_at DESC
     LIMIT 100`
  );
  res.json({ feedback: rows });
});

router.get('/audit-logs', requireAuth, requireRole('ADMIN', 'COMMISSIONER'), async (_req, res) => {
  const rows = await db.query(
    `SELECT a.*, u.full_name AS actor_name
     FROM audit_logs a LEFT JOIN users u ON u.id = a.actor_id
     ORDER BY a.created_at DESC LIMIT 120`
  );
  res.json({ logs: rows });
});

module.exports = router;
