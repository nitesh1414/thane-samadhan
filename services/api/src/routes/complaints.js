const express = require('express');
const QRCode = require('qrcode');
const { z } = require('zod');
const config = require('../config');
const db = require('../db');
const cache = require('../cache');
const ws = require('../realtime/ws');
const fastapi = require('../services/fastapi');
const { haversineMeters } = require('../services/geo');
const { computeAutoAssignment, normalizePhone } = require('../services/routing');
const { createComplaint, getComplaintFullById } = require('../services/complaint-ops');
const { queueWhatsApp, queuePush } = require('../services/notifications');
const { optionalAuth, requireAuth, requireRole, writeAudit } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();
const STAFF_ROLES = ['FIELD_STAFF', 'WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'];
const OFFICER_ROLES = ['WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER'];

// List complaints (filterable; citizens only see their own unless staff)
router.get('/', optionalAuth, async (req, res) => {
  const {
    status, ward_id, category_code, priority, channel, sla_state,
    assigned_field_id, assigned_officer_id, q, mine, phone, limit = '100', offset = '0',
  } = req.query;

  const where = [];
  const params = [];
  const isStaff = req.user && STAFF_ROLES.includes(req.user.role);

  if (mine === 'true') {
    if (!req.user) return res.status(401).json({ error: 'Sign in to view your complaints.' });
    if (req.user.role === 'FIELD_STAFF') {
      where.push('c.assigned_field_id = ?');
      params.push(req.user.id);
    } else if (req.user.role === 'WARD_OFFICER' && req.query.scope !== 'citizen') {
      where.push('(c.assigned_officer_id = ? OR c.ward_id = ?)');
      params.push(req.user.id, req.user.ward_id || 0);
    } else if (req.user.role === 'CITIZEN' || req.query.scope === 'citizen') {
      where.push('(c.citizen_id = ? OR c.citizen_phone = ?)');
      params.push(req.user.id, req.user.phone);
    }
  } else if (phone) {
    const clean = normalizePhone(phone);
    where.push('c.citizen_phone = ?');
    params.push(clean);
  } else if (!isStaff && req.query.public_map !== 'true') {
    if (req.user) {
      where.push('(c.citizen_id = ? OR c.citizen_phone = ?)');
      params.push(req.user.id, req.user.phone);
    } else {
      return res.status(401).json({ error: 'Provide a ticket number to track, or sign in with OTP.' });
    }
  }

  if (status && status !== 'ALL') {
    if (status === 'OPEN') {
      where.push("c.status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED')");
    } else {
      where.push('c.status = ?');
      params.push(status);
    }
  }
  if (ward_id && ward_id !== 'ALL') {
    where.push('c.ward_id = ?');
    params.push(Number(ward_id));
  }
  if (category_code && category_code !== 'ALL') {
    where.push('c.category_code = ?');
    params.push(category_code);
  }
  if (priority && priority !== 'ALL') {
    where.push('c.priority = ?');
    params.push(priority);
  }
  if (channel && channel !== 'ALL') {
    where.push('c.channel = ?');
    params.push(channel);
  }
  if (assigned_field_id && isStaff) {
    if (assigned_field_id === 'UNASSIGNED') where.push('c.assigned_field_id IS NULL');
    else {
      where.push('c.assigned_field_id = ?');
      params.push(Number(assigned_field_id));
    }
  }
  if (assigned_officer_id && isStaff) {
    where.push('c.assigned_officer_id = ?');
    params.push(Number(assigned_officer_id));
  }
  if (sla_state === 'BREACHED') {
    where.push("c.status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED') AND (c.sla_breached = 1 OR c.sla_due_at < ?)");
    params.push(db.nowSql());
  } else if (sla_state === 'ESCALATED') {
    where.push('c.escalation_level > 0');
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    where.push('(c.ticket_no LIKE ? OR c.title LIKE ? OR c.address LIKE ? OR c.citizen_name LIKE ?)');
    params.push(like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const lim = Math.min(250, Math.max(1, Number(limit) || 100));
  const off = Math.max(0, Number(offset) || 0);

  const countRow = await db.queryOne(`SELECT COUNT(*) AS total FROM complaints c ${whereSql}`, params);
  const rows = await db.query(
    `SELECT c.id, c.ticket_no, c.category_code, c.department, c.title, c.description,
            c.ward_id, c.address, c.landmark, c.lat, c.lng, c.channel, c.qr_asset_code,
            c.priority, c.status, c.assigned_officer_id, c.assigned_field_id,
            c.sla_hours, c.sla_due_at, c.sla_breached, c.escalation_level,
            c.qr_verified, c.gps_verified, c.gps_verify_distance_m, c.resolved_at,
            c.language, c.created_at, c.updated_at,
            ${isStaff || req.user ? 'c.citizen_name, c.citizen_phone,' : "'Citizen' AS citizen_name, '' AS citizen_phone,"}
            w.code AS ward_code, w.name_en AS ward_name_en, w.name_mr AS ward_name_mr, w.name_hi AS ward_name_hi,
            cat.name_en AS category_name_en, cat.name_mr AS category_name_mr, cat.name_hi AS category_name_hi, cat.color AS category_color,
            uo.full_name AS assigned_officer_name,
            uf.full_name AS assigned_field_name,
            (SELECT COUNT(*) FROM complaint_photos cp WHERE cp.complaint_id = c.id) AS photo_count
     FROM complaints c
     JOIN wards w ON w.id = c.ward_id
     LEFT JOIN categories cat ON cat.code = c.category_code
     LEFT JOIN users uo ON uo.id = c.assigned_officer_id
     LEFT JOIN users uf ON uf.id = c.assigned_field_id
     ${whereSql}
     ORDER BY c.created_at DESC
     LIMIT ? OFFSET ?`,
    [...params, lim, off]
  );

  res.json({ total: Number(countRow?.total || 0), complaints: rows });
});

// Export CSV (Admin/Officer)
router.get('/export.csv', requireAuth, requireRole(...OFFICER_ROLES), async (_req, res) => {
  const rows = await db.query(
    `SELECT c.ticket_no, c.created_at, w.name_en AS ward, c.category_code, c.title, c.address,
            c.channel, c.priority, c.status, c.sla_hours, c.sla_due_at, c.sla_breached,
            c.escalation_level, c.qr_verified, c.gps_verified, c.gps_verify_distance_m,
            uo.full_name AS officer, uf.full_name AS field_staff, c.resolved_at
     FROM complaints c
     JOIN wards w ON w.id = c.ward_id
     LEFT JOIN users uo ON uo.id = c.assigned_officer_id
     LEFT JOIN users uf ON uf.id = c.assigned_field_id
     ORDER BY c.created_at DESC`
  );
  const cols = [
    'ticket_no', 'created_at', 'ward', 'category_code', 'title', 'address', 'channel',
    'priority', 'status', 'sla_hours', 'sla_due_at', 'sla_breached', 'escalation_level',
    'qr_verified', 'gps_verified', 'gps_verify_distance_m', 'officer', 'field_staff', 'resolved_at',
  ];
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="nagpur-samadhan-complaints.csv"');
  res.send(csv);
});

// Public track by ticket number
router.get('/track/:ticketNo', optionalAuth, async (req, res) => {
  const ticketNo = String(req.params.ticketNo || '').trim().toUpperCase();
  const row = await db.queryOne('SELECT id FROM complaints WHERE ticket_no = ?', [ticketNo]);
  if (!row) return res.status(404).json({ error: `Complaint ${ticketNo} not found.` });

  const full = await getComplaintFullById(row.id);
  const isStaff = req.user && STAFF_ROLES.includes(req.user.role);
  const isOwner = req.user && (req.user.id === full.citizen_id || req.user.phone === full.citizen_phone);
  if (!isStaff && !isOwner) {
    full.citizen_phone = full.citizen_phone ? `******${full.citizen_phone.slice(-4)}` : '';
    full.updates = full.updates.filter((u) => !u.is_internal);
  }
  const qr_data_url = await QRCode.toDataURL(`NAG360:COMPLAINT:${full.ticket_no}`, { margin: 1, width: 200 });
  res.json({ complaint: full, qr_data_url });
});

// Get single complaint by numeric ID
router.get('/:id', requireAuth, async (req, res) => {
  const full = await getComplaintFullById(Number(req.params.id));
  if (!full) return res.status(404).json({ error: 'Complaint not found.' });
  const isStaff = STAFF_ROLES.includes(req.user.role);
  if (!isStaff && req.user.id !== full.citizen_id && req.user.phone !== full.citizen_phone) {
    return res.status(403).json({ error: 'Forbidden.' });
  }
  if (!isStaff) full.updates = full.updates.filter((u) => !u.is_internal);
  const qr_data_url = await QRCode.toDataURL(`NAG360:COMPLAINT:${full.ticket_no}`, { margin: 1, width: 200 });
  res.json({ complaint: full, qr_data_url });
});

// Create complaint (supports JSON or multipart/form-data with up to 4 photos)
router.post('/', optionalAuth, upload.array('photos', 4), async (req, res) => {
  const body = req.body || {};
  const parsed = z
    .object({
      citizen_name: z.string().min(2).max(120),
      citizen_phone: z.string().min(10).max(20),
      category_code: z.string().min(2).max(32),
      title: z.string().min(4).max(200),
      description: z.string().min(4).max(3000),
      address: z.string().min(3).max(255),
      landmark: z.string().max(160).optional().nullable(),
      lat: z.coerce.number().min(19.7).max(21.4).default(21.1458),
      lng: z.coerce.number().min(78.4).max(80.4).default(79.0882),
      ward_id: z.coerce.number().optional().nullable(),
      channel: z.enum(['WEB', 'MOBILE', 'QR', 'WHATSAPP', 'HELPLINE']).optional(),
      qr_asset_code: z.string().max(100).optional().nullable(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
      language: z.string().trim().min(2).max(16).optional(),
      client_sync_id: z.string().max(100).optional().nullable(),
    })
    .safeParse(body);

  if (!parsed.success) {
    return res.status(400).json({ error: 'Please complete all required fields.', details: parsed.error.flatten() });
  }

  const uploadedUrls = (req.files || []).map((f) => ({
    url: `/uploads/${f.filename}`,
    stage: 'CITIZEN',
  }));

  const result = await createComplaint({
    ...parsed.data,
    citizen_id: req.user?.id || null,
    photo_urls: uploadedUrls,
  });

  await writeAudit(req, 'CREATE_COMPLAINT', 'COMPLAINT', result.complaint.ticket_no, {
    channel: result.complaint.channel,
    ward_id: result.complaint.ward_id,
  });

  res.status(result.deduplicated ? 200 : 201).json(result);
});

// Upload before/during/after photos
router.post('/:id/photos', requireAuth, upload.single('photo'), async (req, res) => {
  const id = Number(req.params.id);
  const comp = await db.queryOne('SELECT * FROM complaints WHERE id = ?', [id]);
  if (!comp) return res.status(404).json({ error: 'Complaint not found.' });
  if (!req.file) return res.status(400).json({ error: 'Photo file is required.' });

  const stage = ['CITIZEN', 'BEFORE', 'DURING', 'AFTER'].includes(String(req.body.stage || '').toUpperCase())
    ? String(req.body.stage).toUpperCase()
    : 'BEFORE';
  const fileUrl = `/uploads/${req.file.filename}`;
  const nowIso = db.nowSql();

  const ins = await db.execute(
    `INSERT INTO complaint_photos (complaint_id, stage, file_url, caption, uploaded_by, lat, lng, captured_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      stage,
      fileUrl,
      req.body.caption || `${stage} evidence`,
      req.user.id,
      req.body.lat ? Number(req.body.lat) : null,
      req.body.lng ? Number(req.body.lng) : null,
      nowIso,
    ]
  );

  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, note, created_at)
     VALUES (?, ?, ?, ?, 'PHOTO_UPLOADED', ?, ?)`,
    [id, req.user.id, req.user.full_name, req.user.role, `Uploaded ${stage} evidence photo.`, nowIso]
  );

  const photo = await db.queryOne('SELECT * FROM complaint_photos WHERE id = ?', [ins.insertId]);
  ws.broadcast('COMPLAINT_UPDATED', { id, ticket_no: comp.ticket_no, event: 'PHOTO_UPLOADED' }, ['global', `ticket:${comp.ticket_no}`]);
  res.status(201).json({ photo });
});

// Assign / Reassign / Auto-assign (Officer / Admin)
router.patch('/:id/assign', requireAuth, requireRole(...OFFICER_ROLES), async (req, res) => {
  const id = Number(req.params.id);
  const comp = await db.queryOne(
    'SELECT c.*, w.name_en AS ward_name FROM complaints c JOIN wards w ON w.id = c.ward_id WHERE c.id = ?',
    [id]
  );
  if (!comp) return res.status(404).json({ error: 'Complaint not found.' });

  let { assigned_field_id, assigned_officer_id, auto, note } = req.body || {};
  if (auto) {
    const computed = await computeAutoAssignment(comp.ward_id, comp.department);
    assigned_field_id = computed.fieldId;
    assigned_officer_id = assigned_officer_id || computed.officerId;
  }

  const nextOfficer = assigned_officer_id !== undefined ? assigned_officer_id : comp.assigned_officer_id;
  const nextField = assigned_field_id !== undefined ? assigned_field_id : comp.assigned_field_id;
  const nextStatus = comp.status === 'SUBMITTED' && nextField ? 'ASSIGNED' : comp.status;
  const nowIso = db.nowSql();

  await db.execute(
    `UPDATE complaints SET assigned_officer_id = ?, assigned_field_id = ?, status = ?, updated_at = ? WHERE id = ?`,
    [nextOfficer || null, nextField || null, nextStatus, nowIso, id]
  );

  const fUser = nextField ? await db.queryOne('SELECT full_name, phone FROM users WHERE id = ?', [nextField]) : null;
  const msg = note || `Assigned to ${fUser ? fUser.full_name : 'Unassigned'}${auto ? ' (auto-routed)' : ''}.`;
  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at)
     VALUES (?, ?, ?, ?, 'ASSIGNED', ?, ?, ?, ?)`,
    [id, req.user.id, req.user.full_name, req.user.role, comp.status, nextStatus, msg, nowIso]
  );

  if (fUser) {
    queueWhatsApp({
      phone: comp.citizen_phone,
      templateName: 'COMPLAINT_ASSIGNED',
      lang: comp.language || 'en',
      data: { ticketNo: comp.ticket_no, staffName: fUser.full_name, ward: comp.ward_name },
      relatedEntity: 'COMPLAINT',
      relatedId: comp.ticket_no,
    });
    queuePush({
      userId: nextField,
      phone: fUser.phone,
      title: `Assigned: ${comp.ticket_no}`,
      body: `${comp.title} — ${comp.ward_name}`,
      relatedEntity: 'COMPLAINT',
      relatedId: comp.ticket_no,
    });
  }

  await cache.delPrefix('analytics:');
  await writeAudit(req, 'ASSIGN_COMPLAINT', 'COMPLAINT', comp.ticket_no, { assigned_field_id: nextField, auto: Boolean(auto) });
  const full = await getComplaintFullById(id);
  ws.broadcast('COMPLAINT_UPDATED', { id, ticket_no: comp.ticket_no, status: full.status }, ['global', 'admin', `ticket:${comp.ticket_no}`]);
  res.json({ complaint: full });
});

// Field verification (GPS proximity + optional QR code)
router.post('/:id/verify', requireAuth, requireRole(...STAFF_ROLES), async (req, res) => {
  const id = Number(req.params.id);
  const comp = await db.queryOne('SELECT * FROM complaints WHERE id = ?', [id]);
  if (!comp) return res.status(404).json({ error: 'Complaint not found.' });

  const { lat, lng, qr_code, note } = req.body || {};
  const nowIso = db.nowSql();
  let gpsVerified = comp.gps_verified;
  let distM = comp.gps_verify_distance_m;
  if (lat !== undefined && lng !== undefined && Number.isFinite(Number(lat))) {
    distM = haversineMeters(Number(lat), Number(lng), comp.lat, comp.lng);
    gpsVerified = 1;
  }
  let qrVerified = comp.qr_verified;
  let qrVerifiedAt = comp.qr_verified_at;
  if (qr_code && String(qr_code).trim()) {
    qrVerified = 1;
    qrVerifiedAt = nowIso;
  }

  const nextStatus = ['SUBMITTED', 'ASSIGNED', 'REOPENED'].includes(comp.status) ? 'VERIFIED' : comp.status;
  await db.execute(
    `UPDATE complaints
     SET status = ?, gps_verified = ?, gps_verify_distance_m = ?, qr_verified = ?, qr_verified_at = ?, updated_at = ?
     WHERE id = ?`,
    [nextStatus, gpsVerified, distM, qrVerified, qrVerifiedAt, nowIso, id]
  );

  const summary = [
    distM !== null ? `GPS check ${distM}m from pin` : null,
    qr_code ? `QR scanned (${qr_code})` : null,
    note || null,
  ]
    .filter(Boolean)
    .join(' · ');

  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, lat, lng, created_at)
     VALUES (?, ?, ?, ?, 'VERIFIED', ?, ?, ?, ?, ?, ?)`,
    [id, req.user.id, req.user.full_name, req.user.role, comp.status, nextStatus, summary || 'On-site verified.', lat || null, lng || null, nowIso]
  );

  await cache.delPrefix('analytics:');
  const full = await getComplaintFullById(id);
  ws.broadcast('COMPLAINT_UPDATED', { id, ticket_no: comp.ticket_no, status: full.status }, ['global', 'admin', `ticket:${comp.ticket_no}`]);
  res.json({ complaint: full, distance_m: distM });
});

// Update status / priority / notes
router.patch('/:id/status', requireAuth, requireRole(...STAFF_ROLES), async (req, res) => {
  const id = Number(req.params.id);
  const comp = await db.queryOne('SELECT * FROM complaints WHERE id = ?', [id]);
  if (!comp) return res.status(404).json({ error: 'Complaint not found.' });

  const parsed = z
    .object({
      status: z.enum(['SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED']).optional(),
      priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']).optional(),
      note: z.string().max(1500).optional(),
      resolution_notes: z.string().max(1500).optional(),
      is_internal: z.boolean().optional(),
      lat: z.number().optional(),
      lng: z.number().optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid status payload.' });

  const nowIso = db.nowSql();
  const nextStatus = parsed.data.status || comp.status;
  const nextPriority = parsed.data.priority || comp.priority;
  const resNotes = parsed.data.resolution_notes ?? (nextStatus === 'RESOLVED' ? parsed.data.note : comp.resolution_notes);
  const resolvedAt = nextStatus === 'RESOLVED' ? nowIso : comp.resolved_at;
  const closedAt = nextStatus === 'CLOSED' ? nowIso : comp.closed_at;

  await db.execute(
    `UPDATE complaints
     SET status = ?, priority = ?, resolution_notes = ?, resolved_at = ?, closed_at = ?, updated_at = ?
     WHERE id = ?`,
    [nextStatus, nextPriority, resNotes || null, resolvedAt, closedAt, nowIso, id]
  );

  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, is_internal, lat, lng, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      req.user.id,
      req.user.full_name,
      req.user.role,
      nextStatus !== comp.status ? 'STATUS_CHANGED' : 'NOTE',
      comp.status,
      nextStatus,
      parsed.data.note || `Status updated to ${nextStatus}`,
      parsed.data.is_internal ? 1 : 0,
      parsed.data.lat || null,
      parsed.data.lng || null,
      nowIso,
    ]
  );

  if (nextStatus === 'RESOLVED' && comp.status !== 'RESOLVED') {
    const trackUrl = `${config.APP_PUBLIC_URL.replace(/\/$/, '')}/nagpur/track/${comp.ticket_no}`;
    queueWhatsApp({
      phone: comp.citizen_phone,
      templateName: 'COMPLAINT_RESOLVED',
      lang: comp.language || 'en',
      data: { ticketNo: comp.ticket_no, trackUrl },
      relatedEntity: 'COMPLAINT',
      relatedId: comp.ticket_no,
    });
  }

  await cache.delPrefix('analytics:');
  await cache.del('public:stats');
  await writeAudit(req, 'UPDATE_COMPLAINT_STATUS', 'COMPLAINT', comp.ticket_no, { from: comp.status, to: nextStatus });

  const full = await getComplaintFullById(id);
  ws.broadcast('COMPLAINT_UPDATED', { id, ticket_no: comp.ticket_no, status: full.status }, ['global', 'admin', `ticket:${comp.ticket_no}`]);
  res.json({ complaint: full });
});

// Manual escalation (Officer / Admin)
router.post('/:id/escalate', requireAuth, requireRole(...OFFICER_ROLES), async (req, res) => {
  const id = Number(req.params.id);
  const comp = await db.queryOne('SELECT c.*, w.name_en AS ward_name FROM complaints c JOIN wards w ON w.id = c.ward_id WHERE c.id = ?', [id]);
  if (!comp) return res.status(404).json({ error: 'Complaint not found.' });

  const fromLvl = Number(comp.escalation_level || 0);
  const toLvl = Math.min(3, fromLvl + 1);
  const reason = (req.body?.reason || '').trim() || 'Manual officer escalation';
  const nowIso = db.nowSql();
  const targetRole = toLvl >= 3 ? 'COMMISSIONER' : 'DEPT_OFFICER';
  const target = await db.queryOne('SELECT id, full_name, phone FROM users WHERE role = ? ORDER BY id LIMIT 1', [targetRole]);
  const toName = target?.full_name || targetRole;

  await db.execute('UPDATE complaints SET escalation_level = ?, priority = ?, updated_at = ? WHERE id = ?', [
    toLvl,
    'CRITICAL',
    nowIso,
    id,
  ]);
  await db.execute(
    `INSERT INTO escalation_logs (complaint_id, from_level, to_level, escalated_to_user_id, escalated_to_name, reason, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [id, fromLvl, toLvl, target?.id || null, toName, reason, nowIso]
  );
  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, note, created_at)
     VALUES (?, ?, ?, ?, 'ESCALATED', ?, ?)`,
    [id, req.user.id, req.user.full_name, req.user.role, `Manually escalated to Level ${toLvl} (${toName}): ${reason}`, nowIso]
  );

  if (target?.phone) {
    queueWhatsApp({
      phone: target.phone,
      templateName: 'SLA_ESCALATED',
      data: { level: toLvl, ticketNo: comp.ticket_no, ward: comp.ward_name, toName },
      relatedEntity: 'COMPLAINT',
      relatedId: comp.ticket_no,
    });
  }

  await cache.delPrefix('analytics:');
  const full = await getComplaintFullById(id);
  ws.broadcast('COMPLAINT_ESCALATED', { ticket_no: comp.ticket_no, level: toLvl, to_name: toName }, ['global', 'admin', `ticket:${comp.ticket_no}`]);
  res.json({ complaint: full });
});

// Citizen Feedback (allowed on resolved/closed complaints)
router.post('/:id/feedback', optionalAuth, async (req, res) => {
  const id = Number(req.params.id);
  const comp = await db.queryOne('SELECT * FROM complaints WHERE id = ?', [id]);
  if (!comp) return res.status(404).json({ error: 'Complaint not found.' });

  const parsed = z
    .object({
      rating: z.coerce.number().int().min(1).max(5),
      comment: z.string().max(1000).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Rating between 1 and 5 is required.' });

  const { sentiment } = await fastapi.scoreSentiment(parsed.data.rating, parsed.data.comment || '');
  const existing = await db.queryOne('SELECT id FROM citizen_feedback WHERE complaint_id = ?', [id]);
  const nowIso = db.nowSql();
  if (existing) {
    await db.execute(
      'UPDATE citizen_feedback SET rating = ?, comment = ?, sentiment = ? WHERE id = ?',
      [parsed.data.rating, parsed.data.comment || null, sentiment, existing.id]
    );
  } else {
    await db.execute(
      `INSERT INTO citizen_feedback (complaint_id, citizen_phone, rating, comment, sentiment, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, req.user?.phone || comp.citizen_phone, parsed.data.rating, parsed.data.comment || null, sentiment, nowIso]
    );
  }
  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, note, created_at)
     VALUES (?, ?, 'CITIZEN', 'FEEDBACK', ?, ?)`,
    [id, comp.citizen_name, `Citizen rated resolution ${parsed.data.rating}/5 (${sentiment}).`, nowIso]
  );
  await cache.delPrefix('analytics:');
  const full = await getComplaintFullById(id);
  res.status(201).json({ complaint: full, sentiment });
});

// Reopen resolved complaint
router.post('/:id/reopen', optionalAuth, async (req, res) => {
  const id = Number(req.params.id);
  const comp = await db.queryOne('SELECT * FROM complaints WHERE id = ?', [id]);
  if (!comp) return res.status(404).json({ error: 'Complaint not found.' });
  const reason = (req.body?.reason || '').trim() || 'Citizen requested reopen: issue persists.';
  const nowIso = db.nowSql();
  await db.execute(
    `UPDATE complaints SET status = 'REOPENED', reopen_count = reopen_count + 1, updated_at = ? WHERE id = ?`,
    [nowIso, id]
  );
  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at)
     VALUES (?, ?, ?, 'REOPENED', ?, 'REOPENED', ?, ?)`,
    [id, req.user?.full_name || comp.citizen_name, req.user?.role || 'CITIZEN', comp.status, reason, nowIso]
  );
  await cache.delPrefix('analytics:');
  const full = await getComplaintFullById(id);
  ws.broadcast('COMPLAINT_UPDATED', { id, ticket_no: comp.ticket_no, status: 'REOPENED' }, ['global', 'admin', `ticket:${comp.ticket_no}`]);
  res.json({ complaint: full });
});

module.exports = router;
