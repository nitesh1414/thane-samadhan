# Thane Samadhan 360

**Official Civic Governance Platform for Thane Municipal Corporation (ठाणे महानगरपालिका · TMC)**

A complete, production-structured civic platform spanning a **Citizen Web Portal**, **Admin Command Center**, **Field/Officer Web Workbenches**, **three dedicated React Native (Expo 58) Android & iOS mobile apps**, a **Node.js (Express + WebSocket) API**, and a **Python (FastAPI) GIS & Triage Intelligence microservice** — with **Google Translator** live page translation (defaulting to **English, Marathi, and Hindi**, with an Admin UI to add or delete languages).

> **Documentation & Decks:**
> - **Project Proposal Presentation (PPTX):** [`docs/Thane-Samadhan-360-Project-Proposal.pptx`](docs/Thane-Samadhan-360-Project-Proposal.pptx) (20-slide 16:9 editable PowerPoint pitch deck with live screenshots, roadmap, and speaker notes)
> - **Explanatory Guide & User Manual (PDF):** [`docs/Thane-Samadhan-360-Presentation-and-User-Manual.pdf`](docs/Thane-Samadhan-360-Presentation-and-User-Manual.pdf) (24-page widescreen guide with live screenshots, architecture, data flow diagrams, and role-by-role user manuals)
> - **Architecture Notes:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)

---

## Key Capabilities

- **Citizen Portal (`/`)**: Report civic issues (potholes, waterlogging, sanitation, traffic, drainage, streetlights, water supply, tree fall, illegal dumping) with multi-photo uploads, interactive Google Maps GPS pinning, automatic ward detection across Thane's **9 Prabhaag Samitis**, live ticket tracking with SLA countdown & before/after slider, citizen feedback & reopen.
- **QR-Based Reporting & Verification (`/qr`)**: Camera & manual QR scanner (`TS360:ASSET:*`, `TS360:COMPLAINT:*`, `TS360:TANKER:*`, `TS360:SETU:*`), printable municipal QR sticker directory, and SVG/PNG QR generator.
- **WhatsApp Cloud API Integration (`/whatsapp`)**: Meta Graph API v21 webhook (`GET`/`POST /api/v1/whatsapp/webhook` with HMAC-SHA256 verification), bilingual/trilingual conversational bot (`HI`, `REPORT`, `STATUS`, `TANKER`, `मराठी`, `हिंदी`), automated status-change notifications, and an interactive in-app simulator.
- **Water Tanker Tracking & OTP Verification (`/tankers`)**: Live GPS fleet map, tanker request booking, admin dispatch, and 4-digit OTP delivery verification.
- **Setu Appointment Booking (`/setu`)**: 6 Setu Suvidha Kendras, 8 municipal certificate services, live hourly slot availability, and QR-coded appointment tokens.
- **Welfare Schemes (`/schemes`)**: Multilingual searchable directory (8 schemes) with interactive eligibility checker and interest submission.
- **Admin Command Center (`/admin/*`)**: Live KPI dashboard & Recharts analytics, centralized filterable complaint queue + CSV export, slide-over dossier drawer, GIS Command Map with ward polygons, hotspots, tankers & live field staff markers, L1–L3 SLA monitor & escalation engine, editable SLA policies, officer performance leaderboard & routing rules, Setu/feedback oversight, **Google Translator language manager (`/admin/languages`)** to add/delete enabled languages in real time, and WhatsApp/Push/QR logs.
- **Dedicated Field Staff & Officer Workflows**:
  - Live responsive browser companions: `/field` and `/officer` (with offline simulation toggle, local sync queue, GPS/QR verify, before/after upload, and tanker OTP verification).
  - Three standalone **Expo 58** mobile apps (`apps/mobile-citizen`, `apps/mobile-field`, `apps/mobile-officer`) backed by **`expo-sqlite`** offline storage & automatic batch sync.

---

## Technology Stack

