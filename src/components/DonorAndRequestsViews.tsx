import { useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  BLOOD_GROUPS,
  CITY_PRESETS,
  COMPATIBLE_DONORS_FOR,
  haversineKm,
  type BloodBank,
  type BloodGroup,
  type BloodRequest,
  type ContactConsent,
  type DonationRecord,
  type DonorProfile,
  type UserAccount,
  type UserPrivateContact,
} from '../types/bloodlink';
import {
  getRequestConsents,
  recordDonation,
  respondToBloodRequest,
  shareRequesterContactConsent,
  updateBloodRequestStatus,
  updateDonorProfile,
  updatePrivateContact,
  updateUserPreferences,
} from '../lib/firestoreService';

/* =========================================================
   Blood Discovery (Donors + Blood Banks)
   ========================================================= */
interface FindBloodViewProps {
  donors: DonorProfile[];
  bloodBanks: BloodBank[];
  originCoords: { lat: number; lng: number };
  bloodGroupFilter: BloodGroup | 'ALL';
  onBloodGroupChange: (bg: BloodGroup | 'ALL') => void;
  onOpenNewRequest: () => void;
}

export function FindBloodView({
  donors,
  bloodBanks,
  originCoords,
  bloodGroupFilter,
  onBloodGroupChange,
  onOpenNewRequest,
}: FindBloodViewProps) {
  const [cityFilter, setCityFilter] = useState('ALL');
  const [maxRadiusKm, setMaxRadiusKm] = useState(500);
  const [mode, setMode] = useState<'banks' | 'donors'>('banks');
  const [searchText, setSearchText] = useState('');

  const filteredBanks = bloodBanks
    .map((bank) => ({
      ...bank,
      distanceKm: haversineKm(originCoords.lat, originCoords.lng, bank.lat, bank.lng),
    }))
    .filter((bank) => {
      if (cityFilter !== 'ALL' && bank.city !== cityFilter) return false;
      if (bank.distanceKm > maxRadiusKm) return false;
      if (bloodGroupFilter !== 'ALL' && (bank.inventory[bloodGroupFilter] || 0) <= 0) return false;
      if (
        searchText.trim() &&
        !`${bank.name} ${bank.city} ${bank.address}`.toLowerCase().includes(searchText.toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  const compatibleGroups =
    bloodGroupFilter === 'ALL' ? null : COMPATIBLE_DONORS_FOR[bloodGroupFilter];

  const filteredDonors = donors
    .map((d) => ({
      ...d,
      distanceKm: haversineKm(originCoords.lat, originCoords.lng, d.lat, d.lng),
    }))
    .filter((d) => {
      if (!d.available) return false;
      if (cityFilter !== 'ALL' && d.city !== cityFilter) return false;
      if (d.distanceKm > maxRadiusKm) return false;
      if (compatibleGroups && !compatibleGroups.includes(d.bloodGroup)) return false;
      if (
        searchText.trim() &&
        !`${d.displayName} ${d.city} ${d.area} ${d.bloodGroup}`.toLowerCase().includes(searchText.toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => a.distanceKm - b.distanceKm);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMode('banks')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'banks'
                ? 'bg-white dark:bg-slate-800 text-[#263238] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Blood Banks ({filteredBanks.length})
          </button>
          <button
            type="button"
            onClick={() => setMode('donors')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mode === 'donors'
                ? 'bg-white dark:bg-slate-800 text-[#263238] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Compatible Donors ({filteredDonors.length})
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenNewRequest}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A71E1E] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          New Emergency Request
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            placeholder="Search name, city, or area"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 pl-9 pr-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
          />
        </div>
        <select
          value={bloodGroupFilter}
          onChange={(e) => onBloodGroupChange(e.target.value as BloodGroup | 'ALL')}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
        >
          <option value="ALL">All Blood Groups</option>
          {BLOOD_GROUPS.map((bg) => (
            <option key={bg} value={bg}>
              {bg}
            </option>
          ))}
        </select>
        <select
          value={cityFilter}
          onChange={(e) => setCityFilter(e.target.value)}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
        >
          <option value="ALL">All Cities</option>
          {CITY_PRESETS.map((c) => (
            <option key={c.name} value={c.name}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={maxRadiusKm}
          onChange={(e) => setMaxRadiusKm(Number(e.target.value))}
          className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
        >
          <option value={15}>Within 15 km</option>
          <option value={50}>Within 50 km</option>
          <option value={150}>Within 150 km</option>
          <option value={500}>Within 500 km</option>
          <option value={2000}>Any distance</option>
        </select>
      </div>

      {mode === 'banks' ? (
        filteredBanks.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
            No blood banks match your current filter. Try widening the distance radius or clearing the blood group filter.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {filteredBanks.map((bank) => (
              <div
                key={bank.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
                        {bank.name}
                      </h3>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {bank.city} · {bank.distanceKm} km away · {bank.verified ? 'Verified' : 'Pending verification'}
                      </p>
                    </div>
                    {bank.verified && <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {bank.address}
                  </p>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                    {bank.phone} · {bank.operatingHours}
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
                  {BLOOD_GROUPS.map((bg) => {
                    const count = bank.inventory[bg] || 0;
                    const highlight = bloodGroupFilter === bg;
                    return (
                      <div
                        key={bg}
                        className={`rounded-lg px-2 py-1.5 text-center border text-xs font-mono-num ${
                          highlight
                            ? 'border-[#C62828] bg-[#FFEBEE] dark:bg-red-950/40 text-[#C62828] dark:text-red-300 font-bold'
                            : 'border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div>{bg}</div>
                        <div className="font-semibold">{count}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )
      ) : filteredDonors.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
          No compatible donors are currently available inside this radius. Submit an emergency request to alert newly active donors.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDonors.map((d) => (
            <div
              key={d.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
                    {d.displayName}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {d.area}, {d.city} · {d.distanceKm} km
                  </p>
                </div>
                <span className="font-mono-num text-lg font-extrabold text-[#C62828] dark:text-red-400">
                  {d.bloodGroup}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {d.totalDonations} donations · {d.verified ? 'Verified donor' : 'Community donor'} · Available
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-800 pt-2.5">
                Contact details remain private until the donor accepts your request with consent.
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   Blood Requests List + Consent-Based Contact Exchange
   ========================================================= */
interface RequestsViewProps {
  requests: BloodRequest[];
  user: UserAccount;
  contact: UserPrivateContact | null;
  ownedBank: BloodBank | null;
  onOpenNewRequest: () => void;
  onRefresh: () => Promise<void>;
}

export function RequestsView({
  requests,
  user,
  contact,
  ownedBank,
  onOpenNewRequest,
  onRefresh,
}: RequestsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'active' | 'all' | 'mine'>('active');
  const [busyId, setBusyId] = useState('');
  const [consentMap, setConsentMap] = useState<Record<string, ContactConsent[]>>({});
  const [shareContactOpt, setShareContactOpt] = useState(true);
  const [feedback, setFeedback] = useState('');

  const visibleRequests = requests.filter((r) => {
    if (statusFilter === 'mine') return r.requesterUid === user.uid;
    if (statusFilter === 'active') return r.status === 'open' || r.status === 'responding';
    return true;
  });

  const handleRespond = async (req: BloodRequest, decision: 'accepted' | 'declined') => {
    if (!req.id) return;
    setBusyId(req.id);
    setFeedback('');
    try {
      const responderType = user.role === 'blood_bank' ? 'blood_bank' : 'donor';
      const responderName = user.role === 'blood_bank' && ownedBank ? ownedBank.name : user.fullName;
      await respondToBloodRequest({
        requestId: req.id,
        requesterUid: req.requesterUid,
        responderUid: user.uid,
        responderName,
        responderType,
        decision,
        note: decision === 'accepted' ? 'Available to assist with this request.' : 'Unable to assist at this time.',
        consentToShareContact: decision === 'accepted' && shareContactOpt,
        contactPhone: user.role === 'blood_bank' && ownedBank ? ownedBank.phone : contact?.phone,
        contactEmail: contact?.email,
      });
      setFeedback(
        decision === 'accepted'
          ? 'Response sent. The requester has been notified.'
          : 'Request declined.',
      );
      await onRefresh();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Unable to send response.');
    } finally {
      setBusyId('');
    }
  };

  const handleLoadConsents = async (req: BloodRequest) => {
    if (!req.id) return;
    setBusyId(req.id);
    try {
      const list = await getRequestConsents(req.id);
      setConsentMap((prev) => ({ ...prev, [req.id!]: list }));
    } finally {
      setBusyId('');
    }
  };

  const handleShareRequesterConsent = async (req: BloodRequest) => {
    if (!req.id || !req.acceptedByUid || !contact) return;
    setBusyId(req.id);
    try {
      await shareRequesterContactConsent({
        requestId: req.id,
        requesterUid: user.uid,
        responderUid: req.acceptedByUid,
        senderName: user.fullName,
        phone: contact.phone,
        email: contact.email,
      });
      await handleLoadConsents(req);
      setFeedback('Your contact details were shared securely with the responder.');
    } finally {
      setBusyId('');
    }
  };

  const handleStatusChange = async (req: BloodRequest, status: 'fulfilled' | 'cancelled') => {
    if (!req.id) return;
    setBusyId(req.id);
    try {
      await updateBloodRequestStatus(req.id, status);
      await onRefresh();
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900">
          {(
            [
              ['active', 'Active'],
              ['mine', 'My Requests'],
              ['all', 'All'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setStatusFilter(key)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                statusFilter === key
                  ? 'bg-white dark:bg-slate-800 text-[#263238] dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onOpenNewRequest}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#C62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A71E1E] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          New Request
        </button>
      </div>

      {(user.role === 'donor' || user.role === 'blood_bank') && (
        <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={shareContactOpt}
            onChange={(e) => setShareContactOpt(e.target.checked)}
            className="accent-[#C62828]"
          />
          Consent to share my phone & email privately with the requester when I accept a request
        </label>
      )}

      {feedback && (
        <p className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">
          {feedback}
        </p>
      )}

      {visibleRequests.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center text-sm text-slate-500">
          No blood requests match your current view.
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRequests.map((req) => {
            const isMine = req.requesterUid === user.uid;
            const isOpen = req.status === 'open' || req.status === 'responding';
            const canRespond =
              !isMine && isOpen && (user.role === 'donor' || user.role === 'blood_bank');
            const consents = req.id ? consentMap[req.id] : undefined;

            return (
              <div
                key={req.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
                      {req.patientName} — <span className="font-mono-num text-[#C62828] dark:text-red-400">{req.bloodGroup}</span> ({req.unitsNeeded} units)
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {req.hospitalName}, {req.area}, {req.city} · Needed {req.requiredDate} · Urgency: {req.urgency} · Status: {req.status}
                    </p>
                  </div>
                  <div className="text-right text-xs font-mono-num text-slate-500 dark:text-slate-400">
                    {req.responderCount} responder{req.responderCount === 1 ? '' : 's'}
                  </div>
                </div>

                {req.notes && (
                  <p className="text-sm text-slate-600 dark:text-slate-300">{req.notes}</p>
                )}

                {req.acceptedByName && (
                  <p className="text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                    Latest responder: {req.acceptedByName} ({req.acceptedByType === 'blood_bank' ? 'Blood Bank' : 'Donor'})
                  </p>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {canRespond && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleRespond(req, 'accepted')}
                        className="rounded-xl bg-[#C62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 cursor-pointer"
                      >
                        Accept Request
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleRespond(req, 'declined')}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Decline
                      </button>
                    </>
                  )}

                  {isMine && isOpen && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleStatusChange(req, 'fulfilled')}
                        className="rounded-xl bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                      >
                        Mark Fulfilled
                      </button>
                      <button
                        type="button"
                        disabled={busyId === req.id}
                        onClick={() => handleStatusChange(req, 'cancelled')}
                        className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </>
                  )}

                  {(isMine || req.acceptedByUid === user.uid || user.role === 'admin') && req.responderCount > 0 && (
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleLoadConsents(req)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#263238] dark:text-slate-100 hover:border-[#C62828] cursor-pointer"
                    >
                      View Consented Contact
                    </button>
                  )}

                  {isMine && req.acceptedByUid && contact && (
                    <button
                      type="button"
                      disabled={busyId === req.id}
                      onClick={() => handleShareRequesterConsent(req)}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold text-[#263238] dark:text-slate-100 hover:border-[#C62828] cursor-pointer"
                    >
                      Share My Contact
                    </button>
                  )}
                </div>

                {consents && (
                  <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-3.5 space-y-2 text-xs">
                    {consents.length === 0 ? (
                      <p className="text-slate-500">No contact details have been shared with consent yet.</p>
                    ) : (
                      consents.map((c) => (
                        <div key={c.id} className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-[#263238] dark:text-slate-100">{c.senderName}</span>
                          <span className="font-mono-num text-slate-600 dark:text-slate-300">
                            {c.phone} · {c.email}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* =========================================================
   Donations History + Log Self-Donation (Donor)
   ========================================================= */
interface DonationsViewProps {
  donations: DonationRecord[];
  donorProfile: DonorProfile | null;
  user: UserAccount;
  onRefresh: () => Promise<void>;
}

export function DonationsView({ donations, donorProfile, user, onRefresh }: DonationsViewProps) {
  const [bankName, setBankName] = useState('');
  const [donationDate, setDonationDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLog = async (e: FormEvent) => {
    e.preventDefault();
    if (!donorProfile || bankName.trim().length < 2) return;
    setSubmitting(true);
    try {
      await recordDonation({
        donorUid: user.uid,
        donorName: donorProfile.displayName,
        bloodGroup: donorProfile.bloodGroup,
        bankId: 'self_reported',
        bankOwnerUid: 'self_reported',
        bankName: bankName.trim(),
        units: 1,
        donationDate,
        notes: notes.trim(),
        verifiedByBank: false,
        updateDonorStats: true,
      });
      setBankName('');
      setNotes('');
      await onRefresh();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {donorProfile && (
        <form
          onSubmit={handleLog}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
            Log a Completed Blood Donation
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              placeholder="Blood bank / camp name"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
            <input
              type="date"
              required
              value={donationDate}
              onChange={(e) => setDonationDate(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes (optional)"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-[#C62828] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 cursor-pointer"
          >
            {submitting ? 'Saving...' : 'Save Donation Record'}
          </button>
        </form>
      )}

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            <tr>
              <th className="py-3 px-4 font-semibold">Date</th>
              <th className="py-3 px-4 font-semibold">Blood Bank / Location</th>
              <th className="py-3 px-4 font-semibold">Donor · Group</th>
              <th className="py-3 px-4 font-semibold text-right">Units</th>
              <th className="py-3 px-4 font-semibold">Verification</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {donations.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 px-4 text-center text-xs text-slate-500">
                  No donations recorded yet.
                </td>
              </tr>
            ) : (
              donations.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 px-4 font-mono-num text-xs">{d.donationDate}</td>
                  <td className="py-3 px-4 font-medium">{d.bankName}</td>
                  <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                    {d.donorName} · {d.bloodGroup}
                  </td>
                  <td className="py-3 px-4 text-right font-mono-num">{d.units}</td>
                  <td className="py-3 px-4 text-xs">{d.verifiedByBank ? 'Bank verified' : 'Self-logged'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* =========================================================
   Profile & Isolated Private Contact Settings
   ========================================================= */
interface ProfileViewProps {
  user: UserAccount;
  contact: UserPrivateContact | null;
  donorProfile: DonorProfile | null;
  onRefresh: () => Promise<void>;
}

export function ProfileView({ user, contact, donorProfile, onRefresh }: ProfileViewProps) {
  const [fullName, setFullName] = useState(user.fullName);
  const [city, setCity] = useState(user.city);
  const [phone, setPhone] = useState(contact?.phone || '');
  const [address, setAddress] = useState(contact?.address || '');
  const [area, setArea] = useState(donorProfile?.area || '');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>(donorProfile?.bloodGroup || 'O+');
  const [age, setAge] = useState(donorProfile?.age || 22);
  const [lastDonationDate, setLastDonationDate] = useState(donorProfile?.lastDonationDate || '');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg('');
    try {
      await updateUserPreferences(user.uid, { fullName: fullName.trim(), city });
      await updatePrivateContact(user.uid, {
        email: contact?.email || '',
        phone: phone.trim(),
        address: address.trim(),
      });
      if (donorProfile) {
        const preset = CITY_PRESETS.find((c) => c.name === city) || CITY_PRESETS[0];
        await updateDonorProfile(user.uid, {
          displayName: fullName.trim(),
          city,
          area: area.trim() || city,
          bloodGroup,
          age,
          lastDonationDate,
          lat: Number(preset.lat.toFixed(3)),
          lng: Number(preset.lng.toFixed(3)),
        });
      }
      setSavedMsg('Profile and private contact saved.');
      await onRefresh();
    } catch (err) {
      setSavedMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSave}
      className="max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
    >
      <div>
        <h2 className="font-display text-lg font-bold text-[#263238] dark:text-slate-100">
          Profile & Privacy Settings
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Email, phone number, and street address are isolated and never shown publicly without your consent.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Full Name</label>
          <input
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">City</label>
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
          >
            {CITY_PRESETS.map((c) => (
              <option key={c.name} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Phone (Private)</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Email (Private)</label>
          <input
            type="email"
            disabled
            value={contact?.email || ''}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-3.5 py-2.5 text-sm text-slate-500"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Street Address (Private)</label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm focus:border-[#C62828] focus:outline-none"
        />
      </div>

      {donorProfile && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800 pt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Blood Group</label>
            <select
              value={bloodGroup}
              onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Area</label>
            <input
              type="text"
              value={area}
              onChange={(e) => setArea(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Age</label>
            <input
              type="number"
              min={18}
              max={65}
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums focus:border-[#C62828] focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Last Donation Date</label>
            <input
              type="date"
              value={lastDonationDate}
              onChange={(e) => setLastDonationDate(e.target.value)}
              className="w-full sm:w-64 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
          </div>
        </div>
      )}

      {savedMsg && <p className="text-xs text-emerald-700 dark:text-emerald-400">{savedMsg}</p>}

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-[#C62828] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 cursor-pointer"
      >
        {saving ? 'Saving...' : 'Save Changes'}
      </button>
    </form>
  );
}
