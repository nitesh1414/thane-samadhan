const crypto = require('crypto');
const config = require('../config');
const db = require('../db');

const TEMPLATES = {
  COMPLAINT_CREATED: {
    en: (d) =>
      `Nagpur Samadhan 360: Thank you ${d.name}. Your complaint ${d.ticketNo} (${d.category}) in ${d.ward} district is registered. SLA deadline: ${d.slaHours} hrs. Track: ${d.trackUrl}`,
    mr: (d) =>
      `नागपूर समाधान ३६०: धन्यवाद ${d.name}. तुमची तक्रार ${d.ticketNo} (${d.category}) जिल्हा ${d.ward} मध्ये नोंदवली आहे. SLA मुदत: ${d.slaHours} तास. ट्रॅक करा: ${d.trackUrl}`,
    hi: (d) =>
      `नागपुर समाधान 360: धन्यवाद ${d.name}। आपकी शिकायत ${d.ticketNo} (${d.category}) जिला ${d.ward} में दर्ज हुई है। SLA समय: ${d.slaHours} घंटे। ट्रैक करें: ${d.trackUrl}`,
  },
  COMPLAINT_ASSIGNED: {
    en: (d) =>
      `Nagpur Samadhan 360: Complaint ${d.ticketNo} has been assigned to ${d.staffName} (${d.ward} district) for on-site verification.`,
    mr: (d) =>
      `नागपूर समाधान ३६०: तक्रार ${d.ticketNo} स्थळ पडताळणीसाठी ${d.staffName} (${d.ward} जिल्हा) यांना नेमली आहे.`,
    hi: (d) =>
      `नागपुर समाधान 360: शिकायत ${d.ticketNo} स्थल सत्यापन हेतु ${d.staffName} (${d.ward} जिला) को सौंपी गई है।`,
  },
  COMPLAINT_RESOLVED: {
    en: (d) =>
      `Nagpur Samadhan 360: Good news! Complaint ${d.ticketNo} is marked RESOLVED. Please inspect & share your feedback: ${d.trackUrl}`,
    mr: (d) =>
      `नागपूर समाधान ३६०: शुभ वार्ता! तक्रार ${d.ticketNo} चे निवारण पूर्ण झाले आहे. कृपया फोटो पाहून अभिप्राय नोंदवा: ${d.trackUrl}`,
    hi: (d) =>
      `नागपुर समाधान 360: शुभ समाचार! शिकायत ${d.ticketNo} हल हो गई है। कृपया जांचें और फ़ीडबैक दें: ${d.trackUrl}`,
  },
  SLA_ESCALATED: {
    en: (d) =>
      `[SLA ALERT L${d.level}] Ticket ${d.ticketNo} (${d.ward}) exceeded SLA. Escalated to ${d.toName}. Immediate action requested.`,
    mr: (d) =>
      `[SLA अलर्ट L${d.level}] तक्रार ${d.ticketNo} (${d.ward}) ची SLA मुदत संपली आहे. ${d.toName} यांच्याकडे एस्कलेट केले आहे.`,
    hi: (d) =>
      `[SLA अलर्ट L${d.level}] टिकट ${d.ticketNo} (${d.ward}) की SLA अवधि समाप्त हुई। ${d.toName} को एस्कलेट किया गया है।`,
  },
  TANKER_DISPATCHED: {
    en: (d) =>
      `NAGPUR Water Tanker ${d.vehicleNo} (${d.liters}L) dispatched for ${d.area} (${d.requestCode}). ETA: ~${d.eta} min. Delivery OTP: ${d.otp}.`,
    mr: (d) =>
      `नागपूर पाणी टँकर ${d.vehicleNo} (${d.liters}L) ${d.area} साठी रवाना झाला आहे (${d.requestCode}). अंदाजे वेळ: ${d.eta} मिनिटे. वितरण OTP: ${d.otp}.`,
    hi: (d) =>
      `NAGPUR पानी टैंकर ${d.vehicleNo} (${d.liters}L) ${d.area} के लिए रवाना (${d.requestCode})। अनुमानित समय: ${d.eta} मिनट। डिलीवरी OTP: ${d.otp}।`,
  },
  TANKER_VERIFIED: {
    en: (d) =>
      `NAGPUR Water Delivery Verified: Request ${d.requestCode} (${d.liters}L) delivered & verified via QR/OTP at ${d.area}. Thank you!`,
    mr: (d) =>
      `नागपूर पाणी वितरण प्रमाणित: विनंती ${d.requestCode} (${d.liters}L) ${d.area} येथे QR/OTP द्वारे प्रमाणित झाली. धन्यवाद!`,
    hi: (d) =>
      `NAGPUR पानी डिलीवरी सत्यापित: अनुरोध ${d.requestCode} (${d.liters}L) ${d.area} पर QR/OTP से सत्यापित हुई। धन्यवाद!`,
  },
  SETU_BOOKED: {
    en: (d) =>
      `Setu Suvidha Confirmed! Token ${d.tokenNo} for ${d.service} at ${d.center} on ${d.date} (${d.slot}). Carry original documents & QR pass.`,
    mr: (d) =>
      `सेतू अपॉइंटमेंट निश्चित! टोकन ${d.tokenNo} - ${d.service}, ${d.center}, दिनांक ${d.date} (${d.slot}). मूळ कागदपत्रे व QR पास सोबत ठेवा.`,
    hi: (d) =>
      `सेतु अपॉइंटमेंट कन्फर्म! टोकन ${d.tokenNo} - ${d.service}, ${d.center}, दिनांक ${d.date} (${d.slot})। मूल दस्तावेज़ और QR पास साथ लाएं।`,
  },
};

