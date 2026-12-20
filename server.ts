import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const COMPATIBLE_DONORS_FOR: Record<string, string[]> = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

const COMPATIBLE_RECIPIENTS_FOR: Record<string, string[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

const bloodGroupSchema = z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']);

const eligibilitySchema = z.object({
  age: z.coerce.number().int().min(10).max(110),
  weightKg: z.coerce.number().min(20).max(250).default(60),
  lastDonationDate: z.string().max(20).optional().default(''),
  recentIllness: z.enum(['true', 'false']).optional().default('false'),
  onAntibiotics: z.enum(['true', 'false']).optional().default('false'),
  newToDonation: z.enum(['true', 'false']).optional().default('false'),
});

const distanceMatrixSchema = z.object({
  origin: z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  }),
  targets: z
    .array(
      z.object({
        id: z.string().min(1).max(128),
        lat: z.number().min(-90).max(90),
        lng: z.number().min(-180).max(180),
      }),
    )
    .max(200),
});

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)) * 10) / 10;
}

const API_BLUEPRINT_DOCS = {
  name: 'BloodLink Smart Blood Bank Finder REST API',
  version: '1.0.0',
  authModel: 'Firebase Auth ID Token + Role-Based Firestore Security Rules (Donor, Patient, Blood Bank, Admin)',
  endpoints: [
    { method: 'GET', path: '/api/health', description: 'Service availability and uptime check.' },
    { method: 'GET', path: '/api/compatibility/:bloodGroup', description: 'ABO/Rh compatible donor and recipient lookup.' },
    { method: 'GET', path: '/api/eligibility/check', description: 'Clinical whole-blood donor eligibility calculator (age, weight, 90-day recovery window, medication screening).' },
    { method: 'POST', path: '/api/distance/matrix', description: 'Computes Haversine distances in km from an origin coordinate to up to 200 targets.' },
    { method: 'GET', path: '/api/docs', description: 'Returns structured REST endpoint and schema documentation.' },
    { method: 'GET', path: '/api/export/blueprints', description: 'Downloads the full reference package including MongoDB Mongoose schema equivalents and Android Kotlin/Compose integration checklist.' },
  ],
  mongodbSchemaEquivalents: [
    { collection: 'Users', fields: ['_id', 'role', 'fullName', 'city', 'language', 'theme', 'verified', 'blocked', 'passwordHash', 'createdAt', 'updatedAt'], indexes: ['email (unique)', 'role', 'city'] },
    { collection: 'Donors', fields: ['_id', 'userId (ref Users)', 'bloodGroup', 'age', 'city', 'area', 'location (2dsphere)', 'available', 'verified', 'lastDonationDate', 'totalDonations'], indexes: ['bloodGroup + available', 'location (2dsphere)'] },
    { collection: 'Patients', fields: ['_id', 'userId (ref Users)', 'preferredCity', 'emergencyContactConsent'], indexes: ['userId (unique)'] },
    { collection: 'BloodBanks', fields: ['_id', 'ownerUserId (ref Users)', 'name', 'licenseNumber', 'type', 'city', 'address', 'phone', 'location (2dsphere)', 'verified', 'emergencyReady', 'lowStockThreshold'], indexes: ['licenseNumber (unique)', 'location (2dsphere)', 'verified'] },
    { collection: 'BloodInventory', fields: ['_id', 'bankId (ref BloodBanks)', 'bloodGroup', 'unitsAvailable', 'updatedAt'], indexes: ['bankId + bloodGroup (unique)'] },
    { collection: 'BloodRequests', fields: ['_id', 'requesterId (ref Users)', 'patientName', 'bloodGroup', 'unitsNeeded', 'hospitalName', 'city', 'urgency', 'requiredDate', 'status', 'responderCount'], indexes: ['status + urgency', 'bloodGroup + city'] },
    { collection: 'Donations', fields: ['_id', 'donorId (ref Donors)', 'bankId (ref BloodBanks)', 'requestId (ref BloodRequests)', 'bloodGroup', 'units', 'donationDate', 'verifiedByBank'], indexes: ['donorId + donationDate', 'bankId'] },
    { collection: 'Notifications', fields: ['_id', 'recipientId (ref Users)', 'type', 'title', 'message', 'read', 'relatedId', 'createdAt'], indexes: ['recipientId + read + createdAt'] },
    { collection: 'Hospitals', fields: ['_id', 'bankId (ref BloodBanks)', 'department', 'emergencyPhone', 'is24x7'], indexes: ['city', 'is24x7'] },
    { collection: 'Reports', fields: ['_id', 'reporterId (ref Users)', 'category', 'targetType', 'targetId', 'subject', 'description', 'status', 'adminNote'], indexes: ['status + createdAt'] },
  ],
  androidBuildGuide: [
    '1. Open the Android Kotlin + Jetpack Compose project in Android Studio Hedgehog or newer.',
    '2. Add google-services.json from the Firebase console and enable Firebase Auth + Firestore + FCM.',
    '3. Configure Retrofit/OkHttp pointing to your deployed BloodLink Express API base URL over HTTPS.',
    '4. Request ACCESS_FINE_LOCATION and POST_NOTIFICATIONS runtime permissions safely.',
    '5. Build signed APK: Build -> Generate Signed Bundle / APK -> APK -> release keystore.',
  ],
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      frameguard: false,
    }),
  );
  app.use(express.json({ limit: '100kb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 120,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please wait a moment and try again.' },
  });

  app.use('/api', apiLimiter);

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'BloodLink API', timestamp: new Date().toISOString() });
  });

  app.get('/api/compatibility/:bloodGroup', (req, res) => {
    const parsed = bloodGroupSchema.safeParse(decodeURIComponent(req.params.bloodGroup));
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid blood group. Use one of A+, A-, B+, B-, AB+, AB-, O+, O-.' });
      return;
    }
    const group = parsed.data;
    res.json({
      bloodGroup: group,
      canReceiveFrom: COMPATIBLE_DONORS_FOR[group],
      canDonateTo: COMPATIBLE_RECIPIENTS_FOR[group],
      isUniversalDonor: group === 'O-',
      isUniversalRecipient: group === 'AB+',
    });
  });

  app.get('/api/eligibility/check', (req, res) => {
    const parsed = eligibilitySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid eligibility parameters.', details: parsed.error.flatten() });
      return;
    }
    const { age, weightKg, lastDonationDate, recentIllness, onAntibiotics, newToDonation } = parsed.data;
    const isFirstTime = newToDonation === 'true';
    const blockers: string[] = [];

    if (age < 18 || age > 65) blockers.push('Age must be between 18 and 65 years.');
    if (weightKg < 45) blockers.push('Minimum body weight for whole blood donation is 45 kg.');
    if (recentIllness === 'true') blockers.push('Wait at least 14 days after recovering from fever or infection.');
    if (onAntibiotics === 'true') blockers.push('Complete your antibiotic course and wait 7 days before donating.');

    let daysRemaining = 0;
    let nextEligibleDate = new Date().toISOString().slice(0, 10);
    if (!isFirstTime && lastDonationDate) {
      const last = new Date(lastDonationDate);
      if (!Number.isNaN(last.getTime())) {
        const next = new Date(last.getTime() + 90 * 24 * 60 * 60 * 1000);
        const diffMs = next.getTime() - Date.now();
        daysRemaining = Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
        if (daysRemaining > 0) {
          nextEligibleDate = next.toISOString().slice(0, 10);
          blockers.push(`Complete the 90-day recovery window (${daysRemaining} days remaining).`);
        }
      }
    }

    res.json({
      eligible: blockers.length === 0,
      daysRemaining,
      nextEligibleDate,
      blockers,
      advice:
        blockers.length === 0
          ? isFirstTime
            ? 'Welcome, first-time donor! You appear eligible to donate whole blood. Final hemoglobin and blood pressure screening occurs at the blood bank.'
            : 'You appear eligible to donate whole blood. Final hemoglobin and blood pressure screening occurs at the blood bank.'
          : 'You are temporarily deferred based on the details provided. Review the guidance below.',
    });
  });

  app.post('/api/distance/matrix', (req, res) => {
    const parsed = distanceMatrixSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid coordinate payload.', details: parsed.error.flatten() });
      return;
    }
    const { origin, targets } = parsed.data;
    const distances = targets
      .map((t) => ({
        id: t.id,
        distanceKm: haversineKm(origin.lat, origin.lng, t.lat, t.lng),
      }))
      .sort((a, b) => a.distanceKm - b.distanceKm);
    res.json({ distances });
  });

  app.get('/api/docs', (_req, res) => {
    res.json(API_BLUEPRINT_DOCS);
  });

  app.get('/api/export/blueprints', (_req, res) => {
    res.setHeader('Content-Disposition', 'attachment; filename="bloodlink-project-blueprints.json"');
    res.json(API_BLUEPRINT_DOCS);
  });

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BloodLink server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start BloodLink server:', err);
  process.exit(1);
});
