import { useMemo, useState, type FormEvent } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, CheckCircle2, Minus, Plus, Save } from 'lucide-react';
import {
  BLOOD_GROUPS,
  type BloodBank,
  type BloodGroup,
  type BloodInventoryMap,
  type DonationRecord,
} from '../types/bloodlink';
import {
  recordDonation,
  updateBloodBankInventory,
  updateBloodBankProfile,
} from '../lib/firestoreService';

interface BloodBankViewProps {
  bank: BloodBank;
  donations: DonationRecord[];
  ownerUid: string;
  onRefresh: () => Promise<void>;
}

export function BloodBankView({ bank, donations, ownerUid, onRefresh }: BloodBankViewProps) {
  const [inventory, setInventory] = useState<BloodInventoryMap>(bank.inventory);
  const [threshold, setThreshold] = useState(bank.lowStockThreshold);
  const [savingStock, setSavingStock] = useState(false);
  const [stockMsg, setStockMsg] = useState('');

  // Facility profile state
  const [name, setName] = useState(bank.name);
  const [phone, setPhone] = useState(bank.phone);
  const [hours, setHours] = useState(bank.operatingHours);
  const [address, setAddress] = useState(bank.address);
  const [emergencyReady, setEmergencyReady] = useState(bank.emergencyReady);
  const [savingProfile, setSavingProfile] = useState(false);

  // Record donation state
  const [donorName, setDonorName] = useState('');
  const [donorGroup, setDonorGroup] = useState<BloodGroup>('O+');
  const [units, setUnits] = useState(1);
  const [donationDate, setDonationDate] = useState(new Date().toISOString().slice(0, 10));
  const [donationNotes, setDonationNotes] = useState('');
  const [savingDonation, setSavingDonation] = useState(false);
  const [donationMsg, setDonationMsg] = useState('');

  const chartData = useMemo(
    () => BLOOD_GROUPS.map((bg) => ({ group: bg, units: inventory[bg] || 0 })),
    [inventory],
  );

  const lowStockGroups = useMemo(
    () => BLOOD_GROUPS.filter((bg) => (inventory[bg] || 0) <= threshold),
    [inventory, threshold],
  );

  const totalUnits = useMemo(
    () => BLOOD_GROUPS.reduce((sum, bg) => sum + (inventory[bg] || 0), 0),
    [inventory],
  );

  const adjustUnit = (bg: BloodGroup, delta: number) => {
    setInventory((prev) => ({
      ...prev,
      [bg]: Math.max(0, Math.min(10000, (prev[bg] || 0) + delta)),
    }));
  };

  const handleSaveStock = async () => {
    if (!bank.id) return;
    setSavingStock(true);
    setStockMsg('');
    try {
      await updateBloodBankInventory(bank.id, inventory, threshold);
      setStockMsg('Blood stock updated.');
      await onRefresh();
    } catch (err) {
      setStockMsg(err instanceof Error ? err.message : 'Unable to save stock.');
    } finally {
      setSavingStock(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!bank.id) return;
    setSavingProfile(true);
    try {
      await updateBloodBankProfile(bank.id, {
        name: name.trim(),
        phone: phone.trim(),
        operatingHours: hours.trim(),
        address: address.trim(),
        emergencyReady,
        lowStockThreshold: threshold,
      });
      await onRefresh();
    } finally {
      setSavingProfile(false);
    }
  };

  const handleRecordDonation = async (e: FormEvent) => {
    e.preventDefault();
    if (!bank.id || donorName.trim().length < 2) return;
    setSavingDonation(true);
    setDonationMsg('');
    try {
      await recordDonation({
        donorUid: ownerUid,
        donorName: donorName.trim(),
        bloodGroup: donorGroup,
        bankId: bank.id,
        bankOwnerUid: ownerUid,
        bankName: bank.name,
        units,
        donationDate,
        notes: donationNotes.trim(),
        verifiedByBank: true,
        updateDonorStats: false,
      });
      const updated = {
        ...inventory,
        [donorGroup]: Math.min(10000, (inventory[donorGroup] || 0) + units),
      };
      setInventory(updated);
      await updateBloodBankInventory(bank.id, updated, threshold);
      setDonorName('');
      setDonationNotes('');
      setDonationMsg(`Recorded ${units} unit(s) of ${donorGroup} and incremented live stock.`);
      await onRefresh();
    } finally {
      setSavingDonation(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Verification banner */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#263238] dark:text-slate-100">{bank.name}</h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            License {bank.licenseNumber} · {bank.city} · {bank.operatingHours}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm font-semibold">
          {bank.verified ? (
            <>
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              <span className="text-emerald-700 dark:text-emerald-400">Verified Blood Bank</span>
            </>
          ) : (
            <>
              <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="text-amber-700 dark:text-amber-400">Pending Admin Verification</span>
            </>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Units Available</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-[#263238] dark:text-slate-100">{totalUnits}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Low-Stock Groups</p>
          <p className={`mt-1 font-mono-num text-2xl font-bold ${lowStockGroups.length > 0 ? 'text-[#C62828] dark:text-red-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
            {lowStockGroups.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Low-Stock Threshold</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-[#263238] dark:text-slate-100">{threshold} u</p>
        </div>
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
          <p className="text-xs text-slate-500 dark:text-slate-400">Recorded Donations</p>
          <p className="mt-1 font-mono-num text-2xl font-bold text-[#263238] dark:text-slate-100">{donations.length}</p>
        </div>
      </div>

      {/* Low-stock alert */}
      {lowStockGroups.length > 0 && (
        <div className="rounded-2xl border border-red-200 dark:border-red-900/70 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-900 dark:text-red-200 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 mt-0.5 text-[#C62828] dark:text-red-400 shrink-0" />
          <div>
            <span className="font-semibold">Low-stock alert:</span>{' '}
            <span className="font-mono-num">{lowStockGroups.join(', ')}</span>{' '}
            at or below {threshold} units. Consider notifying compatible donors.
          </div>
        </div>
      )}

      {/* Inventory Editor + Bar Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
              Manage Blood Inventory
            </h3>
            <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
              Threshold
              <input
                type="number"
                min={1}
                max={100}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-16 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs font-mono-num"
              />
            </label>
          </div>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
            {BLOOD_GROUPS.map((bg) => {
              const count = inventory[bg] || 0;
              const isLow = count <= threshold;
              return (
                <div
                  key={bg}
                  className={`rounded-xl border p-3.5 ${
                    isLow
                      ? 'border-red-200 dark:border-red-900 bg-red-50/50 dark:bg-red-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono-num font-bold text-sm text-[#263238] dark:text-slate-100">{bg}</span>
                    {isLow && <span className="text-[11px] font-medium text-[#C62828] dark:text-red-400">Low</span>}
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={() => adjustUnit(bg, -1)}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center hover:border-[#C62828] cursor-pointer"
                      aria-label={`Decrease ${bg}`}
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={10000}
                      value={count}
                      onChange={(e) =>
                        setInventory((prev) => ({
                          ...prev,
                          [bg]: Math.max(0, Math.min(10000, Number(e.target.value) || 0)),
                        }))
                      }
                      className="w-12 text-center font-mono-num text-base font-bold bg-transparent focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => adjustUnit(bg, 1)}
                      className="h-8 w-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center hover:border-[#C62828] cursor-pointer"
                      aria-label={`Increase ${bg}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-500 dark:text-slate-400">{stockMsg}</span>
            <button
              type="button"
              onClick={handleSaveStock}
              disabled={savingStock}
              className="inline-flex items-center gap-2 rounded-xl bg-[#C62828] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              {savingStock ? 'Saving...' : 'Save Inventory'}
            </button>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
          <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
            Units by Blood Group
          </h3>
          <div className="mt-4 h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.25)" />
                <XAxis dataKey="group" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="units" fill="#C62828" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Record walk-in donation + Edit facility profile */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form
          onSubmit={handleRecordDonation}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
            Record Donation & Increment Stock
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={donorName}
              onChange={(e) => setDonorName(e.target.value)}
              placeholder="Donor full name"
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
            <select
              value={donorGroup}
              onChange={(e) => setDonorGroup(e.target.value as BloodGroup)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            >
              {BLOOD_GROUPS.map((bg) => (
                <option key={bg} value={bg}>{bg}</option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              max={5}
              value={units}
              onChange={(e) => setUnits(Number(e.target.value))}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums focus:border-[#C62828] focus:outline-none"
            />
            <input
              type="date"
              value={donationDate}
              onChange={(e) => setDonationDate(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
          </div>
          <input
            type="text"
            value={donationNotes}
            onChange={(e) => setDonationNotes(e.target.value)}
            placeholder="Collection notes (optional)"
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
          />
          {donationMsg && <p className="text-xs text-emerald-700 dark:text-emerald-400">{donationMsg}</p>}
          <button
            type="submit"
            disabled={savingDonation}
            className="rounded-xl bg-[#C62828] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 cursor-pointer"
          >
            {savingDonation ? 'Recording...' : 'Record Donation'}
          </button>
        </form>

        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 space-y-4"
        >
          <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
            Facility Details
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
            <input
              type="text"
              value={hours}
              onChange={(e) => setHours(e.target.value)}
              className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
            />
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 px-2">
              <input
                type="checkbox"
                checked={emergencyReady}
                onChange={(e) => setEmergencyReady(e.target.checked)}
                className="accent-[#C62828]"
              />
              24x7 Emergency Desk Ready
            </label>
          </div>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
          />
          <button
            type="submit"
            disabled={savingProfile}
            className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2 text-sm font-semibold text-[#263238] dark:text-slate-100 hover:border-[#C62828] cursor-pointer"
          >
            {savingProfile ? 'Saving...' : 'Update Details'}
          </button>
        </form>
      </div>
    </div>
  );
}
