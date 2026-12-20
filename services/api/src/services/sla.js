const db = require('../db');
const cache = require('../cache');
const ws = require('../realtime/ws');
const { queueWhatsApp, queuePush } = require('./notifications');

/**
 * Checks all open complaints against their SLA deadlines and applies automated
 * multi-tier escalation:
 *   L1: Breached -> District Coordinator
 *   L2: > 1.5x SLA elapsed (or > 12h overdue) -> Deputy / Dept Officer
 *   L3: > 2.0x SLA elapsed (or > 24h overdue) -> Divisional Commissioner / Admin
 */
async function runSlaSweep() {
  const now = new Date();
  const nowIso = now.toISOString();
  const openComplaints = await db.query(
    `SELECT c.*, w.name_en AS ward_name
     FROM complaints c
     JOIN wards w ON w.id = c.ward_id
     WHERE c.status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED')
       AND c.sla_due_at < ?`,
    [nowIso]
  );

  if (!openComplaints.length) return { checked: 0, escalated: 0, markedBreached: 0 };

  const deptOfficer = await db.queryOne(
    `SELECT id, full_name, phone FROM users WHERE role = 'DEPT_OFFICER' AND is_active = 1 ORDER BY id LIMIT 1`
  );
  const commissioner = await db.queryOne(
    `SELECT id, full_name, phone FROM users WHERE role IN ('COMMISSIONER','ADMIN') AND is_active = 1 ORDER BY id LIMIT 1`
  );

  let escalated = 0;
  let markedBreached = 0;

  for (const c of openComplaints) {
    const dueMs = new Date(c.sla_due_at).getTime();
    const overdueHrs = Math.max(0, (now.getTime() - dueMs) / 3600000);
    const slaHrs = Math.max(1, Number(c.sla_hours || 24));

    let targetLevel = 1;
    if (overdueHrs >= Math.min(24, slaHrs * 1.0)) targetLevel = 3;
    else if (overdueHrs >= Math.min(12, slaHrs * 0.5)) targetLevel = 2;

    const currentLevel = Number(c.escalation_level || 0);
    if (!c.sla_breached) {
      await db.execute(`UPDATE complaints SET sla_breached = 1, updated_at = ? WHERE id = ?`, [nowIso, c.id]);
      markedBreached += 1;
    }

    if (targetLevel > currentLevel) {
      let targetUser = null;
      if (targetLevel === 1 && c.assigned_officer_id) {
        targetUser = await db.queryOne(`SELECT id, full_name, phone FROM users WHERE id = ?`, [c.assigned_officer_id]);
      } else if (targetLevel === 2) {
        targetUser = deptOfficer || commissioner;
      } else {
        targetUser = commissioner || deptOfficer;
      }

      const toName =
        targetUser?.full_name ||
        (targetLevel === 1 ? 'District Coordinator' : targetLevel === 2 ? 'Deputy Commissioner' : 'Divisional Commissioner');
      const reason = `Automated SLA breach escalation (${overdueHrs.toFixed(1)}h past ${slaHrs}h SLA deadline)`;

      await db.execute(
        `UPDATE complaints SET escalation_level = ?, sla_breached = 1, updated_at = ? WHERE id = ?`,
        [targetLevel, nowIso, c.id]
      );
      await db.execute(
        `INSERT INTO escalation_logs (complaint_id, from_level, to_level, escalated_to_user_id, escalated_to_name, reason, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [c.id, currentLevel, targetLevel, targetUser?.id || null, toName, reason, nowIso]
      );
      await db.execute(
        `INSERT INTO complaint_updates (complaint_id, actor_id, actor_name, actor_role, event_type, note, is_internal, created_at)
         VALUES (?, NULL, 'SLA Monitor Engine', 'SYSTEM', 'ESCALATED', ?, 0, ?)`,
        [c.id, `Escalated to Level ${targetLevel} (${toName}): ${reason}`, nowIso]
      );

      if (targetUser?.phone) {
        queueWhatsApp({
          phone: targetUser.phone,
          templateName: 'SLA_ESCALATED',
          lang: 'en',
          data: { level: targetLevel, ticketNo: c.ticket_no, ward: c.ward_name, toName },
          relatedEntity: 'COMPLAINT',
          relatedId: c.ticket_no,
        });
      }
      if (targetUser?.id) {
        queuePush({
          userId: targetUser.id,
          title: `SLA Breach L${targetLevel}: ${c.ticket_no}`,
          body: `${c.ward_name} — ${c.title}`,
          relatedEntity: 'COMPLAINT',
          relatedId: c.ticket_no,
        });
      }

      ws.broadcast(
        'COMPLAINT_ESCALATED',
        { ticket_no: c.ticket_no, ward_name: c.ward_name, level: targetLevel, to_name: toName },
        ['global', 'admin', `ward:${c.ward_id}`, `ticket:${c.ticket_no}`]
      );
      escalated += 1;
    }
  }

  if (escalated > 0 || markedBreached > 0) {
    await cache.delPrefix('analytics:');
    await cache.del('public:stats');
  }

  return { checked: openComplaints.length, escalated, markedBreached, ran_at: nowIso };
}

module.exports = { runSlaSweep };
