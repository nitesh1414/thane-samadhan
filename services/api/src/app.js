const express = require('express');
// Ensure rejected promises in Express 4 async handlers forward cleanly to error middleware
const Layer = require('express/lib/router/layer');
const origHandle = Layer.prototype.handle_request;
Layer.prototype.handle_request = function handle(req, res, next) {
  try {
    const ret = origHandle.call(this, req, res, next);
    if (ret && typeof ret.catch === 'function') ret.catch(next);
    return ret;
  } catch (err) {
    return next(err);
  }
};
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config');

const healthRoutes = require('./routes/health');
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const complaintRoutes = require('./routes/complaints');
const syncRoutes = require('./routes/sync');
const qrRoutes = require('./routes/qr');
const tankerRoutes = require('./routes/tankers');
const setuRoutes = require('./routes/setu');
const schemeRoutes = require('./routes/schemes');
const whatsappRoutes = require('./routes/whatsapp');
const analyticsRoutes = require('./routes/analytics');
const adminRoutes = require('./routes/admin');

function createApp() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false, // SPA served via Vite / Nginx with its own headers
      frameguard: false, // allow preview iframe embedding
    })
  );

  app.use(
    cors({
      origin: config.CORS_ORIGIN === '*' ? true : config.CORS_ORIGIN.split(',').map((s) => s.trim().replace(/\/+$/, '')),
      credentials: true,
    })
  );

  app.use(compression());
  if (config.NODE_ENV !== 'test') {
    app.use(morgan('tiny'));
  }

  app.use(
    express.json({
      limit: '5mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(express.urlencoded({ extended: true, limit: '5mb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 600,
    standardHeaders: true,
    legacyHeaders: false,
  });
  app.use('/api', apiLimiter);

  // Serve uploaded civic evidence photos
  app.use('/uploads', express.static(config.UPLOAD_DIR, { maxAge: '1d' }));

  // Mount v1 API routes
  app.use('/api/v1/health', healthRoutes);
  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/public', publicRoutes);
  app.use('/api/v1/complaints', complaintRoutes);
  app.use('/api/v1/sync', syncRoutes);
  app.use('/api/v1/qr', qrRoutes);
  app.use('/api/v1/tankers', tankerRoutes);
  app.use('/api/v1/setu', setuRoutes);
  app.use('/api/v1/schemes', schemeRoutes);
  app.use('/api/v1/whatsapp', whatsappRoutes);
  app.use('/api/v1/analytics', analyticsRoutes);
  app.use('/api/v1/admin', adminRoutes);

  app.get('/', (_req, res) => {
    res.json({
      service: 'Nagpur Samadhan 360 — Central API Gateway',
      docs: '/api/v1/health',
      region: config.APP_REGION,
    });
  });

  app.use((req, res) => {
    res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found.` });
  });

  app.use((err, _req, res, _next) => {
    console.error('[API Error]', err.message);
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(413).json({ error: `Uploaded image exceeds ${config.MAX_UPLOAD_MB} MB limit.` });
    }
    res.status(err.status || 500).json({ error: err.message || 'Internal server error.' });
  });

  return app;
}

module.exports = { createApp };
