-- ============================================================================
-- Nagpur Samadhan 360 — Production MySQL 8.0 Schema
-- Charset: utf8mb4_unicode_ci (full Devanagari support for Marathi & Hindi)
-- Engine: InnoDB with strict foreign keys & spatial indexing
-- Target: India Region (AWS RDS ap-south-1 Multi-AZ / NIC MeghRaj)
-- ============================================================================

CREATE DATABASE IF NOT EXISTS nagpur_samadhan
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE nagpur_samadhan;

SET NAMES utf8mb4;
SET time_zone = '+05:30';

-- 1. Districts (legacy wards table name retained for API compatibility)
-- Demonstration GeoJSON is approximate; replace with approved Nagpur Division boundaries.
CREATE TABLE IF NOT EXISTS wards (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(16) NOT NULL UNIQUE,
  name_en VARCHAR(120) NOT NULL,
  name_mr VARCHAR(120) NOT NULL,
  name_hi VARCHAR(120) NOT NULL,
  zone_number INT NOT NULL,
  center_lat DECIMAL(10, 7) NOT NULL,
  center_lng DECIMAL(10, 7) NOT NULL,
  population INT NULL DEFAULT NULL,
  district_office_address VARCHAR(255) NOT NULL,
  helpline VARCHAR(32) NOT NULL,
  geojson_polygon LONGTEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Users (Citizens, Field Staff, Ward/Dept Officers, Admin, Commissioner)
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  phone VARCHAR(20) NOT NULL UNIQUE,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(160) NULL,
  role ENUM('CITIZEN', 'FIELD_STAFF', 'WARD_OFFICER', 'DEPT_OFFICER', 'ADMIN', 'COMMISSIONER') NOT NULL DEFAULT 'CITIZEN',
  ward_id INT NULL,
  department VARCHAR(64) NULL,
  designation VARCHAR(120) NULL,
  employee_code VARCHAR(32) NULL UNIQUE,
  preferred_lang VARCHAR(16) NOT NULL DEFAULT 'en',
  whatsapp_opt_in TINYINT(1) NOT NULL DEFAULT 1,
  expo_push_token VARCHAR(255) NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  is_on_duty TINYINT(1) NOT NULL DEFAULT 1,
  last_lat DECIMAL(10, 7) NULL,
  last_lng DECIMAL(10, 7) NULL,
  last_seen_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_users_ward FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE SET NULL,
  INDEX idx_users_role_ward (role, ward_id),
  INDEX idx_users_dept (department)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. OTP Requests (Fallback persistent store; Redis holds active TTL in production)
CREATE TABLE IF NOT EXISTS otp_requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  phone VARCHAR(20) NOT NULL,
  otp_hash VARCHAR(128) NOT NULL,
  attempts INT NOT NULL DEFAULT 0,
  expires_at DATETIME NOT NULL,
  consumed_at DATETIME NULL,
  ip_address VARCHAR(64) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_otp_phone_exp (phone, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Complaint Categories & SLA Policies
CREATE TABLE IF NOT EXISTS categories (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  name_en VARCHAR(100) NOT NULL,
  name_mr VARCHAR(100) NOT NULL,
  name_hi VARCHAR(100) NOT NULL,
  department VARCHAR(64) NOT NULL,
  default_priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
  sla_hours INT NOT NULL DEFAULT 24,
  icon VARCHAR(40) NOT NULL DEFAULT 'alert-circle',
  color VARCHAR(16) NOT NULL DEFAULT '#0F2D52',
  is_active TINYINT(1) NOT NULL DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. District-wise Auto-Assignment Routing Rules
CREATE TABLE IF NOT EXISTS routing_rules (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ward_id INT NOT NULL,
  department VARCHAR(64) NOT NULL,
  ward_officer_id INT NULL,
  auto_assign_field TINYINT(1) NOT NULL DEFAULT 1,
  escalation_l2_user_id INT NULL,
  escalation_l3_user_id INT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_routing_ward_dept (ward_id, department),
  CONSTRAINT fk_routing_ward FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE CASCADE,
  CONSTRAINT fk_routing_officer FOREIGN KEY (ward_officer_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_routing_l2 FOREIGN KEY (escalation_l2_user_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_routing_l3 FOREIGN KEY (escalation_l3_user_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Civic QR Assets (Bins, Streetlights, Road Points, Tanker Points, Setu Desks)
CREATE TABLE IF NOT EXISTS qr_assets (
  id INT AUTO_INCREMENT PRIMARY KEY,
  qr_code VARCHAR(100) NOT NULL UNIQUE,
  asset_type ENUM('WASTE_BIN', 'STREETLIGHT', 'ROAD_POINT', 'DRAIN_NODE', 'WATER_POINT', 'TRAFFIC_SIGNAL', 'PUBLIC_TOILET', 'SETU_DESK') NOT NULL,
  label VARCHAR(160) NOT NULL,
  ward_id INT NOT NULL,
  default_category_code VARCHAR(32) NOT NULL,
  address VARCHAR(255) NOT NULL,
  lat DECIMAL(10, 7) NOT NULL,
  lng DECIMAL(10, 7) NOT NULL,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_scanned_at DATETIME NULL,
  scan_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_qr_ward FOREIGN KEY (ward_id) REFERENCES wards(id) ON DELETE CASCADE,
  INDEX idx_qr_ward (ward_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Complaints (Core Grievance Lifecycle Table)
CREATE TABLE IF NOT EXISTS complaints (
  id INT AUTO_INCREMENT PRIMARY KEY,
  ticket_no VARCHAR(32) NOT NULL UNIQUE,
  citizen_id INT NULL,
  citizen_name VARCHAR(120) NOT NULL,
  citizen_phone VARCHAR(20) NOT NULL,
  category_code VARCHAR(32) NOT NULL,
  department VARCHAR(64) NOT NULL,
  title VARCHAR(200) NOT NULL,
  description TEXT NOT NULL,
  ward_id INT NOT NULL,
  address VARCHAR(255) NOT NULL,
  landmark VARCHAR(160) NULL,
  lat DECIMAL(10, 7) NOT NULL,
  lng DECIMAL(10, 7) NOT NULL,
  channel ENUM('WEB', 'MOBILE', 'QR', 'WHATSAPP', 'HELPLINE') NOT NULL DEFAULT 'WEB',
  qr_asset_code VARCHAR(100) NULL,
  priority ENUM('LOW', 'MEDIUM', 'HIGH', 'CRITICAL') NOT NULL DEFAULT 'MEDIUM',
  status ENUM('SUBMITTED', 'ASSIGNED', 'VERIFIED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'REOPENED', 'REJECTED') NOT NULL DEFAULT 'SUBMITTED',
  assigned_officer_id INT NULL,
  assigned_field_id INT NULL,
  sla_hours INT NOT NULL DEFAULT 24,
  sla_due_at DATETIME NOT NULL,
  sla_breached TINYINT(1) NOT NULL DEFAULT 0,
  escalation_level INT NOT NULL DEFAULT 0,
  qr_verified TINYINT(1) NOT NULL DEFAULT 0,
  qr_verified_at DATETIME NULL,
  gps_verified TINYINT(1) NOT NULL DEFAULT 0,
  gps_verify_distance_m INT NULL,
  resolution_notes TEXT NULL,
  resolved_at DATETIME NULL,
  closed_at DATETIME NULL,
  reopen_count INT NOT NULL DEFAULT 0,
  ai_triage_summary VARCHAR(255) NULL,
  language VARCHAR(16) NOT NULL DEFAULT 'en',
  client_sync_id VARCHAR(100) NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_comp_citizen FOREIGN KEY (citizen_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_comp_ward FOREIGN KEY (ward_id) REFERENCES wards(id),
  CONSTRAINT fk_comp_officer FOREIGN KEY (assigned_officer_id) REFERENCES users(id) ON DELETE SET NULL,
  CONSTRAINT fk_comp_field FOREIGN KEY (assigned_field_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_comp_status_ward (status, ward_id),
  INDEX idx_comp_sla (sla_due_at, sla_breached, status),
  INDEX idx_comp_category (category_code),
  INDEX idx_comp_field (assigned_field_id, status),
  INDEX idx_comp_officer (assigned_officer_id, status),
  INDEX idx_comp_created (created_at),
  INDEX idx_comp_coords (lat, lng)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Complaint Media (Citizen, Before, During, After Evidence Photos)
CREATE TABLE IF NOT EXISTS complaint_photos (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  stage ENUM('CITIZEN', 'BEFORE', 'DURING', 'AFTER') NOT NULL DEFAULT 'CITIZEN',
  file_url VARCHAR(500) NOT NULL,
  caption VARCHAR(200) NULL,
  uploaded_by INT NULL,
  lat DECIMAL(10, 7) NULL,
  lng DECIMAL(10, 7) NULL,
  captured_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_photo_comp FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
  INDEX idx_photo_comp_stage (complaint_id, stage)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Complaint Updates / Audit Timeline
CREATE TABLE IF NOT EXISTS complaint_updates (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  actor_id INT NULL,
  actor_name VARCHAR(120) NOT NULL,
  actor_role VARCHAR(32) NOT NULL,
  event_type VARCHAR(40) NOT NULL,
  from_status VARCHAR(32) NULL,
  to_status VARCHAR(32) NULL,
  note TEXT NOT NULL,
  is_internal TINYINT(1) NOT NULL DEFAULT 0,
  lat DECIMAL(10, 7) NULL,
  lng DECIMAL(10, 7) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_upd_comp FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
  INDEX idx_upd_comp (complaint_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. SLA Escalation Logs
CREATE TABLE IF NOT EXISTS escalation_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL,
  from_level INT NOT NULL,
  to_level INT NOT NULL,
  escalated_to_user_id INT NULL,
  escalated_to_name VARCHAR(120) NOT NULL,
  reason VARCHAR(255) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_esc_comp FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE,
  INDEX idx_esc_comp (complaint_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Citizen Feedback
CREATE TABLE IF NOT EXISTS citizen_feedback (
  id INT AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT NOT NULL UNIQUE,
  citizen_phone VARCHAR(20) NOT NULL,
  rating TINYINT NOT NULL,
  comment TEXT NULL,
  sentiment ENUM('POSITIVE', 'NEUTRAL', 'NEGATIVE') NOT NULL DEFAULT 'NEUTRAL',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_fb_comp FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Water Tankers Fleet
CREATE TABLE IF NOT EXISTS water_tankers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicle_no VARCHAR(24) NOT NULL UNIQUE,
  driver_name VARCHAR(120) NOT NULL,
  driver_phone VARCHAR(20) NOT NULL,
  driver_user_id INT NULL,
  capacity_liters INT NOT NULL DEFAULT 10000,
  home_ward_id INT NOT NULL,
  filling_station VARCHAR(160) NOT NULL,
  status ENUM('IDLE', 'FILLING', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'MAINTENANCE') NOT NULL DEFAULT 'IDLE',
  current_lat DECIMAL(10, 7) NOT NULL,
  current_lng DECIMAL(10, 7) NOT NULL,
  speed_kmph DECIMAL(5, 1) NOT NULL DEFAULT 0,
  last_gps_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tanker_ward FOREIGN KEY (home_ward_id) REFERENCES wards(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Water Tanker Requests & Verified Deliveries
CREATE TABLE IF NOT EXISTS tanker_deliveries (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_code VARCHAR(32) NOT NULL UNIQUE,
  tanker_id INT NULL,
  ward_id INT NOT NULL,
  requester_name VARCHAR(120) NOT NULL,
  requester_phone VARCHAR(20) NOT NULL,
  society_or_area VARCHAR(180) NOT NULL,
  address VARCHAR(255) NOT NULL,
  dest_lat DECIMAL(10, 7) NOT NULL,
  dest_lng DECIMAL(10, 7) NOT NULL,
  quantity_liters INT NOT NULL DEFAULT 10000,
  qr_point_code VARCHAR(100) NULL,
  delivery_otp VARCHAR(8) NOT NULL,
  status ENUM('REQUESTED', 'DISPATCHED', 'IN_TRANSIT', 'DELIVERED', 'VERIFIED', 'CANCELLED') NOT NULL DEFAULT 'REQUESTED',
  eta_minutes INT NULL,
  dispatched_at DATETIME NULL,
  delivered_at DATETIME NULL,
  verified_by INT NULL,
  verified_qr TINYINT(1) NOT NULL DEFAULT 0,
  verified_otp TINYINT(1) NOT NULL DEFAULT 0,
  verified_gps_distance_m INT NULL,
  delivery_photo_url VARCHAR(500) NULL,
  notes TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_td_tanker FOREIGN KEY (tanker_id) REFERENCES water_tankers(id) ON DELETE SET NULL,
  CONSTRAINT fk_td_ward FOREIGN KEY (ward_id) REFERENCES wards(id),
  INDEX idx_td_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Welfare Schemes (Multilingual EN/MR/HI)
CREATE TABLE IF NOT EXISTS welfare_schemes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  category VARCHAR(48) NOT NULL,
  department VARCHAR(120) NOT NULL,
  title_en VARCHAR(180) NOT NULL,
  title_mr VARCHAR(180) NOT NULL,
  title_hi VARCHAR(180) NOT NULL,
  summary_en TEXT NOT NULL,
  summary_mr TEXT NOT NULL,
  summary_hi TEXT NOT NULL,
  benefit_en VARCHAR(220) NOT NULL,
  benefit_mr VARCHAR(220) NOT NULL,
  benefit_hi VARCHAR(220) NOT NULL,
  eligibility_json TEXT NOT NULL,
  documents_json TEXT NOT NULL,
  apply_url VARCHAR(255) NULL,
  min_age INT NULL,
  max_age INT NULL,
  max_income INT NULL,
  target_gender ENUM('ALL', 'FEMALE', 'MALE') NOT NULL DEFAULT 'ALL',
  target_group VARCHAR(48) NOT NULL DEFAULT 'ALL',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  interest_count INT NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Welfare Scheme Interest / Pre-Applications
CREATE TABLE IF NOT EXISTS scheme_interests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  scheme_id INT NOT NULL,
  applicant_name VARCHAR(120) NOT NULL,
  applicant_phone VARCHAR(20) NOT NULL,
  ward_id INT NULL,
  notes VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_si_scheme FOREIGN KEY (scheme_id) REFERENCES welfare_schemes(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Setu Suvidha Kendras
CREATE TABLE IF NOT EXISTS setu_centers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(16) NOT NULL UNIQUE,
  ward_id INT NOT NULL,
  name_en VARCHAR(140) NOT NULL,
  name_mr VARCHAR(140) NOT NULL,
  name_hi VARCHAR(140) NOT NULL,
  address VARCHAR(255) NOT NULL,
  hours VARCHAR(80) NOT NULL DEFAULT '09:30 AM – 05:30 PM (Mon–Sat)',
  counters_count INT NOT NULL DEFAULT 6,
  phone VARCHAR(32) NOT NULL,
  lat DECIMAL(10, 7) NOT NULL,
  lng DECIMAL(10, 7) NOT NULL,
  CONSTRAINT fk_setu_ward FOREIGN KEY (ward_id) REFERENCES wards(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 17. Setu Services Catalog
CREATE TABLE IF NOT EXISTS setu_services (
  id INT AUTO_INCREMENT PRIMARY KEY,
  code VARCHAR(32) NOT NULL UNIQUE,
  name_en VARCHAR(140) NOT NULL,
  name_mr VARCHAR(140) NOT NULL,
  name_hi VARCHAR(140) NOT NULL,
  fee_inr INT NOT NULL DEFAULT 0,
  processing_days INT NOT NULL DEFAULT 7,
  documents_json TEXT NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 18. Setu Appointments
CREATE TABLE IF NOT EXISTS setu_appointments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token_no VARCHAR(40) NOT NULL UNIQUE,
  center_id INT NOT NULL,
  service_code VARCHAR(32) NOT NULL,
  applicant_name VARCHAR(120) NOT NULL,
  applicant_phone VARCHAR(20) NOT NULL,
  appointment_date DATE NOT NULL,
  time_slot VARCHAR(32) NOT NULL,
  status ENUM('BOOKED', 'CHECKED_IN', 'COMPLETED', 'CANCELLED', 'NO_SHOW') NOT NULL DEFAULT 'BOOKED',
  counter_no INT NULL,
  qr_payload VARCHAR(160) NOT NULL,
  remarks VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sa_center FOREIGN KEY (center_id) REFERENCES setu_centers(id),
  INDEX idx_sa_slot (center_id, appointment_date, time_slot, status),
  INDEX idx_sa_phone (applicant_phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 19. WhatsApp & Push Notification Logs
CREATE TABLE IF NOT EXISTS notification_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  channel ENUM('WHATSAPP', 'PUSH', 'SMS') NOT NULL,
  direction ENUM('OUTBOUND', 'INBOUND') NOT NULL DEFAULT 'OUTBOUND',
  recipient_phone VARCHAR(24) NOT NULL,
  template_name VARCHAR(64) NULL,
  language VARCHAR(16) NOT NULL DEFAULT 'en',
  message_body TEXT NOT NULL,
  status ENUM('QUEUED', 'SENT', 'SIMULATED', 'DELIVERED', 'RECEIVED', 'FAILED') NOT NULL DEFAULT 'QUEUED',
  provider_message_id VARCHAR(120) NULL,
  related_entity VARCHAR(32) NULL,
  related_id VARCHAR(40) NULL,
  error_text VARCHAR(255) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_notif_created (created_at),
  INDEX idx_notif_phone (recipient_phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 20. Offline Sync Idempotency Log (for Expo 58 SQLite replay)
CREATE TABLE IF NOT EXISTS sync_mutations (
  id INT AUTO_INCREMENT PRIMARY KEY,
  client_sync_id VARCHAR(100) NOT NULL UNIQUE,
  user_id INT NULL,
  mutation_type VARCHAR(48) NOT NULL,
  status VARCHAR(24) NOT NULL,
  result_json TEXT NULL,
  processed_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 21. Security & Governance Audit Logs
CREATE TABLE IF NOT EXISTS audit_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  actor_id INT NULL,
  actor_role VARCHAR(32) NULL,
  action VARCHAR(64) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id VARCHAR(48) NULL,
  ip_address VARCHAR(64) NULL,
  details_json TEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_audit_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 22. Google Translator Enabled Languages (managed by Admin)
CREATE TABLE IF NOT EXISTS translator_languages (
  code VARCHAR(16) PRIMARY KEY,
  name VARCHAR(80) NOT NULL,
  native_name VARCHAR(80) NOT NULL,
  is_default TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 100,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