| Layer | Technology |
|---|---|
| Web Portal & Admin | React 19, TypeScript, Vite, Tailwind CSS, Google Maps (`@googlemaps/js-api-loader`), Recharts, `jsqr`, `qrcode` |
| Mobile Apps (Android & iOS) | React Native `0.88`, **Expo 58** (`expo ~58.1.3`), Expo Router, `expo-sqlite`, `expo-camera`, `expo-location`, `expo-notifications`, `expo-secure-store`, `expo-network`, `react-native-maps` |
| Core API & Real-Time | Node.js 22, Express, `ws` (WebSockets), JWT, Multer, Helmet |
| GIS & Triage Intelligence | Python 3.11, FastAPI, Uvicorn |
| Database | MySQL 8.0 (`database/schema.mysql.sql`, `mysql2`, `PyMySQL`) — with automatic local `node:sqlite` WAL fallback when MySQL is unavailable |
| Cache & Queue | Redis 7 (`ioredis`, `bullmq`) — with automatic in-memory TTL & in-process fallback when `REDIS_URL` is unset |
| Offline Mobile Storage | SQLite (`expo-sqlite` WAL mode + idempotent `POST /api/v1/sync/batch`) |
| Cloud Hosting Target | India — AWS Mumbai (`ap-south-1`) / MeitY MeghRaj (`infra/terraform/main.tf`, `infra/k8s/deployment.yaml`) |

---

## Monorepo Structure

```text
├── apps/
│   ├── web/                 # React Citizen Portal, Admin Command Center, /field & /officer
│   ├── mobile-citizen/      # Expo 58 Citizen Android & iOS app
│   ├── mobile-field/        # Expo 58 Field Staff Android & iOS app (offline SQLite)
│   └── mobile-officer/      # Expo 58 Ward/Dept Officer Android & iOS app
├── packages/
│   ├── shared/              # Shared TypeScript types, constants, QR parser, Google Translate catalog
│   └── mobile-core/         # Shared Expo 58 theme, API, expo-sqlite sync engine, QR & OTP UI
├── services/
│   ├── api/                 # Node.js Express REST API, WebSocket hub, SLA & WhatsApp engines
│   └── intelligence/        # Python FastAPI GIS, hotspot, EN/MR/HI triage & analytics service
├── database/
│   └── schema.mysql.sql     # MySQL 8.0 schema (22 InnoDB utf8mb4 tables)
├── infra/
│   ├── nginx/default.conf   # Production reverse proxy & SPA config
│   ├── k8s/deployment.yaml  # Kubernetes deployments & HPA (ap-south-1)
│   └── terraform/main.tf    # AWS Mumbai (ap-south-1) VPC, RDS MySQL, ElastiCache, S3
├── docs/ARCHITECTURE.md
├── docker-compose.yml       # Full MySQL 8 + Redis 7 + FastAPI + API + Nginx stack
└── .env.example
```

---

## Quick Start

### Option A: Production Docker Stack (MySQL 8 + Redis 7 + FastAPI + API + Nginx)
```bash
cp .env.example .env
docker compose up --build
# Web & Admin: http://localhost
# API:         http://localhost:4000/api/v1/health
# FastAPI:     http://localhost:8001/health
```

### Option B: Local Development (Zero External DB Setup)
```bash
# 0. Copy env template and set VITE_GOOGLE_MAPS_API_KEY (enable Maps JavaScript API)
cp .env.example .env

# 1. Install JS workspace dependencies
npm install

# 2. Setup Python FastAPI venv
python3 -m venv services/intelligence/.venv
services/intelligence/.venv/bin/pip install -r services/intelligence/requirements.txt

# 3. Start services (in 3 terminals)
services/intelligence/.venv/bin/uvicorn app.main:app --app-dir services/intelligence --host 0.0.0.0 --port 8001
npm run dev:api
npm run dev:web
```

### Option C: Expo 58 Mobile Apps
```bash
cd apps/mobile-citizen && npm install && npx expo start
cd apps/mobile-field   && npm install && npx expo start
cd apps/mobile-officer && npm install && npx expo start
```
Set `EXPO_PUBLIC_API_URL=http://<your-lan-ip>:4000` (defaults to `http://10.0.2.2:4000` for Android emulator).

---

## Demo OTP Accounts (`DEMO_OTP_MODE=true`)

In sandbox/dev mode, requesting an OTP displays the 6-digit code directly on screen (with full SHA-256 hashing, 5-minute TTL, and real JWT issuance):

| Role | Phone | Name |
|---|---|---|
| Citizen | `9820111222` | Priya Kulkarni |
| Field Staff | `9820333401` | Suresh Patil (Naupada-Kopri) |
| Ward Officer | `9820555601` | Anjali Sawant |
| Commissioner / Admin | `9820999001` | Dr. Rajesh Deshmukh |

Sample ticket IDs: `TMC-2026-00101`, `TMC-2026-00102` (with before/after photos), `TMC-2026-00109` (overdue SLA escalation demo).  
Sample tanker delivery OTP: `TNK-2026-0301` → `4821`.
