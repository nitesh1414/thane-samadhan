# Nagpur Samadhan 360

A Nagpur-only civic governance demonstration for the **Divisional Commissioner, Nagpur Division — Smt. Vijayalakshmi Prasanna Bidari, IAS**.

The application includes a citizen web portal, commissioner command center, field and officer workbenches, three React Native/Expo mobile apps, an Express API, and a FastAPI GIS/triage service. It supports civic issue reporting, ticket tracking, QR assets, water-tanker requests, Setu appointments, welfare-scheme directories, SLA monitoring, multilingual text, and offline mobile synchronization.

> **Demonstration status:** this is a prototype, not a live government deployment. Complaints, staff, bookings, coordinates, polygons, scheme rules, and operational metrics are demonstration data unless explicitly identified as official office information. No official endorsement is implied.

## Nagpur Division profile

The profile preserves the requested identity and designation:

- **Smt. Vijayalakshmi Prasanna Bidari, IAS**
- **Divisional Commissioner, Nagpur Division**
- Office landline: `0712-2532123`
- Office email: `divcom_nagpur@maharashtra.gov.in`
- Office address: Old Secretariat Building, Civil Lines, Nagpur-440001, Maharashtra

The official directory uses the shorter name **Smt. Vijayalakshmi Bidari, IAS**; the fuller name supplied for this workspace is retained separately. No unapproved portrait or personal biography is included.

Nagpur Division comprises **Nagpur, Wardha, Bhandara, Gondia, Chandrapur, and Gadchiroli**. The official administrative-setup page lists **31 sub-divisions, 64 talukas, 354 revenue circles, 2,112 Talathi sazas, and 8,720 revenue villages**.

Official sources:

- [Divisional Commissioner Office directory](https://divcomnagpur.maharashtra.gov.in/en/directory/)
- [Administrative setup](https://divcomnagpur.maharashtra.gov.in/en/about-department/administrative-setup/)
- [Contact office](https://divcomnagpur.maharashtra.gov.in/en/contact-us/)

## Application routes

The root URL redirects to the Nagpur application. All application routes are under `/nagpur`:

| Area | Routes |
|---|---|
| Citizen experience | `/nagpur`, `/nagpur/report`, `/nagpur/track`, `/nagpur/track/:ticketNo` |
| Commissioner profile | `/nagpur/profile` |
| QR tools | `/nagpur/qr` |
| Civic services | `/nagpur/tankers`, `/nagpur/setu`, `/nagpur/schemes`, `/nagpur/whatsapp` |
| Commissioner command center | `/nagpur/admin`, `/nagpur/admin/complaints`, `/nagpur/admin/gis`, `/nagpur/admin/sla`, `/nagpur/admin/officers`, `/nagpur/admin/services` |
| Staff workbenches | `/nagpur/field`, `/nagpur/officer` |

The web demonstration stores its browser-local records under `nagpur-samadhan-360-demo-v1`. The API and mobile apps use the separate Nagpur database and API workflows described below.

## Technology stack

| Layer | Technology |
|---|---|
| Web portal and admin | React, TypeScript, Vite, Tailwind CSS, Recharts, QR utilities |
| Mobile apps | React Native, Expo Router, Expo SQLite, camera, location, and notifications |
| API and real time | Node.js, Express, WebSocket, JWT, Multer, Helmet |
| GIS and triage | Python, FastAPI, Uvicorn |
| Database | MySQL 8.0 in deployment; local `node:sqlite` fallback for sandbox development |
| Cache and queue | Redis 7 in deployment; in-memory fallback when Redis is not configured |
| Infrastructure | Docker Compose, Kubernetes manifests, and AWS Mumbai Terraform examples |

## Quick start

### Local web, API, and intelligence services

```bash
cp .env.example .env
npm install
python3 -m venv services/intelligence/.venv
services/intelligence/.venv/bin/pip install -r services/intelligence/requirements.txt

# Run in three terminals:
npm run dev:intelligence
npm run dev:api
npm run dev:web
```

The web server listens on `0.0.0.0:5173`, the API on port `4000`, and the intelligence service on port `8001`. Open `/nagpur` after startup. The Vite development proxy forwards `/api`, `/uploads`, and `/ws` to the local API; browser code does not need a hardcoded backend origin.

A fresh local SQLite database is created from `services/api/src/db/seed.js` when the API starts with an empty database. To explicitly reseed a disposable development database:

```bash
npm run seed
```

### Docker stack

```bash
cp .env.example .env
# Replace all passwords and secrets before using this configuration.
docker compose up --build
```

Compose starts MySQL, Redis, FastAPI, the Node API, and the web container. Production frontend builds use a same-origin API by default; set `VITE_API_BASE_URL` only when a separately approved backend origin is required.

### Mobile apps

```bash
cd apps/mobile-citizen && npm install && npx expo start
cd apps/mobile-field   && npm install && npx expo start
cd apps/mobile-officer && npm install && npx expo start
```

Set `EXPO_PUBLIC_API_URL=http://<your-lan-ip>:4000` for a physical device or emulator. The default `10.0.2.2` address is for the Android emulator. Do not use a sandbox preview hostname as a device API address.

## Sandbox demo accounts

`DEMO_OTP_MODE=true` displays a six-digit OTP during local development. These are **sandbox identities and demonstration phone numbers**, not verified personal contact details for officeholders.

| Role | Demo phone | Demo name |
|---|---|---|
| Citizen | `9120111222` | Priya Kulkarni |
| Field staff | `9120333401` | Aarav Deshpande |
| District coordinator | `9120555601` | Amit Rao |
| Commissioner demo login | `9120999001` | Commissioner workspace administrator |

Useful demonstration records include tickets `NAG-2026-00101`, `NAG-2026-00102`, and `NAG-2026-00103`, and tanker request `TNK-NAG-2026-0301` with demo OTP `4821`.

## Documentation and validation

- [Nagpur application guide](docs/NAGPUR.md)
- [Architecture and integration notes](docs/ARCHITECTURE.md)

```bash
npm run typecheck:shared
npm run typecheck:web
npm run build:web
npm run test:api
```

The API test suite uses a temporary SQLite database. Its analytics and GIS tests require the FastAPI intelligence service to be running on port `8001`.

## Before a production deployment

1. Obtain approval for the platform name, branding, officeholder details, and any portrait.
2. Replace approximate district polygons with approved GIS boundaries and verify every place/asset coordinate.
3. Confirm the official service catalogue, fees, documents, scheme eligibility rules, and district contact details.
4. Configure authenticated OTP/SMS delivery, RBAC, secure uploads, backups, audit logging, and production secrets.
5. Configure an approved WhatsApp business number and Meta Cloud API credentials; until then, the included bot is a simulator. Set `APP_PUBLIC_URL` to the approved HTTPS origin when external messages need absolute tracking links.
6. Configure Google Maps or another approved mapping provider and verify API-key restrictions.
7. Validate accessibility, multilingual content, data-residency requirements, security testing, and operational support.
