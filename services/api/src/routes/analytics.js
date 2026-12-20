const express = require('express');
const cache = require('../cache');
const fastapi = require('../services/fastapi');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();
const ADMIN_ROLES = ['ADMIN', 'COMMISSIONER', 'WARD_OFFICER', 'DEPT_OFFICER'];

router.post('/triage', async (req, res) => {
  const { text = '', category_code = '', lat, lng } = req.body || {};
  const result = await fastapi.triageComplaint({ text, category_code, lat, lng });
  res.json(result);
});

router.get('/overview', requireAuth, requireRole(...ADMIN_ROLES), async (req, res) => {
  if (req.query.fresh !== 'true') {
    const cached = await cache.get('analytics:overview');
    if (cached) return res.json(JSON.parse(cached));
  }
  try {
    const data = await fastapi.callFastApi('/api/analytics/overview', {}, 4000);
    await cache.set('analytics:overview', data, 15);
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'FastAPI analytics service is temporarily unavailable.', detail: err.message });
  }
});

router.get('/officers', requireAuth, requireRole(...ADMIN_ROLES), async (_req, res) => {
  try {
    const data = await fastapi.callFastApi('/api/analytics/officers', {}, 4000);
    res.json(data);
  } catch (err) {
    res.status(503).json({ error: 'FastAPI analytics service is temporarily unavailable.', detail: err.message });
  }
});

router.get('/officers.csv', requireAuth, requireRole(...ADMIN_ROLES), async (_req, res) => {
  try {
    const csv = await fastapi.callFastApi('/api/analytics/officers.csv', {}, 4000);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="nagpur-officer-performance.csv"');
    res.send(csv);
  } catch (err) {
    res.status(503).json({ error: 'Unable to export CSV right now.' });
  }
});

router.get('/hotspots', async (req, res) => {
  const radius = Number(req.query.radius_m || 550);
  try {
    const data = await fastapi.callFastApi(`/api/gis/hotspots?radius_m=${radius}&min_points=2`, {}, 3500);
    res.json(data);
  } catch {
    res.json({ hotspots: [] });
  }
});

module.exports = router;
