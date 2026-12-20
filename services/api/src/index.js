const http = require('http');
const config = require('./config');
const db = require('./db');
const { seedIfEmpty } = require('./db/seed');
const cache = require('./cache');
const queue = require('./queue');
const ws = require('./realtime/ws');
const { registerNotificationWorkers } = require('./services/notifications');
const { runSlaSweep } = require('./services/sla');
const tankerRoutes = require('./routes/tankers');
const { createApp } = require('./app');

async function start() {
  await db.initDb();
  await seedIfEmpty();
  await cache.initCache();
  registerNotificationWorkers();
  await queue.initQueue();

  const app = createApp();
  const server = http.createServer(app);
  ws.initWebSocket(server);

  // Background SLA monitor (every SLA_SWEEP_INTERVAL_MS) — skip initial tick so overdue demo ticket can also be tested
  const slaTimer = setInterval(() => {
    runSlaSweep().catch((err) => console.error('[SLA]', err.message));
  }, Math.max(30000, config.SLA_SWEEP_INTERVAL_MS));
  slaTimer.unref();

  // Live tanker GPS telemetry simulation for in-transit demo tankers
  const tankerTimer = setInterval(() => {
    tankerRoutes.stepTankerSimulation().catch((err) => console.error('[TankerSim]', err.message));
  }, Math.max(5000, config.TANKER_SIM_INTERVAL_MS));
  tankerTimer.unref();

  server.listen(config.PORT, '0.0.0.0', () => {
    console.log(`[API] Nagpur Samadhan 360 API listening on http://0.0.0.0:${config.PORT} (region=${config.APP_REGION})`);
  });

  const shutdown = async () => {
    console.log('[API] Shutting down gracefully...');
    clearInterval(slaTimer);
    clearInterval(tankerTimer);
    server.close();
    await queue.closeQueue();
    await cache.closeCache();
    await db.closeDb();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch((err) => {
  console.error('[API] Fatal startup error:', err);
  process.exit(1);
});