function renderTemplate(templateName, lang, data) {
  const t = TEMPLATES[templateName];
  if (!t) return data?.text || '';
  const fn = t[lang] || t.en;
  return fn(data || {});
}

function verifyWebhookSignature(rawBody, signatureHeader) {
  if (!config.WHATSAPP_APP_SECRET) return true; // skip verification when secret not configured in dev
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;
  const expected =
    'sha256=' + crypto.createHmac('sha256', config.WHATSAPP_APP_SECRET).update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signatureHeader));
  } catch {
    return false;
  }
}

async function sendWhatsAppMessage({ phone, templateName, lang = 'en', data = {}, body, relatedEntity, relatedId }) {
  const digits = String(phone || '').replace(/\D/g, '');
  const to = digits.length === 10 ? `91${digits}` : digits;
  const messageBody = body || renderTemplate(templateName, lang, data);

  let status = 'SIMULATED';
  let providerId = `wamid.sim.${crypto.randomBytes(8).toString('hex')}`;
  let errorText = null;

  if (config.WHATSAPP_PHONE_NUMBER_ID && config.WHATSAPP_ACCESS_TOKEN) {
    try {
      const url = `https://graph.facebook.com/${config.WHATSAPP_API_VERSION}/${config.WHATSAPP_PHONE_NUMBER_ID}/messages`;
      const resp = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${config.WHATSAPP_ACCESS_TOKEN}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { preview_url: true, body: messageBody },
        }),
      });
      const json = await resp.json();
      if (resp.ok) {
        status = 'SENT';
        providerId = json?.messages?.[0]?.id || providerId;
      } else {
        status = 'FAILED';
        errorText = json?.error?.message || `HTTP ${resp.status}`;
      }
    } catch (err) {
      status = 'FAILED';
      errorText = err.message;
    }
  }

  await db.execute(
    `INSERT INTO notification_logs
     (channel, direction, recipient_phone, template_name, language, message_body, status, provider_message_id, related_entity, related_id, error_text, created_at)
     VALUES ('WHATSAPP', 'OUTBOUND', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      to,
      templateName || 'FREEFORM',
      String(lang || 'en').slice(0, 16),
      messageBody,
      status,
      providerId,
      relatedEntity || null,
      relatedId ? String(relatedId) : null,
      errorText,
      db.nowSql(),
    ]
  );

  return { status, providerId, messageBody };
}

module.exports = { renderTemplate, verifyWebhookSignature, sendWhatsAppMessage };
