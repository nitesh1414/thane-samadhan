const { Queue, Worker } = require('bullmq');
const config = require('../config');

let bullQueue = null;
let bullWorker = null;
let mode = 'in-process';
const handlers = new Map();
const stats = { enqueued: 0, processed: 0, failed: 0 };

function registerHandler(jobName, fn) {
  handlers.set(jobName, fn);
}

async function initQueue() {
  if (!config.REDIS_URL) {
    mode = 'in-process';
    console.log('[Queue] Running async in-process job dispatcher (BullMQ active when REDIS_URL is set).');
    return mode;
  }
  try {
    const connection = { url: config.REDIS_URL, maxRetriesPerRequest: null };
    bullQueue = new Queue('nagpur360-jobs', { connection });
    bullWorker = new Worker(
      'nagpur360-jobs',
      async (job) => {
        const fn = handlers.get(job.name);
        if (!fn) return;
        await fn(job.data);
        stats.processed += 1;
      },
      { connection, concurrency: 5 }
    );
    bullWorker.on('failed', () => {
      stats.failed += 1;
    });
    mode = 'bullmq-redis';
    console.log('[Queue] BullMQ worker connected to Redis.');
  } catch (err) {
    console.warn(`[Queue] BullMQ init failed (${err.message}) — using in-process async dispatcher.`);
    bullQueue = null;
    bullWorker = null;
    mode = 'in-process';
  }
  return mode;
}

async function enqueue(jobName, data) {
  stats.enqueued += 1;
  if (bullQueue) {
    try {
      await bullQueue.add(jobName, data, { attempts: 3, backoff: { type: 'exponential', delay: 2000 } });
      return;
    } catch {
      // fall through
    }
  }
  const fn = handlers.get(jobName);
  if (!fn) return;
  setImmediate(async () => {
    try {
      await fn(data);
      stats.processed += 1;
    } catch (err) {
      stats.failed += 1;
      console.error(`[Queue] Job ${jobName} failed:`, err.message);
    }
  });
}

function getQueueInfo() {
  return { mode, ...stats };
}

async function closeQueue() {
  if (bullWorker) await bullWorker.close().catch(() => {});
  if (bullQueue) await bullQueue.close().catch(() => {});
}

module.exports = { registerHandler, initQueue, enqueue, getQueueInfo, closeQueue };
