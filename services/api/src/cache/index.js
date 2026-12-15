const Redis = require('ioredis');
const config = require('../config');

let redisClient = null;
let mode = 'memory-fallback';
const memStore = new Map(); // key -> { value, expiresAt }

function pruneKey(key) {
  const entry = memStore.get(key);
  if (entry && entry.expiresAt && Date.now() > entry.expiresAt) {
    memStore.delete(key);
    return null;
  }
  return entry || null;
}

async function initCache() {
  if (!config.REDIS_URL) {
    console.log('[Cache] REDIS_URL unset — using in-memory TTL cache fallback (Redis/ioredis active when configured).');
    return mode;
  }
  try {
    const client = new Redis(config.REDIS_URL, {
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      lazyConnect: true,
    });
    client.on('error', () => {});
    await client.connect();
    await client.ping();
    redisClient = client;
    mode = 'redis';
    console.log(`[Cache] Connected to Redis (${config.REDIS_URL})`);
  } catch (err) {
    console.warn(`[Cache] Redis unavailable (${err.message}) — falling back to in-memory TTL cache.`);
    redisClient = null;
    mode = 'memory-fallback';
  }
  return mode;
}

async function get(key) {
  if (redisClient) {
    try {
      return await redisClient.get(key);
    } catch {
      return null;
    }
  }
  const entry = pruneKey(key);
  return entry ? entry.value : null;
}

async function set(key, value, ttlSeconds = 60) {
  const str = typeof value === 'string' ? value : JSON.stringify(value);
  if (redisClient) {
    try {
      if (ttlSeconds > 0) await redisClient.set(key, str, 'EX', ttlSeconds);
      else await redisClient.set(key, str);
      return;
    } catch {
      // fall through
    }
  }
  memStore.set(key, { value: str, expiresAt: ttlSeconds > 0 ? Date.now() + ttlSeconds * 1000 : 0 });
}

async function del(key) {
  if (redisClient) {
    try {
      await redisClient.del(key);
      return;
    } catch {
      // fall through
    }
  }
  memStore.delete(key);
}

async function delPrefix(prefix) {
  if (redisClient) {
    try {
      const keys = await redisClient.keys(`${prefix}*`);
      if (keys.length) await redisClient.del(...keys);
      return;
    } catch {
      // fall through
    }
  }
  for (const k of memStore.keys()) {
    if (k.startsWith(prefix)) memStore.delete(k);
  }
}

function getCacheInfo() {
  return {
    driver: mode === 'redis' ? 'ioredis' : 'memory-ttl',
    mode,
    productionDriver: 'Redis 7 (ioredis + BullMQ)',
    keys: memStore.size,
  };
}

async function closeCache() {
  if (redisClient) {
    await redisClient.quit().catch(() => {});
    redisClient = null;
  }
}

module.exports = { initCache, get, set, del, delPrefix, getCacheInfo, closeCache };
