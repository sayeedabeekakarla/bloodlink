import {
  addDoc,
  collection,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  ADMIN_EMAIL,
  type BloodBank,
  type BloodGroup,
  type BloodInventoryMap,
  type BloodRequest,
  type ContactConsent,
  type DonationRecord,
  type DonorProfile,
  type Language,
  type NotificationItem,
  type ReportCategory,
  type ReportStatus,
  type RequestResponse,
  type RequestStatus,
  type RequestUrgency,
  type SupportReport,
  type ThemeMode,
  type UserAccount,
  type UserPrivateContact,
  type UserRole,
} from '../types/bloodlink';

function safeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`;
}

export async function getUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function getUserPrivateContact(uid: string): Promise<UserPrivateContact | null> {
  const path = `users/${uid}/private/contact`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'contact'));
    return snap.exists() ? (snap.data() as UserPrivateContact) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerUserProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  role: Exclude<UserRole, 'admin'> | 'admin';
  language: Language;
  theme: ThemeMode;
  bloodGroup?: BloodGroup;
  age?: number;
  area?: string;
  lat: number;
  lng: number;
  lastDonationDate?: string;
  bankName?: string;
  licenseNumber?: string;
  bankType?: 'blood_bank' | 'hospital';
  operatingHours?: string;
}): Promise<UserAccount> {
  const isAdminEmail = params.email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const effectiveRole: UserRole = isAdminEmail && params.role === 'admin' ? 'admin' : params.role === 'admin' ? 'patient' : params.role;

  const userDoc = {
    uid: params.uid,
    role: effectiveRole,
    fullName: params.fullName.trim().slice(0, 80),
    city: params.city.trim().slice(0, 60),
    language: params.language,
    theme: params.theme,
    verified: isAdminEmail && effectiveRole === 'admin',
    blocked: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const contactDoc = {
    uid: params.uid,
    email: params.email.trim().slice(0, 160),
    phone: params.phone.trim().slice(0, 20),
    address: params.address.trim().slice(0, 240),
    updatedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'users', params.uid), userDoc);
    batch.set(doc(db, 'users', params.uid, 'private', 'contact'), contactDoc);

    if (effectiveRole === 'donor') {
      batch.set(doc(db, 'donors', params.uid), {
        uid: params.uid,
        displayName: params.fullName.trim().slice(0, 80),
        bloodGroup: params.bloodGroup || 'O+',
        age: Math.min(65, Math.max(18, Math.round(params.age || 22))),
        city: params.city.trim().slice(0, 60),
        area: (params.area || params.city).trim().slice(0, 80),
        lat: Number(params.lat.toFixed(3)), // Approximate location for donor privacy
        lng: Number(params.lng.toFixed(3)),
        available: true,
        verified: false,
        blocked: false,
        lastDonationDate: (params.lastDonationDate || '').slice(0, 20),
        totalDonations: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    if (effectiveRole === 'blood_bank') {
      const bankId = `bank_${params.uid}`;
      batch.set(doc(db, 'bloodBanks', bankId), {
        ownerUid: params.uid,
        name: (params.bankName || params.fullName).trim().slice(0, 120),
        licenseNumber: (params.licenseNumber || `LIC-${Date.now().toString().slice(-6)}`).trim().slice(0, 48),
        type: params.bankType || 'blood_bank',
        city: params.city.trim().slice(0, 60),
        address: (params.address || params.city).trim().slice(0, 240),
        phone: (params.phone || '0000000000').trim().slice(0, 20),
        operatingHours: (params.operatingHours || '24x7 Emergency').trim().slice(0, 60),
        lat: params.lat,
        lng: params.lng,
        verified: false,
        blocked: false,
        emergencyReady: true,
        lowStockThreshold: 5,
        inventory: { 'A+': 0, 'A-': 0, 'B+': 0, 'B-': 0, 'AB+': 0, 'AB-': 0, 'O+': 0, 'O-': 0 },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return userDoc as UserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${params.uid}`);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserAccount, 'fullName' | 'city' | 'language' | 'theme'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function updatePrivateContact(
  uid: string,
  contact: { email: string; phone: string; address: string },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid, 'private', 'contact'), {
      email: contact.email.trim().slice(0, 160),
      phone: contact.phone.trim().slice(0, 20),
      address: contact.address.trim().slice(0, 240),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}/private/contact`);
  }
}

export async function updateDonorProfile(
  uid: string,
  updates: Partial<Pick<DonorProfile, 'displayName' | 'bloodGroup' | 'age' | 'city' | 'area' | 'lat' | 'lng' | 'available' | 'lastDonationDate' | 'totalDonations'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'donors', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donors/${uid}`);
  }
}

