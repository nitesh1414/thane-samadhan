const jwt = require('jsonwebtoken');
const config = require('../config');
const db = require('../db');

function signTokens(user) {
  const payload = {
    sub: user.id,
    role: user.role,
    phone: user.phone,
    ward_id: user.ward_id || null,
    full_name: user.full_name,
  };
  const accessToken = jwt.sign(payload, config.JWT_SECRET, { expiresIn: config.JWT_EXPIRES_IN });
  const refreshToken = jwt.sign({ sub: user.id, type: 'refresh' }, config.JWT_REFRESH_SECRET, {
    expiresIn: config.JWT_REFRESH_EXPIRES_IN,
  });
  return { accessToken, refreshToken };
}

function extractToken(req) {
  const header = req.headers.authorization || '';
  if (header.startsWith('Bearer ')) return header.slice(7).trim();
  return null;
}

async function resolveUser(token) {
  if (!token) return null;
  try {
    const decoded = jwt.verify(token, config.JWT_SECRET);
    const user = await db.queryOne(
      `SELECT u.id, u.phone, u.full_name, u.email, u.role, u.ward_id, u.department, u.designation,
              u.employee_code, u.preferred_lang, u.whatsapp_opt_in, u.is_active, u.is_on_duty,
              u.last_lat, u.last_lng, u.last_seen_at, w.name_en AS ward_name
       FROM users u LEFT JOIN wards w ON w.id = u.ward_id
       WHERE u.id = ? AND u.is_active = 1`,
      [decoded.sub]
    );
    return user || null;
  } catch {
    return null;
  }
}

async function optionalAuth(req, _res, next) {
  const token = extractToken(req);
  if (token) {
    req.user = await resolveUser(token);
  }
  next();
}

async function requireAuth(req, res, next) {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ error: 'Authentication required. Please sign in with OTP.' });
  const user = await resolveUser(token);
  if (!user) return res.status(401).json({ error: 'Invalid or expired session token.' });
  req.user = user;
  next();
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required.' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Forbidden: requires role ${roles.join(' or ')}.` });
    }
    next();
  };
}

async function writeAudit(req, action, entityType, entityId, details = null) {
  try {
    await db.execute(
      `INSERT INTO audit_logs (actor_id, actor_role, action, entity_type, entity_id, ip_address, details_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.user?.id || null,
        req.user?.role || 'ANONYMOUS',
        action,
        entityType,
        entityId ? String(entityId) : null,
        req.ip || req.headers['x-forwarded-for'] || null,
        details ? JSON.stringify(details) : null,
        db.nowSql(),
      ]
    );
  } catch (err) {
    console.error('[Audit] Failed to write audit log:', err.message);
  }
}

module.exports = { signTokens, optionalAuth, requireAuth, requireRole, writeAudit };
