import { useState, type FormEvent } from 'react';
import {
  Building2,
  ChevronRight,
  HeartHandshake,
  Languages,
  Moon,
  ShieldCheck,
  Sun,
  UserPlus,
} from 'lucide-react';
import { BloodLinkLogo } from './BloodLinkLogo';
import type { Translations } from '../lib/i18n';
import {
  ADMIN_EMAIL,
  BLOOD_GROUPS,
  CITY_PRESETS,
  type BloodGroup,
  type Language,
  type ThemeMode,
  type UserRole,
} from '../types/bloodlink';

const HERO_IMG = '/src/assets/images/hero_bloodlink_care_1797752710637.jpg';
const DONOR_IMG = '/src/assets/images/onboarding_donor_community_1797752707332.jpg';
const LAB_IMG = '/src/assets/images/onboarding_bloodbank_lab_1797752710030.jpg';
const DISPATCH_IMG = '/src/assets/images/onboarding_emergency_dispatch_1797752710842.jpg';

interface LandingAuthProps {
  t: Translations;
  lang: Language;
  theme: ThemeMode;
  onToggleLang: () => void;
  onToggleTheme: () => void;
  onSignIn: () => Promise<void>;
  signingIn: boolean;
  authError: string;
}

export function LandingAuth({
  t,
  theme,
  onToggleLang,
  onToggleTheme,
  onSignIn,
  signingIn,
  authError,
}: LandingAuthProps) {
  const [slideIdx, setSlideIdx] = useState(0);
  const slides = [
    {
      title: 'Coordinated care when every minute counts',
      caption: 'Locate verified blood banks with real-time unit availability and reach compatible donors nearby.',
      image: HERO_IMG,
      fallbackLabel: 'Clinical Blood Donation Suite',
    },
    {
      title: 'Privacy-first donor matching',
      caption: 'Donors manage their own availability and share phone or email details strictly with explicit consent.',
      image: DONOR_IMG,
      fallbackLabel: 'Voluntary Blood Donor Network',
    },
    {
      title: 'Live inventory for licensed blood banks',
      caption: 'Track all 8 blood groups, surface low-stock alerts early, and fulfill hospital requests seamlessly.',
      image: LAB_IMG,
      fallbackLabel: 'Blood Bank Cold-Storage Laboratory',
    },
    {
      title: 'Rapid emergency dispatch coordination',
      caption: 'Submit urgent requests with hospital location and watch real-time donor and bank responses arrive.',
      image: DISPATCH_IMG,
      fallbackLabel: 'Hospital Emergency Entrance',
    },
  ];
  const activeSlide = slides[slideIdx];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-[#263238] dark:text-slate-100">
      {/* Clean 3-zone top bar */}
      <header className="w-full border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="mx-auto max-w-7xl flex items-center justify-between gap-6 px-6 py-4">
          <BloodLinkLogo size="md" />
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <button
              type="button"
              onClick={() => setSlideIdx(0)}
              className="hover:text-[#C62828] dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Platform
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx(1)}
              className="hover:text-[#C62828] dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Donors
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx(2)}
              className="hover:text-[#C62828] dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Blood Banks
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx(3)}
              className="hover:text-[#C62828] dark:hover:text-red-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Emergency
            </button>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSignIn}
              disabled={signingIn}
              className="rounded-xl bg-[#C62828] px-4 py-2 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Signing in...' : t.signInGoogle}
            </button>
          </div>
        </div>
      </header>

      {/* Main 2-column balanced hero split */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-6 py-10 lg:py-14 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <div className="flex items-center gap-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                <button
                  type="button"
                  onClick={onToggleLang}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#C62828] transition-colors cursor-pointer"
                >
                  <Languages className="h-3.5 w-3.5" />
                  {t.languageLabel}
                </button>
                <button
                  type="button"
                  onClick={onToggleTheme}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-[#C62828] transition-colors cursor-pointer"
                  aria-label="Toggle theme"
                >
                  {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
                  {theme === 'dark' ? t.lightMode : t.darkMode}
                </button>
              </div>

              <h1 className="font-display text-4xl lg:text-5xl font-extrabold tracking-tight text-[#263238] dark:text-slate-50 leading-[1.1] text-balance">
                Every unit tracked. Every donor reached.
              </h1>
              <p className="text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                {t.tagline}
              </p>

              <div className="pt-2 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={onSignIn}
                  disabled={signingIn}
                  className="inline-flex items-center justify-center gap-2.5 rounded-xl bg-[#C62828] px-6 py-3.5 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
                >
                  <span>{signingIn ? 'Opening Google Sign-In...' : t.signInGoogle}</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              {authError && (
                <p className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl px-4 py-3">
                  {authError}
                </p>
              )}

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.privacyNote}
              </p>
            </div>

            {/* Clean role summary rows separated by hairlines */}
            <div className="border-t border-slate-200 dark:border-slate-800 pt-5 space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <HeartHandshake className="h-4 w-4 mt-0.5 text-[#C62828] dark:text-red-400 shrink-0" />
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-[#263238] dark:text-slate-100">{t.roleDonor}</span> — {t.roleDonorDesc}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <UserPlus className="h-4 w-4 mt-0.5 text-[#C62828] dark:text-red-400 shrink-0" />
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-[#263238] dark:text-slate-100">{t.rolePatient}</span> — {t.rolePatientDesc}
                </p>
              </div>
              <div className="flex items-start gap-3">
                <Building2 className="h-4 w-4 mt-0.5 text-[#C62828] dark:text-red-400 shrink-0" />
                <p className="text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-[#263238] dark:text-slate-100">{t.roleBloodBank}</span> — {t.roleBloodBankDesc}
                </p>
              </div>
            </div>
          </div>

          {/* Right visual panel with editorial photography and interactive slide controls */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="relative flex-1 min-h-[340px] lg:min-h-[480px] rounded-2xl overflow-hidden bg-slate-200 dark:bg-slate-800 border border-slate-200 dark:border-slate-800">
              <img
                src={activeSlide.image}
                alt={activeSlide.fallbackLabel}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6 lg:p-8 text-white">
                <h2 className="font-display text-xl lg:text-2xl font-bold text-balance">
                  {activeSlide.title}
                </h2>
                <p className="mt-2 text-sm text-slate-200 max-w-xl leading-relaxed">
                  {activeSlide.caption}
                </p>
                <div className="mt-5 flex items-center gap-2">
                  {slides.map((s, idx) => (
                    <button
                      key={s.title}
                      type="button"
                      onClick={() => setSlideIdx(idx)}
                      aria-label={`View slide ${idx + 1}: ${s.title}`}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        idx === slideIdx ? 'w-8 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width value strip below hero split */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4 border-t border-slate-200 dark:border-slate-800 pt-8">
          <div>
            <p className="font-mono-num text-2xl font-bold text-[#263238] dark:text-slate-100">8</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Blood groups tracked live (A+, A-, B+, B-, AB+, AB-, O+, O-)</p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-bold text-[#263238] dark:text-slate-100">4</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Dedicated role workspaces with access controls</p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-bold text-[#263238] dark:text-slate-100">90 Days</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Automated donor recovery eligibility interval</p>
          </div>
          <div>
            <p className="font-mono-num text-2xl font-bold text-[#263238] dark:text-slate-100">2 Languages</p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Full English and Telugu interface switching</p>
          </div>
        </div>
      </main>
    </div>
  );
}

interface RoleOnboardingProps {
  t: Translations;
  email: string;
  defaultName: string;
  lang: Language;
  theme: ThemeMode;
  onComplete: (payload: {
    role: UserRole;
    fullName: string;
    phone: string;
    address: string;
    city: string;
    bloodGroup: BloodGroup;
    age: number;
    area: string;
    lat: number;
    lng: number;
    lastDonationDate: string;
    bankName: string;
    licenseNumber: string;
    bankType: 'blood_bank' | 'hospital';
    operatingHours: string;
  }) => Promise<void>;
  onSignOut: () => Promise<void>;
}

export function RoleOnboarding({
  t,
  email,
  defaultName,
  onComplete,
  onSignOut,
}: RoleOnboardingProps) {
  const isBootstrapAdmin = email.toLowerCase() === ADMIN_EMAIL.toLowerCase();
  const [role, setRole] = useState<UserRole>(isBootstrapAdmin ? 'admin' : 'donor');
  const [fullName, setFullName] = useState(defaultName || '');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState(CITY_PRESETS[0].name);
  const [area, setArea] = useState('');
  const [bloodGroup, setBloodGroup] = useState<BloodGroup>('O+');
  const [age, setAge] = useState(22);
  const [lastDonationDate, setLastDonationDate] = useState('');
  const [bankName, setBankName] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [bankType, setBankType] = useState<'blood_bank' | 'hospital'>('blood_bank');
  const [operatingHours, setOperatingHours] = useState('24x7 Emergency');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (phone.trim().length < 7) {
      setError('Please provide a valid phone number.');
      return;
    }
    if (role === 'donor' && (age < 18 || age > 65)) {
      setError('Registered donors must be between 18 and 65 years old.');
      return;
    }
    if (role === 'blood_bank' && bankName.trim().length < 2) {
      setError('Please enter the hospital or blood bank name.');
      return;
    }
    const preset = CITY_PRESETS.find((c) => c.name === city) || CITY_PRESETS[0];
    setSubmitting(true);
    try {
      await onComplete({
        role,
        fullName: fullName.trim(),
        phone: phone.trim(),
        address: address.trim() || `${area || city}, India`,
        city,
        bloodGroup,
        age,
        area: area.trim() || city,
        lat: preset.lat + (Math.random() - 0.5) * 0.02,
        lng: preset.lng + (Math.random() - 0.5) * 0.02,
        lastDonationDate,
        bankName: bankName.trim(),
        licenseNumber: licenseNumber.trim() || `LIC-${Date.now().toString().slice(-6)}`,
        bankType,
        operatingHours: operatingHours.trim() || '24x7 Emergency',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const roleOptions: Array<{ value: UserRole; label: string; desc: string; icon: typeof HeartHandshake }> = [
    { value: 'donor', label: t.roleDonor, desc: t.roleDonorDesc, icon: HeartHandshake },
    { value: 'patient', label: t.rolePatient, desc: t.rolePatientDesc, icon: UserPlus },
    { value: 'blood_bank', label: t.roleBloodBank, desc: t.roleBloodBankDesc, icon: Building2 },
    ...(isBootstrapAdmin
      ? [{ value: 'admin' as UserRole, label: t.roleAdmin, desc: 'Manage platform verification, moderation, regional data, and analytics.', icon: ShieldCheck }]
      : []),
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 py-10 px-4 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
          <div>
            <BloodLinkLogo size="sm" />
            <h1 className="mt-3 font-display text-2xl font-bold text-[#263238] dark:text-slate-100">
              Complete your profile
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Signed in as {email}
            </p>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs font-medium text-slate-500 hover:text-[#C62828] dark:text-slate-400 cursor-pointer"
          >
            {t.signOut}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div>
            <label className="block text-sm font-semibold text-[#263238] dark:text-slate-100 mb-3">
              Select your account type
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {roleOptions.map((opt) => {
                const Icon = opt.icon;
                const active = role === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setRole(opt.value)}
                    className={`text-left rounded-xl p-4 border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#C62828] bg-[#FFEBEE]/60 dark:bg-red-950/30'
                        : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 font-semibold text-sm text-[#263238] dark:text-slate-100">
                      <Icon className={`h-4 w-4 ${active ? 'text-[#C62828] dark:text-red-400' : 'text-slate-500'}`} />
                      {opt.label}
                    </div>
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{opt.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                placeholder="Enter your full name"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Phone Number (Private)</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                placeholder="+91 98765 43210"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">{t.city}</label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
              >
                {CITY_PRESETS.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}, {c.state}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Neighborhood / Area</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                placeholder="e.g., Rotarypuram"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Street Address (Private)</label>
            <input
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
              placeholder="Stored privately and shared only with consent"
            />
          </div>

          {role === 'donor' && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">{t.bloodGroup}</label>
                <select
                  value={bloodGroup}
                  onChange={(e) => setBloodGroup(e.target.value as BloodGroup)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                >
                  {BLOOD_GROUPS.map((bg) => (
                    <option key={bg} value={bg}>{bg}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Age (18–65)</label>
                <input
                  type="number"
                  min={18}
                  max={65}
                  value={age}
                  onChange={(e) => setAge(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Last Donation Date</label>
                <input
                  type="date"
                  value={lastDonationDate}
                  onChange={(e) => setLastDonationDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                />
              </div>
            </div>
          )}

          {role === 'blood_bank' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 border-t border-slate-200 dark:border-slate-800 pt-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Facility Name</label>
                <input
                  type="text"
                  required
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                  placeholder="e.g., Sri Sai Blood Centre"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">License Number</label>
                <input
                  type="text"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                  placeholder="AP-ATP-2026-042"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Facility Type</label>
                <select
                  value={bankType}
                  onChange={(e) => setBankType(e.target.value as 'blood_bank' | 'hospital')}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                >
                  <option value="blood_bank">Licensed Blood Bank</option>
                  <option value="hospital">Hospital Transfusion Unit</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">Operating Hours</label>
                <input
                  type="text"
                  value={operatingHours}
                  onChange={(e) => setOperatingHours(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-[#263238] dark:text-slate-100 focus:border-[#C62828] focus:outline-none"
                />
              </div>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-xl px-4 py-3">
              {error}
            </p>
          )}

          <p className="text-xs text-slate-500 dark:text-slate-400">{t.privacyNote}</p>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#C62828] px-5 py-3 text-sm font-semibold text-white hover:bg-[#A71E1E] disabled:opacity-60 transition-colors cursor-pointer min-h-[48px]"
          >
            {submitting ? 'Creating account...' : t.continueText}
          </button>
        </form>
      </div>
    </div>
  );
}
