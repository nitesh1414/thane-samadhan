const WARDS_TABLE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS wards (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  zone_number INTEGER NOT NULL,
  center_lat REAL NOT NULL,
  center_lng REAL NOT NULL,
  population INTEGER DEFAULT NULL,
  district_office_address TEXT NOT NULL,
  helpline TEXT NOT NULL,
  geojson_polygon TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
`;

const SQLITE_SCHEMA_SQL = WARDS_TABLE_SCHEMA_SQL + `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  email TEXT,
  role TEXT NOT NULL DEFAULT 'CITIZEN',
  ward_id INTEGER REFERENCES wards(id) ON DELETE SET NULL,
  department TEXT,
  designation TEXT,
  employee_code TEXT UNIQUE,
  preferred_lang TEXT NOT NULL DEFAULT 'en',
  whatsapp_opt_in INTEGER NOT NULL DEFAULT 1,
  expo_push_token TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_on_duty INTEGER NOT NULL DEFAULT 1,
  last_lat REAL,
  last_lng REAL,
  last_seen_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_users_role_ward ON users(role, ward_id);

CREATE TABLE IF NOT EXISTS otp_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  phone TEXT NOT NULL,
  otp_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  consumed_at TEXT,
  ip_address TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_otp_phone ON otp_requests(phone, expires_at);

CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  department TEXT NOT NULL,
  default_priority TEXT NOT NULL DEFAULT 'MEDIUM',
  sla_hours INTEGER NOT NULL DEFAULT 24,
  icon TEXT NOT NULL DEFAULT 'alert-circle',
  color TEXT NOT NULL DEFAULT '#0F2D52',
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS routing_rules (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ward_id INTEGER NOT NULL REFERENCES wards(id) ON DELETE CASCADE,
  department TEXT NOT NULL,
  ward_officer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  auto_assign_field INTEGER NOT NULL DEFAULT 1,
  escalation_l2_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  escalation_l3_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE(ward_id, department)
);

CREATE TABLE IF NOT EXISTS qr_assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  qr_code TEXT NOT NULL UNIQUE,
  asset_type TEXT NOT NULL,
  label TEXT NOT NULL,
  ward_id INTEGER NOT NULL REFERENCES wards(id) ON DELETE CASCADE,
  default_category_code TEXT NOT NULL,
  address TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  last_scanned_at TEXT,
  scan_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS complaints (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_no TEXT NOT NULL UNIQUE,
  citizen_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  citizen_name TEXT NOT NULL,
  citizen_phone TEXT NOT NULL,
  category_code TEXT NOT NULL,
  department TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  ward_id INTEGER NOT NULL REFERENCES wards(id),
  address TEXT NOT NULL,
  landmark TEXT,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  channel TEXT NOT NULL DEFAULT 'WEB',
  qr_asset_code TEXT,
  priority TEXT NOT NULL DEFAULT 'MEDIUM',
  status TEXT NOT NULL DEFAULT 'SUBMITTED',
  assigned_officer_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  assigned_field_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  sla_hours INTEGER NOT NULL DEFAULT 24,
  sla_due_at TEXT NOT NULL,
  sla_breached INTEGER NOT NULL DEFAULT 0,
  escalation_level INTEGER NOT NULL DEFAULT 0,
  qr_verified INTEGER NOT NULL DEFAULT 0,
  qr_verified_at TEXT,
  gps_verified INTEGER NOT NULL DEFAULT 0,
  gps_verify_distance_m INTEGER,
  resolution_notes TEXT,
  resolved_at TEXT,
  closed_at TEXT,
  reopen_count INTEGER NOT NULL DEFAULT 0,
  ai_triage_summary TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  client_sync_id TEXT UNIQUE,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_comp_status_ward ON complaints(status, ward_id);
CREATE INDEX IF NOT EXISTS idx_comp_sla ON complaints(sla_due_at, sla_breached, status);
CREATE INDEX IF NOT EXISTS idx_comp_field ON complaints(assigned_field_id, status);
CREATE INDEX IF NOT EXISTS idx_comp_officer ON complaints(assigned_officer_id, status);

CREATE TABLE IF NOT EXISTS complaint_photos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  stage TEXT NOT NULL DEFAULT 'CITIZEN',
  file_url TEXT NOT NULL,
  caption TEXT,
  uploaded_by INTEGER,
  lat REAL,
  lng REAL,
  captured_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS complaint_updates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  actor_id INTEGER,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  event_type TEXT NOT NULL,
  from_status TEXT,
  to_status TEXT,
  note TEXT NOT NULL,
  is_internal INTEGER NOT NULL DEFAULT 0,
  lat REAL,
  lng REAL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS escalation_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  from_level INTEGER NOT NULL,
  to_level INTEGER NOT NULL,
  escalated_to_user_id INTEGER,
  escalated_to_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS citizen_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  complaint_id INTEGER NOT NULL UNIQUE REFERENCES complaints(id) ON DELETE CASCADE,
  citizen_phone TEXT NOT NULL,
  rating INTEGER NOT NULL,
  comment TEXT,
  sentiment TEXT NOT NULL DEFAULT 'NEUTRAL',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS water_tankers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  vehicle_no TEXT NOT NULL UNIQUE,
  driver_name TEXT NOT NULL,
  driver_phone TEXT NOT NULL,
  driver_user_id INTEGER,
  capacity_liters INTEGER NOT NULL DEFAULT 10000,
  home_ward_id INTEGER NOT NULL REFERENCES wards(id),
  filling_station TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'IDLE',
  current_lat REAL NOT NULL,
  current_lng REAL NOT NULL,
  speed_kmph REAL NOT NULL DEFAULT 0,
  last_gps_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS tanker_deliveries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_code TEXT NOT NULL UNIQUE,
  tanker_id INTEGER REFERENCES water_tankers(id) ON DELETE SET NULL,
  ward_id INTEGER NOT NULL REFERENCES wards(id),
  requester_name TEXT NOT NULL,
  requester_phone TEXT NOT NULL,
  society_or_area TEXT NOT NULL,
  address TEXT NOT NULL,
  dest_lat REAL NOT NULL,
  dest_lng REAL NOT NULL,
  quantity_liters INTEGER NOT NULL DEFAULT 10000,
  qr_point_code TEXT,
  delivery_otp TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'REQUESTED',
  eta_minutes INTEGER,
  dispatched_at TEXT,
  delivered_at TEXT,
  verified_by INTEGER,
  verified_qr INTEGER NOT NULL DEFAULT 0,
  verified_otp INTEGER NOT NULL DEFAULT 0,
  verified_gps_distance_m INTEGER,
  delivery_photo_url TEXT,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS welfare_schemes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL,
  department TEXT NOT NULL,
  title_en TEXT NOT NULL,
  title_mr TEXT NOT NULL,
  title_hi TEXT NOT NULL,
  summary_en TEXT NOT NULL,
  summary_mr TEXT NOT NULL,
  summary_hi TEXT NOT NULL,
  benefit_en TEXT NOT NULL,
  benefit_mr TEXT NOT NULL,
  benefit_hi TEXT NOT NULL,
  eligibility_json TEXT NOT NULL,
  documents_json TEXT NOT NULL,
  apply_url TEXT,
  min_age INTEGER,
  max_age INTEGER,
  max_income INTEGER,
  target_gender TEXT NOT NULL DEFAULT 'ALL',
  target_group TEXT NOT NULL DEFAULT 'ALL',
  is_active INTEGER NOT NULL DEFAULT 1,
  interest_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS scheme_interests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  scheme_id INTEGER NOT NULL REFERENCES welfare_schemes(id) ON DELETE CASCADE,
  applicant_name TEXT NOT NULL,
  applicant_phone TEXT NOT NULL,
  ward_id INTEGER,
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS setu_centers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  ward_id INTEGER NOT NULL REFERENCES wards(id),
  name_en TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  address TEXT NOT NULL,
  hours TEXT NOT NULL DEFAULT '09:30 AM – 05:30 PM (Mon–Sat)',
  counters_count INTEGER NOT NULL DEFAULT 6,
  phone TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL
);

CREATE TABLE IF NOT EXISTS setu_services (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  name_en TEXT NOT NULL,
  name_mr TEXT NOT NULL,
  name_hi TEXT NOT NULL,
  fee_inr INTEGER NOT NULL DEFAULT 0,
  processing_days INTEGER NOT NULL DEFAULT 7,
  documents_json TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS setu_appointments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  token_no TEXT NOT NULL UNIQUE,
  center_id INTEGER NOT NULL REFERENCES setu_centers(id),
  service_code TEXT NOT NULL,
  applicant_name TEXT NOT NULL,
  applicant_phone TEXT NOT NULL,
  appointment_date TEXT NOT NULL,
  time_slot TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'BOOKED',
  counter_no INTEGER,
  qr_payload TEXT NOT NULL,
  remarks TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS notification_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  channel TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'OUTBOUND',
  recipient_phone TEXT NOT NULL,
  template_name TEXT,
  language TEXT NOT NULL DEFAULT 'en',
  message_body TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'QUEUED',
  provider_message_id TEXT,
  related_entity TEXT,
  related_id TEXT,
  error_text TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS sync_mutations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  client_sync_id TEXT NOT NULL UNIQUE,
  user_id INTEGER,
  mutation_type TEXT NOT NULL,
  status TEXT NOT NULL,
  result_json TEXT,
  processed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id INTEGER,
  actor_role TEXT,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT,
  ip_address TEXT,
  details_json TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS translator_languages (
  code TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  native_name TEXT NOT NULL,
  is_default INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
`;

module.exports = { SQLITE_SCHEMA_SQL, WARDS_TABLE_SCHEMA_SQL };
