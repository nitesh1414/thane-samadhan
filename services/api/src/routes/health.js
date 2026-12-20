const express = require('express');
const config = require('../config');
const db = require('../db');
const cache = require('../cache');
const queue = require('../queue');
const ws = require('../realtime/ws');
const fastapi = require('../services/fastapi');

const router = express.Router();

router.get('/', async (_req, res) => {
  const intelligence = await fastapi.checkHealth();
  res.json({
    status: 'ok',
    service: 'nagpur-samadhan-360-api',
    version: '1.0.0',
    region: config.APP_REGION,
    environment: config.NODE_ENV,
    demoOtpMode: config.DEMO_OTP_MODE,
    uptimeSeconds: Math.round(process.uptime()),
    database: db.getDriverInfo(),
    cache: cache.getCacheInfo(),
    queue: queue.getQueueInfo(),
    realtime: ws.getWsInfo(),
    whatsapp: {
      configured: Boolean(config.WHATSAPP_PHONE_NUMBER_ID && config.WHATSAPP_ACCESS_TOKEN),
      mode: config.WHATSAPP_PHONE_NUMBER_ID && config.WHATSAPP_ACCESS_TOKEN ? 'live-meta-cloud-api' : 'simulator-sandbox',
    },
    intelligence,
    timestamp: new Date().toISOString(),
  });
});

module.exports = router;
