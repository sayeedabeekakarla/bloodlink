export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'] as const;
export type BloodGroup = (typeof BLOOD_GROUPS)[number];

export type UserRole = 'donor' | 'patient' | 'blood_bank' | 'admin';
export type Language = 'en' | 'te';
export type ThemeMode = 'light' | 'dark';
export type RequestUrgency = 'critical' | 'urgent' | 'standard';
export type RequestStatus = 'open' | 'responding' | 'fulfilled' | 'cancelled';
export type ReportCategory = 'complaint' | 'suspicious_account' | 'feedback' | 'support';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';

export type BloodInventoryMap = Record<BloodGroup, number>;

export interface UserAccount {
  uid: string;
  role: UserRole;
  fullName: string;
  city: string;
  language: Language;
  theme: ThemeMode;
  verified: boolean;
  blocked: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserPrivateContact {
  uid: string;
  email: string;
  phone: string;
  address: string;
  updatedAt?: unknown;
}

export interface DonorProfile {
  id?: string;
  uid: string;
  displayName: string;
  bloodGroup: BloodGroup;
  age: number;
  city: string;
  area: string;
  lat: number;
  lng: number;
  available: boolean;
  verified: boolean;
  blocked: boolean;
  lastDonationDate: string; // YYYY-MM-DD or ''
  totalDonations: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BloodBank {
  id?: string;
  ownerUid: string;
  name: string;
  licenseNumber: string;
  type: 'blood_bank' | 'hospital';
  city: string;
  address: string;
  phone: string;
  operatingHours: string;
  lat: number;
  lng: number;
  verified: boolean;
  blocked: boolean;
  emergencyReady: boolean;
  lowStockThreshold: number;
  inventory: BloodInventoryMap;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface BloodRequest {
  id?: string;
  requesterUid: string;
  requesterName: string;
  patientName: string;
  bloodGroup: BloodGroup;
  unitsNeeded: number;
  hospitalName: string;
  city: string;
  area: string;
  lat: number;
  lng: number;
  urgency: RequestUrgency;
  requiredDate: string;
  notes: string;
  status: RequestStatus;
  responderCount: number;
  acceptedByUid: string;
  acceptedByName: string;
  acceptedByType: '' | 'donor' | 'blood_bank';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RequestResponse {
  id?: string;
  requestId: string;
  responderUid: string;
  responderName: string;
  responderType: 'donor' | 'blood_bank';
  decision: 'accepted' | 'declined';
  note: string;
  consentToShareContact: boolean;
  createdAt?: unknown;
}

export interface ContactConsent {
  id?: string;
  requestId: string;
  requesterUid: string;
  responderUid: string;
  senderUid: string;
  senderName: string;
  phone: string;
  email: string;
  createdAt?: unknown;
}

export interface DonationRecord {
  id?: string;
  donorUid: string;
  donorName: string;
  bloodGroup: BloodGroup;
  bankId: string;
  bankOwnerUid: string;
  bankName: string;
  units: number;
  donationDate: string;
  notes: string;
  verifiedByBank: boolean;
  requestId: string;
  createdAt?: unknown;
}

export interface NotificationItem {
  id?: string;
  recipientUid: string;
  senderUid: string;
  title: string;
  message: string;
  type: 'request' | 'response' | 'verification' | 'low_stock' | 'system';
  read: boolean;
  relatedId: string;
  createdAt?: unknown;
}

export interface SupportReport {
  id?: string;
  reporterUid: string;
  reporterName: string;
  category: ReportCategory;
  targetType: 'none' | 'donor' | 'blood_bank' | 'request' | 'user';
  targetId: string;
  subject: string;
  description: string;
  status: ReportStatus;
  adminNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export const EMPTY_INVENTORY: BloodInventoryMap = {
  'A+': 0,
  'A-': 0,
  'B+': 0,
  'B-': 0,
  'AB+': 0,
  'AB-': 0,
  'O+': 0,
  'O-': 0,
};

// Who can donate red blood cells TO a given recipient group
export const COMPATIBLE_DONORS_FOR: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

// Who a given donor group can donate red blood cells TO
export const COMPATIBLE_RECIPIENTS_FOR: Record<BloodGroup, BloodGroup[]> = {
  'O-': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  'O+': ['O+', 'A+', 'B+', 'AB+'],
  'A-': ['A-', 'A+', 'AB-', 'AB+'],
  'A+': ['A+', 'AB+'],
  'B-': ['B-', 'B+', 'AB-', 'AB+'],
  'B+': ['B+', 'AB+'],
  'AB-': ['AB-', 'AB+'],
  'AB+': ['AB+'],
};

export interface CityPreset {
  name: string;
  state: string;
  lat: number;
  lng: number;
}

export const CITY_PRESETS: CityPreset[] = [
  { name: 'Anantapur', state: 'Andhra Pradesh', lat: 14.6819, lng: 77.6006 },
  { name: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { name: 'Vijayawada', state: 'Andhra Pradesh', lat: 16.5062, lng: 80.648 },
  { name: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  { name: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192 },
  { name: 'Kurnool', state: 'Andhra Pradesh', lat: 15.8281, lng: 78.0373 },
  { name: 'Guntur', state: 'Andhra Pradesh', lat: 16.3067, lng: 80.4365 },
  { name: 'Warangal', state: 'Telangana', lat: 17.9689, lng: 79.5941 },
  { name: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { name: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
];

export const ADMIN_EMAIL = '254g1a47e4@srit.ac.in';

export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export function sanitizeId(input: string): string {
  return input.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
}

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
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

export function calculateEligibility(lastDonationDate: string, age: number): {
  eligible: boolean;
  daysRemaining: number;
  nextEligibleDate: string;
  reason: string;
} {
  if (age < 18 || age > 65) {
    return {
      eligible: false,
      daysRemaining: 0,
      nextEligibleDate: '',
      reason: 'Donors must be between 18 and 65 years old.',
    };
  }
  if (!lastDonationDate) {
    return {
      eligible: true,
      daysRemaining: 0,
      nextEligibleDate: new Date().toISOString().slice(0, 10),
      reason: 'No recent donation recorded. Eligible to donate whole blood.',
    };
  }
  const last = new Date(lastDonationDate);
  if (Number.isNaN(last.getTime())) {
    return {
      eligible: true,
      daysRemaining: 0,
      nextEligibleDate: new Date().toISOString().slice(0, 10),
      reason: 'Eligible pending screening at the blood bank.',
    };
  }
  const next = new Date(last.getTime() + 90 * 24 * 60 * 60 * 1000);
  const today = new Date();
  const diffMs = next.getTime() - today.getTime();
  const daysRemaining = Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
  return {
    eligible: daysRemaining === 0,
    daysRemaining,
    nextEligibleDate: next.toISOString().slice(0, 10),
    reason:
      daysRemaining === 0
        ? '90-day recovery window complete. Ready to donate whole blood.'
        : `Wait ${daysRemaining} more days to complete the 90-day recovery interval.`,
  };
}
