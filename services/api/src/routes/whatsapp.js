const express = require('express');
const config = require('../config');
const db = require('../db');
const fastapi = require('../services/fastapi');
const { createComplaint } = require('../services/complaint-ops');
const { verifyWebhookSignature, sendWhatsAppMessage } = require('../services/whatsapp');
const { normalizePhone } = require('../services/routing');
const { requireAuth, requireRole } = require('../middleware/auth');

const router = express.Router();

// Approximate demonstration hints; production deployments should use approved
// district boundaries and a verified place directory.
const WARD_HINTS = [
  { key: 'civil lines', code: 'NAG', district: 'Nagpur', lat: 21.1517, lng: 79.0812 },
  { key: 'nagpur station', code: 'NAG', district: 'Nagpur', lat: 21.1535, lng: 79.0875 },
  { key: 'nagpur', code: 'NAG', district: 'Nagpur', lat: 21.1458, lng: 79.0882 },
  { key: 'wardha', code: 'WRD', district: 'Wardha', lat: 20.7452, lng: 78.596 },
  { key: 'bhandara', code: 'BHD', district: 'Bhandara', lat: 21.166, lng: 79.641 },
  { key: 'gondia', code: 'GON', district: 'Gondia', lat: 21.1454, lng: 80.2102 },
  { key: 'chandrapur', code: 'CHD', district: 'Chandrapur', lat: 19.9615, lng: 79.2961 },
  { key: 'gadchiroli', code: 'GAD', district: 'Gadchiroli', lat: 20.1656, lng: 80.01 },
];

