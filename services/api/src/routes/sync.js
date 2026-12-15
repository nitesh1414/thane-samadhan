const express = require('express');
const db = require('../db');
const cache = require('../cache');
const ws = require('../realtime/ws');
const { haversineMeters } = require('../services/geo');
const { createComplaint } = require('../services/complaint-ops');
const { optionalAuth } = require('../middleware/auth');

const router = express.Router();

const STAFF_ROLES = new Set(['FIELD_STAFF', 'WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER']);
const OFFICER_ROLES = new Set(['WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER']);
const STAFF_MUTATIONS = new Set(['VERIFY_COMPLAINT', 'UPDATE_STATUS', 'ADD_NOTE', 'ASSIGN_COMPLAINT', 'VERIFY_TANKER']);

/**
 * Idempotent batch sync endpoint used by the Expo 58 SQLite offline queue
 * and the web offline workbench when connectivity returns.
 */
router.post('/batch', optionalAuth, async (req, res) => {
  const mutations = Array.isArray(req.body?.mutations) ? req.body.mutations : [];
  const results = [];
  const nowIso = db.nowSql();

  for (const m of mutations) {
    const syncId = String(m.client_sync_id || '').trim();
    const type = String(m.mutation_type || '').toUpperCase();
    const payload = m.payload || {};
    if (!syncId || !type) {
      results.push({ client_sync_id: syncId, ok: false, error: 'Missing client_sync_id or mutation_type' });
      continue;
    }

    if (STAFF_MUTATIONS.has(type)) {
      if (!req.user || !STAFF_ROLES.has(req.user.role)) {
        results.push({ client_sync_id: syncId, ok: false, error: 'Staff authentication required for this mutation.' });
        continue;
      }
      if (type === 'ASSIGN_COMPLAINT' && !OFFICER_ROLES.has(req.user.role)) {
        results.push({ client_sync_id: syncId, ok: false, error: 'Officer role required to assign complaints.' });
        continue;
      }
    }

    const already = await db.queryOne('SELECT * FROM sync_mutations WHERE client_sync_id = ?', [syncId]);
    if (already) {
      results.push({
        client_sync_id: syncId,
        ok: true,
        deduplicated: true,
        result: already.result_json ? JSON.parse(already.result_json) : null,
      });
      continue;
    }

    try {
      let outcome = null;
      if (type === 'CREATE_COMPLAINT') {
        const created = await createComplaint({
          ...payload,
          citizen_id: req.user?.id || null,
          channel: payload.channel || 'MOBILE',
          client_sync_id: syncId,
        });
        outcome = { ticket_no: created.complaint.ticket_no, id: created.complaint.id };
      } else if (type === 'VERIFY_COMPLAINT') {
        const cid = Number(payload.complaint_id);
        const comp = await db.queryOne('SELECT * FROM complaints WHERE id = ?', [cid]);
        if (!comp) throw new Error('Complaint not found');
        const dist =
          payload.lat != null && payload.lng != null
            ? haversineMeters(Number(payload.lat), Number(payload.lng), comp.lat, comp.lng)
            : comp.gps_verify_distance_m;
        const nextStatus = ['SUBMITTED', 'ASSIGNED', 'REOPENED'].includes(comp.status) ? 'VERIFIED' : comp.status;
        await db.execute(
          `UPDATE complaints SET status = ?, gps_verified = 1, gps_verify_distance_m = ?, qr_verified = ?, qr_verified_at = ?, updated_at = ? WHERE id = ?`,
          [
            nextStatus,
            dist,
            payload.qr_code ? 1 : comp.qr_verified,
            payload.qr_code ? nowIso : comp.qr_verified_at,
            nowIso,
            cid,
          ]
        );
        await db.execute(
          `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at)
           VALUES (?, ?, ?, ?, 'VERIFIED', ?, ?, ?, ?)`,
          [
            cid,
            req.user?.id || null,
            req.user?.full_name || 'Field Staff (Offline Sync)',
            req.user?.role || 'FIELD_STAFF',
            comp.status,
            nextStatus,
            `[Synced from offline queue] ${payload.note || 'On-site verified'}${dist != null ? ` (${dist}m)` : ''}`,
            nowIso,
          ]
        );
        outcome = { complaint_id: cid, status: nextStatus, distance_m: dist };
        ws.broadcast('COMPLAINT_UPDATED', { id: cid, ticket_no: comp.ticket_no, status: nextStatus }, ['global', 'admin']);
      } else if (type === 'UPDATE_STATUS' || type === 'ADD_NOTE') {
        const cid = Number(payload.complaint_id);
        const comp = await db.queryOne('SELECT * FROM complaints WHERE id = ?', [cid]);
        if (!comp) throw new Error('Complaint not found');
        const nextStatus = payload.status || comp.status;
        const resolvedAt = nextStatus === 'RESOLVED' ? nowIso : comp.resolved_at;
        await db.execute(
          `UPDATE complaints SET status = ?, resolution_notes = ?, resolved_at = ?, updated_at = ? WHERE id = ?`,
          [nextStatus, payload.resolution_notes || comp.resolution_notes, resolvedAt, nowIso, cid]
        );
        await db.execute(
          `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, from_status, to_status, note, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            cid,
            req.user?.id || null,
            req.user?.full_name || 'Staff (Offline Sync)',
            req.user?.role || 'FIELD_STAFF',
            type === 'ADD_NOTE' ? 'NOTE' : 'STATUS_CHANGED',
            comp.status,
            nextStatus,
            `[Synced from offline queue] ${payload.note || `Updated to ${nextStatus}`}`,
            nowIso,
          ]
        );
        outcome = { complaint_id: cid, status: nextStatus };
        ws.broadcast('COMPLAINT_UPDATED', { id: cid, ticket_no: comp.ticket_no, status: nextStatus }, ['global', 'admin']);
      } else if (type === 'ASSIGN_COMPLAINT') {
        const cid = Number(payload.complaint_id);
        const fid = Number(payload.assigned_field_id);
        await db.execute(
          `UPDATE complaints SET assigned_field_id = ?, status = CASE WHEN status='SUBMITTED' THEN 'ASSIGNED' ELSE status END, updated_at = ? WHERE id = ?`,
          [fid, nowIso, cid]
        );
        outcome = { complaint_id: cid, assigned_field_id: fid };
      } else if (type === 'VERIFY_TANKER') {
        const did = Number(payload.delivery_id);
        await db.execute(
          `UPDATE tanker_deliveries SET status = 'VERIFIED', verified_qr = 1, verified_otp = 1, delivered_at = ?, updated_at = ? WHERE id = ?`,
          [nowIso, nowIso, did]
        );
        outcome = { delivery_id: did, status: 'VERIFIED' };
      } else {
        throw new Error(`Unsupported mutation_type: ${type}`);
      }

      await db.execute(
        `INSERT INTO sync_mutations (client_sync_id, user_id, mutation_type, status, result_json, processed_at)
         VALUES (?, ?, ?, 'APPLIED', ?, ?)`,
        [syncId, req.user?.id || null, type, JSON.stringify(outcome), nowIso]
      );
      results.push({ client_sync_id: syncId, ok: true, result: outcome });
    } catch (err) {
      results.push({ client_sync_id: syncId, ok: false, error: err.message });
    }
  }

  await cache.delPrefix('analytics:');
  await cache.del('public:stats');
  res.json({ ok: true, synced: results.filter((r) => r.ok).length, total: results.length, results });
});

module.exports = router;
