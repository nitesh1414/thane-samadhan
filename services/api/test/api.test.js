process.env.NODE_ENV = 'test';
process.env.DB_CLIENT = 'sqlite';
process.env.SQLITE_PATH = `/tmp/nagpur360-test-${Date.now()}.db`;
process.env.DEMO_OTP_MODE = 'true';

const fs = require('node:fs');
const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { createApp } = require('../src/app');
const { initDb, closeDb } = require('../src/db');
const { seedIfEmpty } = require('../src/db/seed');

let server;
let baseUrl;
let citizenToken;
let fieldToken;
let officerToken;
let adminToken;
let createdComplaint;
let firstServiceCode;

async function req(path, opts = {}) {
  const res = await fetch(`${baseUrl}${path}`, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch {}
  return { status: res.status, json, text };
}

async function login(phone) {
  const r1 = await req('/api/v1/auth/otp/request', { method: 'POST', body: JSON.stringify({ phone }) });
  assert.equal(r1.status, 200, `OTP request failed for ${phone}: ${r1.text}`);
  assert.ok(r1.json.devOtp, 'Expected devOtp in sandbox mode');
  const r2 = await req('/api/v1/auth/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, otp: r1.json.devOtp, preferred_lang: 'en' }),
  });
  assert.equal(r2.status, 200, `OTP verify failed for ${phone}: ${r2.text}`);
  assert.ok(r2.json.accessToken);
  return r2.json;
}

test.before(async () => {
  await initDb();
  await seedIfEmpty();
  const app = createApp();
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;
});

test.after(async () => {
  if (server) await new Promise((resolve) => server.close(resolve));
  await closeDb();
  for (const suffix of ['', '-wal', '-shm']) {
    try { fs.unlinkSync(`${process.env.SQLITE_PATH}${suffix}`); } catch {}
  }
});

test('1. Health & public endpoints return seeded Nagpur district data', async () => {
  const h = await req('/api/v1/health');
  assert.equal(h.status, 200);
  assert.equal(h.json.status, 'ok');

  const wards = await req('/api/v1/public/wards');
  assert.equal(wards.status, 200);
  assert.equal(wards.json.wards.length, 6);
  assert.ok(wards.json.wards.every((ward) => ward.population === null));

  const cats = await req('/api/v1/public/categories');
  assert.equal(cats.status, 200);
  assert.equal(cats.json.categories.length, 9);

  const stats = await req('/api/v1/public/stats');
  assert.equal(stats.status, 200);
  assert.equal(stats.json.total_complaints, 12);
  assert.equal(stats.json.wards_covered, 6);

  const svcs = await req('/api/v1/setu/services');
  assert.equal(svcs.status, 200);
  assert.ok(svcs.json.services.length >= 8);
  firstServiceCode = svcs.json.services[0].code;
});

test('2. OTP authentication, JWT verification & RBAC isolation', async () => {
  const c = await login('9120111222');
  citizenToken = c.accessToken;
  assert.equal(c.user.role, 'CITIZEN');

  const f = await login('9120333401');
  fieldToken = f.accessToken;
  assert.equal(f.user.role, 'FIELD_STAFF');

  const o = await login('9120555601');
  officerToken = o.accessToken;
  assert.equal(o.user.role, 'WARD_OFFICER');

  const a = await login('9120999001');
  adminToken = a.accessToken;
  assert.equal(a.user.role, 'COMMISSIONER');

  // Citizen cannot call admin endpoint
  const denied = await req('/api/v1/admin/staff', { headers: { Authorization: `Bearer ${citizenToken}` } });
  assert.equal(denied.status, 403);

  // Commissioner can list staff
  const allowed = await req('/api/v1/admin/staff', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(allowed.status, 200);
  assert.ok(allowed.json.staff.length >= 10);
});

test('3. Complaint creation, automatic ward routing & public tracking', async () => {
  const r = await req('/api/v1/complaints', {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({
      citizen_name: 'Priya Kulkarni',
      citizen_phone: '9120111222',
      category_code: 'POTHOLE',
      title: 'Test deep pothole near Civil Lines, Nagpur',
      description: 'Urgent deep pothole causing accidents near Civil Lines',
      address: 'Civil Lines Main Road, Nagpur',
      lat: 21.1517,
      lng: 79.0812,
      channel: 'WEB',
    }),
  });
  assert.equal(r.status, 201, r.text);
  assert.ok(r.json.complaint.ticket_no.startsWith('NAG-'));
  assert.ok(r.json.complaint.ward_id);
  createdComplaint = r.json.complaint;

  const tracked = await req(`/api/v1/complaints/track/${encodeURIComponent(createdComplaint.ticket_no)}`);
  assert.equal(tracked.status, 200);
  assert.equal(tracked.json.complaint.ticket_no, createdComplaint.ticket_no);
  assert.ok(Array.isArray(tracked.json.complaint.updates));
});

test('4. Field GPS verification, status lifecycle, officer closure & citizen feedback', async () => {
  const v = await req(`/api/v1/complaints/${createdComplaint.id}/verify`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${fieldToken}` },
    body: JSON.stringify({ method: 'GPS', lat: 21.1517, lng: 79.0812, note: 'On-site check completed' }),
  });
  assert.equal(v.status, 200, v.text);
  assert.equal(v.json.distance_m, 0);

  const st = await req(`/api/v1/complaints/${createdComplaint.id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${fieldToken}` },
    body: JSON.stringify({ status: 'RESOLVED', note: 'Cold-mix pothole patch applied' }),
  });
  assert.equal(st.status, 200, st.text);
  assert.equal(st.json.complaint.status, 'RESOLVED');

  const closed = await req(`/api/v1/complaints/${createdComplaint.id}/status`, {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${officerToken}` },
    body: JSON.stringify({ status: 'CLOSED', note: 'Verified and approved' }),
  });
  assert.equal(closed.status, 200, closed.text);

  const fb = await req(`/api/v1/complaints/${createdComplaint.id}/feedback`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({ rating: 5, comment: 'Prompt repair!' }),
  });
  assert.equal(fb.status, 201, fb.text);
});