async function handleInboundText({ fromPhone, senderName, text, lat, lng }) {
  const cleanPhone = normalizePhone(fromPhone);
  const trimmed = String(text || '').trim();
  const upper = trimmed.toUpperCase();
  const isDevanagari = /[\u0900-\u097F]/.test(trimmed);
  let lang = isDevanagari ? (trimmed.includes('आहे') || trimmed.includes('खड्डा') || trimmed.includes('तक्रार') ? 'mr' : 'hi') : 'en';

  await db.execute(
    `INSERT INTO notification_logs (channel, direction, recipient_phone, template_name, language, message_body, status, provider_message_id, created_at)
     VALUES ('WHATSAPP', 'INBOUND', ?, 'INBOUND_CHAT', ?, ?, 'RECEIVED', ?, ?)`,
    [`91${cleanPhone}`, lang, trimmed, `wamid.in.${Date.now()}`, db.nowSql()]
  );

  // Greeting / Help
  if (['HI', 'HELLO', 'NAMASTE', 'MENU', 'HELP', 'START', 'नमस्कार', 'नमस्ते', 'मराठी', 'हिंदी'].includes(upper)) {
    const reply =
      upper === 'मराठी' || trimmed === 'नमस्कार'
        ? `नमस्कार! *नागपूर समाधान ३६०* मध्ये स्वागत आहे.\n\nपुढीलपैकी संदेश पाठवा:\n1️⃣ *REPORT <समस्या व ठिकाण>* — उदा. REPORT नागपूर येथे खड्डा\n2️⃣ *STATUS <तक्रार क्र.>* — उदा. STATUS NAG-2026-00101\n3️⃣ *TANKER* — सक्रिय पाणी टँकर माहिती\n4️⃣ *HELP* — मदत व हेल्पलाइन (0712-2532123)`
        : upper === 'हिंदी' || trimmed === 'नमस्ते'
        ? `नमस्ते! *नागपुर समाधान 360* में आपका स्वागत है।\n\nकृपया निम्न में से कोई संदेश भेजें:\n1️⃣ *REPORT <समस्या व पता>* — उदा. REPORT नागपुर में नाली चोक\n2️⃣ *STATUS <टिकट नंबर>* — उदा. STATUS NAG-2026-00101\n3️⃣ *TANKER* — सक्रिय पानी टैंकर की स्थिति\n4️⃣ *HELP* — सहायता हेल्पलाइन (0712-2532123)`
        : `Namaste! Welcome to *Nagpur Samadhan 360* (Nagpur Division).\n\nReply with:\n1️⃣ *REPORT <issue & location>* — e.g. _REPORT Pothole near Civil Lines, Nagpur_\n2️⃣ *STATUS <ticket>* — e.g. _STATUS NAG-2026-00101_\n3️⃣ *TANKER* — Live active water tankers\n4️⃣ *मराठी* or *हिंदी* — Switch language\n📞 Divisional Commissioner Office: 0712-2532123`;
    return { reply, action: 'MENU' };
  }

  // Status check
  const statusMatch = trimmed.match(/(?:STATUS|TRACK|स्थिती|स्थिति)?\s*(NAG-\d{4}-\d+)/i);
  if (statusMatch) {
    const ticket = statusMatch[1].toUpperCase();
    const c = await db.queryOne(
      `SELECT c.ticket_no, c.title, c.status, c.priority, c.sla_due_at, w.name_en AS ward, uf.full_name AS staff
       FROM complaints c JOIN wards w ON w.id = c.ward_id LEFT JOIN users uf ON uf.id = c.assigned_field_id
       WHERE c.ticket_no = ?`,
      [ticket]
    );
    if (!c) {
      return { reply: `Sorry, ticket *${ticket}* was not found. Please check the number and try again.`, action: 'NOT_FOUND' };
    }
    const due = new Date(c.sla_due_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
    return {
      reply: `📋 *${c.ticket_no}*\n${c.title}\n• District: ${c.ward}\n• Status: *${c.status}*\n• Priority: ${c.priority}\n• Assigned: ${c.staff || 'Pending assignment'}\n• SLA Due: ${due}`,
      action: 'STATUS',
      ticket_no: c.ticket_no,
    };
  }

  // Tanker info
  if (upper.startsWith('TANKER') || trimmed.includes('टँकर') || trimmed.includes('टैंकर')) {
    const active = await db.query(
      `SELECT td.request_code, td.society_or_area, td.eta_minutes, wt.vehicle_no
       FROM tanker_deliveries td JOIN water_tankers wt ON wt.id = td.tanker_id
       WHERE td.status IN ('IN_TRANSIT','DISPATCHED') LIMIT 5`
    );
    if (!active.length) {
      return { reply: 'No water tankers are currently in transit. Book one anytime at the Nagpur Samadhan 360 portal.', action: 'TANKER' };
    }
    const lines = active.map((a) => `🚚 ${a.vehicle_no} → ${a.society_or_area} (ETA ~${a.eta_minutes || 15} min)`).join('\n');
    return { reply: `*Active NAGPUR Water Tankers:*\n${lines}\n\nTrack live GPS on the Water Tankers page.`, action: 'TANKER' };
  }

  // Otherwise create a real civic complaint via FastAPI triage + auto-routing!
  const body = trimmed.replace(/^(REPORT|तक्रार|शिकायत)\s*:?\s*/i, '').trim() || trimmed;
  if (body.length < 5) {
    return { reply: 'Please include both the issue and location, e.g. _REPORT Garbage overflow near Civil Lines, Nagpur_.', action: 'PROMPT' };
  }

  const lower = body.toLowerCase();
  const hint = WARD_HINTS.find((h) => lower.includes(h.key));
  const useLat = lat ? Number(lat) : hint?.lat || 21.1458;
  const useLng = lng ? Number(lng) : hint?.lng || 79.0882;
  const triage = await fastapi.triageComplaint({ text: body, lat: useLat, lng: useLng });

  const created = await createComplaint({
    citizen_name: senderName || 'WhatsApp Citizen',
    citizen_phone: cleanPhone,
    category_code: triage.suggested_category || 'OTHER',
    title: body.slice(0, 120),
    description: `${body} (Reported via WhatsApp Cloud API)`,
    address: hint ? `Near ${hint.key.replace(/\b\w/g, (c) => c.toUpperCase())}, ${hint.district}` : `Location via WhatsApp message, ${hint?.district || 'Nagpur Division'}`,
    lat: useLat,
    lng: useLng,
    channel: 'WHATSAPP',
    priority: triage.suggested_priority,
    language: triage.detected_language || lang,
  });

  const c = created.complaint;
  const reply = `✅ *Complaint Registered!*\n• Ticket: *${c.ticket_no}*\n• Category: ${c.category_name_en || c.category_code}\n• District: ${c.ward_name_en}\n• Assigned To: ${c.assigned_field_name || 'District Coordinator'}\n• SLA Target: ${c.sla_hours} hours\n\nReply *STATUS ${c.ticket_no}* anytime for live updates.`;
  return { reply, action: 'CREATED', complaint: c };
}

// Meta WhatsApp Cloud API Webhook Verification
router.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];
  if (mode === 'subscribe' && token === config.WHATSAPP_VERIFY_TOKEN) {
    return res.status(200).send(challenge);
  }
  return res.status(403).json({ error: 'Webhook verification token mismatch.' });
});