export async function getDonorProfile(uid: string): Promise<DonorProfile | null> {
  try {
    const snap = await getDoc(doc(db, 'donors', uid));
    return snap.exists() ? ({ id: snap.id, ...(snap.data() as DonorProfile) }) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `donors/${uid}`);
  }
}

export async function listDonors(): Promise<DonorProfile[]> {
  try {
    const q = query(collection(db, 'donors'), where('blocked', '==', false), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as DonorProfile) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donors');
  }
}

export async function listBloodBanks(isAdminView = false): Promise<BloodBank[]> {
  try {
    const q = isAdminView
      ? query(collection(db, 'bloodBanks'), limit(100))
      : query(collection(db, 'bloodBanks'), where('blocked', '==', false), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as BloodBank) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bloodBanks');
  }
}

export async function getOwnedBloodBank(ownerUid: string): Promise<BloodBank | null> {
  try {
    const q = query(collection(db, 'bloodBanks'), where('ownerUid', '==', ownerUid), limit(1));
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0];
    return { id: d.id, ...(d.data() as BloodBank) };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bloodBanks');
  }
}

export async function updateBloodBankInventory(
  bankId: string,
  inventory: BloodInventoryMap,
  lowStockThreshold?: number,
): Promise<void> {
  const sanitized: BloodInventoryMap = {
    'A+': Math.max(0, Math.min(10000, Math.round(inventory['A+'] || 0))),
    'A-': Math.max(0, Math.min(10000, Math.round(inventory['A-'] || 0))),
    'B+': Math.max(0, Math.min(10000, Math.round(inventory['B+'] || 0))),
    'B-': Math.max(0, Math.min(10000, Math.round(inventory['B-'] || 0))),
    'AB+': Math.max(0, Math.min(10000, Math.round(inventory['AB+'] || 0))),
    'AB-': Math.max(0, Math.min(10000, Math.round(inventory['AB-'] || 0))),
    'O+': Math.max(0, Math.min(10000, Math.round(inventory['O+'] || 0))),
    'O-': Math.max(0, Math.min(10000, Math.round(inventory['O-'] || 0))),
  };
  try {
    const payload: Record<string, unknown> = {
      inventory: sanitized,
      updatedAt: serverTimestamp(),
    };
    if (typeof lowStockThreshold === 'number') {
      payload.lowStockThreshold = Math.max(1, Math.min(100, Math.round(lowStockThreshold)));
    }
    await updateDoc(doc(db, 'bloodBanks', bankId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bloodBanks/${bankId}`);
  }
}

export async function updateBloodBankProfile(
  bankId: string,
  updates: Partial<Pick<BloodBank, 'name' | 'licenseNumber' | 'type' | 'city' | 'address' | 'phone' | 'operatingHours' | 'lat' | 'lng' | 'emergencyReady' | 'lowStockThreshold'>>,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'bloodBanks', bankId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bloodBanks/${bankId}`);
  }
}

export async function createBloodRequest(params: {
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
}): Promise<string> {
  const id = safeId('req');
  try {
    await setDoc(doc(db, 'bloodRequests', id), {
      requesterUid: params.requesterUid,
      requesterName: params.requesterName.trim().slice(0, 80),
      patientName: params.patientName.trim().slice(0, 80),
      bloodGroup: params.bloodGroup,
      unitsNeeded: Math.max(1, Math.min(20, Math.round(params.unitsNeeded))),
      hospitalName: params.hospitalName.trim().slice(0, 120),
      city: params.city.trim().slice(0, 60),
      area: params.area.trim().slice(0, 80),
      lat: params.lat,
      lng: params.lng,
      urgency: params.urgency,
      requiredDate: params.requiredDate.slice(0, 20),
      notes: params.notes.trim().slice(0, 400),
      status: 'open',
      responderCount: 0,
      acceptedByUid: '',
      acceptedByName: '',
      acceptedByType: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bloodRequests/${id}`);
  }
}

export async function updateBloodRequestStatus(
  requestId: string,
  status: RequestStatus,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'bloodRequests', requestId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bloodRequests/${requestId}`);
  }
}

export async function respondToBloodRequest(params: {
  requestId: string;
  requesterUid: string;
  responderUid: string;
  responderName: string;
  responderType: 'donor' | 'blood_bank';
  decision: 'accepted' | 'declined';
  note: string;
  consentToShareContact: boolean;
  contactPhone?: string;
  contactEmail?: string;
}): Promise<void> {
  const responseId = `resp_${params.responderUid}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'bloodRequests', params.requestId, 'responses', responseId), {
      requestId: params.requestId,
      responderUid: params.responderUid,
      responderName: params.responderName.trim().slice(0, 120),
      responderType: params.responderType,
      decision: params.decision,
      note: params.note.trim().slice(0, 240),
      consentToShareContact: params.consentToShareContact,
      createdAt: serverTimestamp(),
    });

    if (params.decision === 'accepted') {
      batch.update(doc(db, 'bloodRequests', params.requestId), {
        status: 'responding',
        responderCount: increment(1),
        acceptedByUid: params.responderUid,
        acceptedByName: params.responderName.trim().slice(0, 120),
        acceptedByType: params.responderType,
        updatedAt: serverTimestamp(),
      });

      if (params.consentToShareContact && (params.contactPhone || params.contactEmail)) {
        const consentId = `consent_${params.responderUid}`;
        batch.set(doc(db, 'bloodRequests', params.requestId, 'consents', consentId), {
          requestId: params.requestId,
          requesterUid: params.requesterUid,
          responderUid: params.responderUid,
          senderUid: params.responderUid,
          senderName: params.responderName.trim().slice(0, 120),
          phone: (params.contactPhone || '').trim().slice(0, 20),
          email: (params.contactEmail || '').trim().slice(0, 160),
          createdAt: serverTimestamp(),
        });
      }

      const notifId = safeId('notif');
      batch.set(doc(db, 'notifications', notifId), {
        recipientUid: params.requesterUid,
        senderUid: params.responderUid,
        title: `${params.responderName} responded`,
        message: `${params.responderName} (${params.responderType === 'blood_bank' ? 'Blood Bank' : 'Donor'}) accepted your blood request.${params.consentToShareContact ? ' Contact details shared with consent.' : ''}`,
        type: 'response',
        read: false,
        relatedId: params.requestId,
        createdAt: serverTimestamp(),
      });
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `bloodRequests/${params.requestId}/responses`);
  }
}

export async function shareRequesterContactConsent(params: {
  requestId: string;
  requesterUid: string;
  responderUid: string;
  senderName: string;
  phone: string;
  email: string;
}): Promise<void> {
  const consentId = `consent_req_${params.requesterUid}`;
  try {
    await setDoc(doc(db, 'bloodRequests', params.requestId, 'consents', consentId), {
      requestId: params.requestId,
      requesterUid: params.requesterUid,
      responderUid: params.responderUid,
      senderUid: params.requesterUid,
      senderName: params.senderName.trim().slice(0, 120),
      phone: params.phone.trim().slice(0, 20),
      email: params.email.trim().slice(0, 160),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bloodRequests/${params.requestId}/consents`);
  }
}

