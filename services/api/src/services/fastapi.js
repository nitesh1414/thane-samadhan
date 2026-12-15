const config = require('../config');
const { resolveWardLocal } = require('./geo');

async function callFastApi(pathname, options = {}, timeoutMs = 2500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${config.INTELLIGENCE_URL}${pathname}`, {
      ...options,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    });
    if (!res.ok) throw new Error(`FastAPI ${res.status}`);
    const ct = res.headers.get('content-type') || '';
    return ct.includes('application/json') ? await res.json() : await res.text();
  } finally {
    clearTimeout(timer);
  }
}

async function resolveWard(lat, lng) {
  try {
    return await callFastApi(`/api/gis/resolve-ward?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`);
  } catch {
    return await resolveWardLocal(lat, lng);
  }
}

async function triageComplaint({ text, category_code = '', lat, lng }) {
  try {
    return await callFastApi('/api/triage', {
      method: 'POST',
      body: JSON.stringify({ text, category_code, lat, lng }),
    });
  } catch {
    const lower = (text || '').toLowerCase();
    const cat =
      lower.includes('pothole') || lower.includes('खड्डा') || lower.includes('गड्ढा')
        ? 'POTHOLE'
        : lower.includes('waterlog') || lower.includes('flood')
        ? 'WATERLOGGING'
        : lower.includes('garbage') || lower.includes('कचरा') || lower.includes('कूड़ा')
        ? 'SANITATION'
        : lower.includes('light') || lower.includes('पथदिवा')
        ? 'STREETLIGHT'
        : lower.includes('water') || lower.includes('पाणी') || lower.includes('पानी')
        ? 'WATER_SUPPLY'
        : lower.includes('drain') || lower.includes('manhole') || lower.includes('गटार')
        ? 'DRAINAGE'
        : lower.includes('traffic') || lower.includes('signal')
        ? 'TRAFFIC'
        : category_code || 'OTHER';
    const priority =
      lower.includes('urgent') || lower.includes('accident') || lower.includes('emergency') || lower.includes('open manhole')
        ? 'CRITICAL'
        : lower.includes('severe') || lower.includes('major') || lower.includes('no water')
        ? 'HIGH'
        : 'MEDIUM';
    return {
      suggested_category: cat,
      confidence: 0.68,
      suggested_priority: priority,
      detected_language: /[\u0900-\u097F]/.test(text || '') ? 'mr' : 'en',
      matched_keywords: [],
      nearby_duplicates: [],
      summary: `${cat} · ${priority} (local triage fallback)`,
    };
  }
}

async function scoreSentiment(rating, comment = '') {
  try {
    return await callFastApi('/api/sentiment', {
      method: 'POST',
      body: JSON.stringify({ rating, comment }),
    });
  } catch {
    const sentiment = rating >= 4 ? 'POSITIVE' : rating <= 2 ? 'NEGATIVE' : 'NEUTRAL';
    return { sentiment, score: (rating - 3) * 0.4 };
  }
}

async function checkHealth() {
  try {
    return await callFastApi('/health', {}, 1500);
  } catch (err) {
    return { status: 'degraded', error: err.message };
  }
}

module.exports = { callFastApi, resolveWard, triageComplaint, scoreSentiment, checkHealth };
