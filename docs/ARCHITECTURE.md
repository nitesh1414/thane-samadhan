# Thane Samadhan 360 — System Architecture

## 1. Platform Overview
**Thane Samadhan 360** is a centralized, multilingual (English, Marathi, Hindi) civic governance platform engineered for **Thane Municipal Corporation (TMC)** across all **9 Prabhaag Samitis (Wards)**.

```
                    ┌───────────────────────────────────────────┐
                    │   Nginx / Ingress (TLS, ap-south-1 IN)    │
                    └──────┬──────────────────────┬─────────────┘
                           │                      │
         ┌─────────────────▼──────┐    ┌──────────▼────────────────────┐
         │  apps/web (React 19)   │    │  services/api (Node.js 22)    │
         │  - Citizen Portal (/)  │◄──►│  - REST /api/v1/*             │
         │  - Admin Center        │ WS │  - WebSocket /ws (live sync)  │
         │  - Field/Officer Web   │    │  - OTP Auth, JWT, RBAC        │
         └────────────────────────┘    │  - Auto-Routing & SLA Engine  │
                                       │  - WhatsApp Cloud API v21     │
  ┌──────────────────────────────┐     │  - Expo Push + Offline Sync   │
  │  3 Expo 58 Mobile Apps       │     └───┬──────────┬───────────┬────┘
  │  - apps/mobile-citizen       │         │          │           │
  │  - apps/mobile-field         ├─────────┘          │           │
  │  - apps/mobile-officer       │                    ▼           ▼
  │  + expo-sqlite offline DB    │       ┌────────────────┐  ┌──────────────┐
  └──────────────────────────────┘       │  MySQL 8.0     │  │   Redis 7    │
                                         │  (utf8mb4,     │  │  (Cache +    │
                                         │   22 tables)   │  │   BullMQ)    │
                                         └───────▲────────┘  └──────────────┘
                                                 │
                                    ┌────────────┴────────────────┐
                                    │ services/intelligence       │
                                    │ (Python 3.11 + FastAPI)     │
                                    │ - GIS Ward Point-in-Polygon │
                                    │ - Hotspot & Duplicate Det.  │
                                    │ - EN/MR/HI Triage & NLP     │
                                    │ - Analytics & CSV Export    │
                                    └─────────────────────────────┘
```

## 2. Database Design (`database/schema.mysql.sql`)
22 normalized InnoDB (`utf8mb4_unicode_ci`) tables supporting full multilingual text (including Devanagari and Google Translator language configuration):
- **Core**: `wards` (9 TMC Prabhaag Samitis with GeoJSON), `categories` (9 municipal departments + SLA hours), `users` (6 RBAC roles), `otp_codes` (SHA-256 hashed, 5-min TTL, attempt-limited), `routing_rules`.
- **Grievances**: `qr_assets`, `complaints`, `complaint_photos` (`CITIZEN`, `BEFORE`, `AFTER`), `complaint_updates`, `complaint_verifications` (GPS haversine distance / QR), `sla_escalations` (L1 → L2 → L3), `feedback`.
- **Civic Services**: `water_tankers`, `tanker_deliveries` (4-digit OTP), `setu_centers`, `setu_services`, `setu_appointments` (capacity-capped hourly slots), `welfare_schemes`.
- **Operations & Sync**: `notification_logs` (WhatsApp & Expo Push), `offline_sync_log` (idempotent `client_sync_id` deduplication), `audit_logs`.

### Unified Driver & Local Dev Fallback
- **Production (`docker-compose.yml` / `DB_CLIENT=mysql`)**: Connects to **MySQL 8.0** via `mysql2/promise` (Node.js) and `PyMySQL` (FastAPI), **Redis 7** via `ioredis` + **BullMQ**.
- **Zero-dependency local sandbox (`DB_CLIENT=auto` when `mysqld`/`redis-server` are absent)**: Transparently falls back to Node 22 `node:sqlite` (WAL mode, shared `data/thane_samadhan.db` with Python `sqlite3`), in-memory TTL cache, and in-process async job runner.

## 3. Role-Based Access Control (RBAC)
| Role | Capabilities |
|---|---|
| `CITIZEN` | Report issues (Web/Mobile/QR/WhatsApp), track own tickets, book Setu slots, request tankers, submit feedback |
| `FIELD_STAFF` | View assigned tasks, GPS/QR on-site verify, upload before/after photos, offline SQLite sync, verify tanker OTP |
| `WARD_OFFICER` | Manage ward queue, auto/manual assign field staff, inspect SLA breaches, approve & close resolved complaints |
| `DEPT_OFFICER` | Cross-ward department oversight, L2 escalations, officer performance reports |
| `COMMISSIONER` | Full citywide Command Center, L3 escalations, SLA policy edits, audit & analytics |
| `ADMIN` | Full platform administration, QR asset registry, WhatsApp/Push config, staff & routing management |

## 4. Offline-First Mobile Sync (`packages/mobile-core`)
All 3 Expo 58 apps embed `expo-sqlite` (`thane_samadhan_360.db`) in WAL mode with `cached_complaints`, `cached_tankers`, `offline_queue`, and `offline_photos`. Mutations (`CREATE_COMPLAINT`, `VERIFY_COMPLAINT`, `UPDATE_STATUS`, `ADD_NOTE`, `ASSIGN_COMPLAINT`, `VERIFY_TANKER`) carry a unique `client_sync_id` replayed to `POST /api/v1/sync/batch` on reconnect and deduplicated via `offline_sync_log`.

## 5. India-Based Cloud Hosting & Security
- Target region: **AWS Mumbai (`ap-south-1`)** (or MeitY MeghRaj GI Cloud), documented in `infra/terraform/main.tf` and `infra/k8s/deployment.yaml`.
- KMS encryption at rest for RDS MySQL Multi-AZ, ElastiCache Redis, and S3 evidence bucket; TLS 1.3 in transit.
- Helmet security headers, rate limiting, strict MIME validation on photo uploads, hashed OTPs, masked citizen phone numbers on public tracking, HMAC-SHA256 webhook verification for WhatsApp Cloud API.