export async function getRequestResponses(requestId: string): Promise<RequestResponse[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bloodRequests', requestId, 'responses'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as RequestResponse) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `bloodRequests/${requestId}/responses`);
  }
}

export async function getRequestConsents(requestId: string): Promise<ContactConsent[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bloodRequests', requestId, 'consents'), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as ContactConsent) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, `bloodRequests/${requestId}/consents`);
  }
}

export async function recordDonation(params: {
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
  requestId?: string;
  updateDonorStats?: boolean;
}): Promise<string> {
  const id = safeId('don');
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'donations', id), {
      donorUid: params.donorUid,
      donorName: params.donorName.trim().slice(0, 80),
      bloodGroup: params.bloodGroup,
      bankId: params.bankId.slice(0, 128),
      bankOwnerUid: params.bankOwnerUid.slice(0, 128),
      bankName: params.bankName.trim().slice(0, 120),
      units: Math.max(1, Math.min(5, Math.round(params.units))),
      donationDate: params.donationDate.slice(0, 20),
      notes: params.notes.trim().slice(0, 240),
      verifiedByBank: params.verifiedByBank,
      requestId: (params.requestId || '').slice(0, 128),
      createdAt: serverTimestamp(),
    });
    if (params.updateDonorStats) {
      batch.update(doc(db, 'donors', params.donorUid), {
        lastDonationDate: params.donationDate.slice(0, 20),
        totalDonations: increment(1),
        available: false,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `donations/${id}`);
  }
}

