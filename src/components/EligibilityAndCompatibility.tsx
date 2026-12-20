import { useState } from 'react';
import { CheckCircle2, Clock, Droplets } from 'lucide-react';
import {
  BLOOD_GROUPS,
  COMPATIBLE_DONORS_FOR,
  COMPATIBLE_RECIPIENTS_FOR,
  type BloodGroup,
} from '../types/bloodlink';

interface EligibilityCheckerProps {
  defaultAge: number;
  defaultLastDonation: string;
}

export function EligibilityChecker({ defaultAge, defaultLastDonation }: EligibilityCheckerProps) {
  const [age, setAge] = useState(defaultAge || 22);
  const [weightKg, setWeightKg] = useState(60);
  const [lastDonationDate, setLastDonationDate] = useState(defaultLastDonation || '');
  const [recentIllness, setRecentIllness] = useState(false);
  const [onAntibiotics, setOnAntibiotics] = useState(false);
  const [newToDonation, setNewToDonation] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    eligible: boolean;
    daysRemaining: number;
    nextEligibleDate: string;
    blockers: string[];
    advice: string;
  } | null>(null);

  const runCheck = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        age: String(age),
        weightKg: String(weightKg),
        lastDonationDate,
        recentIllness: String(recentIllness),
        onAntibiotics: String(onAntibiotics),
        newToDonation: String(newToDonation),
      });
      const res = await fetch(`/api/eligibility/check?${qs.toString()}`);
      if (res.ok) {
        setResult(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
      <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
        Donor Eligibility Calculator
      </h3>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Checks age, minimum weight, 90-day recovery window, and medication deferral via the BloodLink screening API.
      </p>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Age (years)</label>
          <input
            type="number"
            min={10}
            max={100}
            value={age}
            onChange={(e) => setAge(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums focus:border-[#C62828] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Weight (kg)</label>
          <input
            type="number"
            min={25}
            max={200}
            value={weightKg}
            onChange={(e) => setWeightKg(Number(e.target.value))}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm tabular-nums focus:border-[#C62828] focus:outline-none"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">Last Donation</label>
          <input
            type="date"
            value={lastDonationDate}
            onChange={(e) => setLastDonationDate(e.target.value)}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-sm focus:border-[#C62828] focus:outline-none"
          />
        </div>
      </div>

      <div className="mt-3 flex flex-col items-start gap-4 text-xs text-slate-700 dark:text-slate-300">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={recentIllness}
            onChange={(e) => setRecentIllness(e.target.checked)}
            className="accent-[#C62828]"
          />
          Fever or infection in past 14 days
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={onAntibiotics}
            onChange={(e) => setOnAntibiotics(e.target.checked)}
            className="accent-[#C62828]"
          />
          Currently taking antibiotics
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={newToDonation}
            onChange={(e) => setNewToDonation(e.target.checked)}
            className="accent-[#C62828]"
          />
          New to donation
        </label>
      </div>

      <button
        type="button"
        onClick={runCheck}
        disabled={loading}
        className="mt-4 rounded-xl bg-[#C62828] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 transition-colors cursor-pointer"
      >
        {loading ? 'Checking...' : 'Check Eligibility'}
      </button>

      {result && (
        <div className="mt-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
          <div className="flex items-center gap-2 font-semibold text-sm">
            {result.eligible ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="text-emerald-700 dark:text-emerald-400">Eligible to Donate</span>
              </>
            ) : (
              <>
                <Clock className="h-4 w-4 text-amber-600 dark:text-amber-400" />
                <span className="text-amber-700 dark:text-amber-400">Temporarily Deferred</span>
              </>
            )}
          </div>
          <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{result.advice}</p>
          {result.blockers.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-400 list-disc pl-4">
              {result.blockers.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
          )}
          {result.nextEligibleDate && (
            <p className="mt-2 text-xs font-mono-num text-slate-500 dark:text-slate-400">
              Next eligible date: {result.nextEligibleDate}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

export function CompatibilityCard() {
  const [selected, setSelected] = useState<BloodGroup>('O-');
  const [apiInfo, setApiInfo] = useState<{ canReceiveFrom: string[]; canDonateTo: string[] }>({
    canReceiveFrom: COMPATIBLE_DONORS_FOR['O-'],
    canDonateTo: COMPATIBLE_RECIPIENTS_FOR['O-'],
  });

  const handleSelect = async (group: BloodGroup) => {
    setSelected(group);
    setApiInfo({
      canReceiveFrom: COMPATIBLE_DONORS_FOR[group],
      canDonateTo: COMPATIBLE_RECIPIENTS_FOR[group],
    });
    try {
      const res = await fetch(`/api/compatibility/${encodeURIComponent(group)}`);
      if (res.ok) {
        const data = await res.json();
        setApiInfo({ canReceiveFrom: data.canReceiveFrom, canDonateTo: data.canDonateTo });
      }
    } catch {
      // Fallback already set from shared clinical table
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <Droplets className="h-4 w-4 text-[#C62828] dark:text-red-400" />
        <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
          ABO & Rh Compatibility Guide
        </h3>
      </div>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {BLOOD_GROUPS.map((bg) => (
          <button
            key={bg}
            type="button"
            onClick={() => handleSelect(bg)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold font-mono-num transition-colors cursor-pointer ${
              selected === bg
                ? 'bg-[#C62828] text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-red-50 dark:hover:bg-red-950/40'
            }`}
          >
            {bg}
          </button>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800 text-sm">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Can receive red cells from</p>
          <p className="mt-1 font-mono-num font-semibold text-[#263238] dark:text-slate-100">
            {apiInfo.canReceiveFrom.join(' · ')}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Can donate red cells to</p>
          <p className="mt-1 font-mono-num font-semibold text-[#263238] dark:text-slate-100">
            {apiInfo.canDonateTo.join(' · ')}
          </p>
        </div>
      </div>
    </div>
  );
}
