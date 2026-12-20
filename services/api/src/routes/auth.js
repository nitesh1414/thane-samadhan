const crypto = require('crypto');
const express = require('express');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { z } = require('zod');
const config = require('../config');
const db = require('../db');
const cache = require('../cache');
const { normalizePhone } = require('../services/routing');
const { requireAuth, signTokens, writeAudit } = require('../middleware/auth');

const router = express.Router();

const otpLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many OTP requests. Please wait a minute.' },
});

function hashOtp(phone, otp) {
  return crypto.createHash('sha256').update(`${phone}:${otp}:${config.JWT_SECRET}`).digest('hex');
}

router.post('/otp/request', otpLimiter, async (req, res) => {
  const parsed = z
    .object({
      phone: z.string().min(10).max(20),
      full_name: z.string().max(120).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please provide a valid 10-digit mobile number.' });
  }

  const phone = normalizePhone(parsed.data.phone);
  if (phone.length !== 10) {
    return res.status(400).json({ error: 'Mobile number must be 10 digits.' });
  }

  const otp = String(crypto.randomInt(100000, 999999));
  const otpHash = hashOtp(phone, otp);
  const expiresAt = new Date(Date.now() + config.OTP_TTL_SECONDS * 1000).toISOString();

  await cache.set(`otp:${phone}`, JSON.stringify({ hash: otpHash, attempts: 0 }), config.OTP_TTL_SECONDS);
  await db.execute(
    `INSERT INTO otp_requests (phone, otp_hash, attempts, expires_at, ip_address, created_at)
     VALUES (?, ?, 0, ?, ?, ?)`,
    [phone, otpHash, expiresAt, req.ip || null, db.nowSql()]
  );

  const existingUser = await db.queryOne('SELECT id, full_name, role FROM users WHERE phone = ?', [phone]);

  res.json({
    ok: true,
    phone,
    expiresInSeconds: config.OTP_TTL_SECONDS,
    isNewUser: !existingUser,
    roleHint: existingUser?.role || 'CITIZEN',
    message: config.DEMO_OTP_MODE
      ? 'OTP generated in sandbox mode (no SMS dispatched).'
      : 'OTP sent to your registered mobile number via SMS/WhatsApp.',
    ...(config.DEMO_OTP_MODE ? { devOtp: otp } : {}),
  });
});

router.post('/otp/verify', otpLimiter, async (req, res) => {
  const parsed = z
    .object({
      phone: z.string().min(10).max(20),
      otp: z.string().length(6),
      full_name: z.string().max(120).optional(),
      preferred_lang: z.string().trim().min(2).max(16).optional(),
    })
    .safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({ error: 'Valid phone number and 6-digit OTP are required.' });
  }

  const phone = normalizePhone(parsed.data.phone);
  const otp = parsed.data.otp.trim();
  const submittedHash = hashOtp(phone, otp);

  // Check cache first, fall back to otp_requests table
  let valid = false;
  const cachedRaw = await cache.get(`otp:${phone}`);
  if (cachedRaw) {
    const cached = JSON.parse(cachedRaw);
    if (cached.attempts >= config.OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ error: 'Maximum OTP verification attempts exceeded. Request a new OTP.' });
    }
    if (cached.hash === submittedHash) {
      valid = true;
      await cache.del(`otp:${phone}`);
    } else {
      cached.attempts += 1;
      await cache.set(`otp:${phone}`, JSON.stringify(cached), config.OTP_TTL_SECONDS);
    }
  } else {
    const row = await db.queryOne(
      `SELECT * FROM otp_requests WHERE phone = ? AND consumed_at IS NULL ORDER BY id DESC LIMIT 1`,
      [phone]
    );
    if (!row) return res.status(400).json({ error: 'No active OTP found. Please request a new OTP.' });
    if (new Date(row.expires_at).getTime() < Date.now()) {
      return res.status(400).json({ error: 'OTP has expired. Please request a new one.' });
    }
    if (row.attempts >= config.OTP_MAX_ATTEMPTS) {
      return res.status(429).json({ error: 'Maximum OTP attempts exceeded.' });
    }
    if (row.otp_hash === submittedHash) {
      valid = true;
      await db.execute('UPDATE otp_requests SET consumed_at = ? WHERE id = ?', [db.nowSql(), row.id]);
    } else {
      await db.execute('UPDATE otp_requests SET attempts = attempts + 1 WHERE id = ?', [row.id]);
    }
  }

  if (!valid) {
    return res.status(401).json({ error: 'Incorrect OTP. Please double-check and try again.' });
  }

  let user = await db.queryOne(
    `SELECT u.*, w.name_en AS ward_name FROM users u LEFT JOIN wards w ON w.id = u.ward_id WHERE u.phone = ?`,
    [phone]
  );

  if (!user) {
    const name = (parsed.data.full_name || '').trim() || `Nagpur Citizen ${phone.slice(-4)}`;
    const lang = parsed.data.preferred_lang || 'en';
    const ins = await db.execute(
      `INSERT INTO users (phone, full_name, role, preferred_lang, created_at, updated_at)
       VALUES (?, ?, 'CITIZEN', ?, ?, ?)`,
      [phone, name, lang, db.nowSql(), db.nowSql()]
    );
    user = await db.queryOne(
      `SELECT u.*, w.name_en AS ward_name FROM users u LEFT JOIN wards w ON w.id = u.ward_id WHERE u.id = ?`,
      [ins.insertId]
    );
  } else if (parsed.data.preferred_lang) {
    await db.execute('UPDATE users SET preferred_lang = ?, updated_at = ? WHERE id = ?', [
      parsed.data.preferred_lang,
      db.nowSql(),
      user.id,
    ]);
    user.preferred_lang = parsed.data.preferred_lang;
  }

  const tokens = signTokens(user);
  req.user = user;
  await writeAudit(req, 'OTP_LOGIN', 'USER', user.id, { role: user.role });

  res.json({
    ok: true,
    ...tokens,
    user: {
      id: user.id,
      phone: user.phone,
      full_name: user.full_name,
      email: user.email,
      role: user.role,
      ward_id: user.ward_id,
      ward_name: user.ward_name,
      department: user.department,
      designation: user.designation,
      employee_code: user.employee_code,
      preferred_lang: user.preferred_lang,
      whatsapp_opt_in: Boolean(user.whatsapp_opt_in),
      is_on_duty: Boolean(user.is_on_duty),
    },
  });
});

