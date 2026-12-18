const crypto = require('crypto');
const config = require('../config');
const db = require('../db');
const queue = require('../queue');
const { sendWhatsAppMessage } = require('./whatsapp');

async function sendExpoPush({ userId, phone, title, body, data = {}, relatedEntity, relatedId }) {
  let token = null;
  if (userId) {
    const u = await db.queryOne('SELECT expo_push_token, phone FROM users WHERE id = ?', [userId]);
    token = u?.expo_push_token || null;
    if (!phone && u?.phone) phone = u.phone;
  }

  let status = 'SIMULATED';
  let providerId = `expo.sim.${crypto.randomBytes(6).toString('hex')}`;
  let errorText = null;

  if (token && token.startsWith('ExponentPushToken[')) {
    try {
      const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
      if (config.EXPO_PUSH_ACCESS_TOKEN) {
        headers.Authorization = `Bearer ${config.EXPO_PUSH_ACCESS_TOKEN}`;
      }
      const resp = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers,
        body: JSON.stringify({ to: token, sound: 'default', title, body, data }),
      });
      const json = await resp.json();
      if (resp.ok) {
        status = 'SENT';
        providerId = json?.data?.id || providerId;
      } else {
        status = 'FAILED';
        errorText = JSON.stringify(json).slice(0, 200);
      }
    } catch (err) {
      status = 'FAILED';
      errorText = err.message;
    }
  }

  await db.execute(
    `INSERT INTO notification_logs
     (channel, direction, recipient_phone, template_name, language, message_body, status, provider_message_id, related_entity, related_id, error_text, created_at)
     VALUES ('PUSH', 'OUTBOUND', ?, ?, 'en', ?, ?, ?, ?, ?, ?, ?)`,
    [
      phone || `user:${userId || 0}`,
      title,
      `${title}: ${body}`,
      status,
      providerId,
      relatedEntity || null,
      relatedId ? String(relatedId) : null,
      errorText,
      db.nowSql(),
    ]
  );
}

function registerNotificationWorkers() {
  queue.registerHandler('whatsapp.send', async (payload) => {
    await sendWhatsAppMessage(payload);
  });
  queue.registerHandler('push.send', async (payload) => {
    await sendExpoPush(payload);
  });
}

function queueWhatsApp(payload) {
  return queue.enqueue('whatsapp.send', payload);
}

function queuePush(payload) {
  return queue.enqueue('push.send', payload);
}

module.exports = { registerNotificationWorkers, queueWhatsApp, queuePush, sendExpoPush };