export async function createNotification(params: {
  recipientUid: string;
  senderUid: string;
  title: string;
  message: string;
  type: NotificationItem['type'];
  relatedId?: string;
}): Promise<void> {
  const id = safeId('notif');
  try {
    await setDoc(doc(db, 'notifications', id), {
      recipientUid: params.recipientUid,
      senderUid: params.senderUid,
      title: params.title.trim().slice(0, 100),
      message: params.message.trim().slice(0, 300),
      type: params.type,
      read: false,
      relatedId: (params.relatedId || '').slice(0, 128),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `notifications/${id}`);
  }
}

export async function markNotificationRead(id: string): Promise<void> {
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `notifications/${id}`);
  }
}

export async function createSupportReport(params: {
  reporterUid: string;
  reporterName: string;
  category: ReportCategory;
  targetType: SupportReport['targetType'];
  targetId: string;
  subject: string;
  description: string;
}): Promise<string> {
  const id = safeId('rep');
  try {
    await setDoc(doc(db, 'reports', id), {
      reporterUid: params.reporterUid,
      reporterName: params.reporterName.trim().slice(0, 80),
      category: params.category,
      targetType: params.targetType,
      targetId: params.targetId.slice(0, 128),
      subject: params.subject.trim().slice(0, 120),
      description: params.description.trim().slice(0, 800),
      status: 'open',
      adminNote: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `reports/${id}`);
  }
}

// Admin operations
export async function adminListUsers(): Promise<UserAccount[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(150)));
    return snap.docs.map((d) => d.data() as UserAccount);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'users');
  }
}