router.post('/refresh', async (req, res) => {
  const token = req.body?.refreshToken;
  if (!token) return res.status(400).json({ error: 'refreshToken required.' });
  try {
    const decoded = jwt.verify(token, config.JWT_REFRESH_SECRET);
    const user = await db.queryOne('SELECT * FROM users WHERE id = ? AND is_active = 1', [decoded.sub]);
    if (!user) return res.status(401).json({ error: 'User not found.' });
    res.json(signTokens(user));
  } catch {
    res.status(401).json({ error: 'Invalid refresh token.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.patch('/me', requireAuth, async (req, res) => {
  const parsed = z
    .object({
      full_name: z.string().min(2).max(120).optional(),
      preferred_lang: z.string().trim().min(2).max(16).optional(),
      whatsapp_opt_in: z.boolean().optional(),
      is_on_duty: z.boolean().optional(),
      expo_push_token: z.string().max(255).optional(),
    })
    .safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid profile update payload.' });

  const fields = [];
  const params = [];
  for (const [k, v] of Object.entries(parsed.data)) {
    if (v !== undefined) {
      fields.push(`${k} = ?`);
      params.push(v);
    }
  }
  if (!fields.length) return res.json({ user: req.user });
  fields.push('updated_at = ?');
  params.push(db.nowSql(), req.user.id);
  await db.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, params);
  const updated = await db.queryOne(
    `SELECT u.id, u.phone, u.full_name, u.email, u.role, u.ward_id, u.department, u.designation,
            u.employee_code, u.preferred_lang, u.whatsapp_opt_in, u.is_on_duty, w.name_en AS ward_name
     FROM users u LEFT JOIN wards w ON w.id = u.ward_id WHERE u.id = ?`,
    [req.user.id]
  );
  res.json({ user: updated });
});

module.exports = router;