// Meta WhatsApp Cloud API Inbound Webhook Receiver
router.post('/webhook', async (req, res) => {
  const sig = req.headers['x-hub-signature-256'];
  const rawPayload = req.rawBody ? req.rawBody.toString('utf8') : JSON.stringify(req.body);
  if (config.WHATSAPP_APP_SECRET && !verifyWebhookSignature(rawPayload, sig)) {
    return res.status(401).json({ error: 'Invalid webhook signature.' });
  }

  const entries = req.body?.entry || [];
  const replies = [];
  for (const entry of entries) {
    for (const change of entry?.changes || []) {
      const messages = change?.value?.messages || [];
      const contacts = change?.value?.contacts || [];
      const senderName = contacts[0]?.profile?.name || 'WhatsApp Citizen';
      for (const msg of messages) {
        if (msg.type === 'text' && msg.text?.body) {
          const outcome = await handleInboundText({
            fromPhone: msg.from,
            senderName,
            text: msg.text.body,
          });
          await sendWhatsAppMessage({
            phone: msg.from,
            body: outcome.reply,
            templateName: 'BOT_REPLY',
            relatedEntity: outcome.complaint ? 'COMPLAINT' : null,
            relatedId: outcome.complaint?.ticket_no || outcome.ticket_no || null,
          });
          replies.push(outcome);
        }
      }
    }
  }
  res.json({ ok: true, processed: replies.length });
});

// Interactive Simulator endpoint for testing WhatsApp bot inside the web portal
router.post('/simulate', async (req, res) => {
  const { phone = '9120111222', name = 'Priya Kulkarni', text = '', lat, lng } = req.body || {};
  if (!String(text).trim()) return res.status(400).json({ error: 'Message text is required.' });
  const outcome = await handleInboundText({ fromPhone: phone, senderName: name, text, lat, lng });
  await sendWhatsAppMessage({
    phone,
    body: outcome.reply,
    templateName: 'BOT_REPLY',
    relatedEntity: outcome.complaint ? 'COMPLAINT' : null,
    relatedId: outcome.complaint?.ticket_no || outcome.ticket_no || null,
  });
  res.json({ ok: true, ...outcome });
});

router.get('/logs', requireAuth, requireRole('ADMIN', 'COMMISSIONER', 'WARD_OFFICER', 'DEPT_OFFICER'), async (req, res) => {
  const limit = Math.min(200, Number(req.query.limit || 80));
  const channel = req.query.channel;
  const where = channel && channel !== 'ALL' ? 'WHERE channel = ?' : '';
  const params = channel && channel !== 'ALL' ? [channel, limit] : [limit];
  const logs = await db.query(`SELECT * FROM notification_logs ${where} ORDER BY created_at DESC LIMIT ?`, params);
  res.json({ logs });
});

module.exports = router;
