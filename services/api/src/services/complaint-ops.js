const QRCode = require('qrcode');
const config = require('../config');
const db = require('../db');
const cache = require('../cache');
const ws = require('../realtime/ws');
const fastapi = require('./fastapi');
const { computeAutoAssignment, generateTicketNo, normalizePhone } = require('./routing');
const { queueWhatsApp, queuePush } = require('./notifications');

async function getComplaintFullById(id) {
  const row = await db.queryOne(
    `SELECT c.*,
            w.code AS ward_code, w.name_en AS ward_name_en, w.name_mr AS ward_name_mr, w.name_hi AS ward_name_hi,
            cat.name_en AS category_name_en, cat.name_mr AS category_name_mr, cat.name_hi AS category_name_hi, cat.color AS category_color,
            uo.full_name AS assigned_officer_name, uo.phone AS assigned_officer_phone,
            uf.full_name AS assigned_field_name, uf.phone AS assigned_field_phone
     FROM complaints c
     JOIN wards w ON w.id = c.ward_id
     LEFT JOIN categories cat ON cat.code = c.category_code
     LEFT JOIN users uo ON uo.id = c.assigned_officer_id
     LEFT JOIN users uf ON uf.id = c.assigned_field_id
     WHERE c.id = ?`,
    [id]
  );
  if (!row) return null;
  const photos = await db.query(
    `SELECT * FROM complaint_photos WHERE complaint_id = ? ORDER BY captured_at ASC`,
    [id]
  );
  const updates = await db.query(
    `SELECT * FROM complaint_updates WHERE complaint_id = ? ORDER BY created_at ASC`,
    [id]
  );
  const feedback = await db.queryOne(`SELECT * FROM citizen_feedback WHERE complaint_id = ?`, [id]);
  const escalations = await db.query(
    `SELECT * FROM escalation_logs WHERE complaint_id = ? ORDER BY created_at ASC`,
    [id]
  );
  return { ...row, photos, updates, feedback, escalations };
}

