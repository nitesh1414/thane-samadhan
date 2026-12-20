const path = require('path');
const dotenv = require('dotenv');

const ROOT_DIR = path.resolve(__dirname, '../../..');
dotenv.config({ path: path.join(ROOT_DIR, '.env') });

function resolvePath(p, fallback) {
  const raw = p || fallback;
  return path.isAbsolute(raw) ? raw : path.resolve(ROOT_DIR, raw);
}

module.exports = {
  ROOT_DIR,
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_REGION: process.env.APP_REGION || 'ap-south-1',
  // Blank produces same-origin relative tracking links. Set an absolute public
  // origin when generating links for external WhatsApp delivery.
  APP_PUBLIC_URL: process.env.APP_PUBLIC_URL || '',
  PORT: Number(process.env.API_PORT || process.env.PORT || 4000),
  INTELLIGENCE_URL: process.env.INTELLIGENCE_URL || 'http://127.0.0.1:8001',
  CORS_ORIGIN: process.env.CORS_ORIGIN || '*',

  JWT_SECRET: process.env.JWT_SECRET || 'nagpur360-dev-jwt-secret-replace-in-production-9f8e7d6c',
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET || 'nagpur360-dev-refresh-secret-replace-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '12h',
  JWT_REFRESH_EXPIRES_IN: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  OTP_TTL_SECONDS: Number(process.env.OTP_TTL_SECONDS || 300),
  OTP_MAX_ATTEMPTS: Number(process.env.OTP_MAX_ATTEMPTS || 5),
  DEMO_OTP_MODE: (process.env.DEMO_OTP_MODE || 'true').toLowerCase() === 'true',

  DB_CLIENT: (process.env.DB_CLIENT || 'auto').toLowerCase(),
  MYSQL_HOST: process.env.MYSQL_HOST || '',
  MYSQL_PORT: Number(process.env.MYSQL_PORT || 3306),
  MYSQL_DATABASE: process.env.MYSQL_DATABASE || 'nagpur_samadhan',
  MYSQL_USER: process.env.MYSQL_USER || 'nagpur360_user',
  MYSQL_PASSWORD: process.env.MYSQL_PASSWORD ?? '',
  MYSQL_POOL_SIZE: Number(process.env.MYSQL_POOL_SIZE || 15),
  MYSQL_SSL: (process.env.MYSQL_SSL || 'false').toLowerCase() === 'true',
  SQLITE_PATH: resolvePath(process.env.SQLITE_PATH, './data/nagpur_samadhan.db'),

  REDIS_URL: process.env.REDIS_URL || '',

  UPLOAD_DIR: resolvePath(process.env.UPLOAD_DIR, './data/uploads'),
  MAX_UPLOAD_MB: Number(process.env.MAX_UPLOAD_MB || 10),

  WHATSAPP_API_VERSION: process.env.WHATSAPP_API_VERSION || 'v21.0',
  WHATSAPP_PHONE_NUMBER_ID: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
  WHATSAPP_ACCESS_TOKEN: process.env.WHATSAPP_ACCESS_TOKEN || '',
  WHATSAPP_VERIFY_TOKEN: process.env.WHATSAPP_VERIFY_TOKEN || 'nagpur-samadhan-360-webhook-verify',
  WHATSAPP_APP_SECRET: process.env.WHATSAPP_APP_SECRET || '',
  WHATSAPP_BUSINESS_NUMBER: process.env.WHATSAPP_BUSINESS_NUMBER || '',

  EXPO_PUSH_ACCESS_TOKEN: process.env.EXPO_PUSH_ACCESS_TOKEN || '',

  SLA_SWEEP_INTERVAL_MS: Number(process.env.SLA_SWEEP_INTERVAL_MS || 60000),
  TANKER_SIM_INTERVAL_MS: Number(process.env.TANKER_SIM_INTERVAL_MS || 12000),
};
