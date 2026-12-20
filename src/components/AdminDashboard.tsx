import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Database, ShieldCheck } from 'lucide-react';
import {
  BLOOD_GROUPS,
  type BloodBank,
  type BloodRequest,
  type DonorProfile,
  type ReportStatus,
  type SupportReport,
  type UserAccount,
} from '../types/bloodlink';
import {
  adminUpdateBloodBankModeration,
  adminUpdateDonorModeration,
  adminUpdateReport,
  adminUpdateUserBlock,
  seedRegionalDirectory,
} from '../lib/firestoreService';

interface AdminDashboardProps {
  adminUid: string;
  users: UserAccount[];
  donors: DonorProfile[];
  bloodBanks: BloodBank[];
  requests: BloodRequest[];
  reports: SupportReport[];
  alreadySeeded: boolean;
  onRefresh: () => Promise<void>;
}

export function AdminDashboard({
  adminUid,
  users,
  donors,
  bloodBanks,
  requests,
  reports,
  alreadySeeded,
  onRefresh,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<'overview' | 'banks' | 'users' | 'reports'>('overview');
  const [seedMsg, setSeedMsg] = useState('');
  const [seeding, setSeeding] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const metrics = useMemo(() => {
    const activeDonors = donors.filter((d) => d.available && !d.blocked).length;
    const patients = users.filter((u) => u.role === 'patient').length;
    const fulfilled = requests.filter((r) => r.status === 'fulfilled').length;
    const pending = requests.filter((r) => r.status === 'open' || r.status === 'responding').length;
    return {
      totalUsers: users.length,
      activeDonors,
      patients,
      bloodBanks: bloodBanks.length,
      totalRequests: requests.length,
      fulfilled,
      pending,
    };
  }, [users, donors, bloodBanks, requests]);

  const aggregateInventory = useMemo(
    () =>
      BLOOD_GROUPS.map((bg) => ({
        group: bg,
        units: bloodBanks.reduce((sum, bank) => sum + (bank.inventory[bg] || 0), 0),
      })),
    [bloodBanks],
  );

  const requestBreakdown = useMemo(
    () => [
      { status: 'Open', count: requests.filter((r) => r.status === 'open').length },
      { status: 'Responding', count: requests.filter((r) => r.status === 'responding').length },
      { status: 'Fulfilled', count: requests.filter((r) => r.status === 'fulfilled').length },
      { status: 'Cancelled', count: requests.filter((r) => r.status === 'cancelled').length },
    ],
    [requests],
  );

  const handleSeed = async () => {
    setSeeding(true);
    setSeedMsg('');
    try {
      const res = await seedRegionalDirectory(adminUid);
      setSeedMsg(res.message);
      await onRefresh();
    } catch (err) {
      setSeedMsg(err instanceof Error ? err.message : 'Unable to load directory.');
    } finally {
      setSeeding(false);
    }
  };

  const handleBankVerify = async (bank: BloodBank, verified: boolean) => {
    if (!bank.id) return;
    setBusyId(bank.id);
    try {
      await adminUpdateBloodBankModeration(bank.id, bank.ownerUid, adminUid, { verified });
      await onRefresh();
    } finally {
      setBusyId('');
    }
  };

  const handleDonorVerify = async (donor: DonorProfile, verified: boolean) => {
    if (!donor.id) return;
    setBusyId(donor.id);
    try {
      await adminUpdateDonorModeration(donor.id, adminUid, { verified });
      await onRefresh();
    } finally {
      setBusyId('');
    }
  };

  const handleUserBlock = async (user: UserAccount, blocked: boolean) => {
    setBusyId(user.uid);
    try {
      await adminUpdateUserBlock(user.uid, blocked);
      await onRefresh();
    } finally {
      setBusyId('');
    }
  };

  const handleResolveReport = async (rep: SupportReport, status: ReportStatus) => {
    if (!rep.id) return;
    setBusyId(rep.id);
    try {
      await adminUpdateReport(rep.id, status, noteDrafts[rep.id] || rep.adminNote || 'Reviewed by administrator.');
      await onRefresh();
    } finally {
      setBusyId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#263238] dark:text-slate-100 inline-flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#C62828] dark:text-red-400" />
            Administrator Console
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Verify blood banks and donors, monitor regional stock, manage complaints, and moderate accounts.
          </p>
        </div>

        <button
          type="button"
          onClick={handleSeed}
          disabled={seeding || alreadySeeded}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-[#263238] dark:text-slate-100 hover:border-[#C62828] disabled:opacity-50 cursor-pointer"
        >
          <Database className="h-3.5 w-3.5" />
          {alreadySeeded ? 'Regional Directory Loaded' : seeding ? 'Loading...' : 'Load Regional Directory'}
        </button>
      </div>

      {seedMsg && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 py-2.5 text-xs text-slate-700 dark:text-slate-300">
          {seedMsg}
        </div>
      )}

      {/* Segmented tabs */}
      <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900 w-fit">
        {(
          [
            ['overview', 'Overview'],
            ['banks', `Blood Banks (${bloodBanks.length})`],
            ['users', `Users & Donors (${users.length})`],
            ['reports', `Reports (${reports.length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === key
                ? 'bg-white dark:bg-slate-800 text-[#263238] dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#263238] dark:hover:text-slate-200'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Total Users</p>
              <p className="mt-1 font-mono-num text-2xl font-bold">{metrics.totalUsers}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Active Donors</p>
              <p className="mt-1 font-mono-num text-2xl font-bold">{metrics.activeDonors}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Blood Banks</p>
              <p className="mt-1 font-mono-num text-2xl font-bold">{metrics.bloodBanks}</p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
              <p className="text-xs text-slate-500 dark:text-slate-400">Open / Fulfilled Requests</p>
              <p className="mt-1 font-mono-num text-2xl font-bold">
                {metrics.pending} / {metrics.fulfilled}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="font-display text-sm font-bold text-[#263238] dark:text-slate-100">
                Network Blood Stock by Group
              </h3>
              <div className="mt-4 h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={aggregateInventory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                    <XAxis dataKey="group" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="units" fill="#C62828" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <h3 className="font-display text-sm font-bold text-[#263238] dark:text-slate-100">
                Blood Request Pipeline
              </h3>
              <div className="mt-4 h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={requestBreakdown}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                    <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#263238" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'banks' && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">Facility</th>
                <th className="py-3 px-4 font-semibold">City · License</th>
                <th className="py-3 px-4 font-semibold text-right">Total Units</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {bloodBanks.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 px-4 text-center text-xs text-slate-500">
                    No blood banks registered yet. Click Load Regional Directory above to seed verified sample centres.
                  </td>
                </tr>
              ) : (
                bloodBanks.map((bank) => {
                  const total = BLOOD_GROUPS.reduce((s, bg) => s + (bank.inventory[bg] || 0), 0);
                  return (
                    <tr key={bank.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-medium">{bank.name}</td>
                      <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                        {bank.city} · {bank.licenseNumber}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-num">{total}</td>
                      <td className="py-3 px-4 text-xs">
                        {bank.verified ? 'Verified' : 'Pending'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={busyId === bank.id}
                          onClick={() => handleBankVerify(bank, !bank.verified)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:border-[#C62828] cursor-pointer"
                        >
                          {bank.verified ? 'Revoke' : 'Verify'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold">
              Registered Users
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">Name</th>
                  <th className="py-3 px-4 font-semibold">Role · City</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Moderation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {users.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-medium">{u.fullName}</td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400">
                      {u.role.replace('_', ' ')} · {u.city}
                    </td>
                    <td className="py-3 px-4 text-xs">{u.blocked ? 'Blocked' : 'Active'}</td>
                    <td className="py-3 px-4 text-right">
                      {u.uid !== adminUid && (
                        <button
                          type="button"
                          disabled={busyId === u.uid}
                          onClick={() => handleUserBlock(u, !u.blocked)}
                          className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:border-[#C62828] cursor-pointer"
                        >
                          {u.blocked ? 'Unblock' : 'Block'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-x-auto">
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 font-display text-sm font-bold">
              Donor Verification Queue
            </div>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold">Donor</th>
                  <th className="py-3 px-4 font-semibold">Blood Group · City</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {donors.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-medium">{d.displayName}</td>
                    <td className="py-3 px-4 text-xs font-mono-num text-slate-500 dark:text-slate-400">
                      {d.bloodGroup} · {d.city}
                    </td>
                    <td className="py-3 px-4 text-xs">{d.verified ? 'Verified' : 'Unverified'}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={busyId === d.id}
                        onClick={() => handleDonorVerify(d, !d.verified)}
                        className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold hover:border-[#C62828] cursor-pointer"
                      >
                        {d.verified ? 'Unverify' : 'Verify Donor'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-3">
          {reports.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-xs text-slate-500">
              No complaints or feedback reports submitted yet.
            </div>
          ) : (
            reports.map((rep) => (
              <div
                key={rep.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-semibold text-sm text-[#263238] dark:text-slate-100">{rep.subject}</h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {rep.category.replace('_', ' ')} · Reported by {rep.reporterName} · Status: {rep.status}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-300">{rep.description}</p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <input
                    type="text"
                    value={noteDrafts[rep.id || ''] ?? rep.adminNote ?? ''}
                    onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [rep.id || '']: e.target.value }))}
                    placeholder="Admin resolution note"
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-1.5 text-xs focus:border-[#C62828] focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={busyId === rep.id}
                    onClick={() => handleResolveReport(rep, 'resolved')}
                    className="rounded-xl bg-[#C62828] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A71E1E] cursor-pointer"
                  >
                    Resolve
                  </button>
                  <button
                    type="button"
                    disabled={busyId === rep.id}
                    onClick={() => handleResolveReport(rep, 'dismissed')}
                    className="rounded-xl border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
