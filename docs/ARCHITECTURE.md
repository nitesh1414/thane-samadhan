# Nagpur Samadhan 360 — architecture

## 1. Platform overview

**Nagpur Samadhan 360** is a multilingual (English, Marathi, Hindi) civic-governance demonstration for the **Divisional Commissioner Office, Nagpur Division**. It covers the division's six districts: Nagpur, Wardha, Bhandara, Gondia, Chandrapur, and Gadchiroli.

```text
                    Nginx / Ingress
                           |
          +----------------+----------------+
          |                                 |
  apps/web (React)                    services/api (Node.js)
  - /nagpur citizen portal            - REST /api/v1/*
  - Commissioner command center       - WebSocket /ws
  - Field/officer workbenches         - OTP auth, JWT, RBAC
                                      - Routing and SLA engine
                                      - WhatsApp integration/simulator
          |                                 |
  3 Expo mobile apps                       +----------------+
  - Citizen                                    |                |
  - Field staff                                v                v
  - Officer                                    MySQL 8.0       Redis 7
  + Expo SQLite offline storage                |                |
                                               +-------+--------+
                                                       |
                                              services/intelligence
                                              (Python + FastAPI)
                                              - District GIS routing
                                              - Hotspot/duplicate detection
                                              - EN/MR/HI triage
                                              - Analytics and CSV export
```

The browser application is served at `/nagpur`; `/` redirects to it. Mobile apps call the same API through their configured `EXPO_PUBLIC_API_URL`.

## 2. Database and seed data

`database/schema.mysql.sql` defines the MySQL 8.0 schema with UTF-8 support for Devanagari text. `services/api/src/db/schema-sqlite.js` provides the local development fallback. The API seed creates six district records and demonstration operational data.

The internal table and field names `wards` and `ward_id` remain for compatibility with the existing API and mobile models. In this Nagpur-only application their records represent districts; user-facing text uses “district” where appropriate.

### Unified driver and local fallback

- **Deployment:** `DB_CLIENT=mysql` connects to MySQL 8.0 through `mysql2` (Node.js) and `PyMySQL` (FastAPI). Redis provides cache/queue services when configured.
- **Local sandbox:** `DB_CLIENT=auto` can use Node's SQLite driver in WAL mode and an in-memory cache/queue fallback. The default local database path is `data/nagpur_samadhan.db`.

## 3. Role-based access control

| Role | Capabilities |
|---|---|
| `CITIZEN` | Report issues, track tickets, book services, request tankers, and submit feedback |
| `FIELD_STAFF` | View assigned tasks, perform GPS/QR verification, upload evidence, and sync offline work |
| `WARD_OFFICER` | Manage a district queue, assign staff, review SLA breaches, and approve closure |
| `DEPT_OFFICER` | Provide cross-district department oversight and L2 escalation |
| `COMMISSIONER` | Provide division-wide command-center access, L3 escalation, policy, and analytics |
| `ADMIN` | Administer QR assets, staff, routing, notifications, and platform configuration |

Role names are retained as stable API identifiers; the Nagpur workflow labels district coordinators and department officers in the user interface.

## 4. Offline-first mobile synchronization

The three Expo apps embed `expo-sqlite` in `packages/mobile-core`. Cached complaints and tankers, offline mutations, and photo evidence are stored locally. Mutations carry a unique `client_sync_id` and are replayed to `POST /api/v1/sync/batch` on reconnect with idempotency protection.

## 5. GIS and intelligence

The FastAPI service provides point-in-polygon district routing, hotspot analysis, deterministic multilingual triage, sentiment classification, and analytics. Its current polygons and landmarks are approximate demonstration data, not official boundaries. Approved GIS shapefiles and a verified place directory are required for production.

## 6. Deployment and security

- Docker Compose provides a local MySQL/Redis/API/web stack.
- `infra/k8s/deployment.yaml` and `infra/terraform/main.tf` are India-region deployment examples, not evidence of an approved government hosting environment.
- The application includes Helmet headers, rate limiting, upload validation, hashed OTPs, RBAC, masked public phone numbers, and optional HMAC webhook verification.
- Production secrets, approved GIS data, official service catalogues, mapping credentials, WhatsApp credentials, backups, audit controls, accessibility review, and security testing remain required before deployment.
