const db = require('../db');

function haversineMeters(lat1, lng1, lat2, lng2) {
  const R = 6371000;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(Number(lat2) - Number(lat1));
  const dLng = toRad(Number(lng2) - Number(lng1));
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(Number(lat1))) * Math.cos(toRad(Number(lat2))) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

function pointInPolygon(lat, lng, ring) {
  let inside = false;
  if (!Array.isArray(ring) || ring.length < 3) return false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

async function resolveWardLocal(lat, lng) {
  const wards = await db.query(
    'SELECT id, code, name_en, name_mr, name_hi, center_lat, center_lng, geojson_polygon FROM wards'
  );
  if (!wards.length) return null;
  for (const w of wards) {
    try {
      const poly = JSON.parse(w.geojson_polygon);
      const ring = poly?.coordinates?.[0];
      if (pointInPolygon(Number(lat), Number(lng), ring)) {
        return {
          ward_id: w.id,
          code: w.code,
          name_en: w.name_en,
          name_mr: w.name_mr,
          name_hi: w.name_hi,
          match_type: 'polygon',
        };
      }
    } catch {
      // skip
    }
  }
  let nearest = wards[0];
  let best = Infinity;
  for (const w of wards) {
    const d = haversineMeters(lat, lng, w.center_lat, w.center_lng);
    if (d < best) {
      best = d;
      nearest = w;
    }
  }
  return {
    ward_id: nearest.id,
    code: nearest.code,
    name_en: nearest.name_en,
    name_mr: nearest.name_mr,
    name_hi: nearest.name_hi,
    match_type: 'nearest_centroid',
  };
}

module.exports = { haversineMeters, pointInPolygon, resolveWardLocal };