async function createComplaint(input) {
  const {
    citizen_id = null,
    citizen_name,
    citizen_phone,
    category_code,
    title,
    description,
    address,
    landmark = null,
    lat,
    lng,
    ward_id = null,
    channel = 'WEB',
    qr_asset_code = null,
    priority = null,
    language = 'en',
    client_sync_id = null,
    photo_urls = [],
  } = input;

  if (client_sync_id) {
    const dup = await db.queryOne('SELECT id FROM complaints WHERE client_sync_id = ?', [client_sync_id]);
    if (dup) {
      const existing = await getComplaintFullById(dup.id);
      return { complaint: existing, deduplicated: true };
    }
  }

  const cleanPhone = normalizePhone(citizen_phone);
  let resolvedCatCode = (category_code || 'OTHER').toUpperCase();
  let cat = await db.queryOne('SELECT * FROM categories WHERE code = ?', [resolvedCatCode]);
  if (!cat) {
    cat = await db.queryOne("SELECT * FROM categories WHERE code = 'OTHER'");
    resolvedCatCode = cat.code;
  }

  const numLat = Number(lat || 21.1458);
  const numLng = Number(lng || 79.0882);

  // Resolve the district through GIS when no valid district was supplied.
  let resolvedWardId = ward_id ? Number(ward_id) : null;
  let wardInfo = resolvedWardId
    ? await db.queryOne('SELECT * FROM wards WHERE id = ?', [resolvedWardId])
    : null;
  if (!wardInfo) {
    const geoWard = await fastapi.resolveWard(numLat, numLng);
    if (geoWard?.ward_id) {
      resolvedWardId = Number(geoWard.ward_id);
      wardInfo = await db.queryOne('SELECT * FROM wards WHERE id = ?', [resolvedWardId]);
    }
  }
  if (!wardInfo) {
    const fallbackWard = await db.queryOne('SELECT * FROM wards ORDER BY zone_number ASC LIMIT 1');
    wardInfo = fallbackWard || null;
    resolvedWardId = fallbackWard?.id || null;
  }
  if (!wardInfo) throw new Error('No Nagpur districts are configured in the database.');

  // Optional AI triage summary
  const triage = await fastapi.triageComplaint({
    text: `${title} ${description}`,
    category_code: resolvedCatCode,
    lat: numLat,
    lng: numLng,
  });

  const finalPriority = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'].includes(String(priority || '').toUpperCase())
    ? String(priority).toUpperCase()
    : cat.default_priority || triage.suggested_priority || 'MEDIUM';

  const slaHours = Number(cat.sla_hours || 24);
  const now = new Date();
  const nowIso = now.toISOString();
  const slaDueIso = new Date(now.getTime() + slaHours * 3600 * 1000).toISOString();
  const ticketNo = await generateTicketNo();

  // Auto-assign to District Coordinator + least-loaded Field Staff
  const { officerId, fieldId } = await computeAutoAssignment(wardInfo.id, cat.department);
  const initialStatus = fieldId ? 'ASSIGNED' : 'SUBMITTED';

  const res = await db.execute(
    `INSERT INTO complaints
     (ticket_no, citizen_id, citizen_name, citizen_phone, category_code, department, title, description,
      ward_id, address, landmark, lat, lng, channel, qr_asset_code, priority, status,
      assigned_officer_id, assigned_field_id, sla_hours, sla_due_at, ai_triage_summary, language,
      client_sync_id, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ticketNo, citizen_id, citizen_name.trim(), cleanPhone, resolvedCatCode, cat.department,
      title.trim(), description.trim(), wardInfo.id, address.trim(), landmark,
      numLat, numLng, channel, qr_asset_code, finalPriority, initialStatus,
      officerId, fieldId, slaHours, slaDueIso, triage.summary || null,
      ['en', 'mr', 'hi'].includes(language) ? language : 'en',
      client_sync_id, nowIso, nowIso,
    ]
  );

  const complaintId = res.insertId;

  // Timeline: CREATED
  await db.execute(
    `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, to_status, note, lat, lng, created_at)
     VALUES (?, ?, ?, 'CITIZEN', 'CREATED', 'SUBMITTED', ?, ?, ?, ?)`,
    [
      complaintId, citizen_id, citizen_name.trim(),
      `Submitted via ${channel}. GIS auto-detected ${wardInfo.name_en} district. SLA target: ${slaHours} hours.`,
      numLat, numLng, nowIso,
    ]
  );

  if (fieldId) {
    const fUser = await db.queryOne('SELECT full_name, designation, phone FROM users WHERE id = ?', [fieldId]);
    await db.execute(
      `INSERT INTO complaint_updates (complaint_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at)
       VALUES (?, 'GIS Routing Engine', 'SYSTEM', 'ASSIGNED', 'SUBMITTED', 'ASSIGNED', ?, ?)`,
      [complaintId, `Auto-assigned to ${fUser?.full_name || 'Field Staff'} (${fUser?.designation || 'Field'}) via district load-balancer.`, nowIso]
    );
    queuePush({
      userId: fieldId,
      phone: fUser?.phone,
      title: `New Task: ${ticketNo}`,
      body: `${cat.name_en} — ${address.trim()} (${finalPriority})`,
      data: { ticket_no: ticketNo, complaint_id: complaintId },
      relatedEntity: 'COMPLAINT',
      relatedId: ticketNo,
    });
  }

  // Save photos
  for (const p of photo_urls) {
    const url = typeof p === 'string' ? p : p.url;
    const stage = typeof p === 'string' ? 'CITIZEN' : p.stage || 'CITIZEN';
    await db.execute(
      `INSERT INTO complaint_photos (complaint_id, stage, file_url, caption, uploaded_by, lat, lng, captured_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [complaintId, stage, url, `${stage} upload`, citizen_id, numLat, numLng, nowIso]
    );
  }

  // Bump QR asset scan count
  if (qr_asset_code) {
    await db.execute(
      `UPDATE qr_assets SET scan_count = scan_count + 1, last_scanned_at = ? WHERE qr_code = ?`,
      [nowIso, qr_asset_code]
    );
  }

  // Queue automated WhatsApp receipt
  const trackUrl = `${config.APP_PUBLIC_URL.replace(/\/$/, '')}/nagpur/track/${ticketNo}`;
  queueWhatsApp({
    phone: cleanPhone,
    templateName: 'COMPLAINT_CREATED',
    lang: language,
    data: { name: citizen_name.trim(), ticketNo, category: cat.name_en, ward: wardInfo.name_en, slaHours, trackUrl },
    relatedEntity: 'COMPLAINT',
    relatedId: ticketNo,
  });

  await cache.delPrefix('analytics:');
  await cache.del('public:stats');

  const full = await getComplaintFullById(complaintId);
  const qrDataUrl = await QRCode.toDataURL(`NAG360:COMPLAINT:${ticketNo}`, { margin: 1, width: 220 });

  ws.broadcast(
    'COMPLAINT_CREATED',
    {
      id: full.id,
      ticket_no: full.ticket_no,
      title: full.title,
      ward_id: full.ward_id,
      ward_name: full.ward_name_en,
      category_code: full.category_code,
      priority: full.priority,
      status: full.status,
      channel: full.channel,
      lat: full.lat,
      lng: full.lng,
    },
    ['global', 'admin', `ward:${full.ward_id}`]
  );

  return { complaint: full, qr_data_url: qrDataUrl, deduplicated: false };
}

module.exports = { getComplaintFullById, createComplaint };
