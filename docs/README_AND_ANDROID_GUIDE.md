# BloodLink — Smart Blood Bank Finder

A full-stack healthcare platform connecting **Blood Donors**, **Patients / Blood Requesters**, **Hospitals / Blood Banks**, and **Administrators**.

## Implemented Architecture
- **Frontend**: React 19, TypeScript, Tailwind CSS v4 (Light & Dark modes + English & Telugu multilingual interface), Leaflet + OpenStreetMap interactive map, Recharts analytics.
- **Backend**: Express.js (`server.ts`) with `helmet`, `express-rate-limit`, Zod request validation, and REST utility endpoints.
- **Database & Auth**: Firebase Firestore (Enterprise) with strict Eight-Pillars `firestore.rules` + Google Authentication (`firebase-applet-config.json`).

## Firestore Collections (MongoDB Equivalent Mapping)
| Firestore Path | MongoDB Collection Equivalent | Access & Privacy |
|---|---|---|
| `/users/{uid}` | `Users` | Owner/Admin read; role locked |
| `/users/{uid}/private/contact` | `Users.privateContact` | Strict PII isolation (owner/admin only) |
| `/donors/{donorId}` | `Donors` | Non-PII discovery card with approximate coordinates |
| `/bloodBanks/{bankId}` | `BloodBanks` + `BloodInventory` | Public directory with 8-group stock map (0–10000 bounded) |
| `/bloodRequests/{requestId}` | `BloodRequests` | Real-time status (`open` → `responding` → `fulfilled`/`cancelled`) |
| `/bloodRequests/{id}/responses/{respId}` | `BloodRequests.responses` | Donor/Bank accept or decline |
| `/bloodRequests/{id}/consents/{consentId}` | `BloodRequests.consents` | Explicit consent-gated contact exchange |
| `/donations/{donationId}` | `Donations` | Donor, owning blood bank, and admin only |
| `/notifications/{notificationId}` | `Notifications` | Recipient-scoped real-time alerts |
| `/reports/{reportId}` | `Reports` | Complaints, suspicious account flags, support tickets |

## REST API Endpoints (`server.ts`)
- `GET /api/health` — Service health status.
- `GET /api/compatibility/:bloodGroup` — ABO/Rh red-blood-cell compatibility lookup.
- `GET /api/eligibility/check` — Whole-blood donor eligibility calculator (`age`, `weightKg`, `lastDonationDate`, `recentIllness`, `onAntibiotics`).
- `POST /api/distance/matrix` — Haversine distance calculator (km).
- `GET /api/docs` — Structured REST API + MongoDB Mongoose schema documentation.
- `GET /api/export/blueprints` — Downloadable JSON blueprint bundle for major project submission.

## Testing Workflows
1. **Workflow A (Patient)**: Sign in → select `Patient / Requester` → open `Find Blood` or `Live Map` → filter by blood group/distance → submit an emergency blood request → verify status updates live when a donor/bank responds.
2. **Workflow B (Donor)**: Sign in → select `Blood Donor` → toggle availability → run the `Eligibility Calculator` → accept a matching request with contact consent → record a donation and verify recovery countdown updates.
3. **Workflow C (Blood Bank & Admin)**: Register a `Hospital / Blood Bank` → sign in as Administrator (`254g1a47e4@srit.ac.in`) → click `Load Regional Directory` (once) and verify the blood bank → blood bank updates live 8-group stock and sees low-stock warnings.

## Android APK Packaging Guide (Major Project Companion)
Use the downloaded blueprint pack (`Support -> Download JSON`) with a Kotlin + Jetpack Compose project:
1. Create a Compose app in Android Studio and add `google-services.json` from the same Firebase project.
2. Enable `Firebase Auth`, `Cloud Firestore`, and `Firebase Cloud Messaging (FCM)`.
3. Mirror the Firestore paths and validation bounds from `firebase-blueprint.json`.
4. Point Retrofit to your deployed BloodLink Express server over HTTPS for `/api/eligibility/check` and `/api/compatibility/:bloodGroup`.
5. Build signed APK via **Build → Generate Signed Bundle / APK → APK**.
