const db = require('../db');

/**
 * Automatic district-wise & department-wise complaint routing with load-balancing
 * across active, on-duty field staff.
 */
async function computeAutoAssignment(wardId, department) {
  // 1. Check explicit routing rule for (ward_id, department)
  const rule = await db.queryOne(
    `SELECT * FROM routing_rules WHERE ward_id = ? AND department = ?`,
    [wardId, department]
  );

  let officerId = rule?.ward_officer_id || null;
  if (!officerId) {
    // Fallback to the coordinator assigned to this district
    const wardOfficer = await db.queryOne(
      `SELECT id FROM users WHERE role = 'WARD_OFFICER' AND ward_id = ? AND is_active = 1 ORDER BY id LIMIT 1`,
      [wardId]
    );
    officerId = wardOfficer?.id || null;
  }
  if (!officerId) {
    const deptOfficer = await db.queryOne(
      `SELECT id FROM users WHERE role IN ('DEPT_OFFICER','WARD_OFFICER') AND is_active = 1 ORDER BY id LIMIT 1`
    );
    officerId = deptOfficer?.id || null;
  }

  let fieldId = null;
  if (!rule || rule.auto_assign_field) {
    // Pick least-loaded on-duty field staff in same ward (preferring matching department)
    const candidates = await db.query(
      `SELECT u.id, u.full_name, u.department, u.ward_id, u.is_on_duty,
              (SELECT COUNT(*) FROM complaints c
               WHERE c.assigned_field_id = u.id
                 AND c.status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED')) AS open_load
       FROM users u
       WHERE u.role = 'FIELD_STAFF' AND u.is_active = 1 AND u.ward_id = ?
       ORDER BY u.is_on_duty DESC,
                CASE WHEN u.department = ? THEN 0 ELSE 1 END,
                open_load ASC,
                u.id ASC
       LIMIT 1`,
      [wardId, department]
    );
    if (candidates.length) {
      fieldId = candidates[0].id;
    } else {
      // Cross-district fallback if the district has no registered field staff yet
      const anyStaff = await db.queryOne(
        `SELECT u.id,
                (SELECT COUNT(*) FROM complaints c
                 WHERE c.assigned_field_id = u.id
                   AND c.status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED')) AS open_load
         FROM users u
         WHERE u.role = 'FIELD_STAFF' AND u.is_active = 1
         ORDER BY open_load ASC, u.id ASC
         LIMIT 1`
      );
      fieldId = anyStaff?.id || null;
    }
  }

  return { officerId, fieldId };
}

function normalizePhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length > 10) return digits.slice(-10);
  return digits;
}

async function generateTicketNo() {
  const year = new Date().getUTCFullYear();
  const row = await db.queryOne(`SELECT COUNT(*) AS cnt FROM complaints`);
  let seq = Number(row?.cnt || 0) + 101;
  while (true) {
    const candidate = `NAG-${year}-${String(seq).padStart(5, '0')}`;
    const exists = await db.queryOne(`SELECT id FROM complaints WHERE ticket_no = ?`, [candidate]);
    if (!exists) return candidate;
    seq += 1;
  }
}

module.exports = { computeAutoAssignment, normalizePhone, generateTicketNo };