export async function adminListAllDonors(): Promise<DonorProfile[]> {
  try {
    const snap = await getDocs(query(collection(db, 'donors'), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as DonorProfile) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donors');
  }
}

export async function adminListReports(): Promise<SupportReport[]> {
  try {
    const snap = await getDocs(query(collection(db, 'reports'), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as SupportReport) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'reports');
  }
}

export async function adminUpdateBloodBankModeration(
  bankId: string,
  ownerUid: string,
  adminUid: string,
  updates: { verified?: boolean; blocked?: boolean },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'bloodBanks', bankId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    if (typeof updates.verified === 'boolean' && !ownerUid.startsWith('demo_')) {
      await createNotification({
        recipientUid: ownerUid,
        senderUid: adminUid,
        title: updates.verified ? 'Blood bank verified' : 'Verification updated',
        message: updates.verified
          ? 'Your blood bank has been verified by the BloodLink administrator and is now highlighted to patients.'
          : 'Your blood bank verification status was updated by an administrator.',
        type: 'verification',
        relatedId: bankId,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bloodBanks/${bankId}`);
  }
}

export async function adminUpdateDonorModeration(
  donorId: string,
  adminUid: string,
  updates: { verified?: boolean; blocked?: boolean },
): Promise<void> {
  try {
    await updateDoc(doc(db, 'donors', donorId), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
    if (typeof updates.verified === 'boolean' && !donorId.startsWith('demo_')) {
      await createNotification({
        recipientUid: donorId,
        senderUid: adminUid,
        title: updates.verified ? 'Donor profile verified' : 'Donor verification updated',
        message: updates.verified
          ? 'Your donor account has been verified by BloodLink administration.'
          : 'Your donor verification status was updated.',
        type: 'verification',
        relatedId: donorId,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `donors/${donorId}`);
  }
}

export async function adminUpdateUserBlock(uid: string, blocked: boolean): Promise<void> {
  try {
    await updateDoc(doc(db, 'users', uid), {
      blocked,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${uid}`);
  }
}

export async function adminUpdateReport(
  reportId: string,
  status: ReportStatus,
  adminNote: string,
): Promise<void> {
  try {
    await updateDoc(doc(db, 'reports', reportId), {
      status,
      adminNote: adminNote.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `reports/${reportId}`);
  }
}

export async function isSeededAlready(): Promise<boolean> {
  try {
    const snap = await getDoc(doc(db, 'meta', 'seed_state'));
    return snap.exists() && Boolean(snap.data()?.seeded);
  } catch {
    return false;
  }
}

// One-time explicit admin action to populate regional verified blood banks & donors (<= 10 docs)
export async function seedRegionalDirectory(adminUid: string): Promise<{ created: boolean; message: string }> {
  try {
    const metaRef = doc(db, 'meta', 'seed_state');
    const metaSnap = await getDoc(metaRef);
    if (metaSnap.exists() && metaSnap.data()?.seeded) {
      return { created: false, message: 'Regional directory has already been loaded.' };
    }

    const batch = writeBatch(db);
    const banks: Array<{ id: string } & Omit<BloodBank, 'id' | 'createdAt' | 'updatedAt'>> = [
      {
        id: 'seed_bank_anantapur_redcross',
        ownerUid: 'demo_owner_atp1',
        name: 'Indian Red Cross Society Blood Centre',
        licenseNumber: 'AP-ATP-2024-011',
        type: 'blood_bank',
        city: 'Anantapur',
        address: 'Kamalanagar Main Road, Near Collectorate, Anantapur',
        phone: '+91-8554-244108',
        operatingHours: '24x7 Emergency',
        lat: 14.6771,
        lng: 77.6042,
        verified: true,
        blocked: false,
        emergencyReady: true,
        lowStockThreshold: 5,
        inventory: { 'A+': 18, 'A-': 4, 'B+': 24, 'B-': 3, 'AB+': 9, 'AB-': 2, 'O+': 29, 'O-': 5 },
      },
      {
        id: 'seed_bank_anantapur_ggh',
        ownerUid: 'demo_owner_atp2',
        name: 'Government General Hospital Blood Bank',
        licenseNumber: 'AP-ATP-2024-002',
        type: 'hospital',
        city: 'Anantapur',
        address: 'GGH Campus, Hospital Road, Anantapur',
        phone: '+91-8554-275011',
        operatingHours: '24x7 Emergency',
        lat: 14.6852,
        lng: 77.5964,
        verified: true,
        blocked: false,
        emergencyReady: true,
        lowStockThreshold: 6,
        inventory: { 'A+': 14, 'A-': 2, 'B+': 19, 'B-': 5, 'AB+': 7, 'AB-': 1, 'O+': 22, 'O-': 3 },
      },
      {
        id: 'seed_bank_hyderabad_nims',
        ownerUid: 'demo_owner_hyd1',
        name: 'NIMS Transfusion Medicine Centre',
        licenseNumber: 'TS-HYD-2024-104',
        type: 'hospital',
        city: 'Hyderabad',
        address: 'Punjagutta, Hyderabad, Telangana',
        phone: '+91-40-23489000',
        operatingHours: '24x7 Emergency',
        lat: 17.4222,
        lng: 78.4513,
        verified: true,
        blocked: false,
        emergencyReady: true,
        lowStockThreshold: 8,
        inventory: { 'A+': 36, 'A-': 8, 'B+': 42, 'B-': 7, 'AB+': 16, 'AB-': 4, 'O+': 54, 'O-': 9 },
      },
      {
        id: 'seed_bank_vijayawada_care',
        ownerUid: 'demo_owner_vja1',
        name: 'Vijayawada Rotary Blood Centre',
        licenseNumber: 'AP-VJA-2024-088',
        type: 'blood_bank',
        city: 'Vijayawada',
        address: 'Suryaraopet, Eluru Road, Vijayawada',
        phone: '+91-866-2439111',
        operatingHours: '08:00 AM - 10:00 PM',
        lat: 16.5126,
        lng: 80.6339,
        verified: true,
        blocked: false,
        emergencyReady: true,
        lowStockThreshold: 5,
        inventory: { 'A+': 21, 'A-': 3, 'B+': 17, 'B-': 4, 'AB+': 11, 'AB-': 3, 'O+': 27, 'O-': 4 },
      },
      {
        id: 'seed_bank_vizag_kgh',
        ownerUid: 'demo_owner_vskp1',
        name: 'King George Hospital Blood Bank',
        licenseNumber: 'AP-VSP-2024-019',
        type: 'hospital',
        city: 'Visakhapatnam',
        address: 'Maharani Peta, Visakhapatnam',
        phone: '+91-891-2564891',
        operatingHours: '24x7 Emergency',
        lat: 17.7097,
        lng: 83.3048,
        verified: true,
        blocked: false,
        emergencyReady: true,
        lowStockThreshold: 6,
        inventory: { 'A+': 25, 'A-': 6, 'B+': 28, 'B-': 4, 'AB+': 12, 'AB-': 2, 'O+': 34, 'O-': 6 },
      },
    ];

    for (const b of banks) {
      const { id, ...rest } = b;
      batch.set(doc(db, 'bloodBanks', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const donors: Array<{ id: string } & Omit<DonorProfile, 'id' | 'createdAt' | 'updatedAt'>> = [
      {
        id: 'seed_donor_01',
        uid: 'demo_donor_01',
        displayName: 'Sai Kiran R.',
        bloodGroup: 'O-',
        age: 23,
        city: 'Anantapur',
        area: 'Rotarypuram',
        lat: 14.696,
        lng: 77.638,
        available: true,
        verified: true,
        blocked: false,
        lastDonationDate: '2026-07-14',
        totalDonations: 4,
      },
      {
        id: 'seed_donor_02',
        uid: 'demo_donor_02',
        displayName: 'Harika M.',
        bloodGroup: 'A+',
        age: 22,
        city: 'Anantapur',
        area: 'Srinagar Colony',
        lat: 14.671,
        lng: 77.591,
        available: true,
        verified: true,
        blocked: false,
        lastDonationDate: '2026-08-02',
        totalDonations: 2,
      },
      {
        id: 'seed_donor_03',
        uid: 'demo_donor_03',
        displayName: 'Pradeep V.',
        bloodGroup: 'B+',
        age: 28,
        city: 'Hyderabad',
        area: 'Madhapur',
        lat: 17.448,
        lng: 78.391,
        available: true,
        verified: true,
        blocked: false,
        lastDonationDate: '2026-06-20',
        totalDonations: 6,
      },
      {
        id: 'seed_donor_04',
        uid: 'demo_donor_04',
        displayName: 'Ananya K.',
        bloodGroup: 'AB-',
        age: 25,
        city: 'Vijayawada',
        area: 'Benz Circle',
        lat: 16.497,
        lng: 80.654,
        available: true,
        verified: false,
        blocked: false,
        lastDonationDate: '',
        totalDonations: 1,
      },
    ];

    for (const d of donors) {
      const { id, ...rest } = d;
      batch.set(doc(db, 'donors', id), {
        ...rest,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(metaRef, {
      seeded: true,
      seededBy: adminUid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
    return { created: true, message: 'Loaded 5 verified blood banks and 4 regional donor records.' };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/seed_state');
  }
}

export async function listAllRequestsForAdmin(): Promise<BloodRequest[]> {
  try {
    const snap = await getDocs(query(collection(db, 'bloodRequests'), limit(150)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as BloodRequest) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'bloodRequests');
  }
}

export async function listDonationsForDonor(donorUid: string): Promise<DonationRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'donations'), where('donorUid', '==', donorUid), limit(50)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as DonationRecord) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donations');
  }
}

export async function listDonationsForBank(ownerUid: string): Promise<DonationRecord[]> {
  try {
    const snap = await getDocs(query(collection(db, 'donations'), where('bankOwnerUid', '==', ownerUid), limit(100)));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as DonationRecord) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'donations');
  }
}

export { addDoc };
