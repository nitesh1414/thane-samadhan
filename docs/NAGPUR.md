# Nagpur Samadhan 360 — application guide

## Purpose

`Nagpur Samadhan 360` is the main application in this branch for **Smt. Vijayalakshmi Prasanna Bidari, IAS, Divisional Commissioner, Nagpur Division**. It is a Nagpur-only demonstration of civic intake, ticket tracking, QR assets, field verification, SLA escalation, service requests, and an executive command center.

`/nagpur` is the application root experience; `/` redirects there. This branch does not retain a second civic portal.

## Routes

| Area | Routes |
|---|---|
| Official profile | `/nagpur/profile` |
| Citizen portal | `/nagpur`, `/nagpur/report`, `/nagpur/track`, `/nagpur/track/:ticketNo` |
| QR tools | `/nagpur/qr` |
| Civic services | `/nagpur/tankers`, `/nagpur/setu`, `/nagpur/schemes`, `/nagpur/whatsapp` |
| Commissioner command center | `/nagpur/admin`, `/nagpur/admin/complaints`, `/nagpur/admin/gis`, `/nagpur/admin/sla`, `/nagpur/admin/officers`, `/nagpur/admin/services` |
| Staff workbenches | `/nagpur/field`, `/nagpur/officer` |

## Official information used

The following public information was checked against the Divisional Commissioner Office Nagpur website:

- Official directory name: **Smt. Vijayalakshmi Bidari, IAS**.
- Requested fuller workspace name: **Smt. Vijayalakshmi Prasanna Bidari, IAS**.
- Designation: **Divisional Commissioner, Nagpur Division**.
- Office landline: `0712-2532123`.
- Office email: `divcom_nagpur@maharashtra.gov.in`.
- Address: Old Secretariat Building, Civil Lines, Nagpur-440001, Maharashtra.
- Districts: Nagpur, Wardha, Bhandara, Gondia, Chandrapur, and Gadchiroli.
- Administrative totals: 31 sub-divisions, 64 talukas, 354 revenue circles, 2,112 Talathi sazas, and 8,720 revenue villages.

District village counts used in the profile are Nagpur 1,956; Wardha 1,387; Bhandara 898; Gondia 955; Chandrapur 1,836; and Gadchiroli 1,688.

Sources:

- [Official directory](https://divcomnagpur.maharashtra.gov.in/en/directory/)
- [Administrative setup](https://divcomnagpur.maharashtra.gov.in/en/about-department/administrative-setup/)
- [Contact office](https://divcomnagpur.maharashtra.gov.in/en/contact-us/)

No portrait is shipped in this demonstration. An approved official photograph can be added during a future authorized branding update.

## Demonstration data and persistence

The web workspace stores its demonstration state in browser `localStorage` under:

```text
nagpur-samadhan-360-demo-v1
```

It contains sample complaints, tanker requests, Setu appointments, scheme-interest records, and optionally resized photo evidence. The admin **Reset Demo Data** action restores the original samples.

The Express API has a separate seed in `services/api/src/db/seed.js` with six districts, nine civic categories, demonstration users, complaints, QR assets, tankers, schemes, Setu centers, and appointments. A local SQLite database is used when MySQL is unavailable; MySQL is the deployment target.

**These are not live government records.** The WhatsApp page is a browser simulator, GIS polygons are schematic approximations, and scheme eligibility rules are illustrative. Demo phone numbers are not verified personal contact details. District population is `NULL` because no approved demographic values were supplied; database initialization converts legacy zero placeholders to `NULL`, retains verified nonzero values, and upgrades the legacy `prabhaag_office_address` column to `district_office_address`.

## GIS and mapping

`services/intelligence/app/wards_geojson.py` contains six simplified district polygons for demonstration point-in-polygon routing. The legacy database table name `wards` is retained only for API compatibility; its records represent Nagpur Division districts in this application. Replace the polygons and place directory with approved GIS data before production use.

The web GIS view is a schematic district view, not an official cadastral map.

## WhatsApp and contact configuration

The web WhatsApp page and API `/simulate` endpoint demonstrate conversation flows without sending a real message. A production WhatsApp integration requires an approved business number, Meta Cloud API credentials, webhook verification, and HMAC signing. Set `APP_PUBLIC_URL` to an approved HTTPS origin when external messages need absolute tracking links; blank produces same-origin relative links. The official office landline is provided for contact; it is not represented as a verified WhatsApp number.

## Implementation map

- `apps/web/src/nagpur/config.ts` — office details, six districts, categories, assets, and demo directories.
- `apps/web/src/nagpur/types.ts` — Nagpur domain models.
- `apps/web/src/nagpur/data.ts` — browser demonstration seed records.
- `apps/web/src/nagpur/NagpurDataContext.tsx` — local persistence and complaint/service mutations.
- `apps/web/src/nagpur/NagpurLayout.tsx` — Nagpur navigation and footer.
- `apps/web/src/nagpur/NagpurAdminPage.tsx` — executive analytics, queue, GIS, SLA, and service oversight.
- `apps/web/src/nagpur/NagpurStaffPage.tsx` — field/officer workflows with offline queue simulation.
- `services/api/src/db/seed.js` — API demonstration dataset.
- `services/intelligence/app/wards_geojson.py` — approximate district GIS data.
- `packages/shared/src/constants.ts` — shared Nagpur center, demo accounts, and QR parsing.

## Validation

```bash
npm run typecheck:shared
npm run typecheck:web
npm run build:web
npm run test:api
```

The API analytics test requires the FastAPI intelligence service to be running on port `8001`.