test('5. QR asset resolution, SVG QR generation & WhatsApp bot simulator', async () => {
  const qr = await req('/api/v1/qr/resolve?code=NAG360:ASSET:NAG-NAG-BIN-101');
  assert.equal(qr.status, 200, qr.text);
  assert.equal(qr.json.kind, 'ASSET');
  assert.equal(qr.json.asset.qr_code, 'NAG360:ASSET:NAG-NAG-BIN-101');

  const svg = await req('/api/v1/qr/image?payload=NAG360:ASSET:NAG-NAG-BIN-101');
  assert.equal(svg.status, 200);
  assert.ok(svg.text.includes('<svg'));

  const wa = await req('/api/v1/whatsapp/simulate', {
    method: 'POST',
    body: JSON.stringify({ phone: '9120111222', text: `STATUS ${createdComplaint.ticket_no}` }),
  });
  assert.equal(wa.status, 200, wa.text);
  assert.ok(wa.json.reply.includes(createdComplaint.ticket_no));
});

test('6. Offline SQLite sync batch: RBAC enforcement & idempotency deduplication', async () => {
  const syncId = `test-sync-${Date.now()}`;
  const body = {
    mutations: [
      {
        client_sync_id: syncId,
        mutation_type: 'ADD_NOTE',
        payload: { complaint_id: createdComplaint.id, note: 'Offline inspection note synced' },
      },
    ],
  };

  // Anonymous or citizen cannot submit staff mutations
  const anon = await req('/api/v1/sync/batch', { method: 'POST', body: JSON.stringify(body) });
  assert.equal(anon.status, 200);
  assert.equal(anon.json.results[0].ok, false);

  // Field staff succeeds
  const s1 = await req('/api/v1/sync/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${fieldToken}` },
    body: JSON.stringify(body),
  });
  assert.equal(s1.status, 200, s1.text);
  assert.equal(s1.json.results[0].ok, true);

  // Repeat same client_sync_id -> deduplicated
  const s2 = await req('/api/v1/sync/batch', {
    method: 'POST',
    headers: { Authorization: `Bearer ${fieldToken}` },
    body: JSON.stringify(body),
  });
  assert.equal(s2.status, 200);
  assert.equal(s2.json.results[0].deduplicated, true);
});

test('7. Water tankers, Setu appointment booking & welfare scheme eligibility', async () => {
  const tankers = await req('/api/v1/tankers');
  assert.equal(tankers.status, 200);
  assert.ok(tankers.json.tankers.length >= 6);

  const appt = await req('/api/v1/setu/appointments', {
    method: 'POST',
    body: JSON.stringify({
      center_id: 1,
      service_code: firstServiceCode,
      applicant_name: 'Test Citizen',
      applicant_phone: '9120111222',
      appointment_date: '2026-12-20',
      time_slot: '10:30 - 11:30',
    }),
  });
  assert.equal(appt.status, 201, appt.text);
  assert.ok(appt.json.appointment.token_no.startsWith('SETU-'));

  const elig = await req('/api/v1/schemes/eligibility-check', {
    method: 'POST',
    body: JSON.stringify({ age: 30, annual_income: 180000, gender: 'FEMALE', group: 'ALL' }),
  });
  assert.equal(elig.status, 200, elig.text);
  assert.ok(Array.isArray(elig.json.schemes));
});

