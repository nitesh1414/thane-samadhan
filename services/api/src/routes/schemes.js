const express = require('express');
const { z } = require('zod');
const db = require('../db');
const { normalizePhone } = require('../services/routing');
const { optionalAuth, requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

function formatScheme(row) {
  return {
    ...row,
    eligibility: JSON.parse(row.eligibility_json || '[]'),
    documents: JSON.parse(row.documents_json || '[]'),
  };
}

router.get('/', async (req, res) => {
  const { category, q } = req.query;
  const where = ['is_active = 1'];
  const params = [];
  if (category && category !== 'ALL') {
    where.push('category = ?');
    params.push(category);
  }
  if (q && String(q).trim()) {
    const like = `%${String(q).trim()}%`;
    where.push('(title_en LIKE ? OR title_mr LIKE ? OR title_hi LIKE ? OR summary_en LIKE ? OR department LIKE ?)');
    params.push(like, like, like, like, like);
  }
  const rows = await db.query(`SELECT * FROM welfare_schemes WHERE ${where.join(' AND ')} ORDER BY interest_count DESC`, params);
  res.json({ schemes: rows.map(formatScheme) });
});

router.post('/eligibility-check', async (req, res) => {
  const { age, annual_income, gender = 'ALL', group = 'ALL' } = req.body || {};
  const numAge = age !== '' && age != null ? Number(age) : null;
  const numIncome = annual_income !== '' && annual_income != null ? Number(annual_income) : null;

  const rows = await db.query('SELECT * FROM welfare_schemes WHERE is_active = 1');
  const matched = rows
    .filter((s) => {
      if (numAge !== null) {
        if (s.min_age != null && numAge < Number(s.min_age)) return false;
        if (s.max_age != null && numAge > Number(s.max_age)) return false;
      }
      if (numIncome !== null && s.max_income != null && numIncome > Number(s.max_income)) {
        return false;
      }
      if (gender !== 'ALL' && s.target_gender !== 'ALL' && s.target_gender !== gender) {
        return false;
      }
      if (group !== 'ALL' && s.target_group !== 'ALL' && s.target_group !== group) {
        if (!(group === 'WOMEN' && s.target_gender === 'FEMALE')) {
          if (['DIVYANG', 'VENDOR', 'STUDENT', 'SENIOR'].includes(s.target_group) && s.target_group !== group) {
            return false;
          }
        }
      }
      return true;
    })
    .map(formatScheme);

  res.json({ matched_count: matched.length, schemes: matched });
});

router.post('/:id/interest', optionalAuth, async (req, res) => {
  const id = Number(req.params.id);
  const scheme = await db.queryOne('SELECT * FROM welfare_schemes WHERE id = ?', [id]);
  if (!scheme) return res.status(404).json({ error: 'Scheme not found.' });

  const parsed = z
    .object({
      applicant_name: z.string().min(2).max(120),
      applicant_phone: z.string().min(10).max(20),
      ward_id: z.coerce.number().optional().nullable(),
      notes: z.string().max(255).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Name and mobile number required.' });

  await db.execute(
    `INSERT INTO scheme_interests (scheme_id, applicant_name, applicant_phone, ward_id, notes, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [id, parsed.data.applicant_name.trim(), normalizePhone(parsed.data.applicant_phone), parsed.data.ward_id || null, parsed.data.notes || null, db.nowSql()]
  );
  await db.execute('UPDATE welfare_schemes SET interest_count = interest_count + 1 WHERE id = ?', [id]);
  res.status(201).json({ ok: true, message: 'Interest registered! A Setu facilitation advisor can guide your application.' });
});

router.post('/', requireAuth, requireRole('ADMIN', 'COMMISSIONER'), async (req, res) => {
  const b = req.body || {};
  if (!b.code || !b.title_en || !b.summary_en || !b.benefit_en) {
    return res.status(400).json({ error: 'code, title_en, summary_en, and benefit_en are required.' });
  }
  const ins = await db.execute(
    `INSERT INTO welfare_schemes
     (code, category, department, title_en, title_mr, title_hi, summary_en, summary_mr, summary_hi,
      benefit_en, benefit_mr, benefit_hi, eligibility_json, documents_json, min_age, max_age, max_income, target_gender, target_group, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      String(b.code).toUpperCase(),
      b.category || 'SOCIAL',
      b.department || 'Divisional Commissioner Office, Nagpur Division',
      b.title_en,
      b.title_mr || b.title_en,
      b.title_hi || b.title_en,
      b.summary_en,
      b.summary_mr || b.summary_en,
      b.summary_hi || b.summary_en,
      b.benefit_en,
      b.benefit_mr || b.benefit_en,
      b.benefit_hi || b.benefit_en,
      JSON.stringify(Array.isArray(b.eligibility) ? b.eligibility : []),
      JSON.stringify(Array.isArray(b.documents) ? b.documents : []),
      b.min_age ?? null,
      b.max_age ?? null,
      b.max_income ?? null,
      b.target_gender || 'ALL',
      b.target_group || 'ALL',
      db.nowSql(),
    ]
  );
  const row = await db.queryOne('SELECT * FROM welfare_schemes WHERE id = ?', [ins.insertId]);
  res.status(201).json({ scheme: formatScheme(row) });
});

module.exports = router;
