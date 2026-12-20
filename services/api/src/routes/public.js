const express = require('express');
const db = require('../db');
const cache = require('../cache');
const fastapi = require('../services/fastapi');

const router = express.Router();

router.get('/wards', async (_req, res) => {
  const cached = await cache.get('public:wards');
  if (cached) return res.json(JSON.parse(cached));

  const rows = await db.query('SELECT * FROM wards ORDER BY zone_number ASC');
  const wards = rows.map((w) => ({
    ...w,
    geojson: JSON.parse(w.geojson_polygon),
  }));
  const payload = { wards };
  await cache.set('public:wards', payload, 300);
  res.json(payload);
});

router.get('/wards/resolve', async (req, res) => {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return res.status(400).json({ error: 'Valid lat and lng query parameters are required.' });
  }
  const ward = await fastapi.resolveWard(lat, lng);
  res.json({ ward });
});

router.get('/categories', async (_req, res) => {
  const rows = await db.query('SELECT * FROM categories WHERE is_active = 1 ORDER BY id ASC');
  res.json({ categories: rows });
});

router.get('/stats', async (_req, res) => {
  const cached = await cache.get('public:stats');
  if (cached) return res.json(JSON.parse(cached));

  const tot = await db.queryOne('SELECT COUNT(*) AS cnt FROM complaints');
  const resolved = await db.queryOne("SELECT COUNT(*) AS cnt FROM complaints WHERE status IN ('RESOLVED','CLOSED')");
  const breached = await db.queryOne(
    "SELECT COUNT(*) AS cnt FROM complaints WHERE status IN ('SUBMITTED','ASSIGNED','VERIFIED','IN_PROGRESS','REOPENED') AND (sla_breached = 1 OR sla_due_at < ?)",
    [db.nowSql()]
  );
  const tankers = await db.queryOne(
    "SELECT COUNT(*) AS cnt FROM water_tankers WHERE status IN ('FILLING','DISPATCHED','IN_TRANSIT')"
  );
  const today = new Date().toISOString().slice(0, 10);
  const setu = await db.queryOne(
    "SELECT COUNT(*) AS cnt FROM setu_appointments WHERE appointment_date >= ? AND status IN ('BOOKED','CHECKED_IN')",
    [today]
  );
  const resRows = await db.query(
    "SELECT created_at, resolved_at FROM complaints WHERE resolved_at IS NOT NULL"
  );
  let avgHours = 0;
  if (resRows.length) {
    const sum = resRows.reduce((acc, r) => {
      return acc + Math.max(0.5, (new Date(r.resolved_at) - new Date(r.created_at)) / 3600000);
    }, 0);
    avgHours = Number((sum / resRows.length).toFixed(1));
  }

  const total = Number(tot?.cnt || 0);
  const breachedCnt = Number(breached?.cnt || 0);
  const wardCount = await db.queryOne('SELECT COUNT(*) AS cnt FROM wards');
  const payload = {
    total_complaints: total,
    resolved_complaints: Number(resolved?.cnt || 0),
    open_complaints: total - Number(resolved?.cnt || 0),
    sla_compliance_pct: total ? Number((((total - breachedCnt) / total) * 100).toFixed(1)) : 100,
    avg_resolution_hours: avgHours,
    active_tankers: Number(tankers?.cnt || 0),
    upcoming_setu: Number(setu?.cnt || 0),
    wards_covered: Number(wardCount?.cnt || 0),
  };
  await cache.set('public:stats', payload, 20);
  res.json(payload);
});

router.get('/landmarks', async (_req, res) => {
  try {
    const data = await fastapi.callFastApi('/api/gis/landmarks');
    res.json(data);
  } catch {
    res.json({ landmarks: [] });
  }
});

router.get('/languages', async (_req, res) => {
  const cached = await cache.get('public:languages');
  if (cached) return res.json(JSON.parse(cached));

  const rows = await db.query(
    'SELECT code, name, native_name, is_default, sort_order, created_at FROM translator_languages ORDER BY is_default DESC, sort_order ASC, name ASC'
  );
  const defaultRow = rows.find((r) => Boolean(r.is_default)) || rows[0];
  const payload = { languages: rows, default_language: defaultRow?.code || 'en' };
  await cache.set('public:languages', payload, 60);
  res.json(payload);
});

module.exports = router;