test('8. Analytics overview, officer report & SLA sweep trigger', async () => {
  const ov = await req('/api/v1/analytics/overview', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(ov.status, 200, ov.text);
  assert.ok(ov.json.kpis);
  assert.ok(Array.isArray(ov.json.by_ward));

  const off = await req('/api/v1/analytics/officers', { headers: { Authorization: `Bearer ${adminToken}` } });
  assert.equal(off.status, 200, off.text);
  assert.ok(Array.isArray(off.json.officers));

  const sweep = await req('/api/v1/admin/sla/sweep', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(sweep.status, 200, sweep.text);
  assert.equal(typeof sweep.json.escalated, 'number');
});

test('9. Google Translator languages: public listing, admin add/delete, RBAC & default protection', async () => {
  const pub = await req('/api/v1/public/languages');
  assert.equal(pub.status, 200, pub.text);
  const codes = pub.json.languages.map((l) => l.code);
  assert.deepEqual(codes.slice(0, 3), ['en', 'mr', 'hi']);
  assert.equal(pub.json.default_language, 'en');

  // Non-admin (ward officer / citizen) cannot add or delete languages
  const officerAdd = await req('/api/v1/admin/languages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${officerToken}` },
    body: JSON.stringify({ code: 'gu', name: 'Gujarati', native_name: 'ગુજરાતી' }),
  });
  assert.equal(officerAdd.status, 403, officerAdd.text);

  // Admin can view & add a language (case normalized, e.g. GU -> gu, zh-cn -> zh-CN)
  const addGu = await req('/api/v1/admin/languages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ code: 'GU', name: 'Gujarati', native_name: 'ગુજરાતી' }),
  });
  assert.equal(addGu.status, 201, addGu.text);
  assert.equal(addGu.json.language.code, 'gu');
  assert.ok(addGu.json.languages.some((l) => l.code === 'gu'));

  // Duplicate rejected with 409
  const dupGu = await req('/api/v1/admin/languages', {
    method: 'POST',
    headers: { Authorization: `Bearer ${adminToken}` },
    body: JSON.stringify({ code: 'gu', name: 'Gujarati' }),
  });
  assert.equal(dupGu.status, 409, dupGu.text);

  // Public cache is invalidated immediately
  const pubAfterAdd = await req('/api/v1/public/languages');
  assert.ok(pubAfterAdd.json.languages.some((l) => l.code === 'gu'));

  // Widened language column accepts newly added codes like 'gu' on Setu booking
  const apptGu = await req('/api/v1/setu/appointments', {
    method: 'POST',
    body: JSON.stringify({
      center_id: 1,
      service_code: 'INCOME_CERT',
      applicant_name: 'Gujarati Citizen',
      applicant_phone: '9120111222',
      appointment_date: '2026-12-21',
      time_slot: '11:30 - 12:30',
      language: 'gu',
    }),
  });
  assert.equal(apptGu.status, 201, apptGu.text);
  assert.ok(apptGu.json.appointment.token_no.startsWith('SETU-'));

  // Auth profile & complaint creation persist newly added codes like 'gu'
  const prefGu = await req('/api/v1/auth/me', {
    method: 'PATCH',
    headers: { Authorization: `Bearer ${citizenToken}` },
    body: JSON.stringify({ preferred_lang: 'gu' }),
  });
  assert.equal(prefGu.status, 200, prefGu.text);
  assert.equal(prefGu.json.user.preferred_lang, 'gu');

  // Cannot delete default source language 'en'
  const delEn = await req('/api/v1/admin/languages/en', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delEn.status, 400, delEn.text);

  // Admin can delete non-default language 'gu'
  const delGu = await req('/api/v1/admin/languages/gu', {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(delGu.status, 200, delGu.text);
  assert.equal(delGu.json.deleted, 'gu');
  assert.ok(!delGu.json.languages.some((l) => l.code === 'gu'));

  const pubAfterDel = await req('/api/v1/public/languages');
  assert.ok(!pubAfterDel.json.languages.some((l) => l.code === 'gu'));
});
