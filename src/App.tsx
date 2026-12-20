import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import {
  Bell,
  Building2,
  ClipboardList,
  Droplets,
  HelpCircle,
  History,
  Languages,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Moon,
  Plus,
  Search,
  ShieldCheck,
  Sun,
  User as UserIcon,
  X,
} from 'lucide-react';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from './lib/firebase';
import {
  adminListAllDonors,
  adminListReports,
  adminListUsers,
  createBloodRequest,
  createSupportReport,
  getDonorProfile,
  getOwnedBloodBank,
  getUserAccount,
  getUserPrivateContact,
  isSeededAlready,
  listAllRequestsForAdmin,
  listBloodBanks,
  listDonationsForBank,
  listDonationsForDonor,
  listDonors,
  markNotificationRead,
  registerUserProfile,
  updateDonorProfile,
  updateUserPreferences,
} from './lib/firestoreService';
import { getTranslations } from './lib/i18n';
import {
  CITY_PRESETS,
  COMPATIBLE_RECIPIENTS_FOR,
  calculateEligibility,
  type BloodBank,
  type BloodGroup,
  type BloodRequest,
  type DonationRecord,
  type DonorProfile,
  type Language,
  type NotificationItem,
  type ReportCategory,
  type RequestUrgency,
  type SupportReport,
  type ThemeMode,
  type UserAccount,
  type UserPrivateContact,
  type UserRole,
} from './types/bloodlink';
import { ErrorBoundary } from './components/ErrorBoundary';
import { BloodLinkLogo } from './components/BloodLinkLogo';
import { LandingAuth, RoleOnboarding } from './components/SplashAndAuth';
import { BloodLinkMap } from './components/BloodLinkMap';
import { CompatibilityCard, EligibilityChecker } from './components/EligibilityAndCompatibility';
import { RequestModal } from './components/RequestModal';
import { SupportModal } from './components/SupportAndDocsModal';
import { BloodBankView } from './components/BloodBankView';
import { AdminDashboard } from './components/AdminDashboard';
import {
  DonationsView,
  FindBloodView,
  ProfileView,
  RequestsView,
} from './components/DonorAndRequestsViews';

type NavTab = 'overview' | 'find' | 'map' | 'requests' | 'donations' | 'inventory' | 'admin' | 'profile';

function BloodLinkApp() {
  const [showSplash, setShowSplash] = useState(true);
  const [lang, setLang] = useState<Language>('en');
  const [theme, setTheme] = useState<ThemeMode>('light');
  const [authReady, setAuthReady] = useState(false);
  const [fbUser, setFbUser] = useState<FirebaseUser | null>(null);
  const [userAccount, setUserAccount] = useState<UserAccount | null>(null);
  const [privateContact, setPrivateContact] = useState<UserPrivateContact | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // App navigation & UI overlays
  const [activeTab, setActiveTab] = useState<NavTab>('overview');
  const [requestModalOpen, setRequestModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Domain state
  const [donors, setDonors] = useState<DonorProfile[]>([]);
  const [bloodBanks, setBloodBanks] = useState<BloodBank[]>([]);
  const [requests, setRequests] = useState<BloodRequest[]>([]);
  const [donations, setDonations] = useState<DonationRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [donorProfile, setDonorProfile] = useState<DonorProfile | null>(null);
  const [ownedBank, setOwnedBank] = useState<BloodBank | null>(null);

  // Admin state
  const [allUsers, setAllUsers] = useState<UserAccount[]>([]);
  const [adminReports, setAdminReports] = useState<SupportReport[]>([]);
  const [alreadySeeded, setAlreadySeeded] = useState(false);

  // Discovery filters & map state
  const [bloodGroupFilter, setBloodGroupFilter] = useState<BloodGroup | 'ALL'>('ALL');
  const [mapCenter, setMapCenter] = useState<{ lat: number; lng: number }>({
    lat: CITY_PRESETS[0].lat,
    lng: CITY_PRESETS[0].lng,
  });

  const t = useMemo(() => getTranslations(lang), [lang]);

  // Brief splash screen (skippable)
  useEffect(() => {
    const timer = window.setTimeout(() => setShowSplash(false), 950);
    return () => window.clearTimeout(timer);
  }, []);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  // Boot Firestore connectivity check
  useEffect(() => {
    testConnection();
  }, []);

  // Subscribe to Firebase auth state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setFbUser(u);
      setAuthReady(true);
      if (!u) {
        setUserAccount(null);
        setPrivateContact(null);
        setDonorProfile(null);
        setOwnedBank(null);
        return;
      }
      setProfileLoading(true);
      try {
        const acct = await getUserAccount(u.uid);
        setUserAccount(acct);
        if (acct) {
          setLang(acct.language || 'en');
          setTheme(acct.theme || 'light');
          const preset = CITY_PRESETS.find((c) => c.name === acct.city);
          if (preset) setMapCenter({ lat: preset.lat, lng: preset.lng });
          const contact = await getUserPrivateContact(u.uid);
          setPrivateContact(contact);
          if (acct.role === 'admin') {
            setActiveTab('admin');
          } else if (acct.role === 'blood_bank') {
            setActiveTab('inventory');
          } else {
            setActiveTab('overview');
          }
        }
      } catch (err) {
        console.error('Failed loading user profile:', err);
      } finally {
        setProfileLoading(false);
      }
    });
    return unsub;
  }, []);

  // Refresh scoped domain data
  const refreshDomainData = useCallback(async () => {
    if (!fbUser || !userAccount) return;
    try {
      const [bankList, donorList] = await Promise.all([
        listBloodBanks(userAccount.role === 'admin'),
        userAccount.role === 'admin' ? adminListAllDonors() : listDonors(),
      ]);
      setBloodBanks(bankList);
      setDonors(donorList);

      if (userAccount.role === 'donor') {
        const [dp, dons] = await Promise.all([
          getDonorProfile(fbUser.uid),
          listDonationsForDonor(fbUser.uid),
        ]);
        setDonorProfile(dp);
        setDonations(dons);
      } else if (userAccount.role === 'blood_bank') {
        const [ob, dons] = await Promise.all([
          getOwnedBloodBank(fbUser.uid),
          listDonationsForBank(fbUser.uid),
        ]);
        setOwnedBank(ob);
        setDonations(dons);
      } else if (userAccount.role === 'admin') {
        const [usersList, repsList, seededFlag, allReqs] = await Promise.all([
          adminListUsers(),
          adminListReports(),
          isSeededAlready(),
          listAllRequestsForAdmin(),
        ]);
        setAllUsers(usersList);
        setAdminReports(repsList);
        setAlreadySeeded(seededFlag);
        setRequests(allReqs);
      }
    } catch (err) {
      console.error('Failed refreshing BloodLink data:', err);
    }
  }, [fbUser, userAccount]);

  useEffect(() => {
    if (userAccount) {
      refreshDomainData();
    }
  }, [userAccount, refreshDomainData]);

  // Real-time listener for blood requests (status in ['open','responding','fulfilled'])
  useEffect(() => {
    if (!authReady || !fbUser || !userAccount) return;
    const reqQuery =
      userAccount.role === 'admin'
        ? query(collection(db, 'bloodRequests'), limit(100))
        : query(
            collection(db, 'bloodRequests'),
            where('status', 'in', ['open', 'responding', 'fulfilled']),
            limit(80),
          );
    const unsub = onSnapshot(
      reqQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as BloodRequest) }));
        setRequests(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'bloodRequests');
      },
    );
    return unsub;
  }, [authReady, fbUser, userAccount]);

  // Real-time listener for recipient-scoped notifications
  useEffect(() => {
    if (!authReady || !fbUser || !userAccount) return;
    const notifQuery = query(
      collection(db, 'notifications'),
      where('recipientUid', '==', fbUser.uid),
      limit(50),
    );
    const unsub = onSnapshot(
      notifQuery,
      (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as NotificationItem) }));
        setNotifications(list);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, 'notifications');
      },
    );
    return unsub;
  }, [authReady, fbUser, userAccount]);

  const handleToggleLang = () => {
    const next: Language = lang === 'en' ? 'te' : 'en';
    setLang(next);
    if (userAccount) {
      updateUserPreferences(userAccount.uid, { language: next }).catch(() => undefined);
    }
  };

  const handleToggleTheme = () => {
    const next: ThemeMode = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    if (userAccount) {
      updateUserPreferences(userAccount.uid, { theme: next }).catch(() => undefined);
    }
  };

  const handleSignIn = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setUserAccount(null);
    setPrivateContact(null);
    setDonorProfile(null);
    setOwnedBank(null);
    setNotifications([]);
  };

  const handleOnboardingComplete = async (payload: {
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
  }) => {
    if (!fbUser) return;
    const acct = await registerUserProfile({
      uid: fbUser.uid,
      email: fbUser.email || '',
      fullName: payload.fullName,
      phone: payload.phone,
      address: payload.address,
      city: payload.city,
      role: payload.role,
      language: lang,
      theme,
      bloodGroup: payload.bloodGroup,
      age: payload.age,
      area: payload.area,
      lat: payload.lat,
      lng: payload.lng,
      lastDonationDate: payload.lastDonationDate,
      bankName: payload.bankName,
      licenseNumber: payload.licenseNumber,
      bankType: payload.bankType,
      operatingHours: payload.operatingHours,
    });
    setUserAccount(acct);
    setPrivateContact({
      uid: fbUser.uid,
      email: fbUser.email || '',
      phone: payload.phone,
      address: payload.address,
    });
    setActiveTab(acct.role === 'admin' ? 'admin' : acct.role === 'blood_bank' ? 'inventory' : 'overview');
  };

  const handleCreateRequest = async (payload: {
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
  }) => {
    if (!userAccount) return;
    await createBloodRequest({
      requesterUid: userAccount.uid,
      requesterName: userAccount.fullName,
      ...payload,
    });
  };

  const handleSubmitReport = async (payload: {
    category: ReportCategory;
    subject: string;
    description: string;
  }) => {
    if (!userAccount) return;
    await createSupportReport({
      reporterUid: userAccount.uid,
      reporterName: userAccount.fullName,
      category: payload.category,
      targetType: 'none',
      targetId: '',
      subject: payload.subject,
      description: payload.description,
    });
    if (userAccount.role === 'admin') {
      await refreshDomainData();
    }
  };

  const handleToggleAvailability = async () => {
    if (!donorProfile || !userAccount) return;
    const next = !donorProfile.available;
    await updateDonorProfile(userAccount.uid, { available: next });
    setDonorProfile({ ...donorProfile, available: next });
    setDonors((prev) => prev.map((d) => (d.uid === userAccount.uid ? { ...d, available: next } : d)));
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  const matchingRequestsForDonor = useMemo(() => {
    if (!donorProfile) return [];
    const canDonateTo = COMPATIBLE_RECIPIENTS_FOR[donorProfile.bloodGroup];
    return requests.filter(
      (r) =>
        (r.status === 'open' || r.status === 'responding') &&
        canDonateTo.includes(r.bloodGroup) &&
        r.requesterUid !== donorProfile.uid,
    );
  }, [donorProfile, requests]);

  const navItems: Array<{ key: NavTab; label: string; icon: typeof LayoutDashboard }> = useMemo(() => {
    if (!userAccount) return [];
    if (userAccount.role === 'admin') {
      return [
        { key: 'admin', label: t.navOverview, icon: ShieldCheck },
        { key: 'find', label: t.navFindBlood, icon: Search },
        { key: 'map', label: t.navMap, icon: MapIcon },
        { key: 'requests', label: t.navRequests, icon: ClipboardList },
        { key: 'profile', label: t.navProfile, icon: UserIcon },
      ];
    }
    if (userAccount.role === 'blood_bank') {
      return [
        { key: 'inventory', label: t.navInventory, icon: Building2 },
        { key: 'requests', label: t.navRequests, icon: ClipboardList },
        { key: 'donations', label: t.navDonations, icon: History },
        { key: 'map', label: t.navMap, icon: MapIcon },
        { key: 'profile', label: t.navProfile, icon: UserIcon },
      ];
    }
    if (userAccount.role === 'donor') {
      return [
        { key: 'overview', label: t.navOverview, icon: LayoutDashboard },
        { key: 'requests', label: t.navRequests, icon: ClipboardList },
        { key: 'map', label: t.navMap, icon: MapIcon },
        { key: 'donations', label: t.navDonations, icon: History },
        { key: 'profile', label: t.navProfile, icon: UserIcon },
      ];
    }
    return [
      { key: 'overview', label: t.navOverview, icon: LayoutDashboard },
      { key: 'find', label: t.navFindBlood, icon: Search },
      { key: 'map', label: t.navMap, icon: MapIcon },
      { key: 'requests', label: t.navRequests, icon: ClipboardList },
      { key: 'profile', label: t.navProfile, icon: UserIcon },
    ];
  }, [userAccount, t]);

  // Splash Screen
  if (showSplash || !authReady) {
    return (
      <div
        onClick={() => setShowSplash(false)}
        className="min-h-screen flex flex-col items-center justify-center bg-white dark:bg-slate-950 gap-4 cursor-pointer"
      >
        <BloodLinkLogo size="lg" showWordmark={false} />
        <h1 className="font-display text-3xl font-extrabold tracking-tight text-[#263238] dark:text-slate-100">
          BloodLink
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Smart Blood Bank Finder
        </p>
      </div>
    );
  }

  // Logged-out landing + onboarding
  if (!fbUser) {
    return (
      <LandingAuth
        t={t}
        lang={lang}
        theme={theme}
        onToggleLang={handleToggleLang}
        onToggleTheme={handleToggleTheme}
        onSignIn={handleSignIn}
        signingIn={signingIn}
        authError={authError}
      />
    );
  }

  if (profileLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500 dark:text-slate-400">
        Loading your BloodLink workspace...
      </div>
    );
  }

  if (!userAccount) {
    return (
      <RoleOnboarding
        t={t}
        email={fbUser.email || ''}
        defaultName={fbUser.displayName || ''}
        lang={lang}
        theme={theme}
        onComplete={handleOnboardingComplete}
        onSignOut={handleSignOut}
      />
    );
  }

  if (userAccount.blocked) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-4">
          <BloodLinkLogo size="sm" />
          <h1 className="font-display text-lg font-bold text-[#263238] dark:text-slate-100">
            Account Restricted
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            This account has been blocked by a BloodLink administrator. Contact support if you believe this is an error.
          </p>
          <button
            type="button"
            onClick={handleSignOut}
            className="rounded-xl bg-[#C62828] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            {t.signOut}
          </button>
        </div>
      </div>
    );
  }

  const eligibility = donorProfile
    ? calculateEligibility(donorProfile.lastDonationDate, donorProfile.age)
    : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-[#263238] dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <BloodLinkLogo size="md" />
        </div>

        <nav className="flex-1 p-4 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FFEBEE] dark:bg-red-950/40 text-[#C62828] dark:text-red-300 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
          <button
            type="button"
            onClick={handleToggleLang}
            className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Languages className="h-4 w-4 shrink-0" />
            <span>{t.languageLabel}</span>
          </button>
          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
            <span>{theme === 'dark' ? t.lightMode : t.darkMode}</span>
          </button>
          <button
            type="button"
            onClick={() => setSupportModalOpen(true)}
            className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            <span>{t.navSupport}</span>
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-[#C62828] dark:hover:text-red-400 cursor-pointer"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>{t.signOut}</span>
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar (compact <= 56px on mobile) */}
        <header className="sticky top-0 z-30 h-14 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BloodLinkLogo size="sm" showWordmark={false} />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-[#263238] dark:text-slate-100 truncate">
                {userAccount.fullName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate capitalize">
                {userAccount.role.replace('_', ' ')} · {userAccount.city}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleLang}
              className="lg:hidden rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium cursor-pointer"
              aria-label="Switch language"
            >
              {lang === 'en' ? 'తెలుగు' : 'EN'}
            </button>
            <button
              type="button"
              onClick={handleToggleTheme}
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Toggle dark mode"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#C62828] px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setRequestModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-[#C62828] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#A71E1E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              {t.newRequest}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-10 max-w-7xl w-full mx-auto">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Donor Hero Card */}
              {userAccount.role === 'donor' && donorProfile && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="h-14 w-14 rounded-2xl bg-[#FFEBEE] dark:bg-red-950/50 flex items-center justify-center font-mono-num text-xl font-extrabold text-[#C62828] dark:text-red-400">
                      {donorProfile.bloodGroup}
                    </div>
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#263238] dark:text-slate-100">
                        {donorProfile.available ? t.available : t.unavailable}
                      </h2>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {donorProfile.totalDonations} donations · {donorProfile.area}, {donorProfile.city} ·{' '}
                        {eligibility?.eligible ? t.eligible : `${t.deferred} (${eligibility?.daysRemaining}d)`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleToggleAvailability}
                    className={`rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors cursor-pointer ${
                      donorProfile.available
                        ? 'bg-[#C62828] text-white hover:bg-[#A71E1E]'
                        : 'border border-slate-200 dark:border-slate-700 text-[#263238] dark:text-slate-100 hover:border-[#C62828]'
                    }`}
                  >
                    {donorProfile.available ? 'Set Unavailable' : 'Set Available'}
                  </button>
                </div>
              )}

              {/* Summary Metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Active Requests</p>
                  <p className="mt-1 font-mono-num text-2xl font-bold">
                    {requests.filter((r) => r.status === 'open' || r.status === 'responding').length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Verified Blood Banks</p>
                  <p className="mt-1 font-mono-num text-2xl font-bold">
                    {bloodBanks.filter((b) => b.verified).length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Available Donors</p>
                  <p className="mt-1 font-mono-num text-2xl font-bold">
                    {donors.filter((d) => d.available).length}
                  </p>
                </div>
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {userAccount.role === 'donor' ? 'Matching Requests' : 'Fulfilled Requests'}
                  </p>
                  <p className="mt-1 font-mono-num text-2xl font-bold">
                    {userAccount.role === 'donor'
                      ? matchingRequestsForDonor.length
                      : requests.filter((r) => r.status === 'fulfilled').length}
                  </p>
                </div>
              </div>

              {/* Patient quick CTA banner */}
              {userAccount.role === 'patient' && (
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-bold text-[#263238] dark:text-slate-100">
                      Need blood urgently?
                    </h2>
                    <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                      Search live blood bank inventory or broadcast a request to compatible nearby donors.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => setActiveTab('find')}
                      className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-sm font-semibold hover:border-[#C62828] cursor-pointer"
                    >
                      Search Stock & Donors
                    </button>
                    <button
                      type="button"
                      onClick={() => setRequestModalOpen(true)}
                      className="rounded-xl bg-[#C62828] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#A71E1E] cursor-pointer"
                    >
                      {t.submitRequest}
                    </button>
                  </div>
                </div>
              )}

              {/* Tools Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                {userAccount.role === 'donor' && donorProfile && (
                  <EligibilityChecker
                    defaultAge={donorProfile.age}
                    defaultLastDonation={donorProfile.lastDonationDate}
                  />
                )}
                <CompatibilityCard />
              </div>

              {/* Recent active requests teaser */}
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="font-display text-base font-bold text-[#263238] dark:text-slate-100">
                    Recent Active Requests
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('requests')}
                    className="text-xs font-semibold text-[#C62828] dark:text-red-400 hover:underline cursor-pointer"
                  >
                    View all
                  </button>
                </div>
                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {requests.filter((r) => r.status === 'open' || r.status === 'responding').slice(0, 4).length === 0 ? (
                    <p className="py-4 text-xs text-slate-500">No active emergency requests at the moment.</p>
                  ) : (
                    requests
                      .filter((r) => r.status === 'open' || r.status === 'responding')
                      .slice(0, 4)
                      .map((r) => (
                        <div key={r.id} className="py-3 flex flex-wrap items-center justify-between gap-2 text-sm">
                          <div className="flex items-center gap-3">
                            <Droplets className="h-4 w-4 text-[#C62828] dark:text-red-400 shrink-0" />
                            <div>
                              <span className="font-semibold">{r.patientName}</span>
                              <span className="text-slate-500 dark:text-slate-400 text-xs">
                                {' '}· {r.hospitalName}, {r.city}
                              </span>
                            </div>
                          </div>
                          <div className="font-mono-num text-xs text-slate-600 dark:text-slate-300">
                            {r.bloodGroup} · {r.unitsNeeded}u · {r.urgency}
                          </div>
                        </div>
                      ))
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'find' && (
            <FindBloodView
              donors={donors}
              bloodBanks={bloodBanks}
              originCoords={mapCenter}
              bloodGroupFilter={bloodGroupFilter}
              onBloodGroupChange={setBloodGroupFilter}
              onOpenNewRequest={() => setRequestModalOpen(true)}
            />
          )}

          {activeTab === 'map' && (
            <BloodLinkMap
              center={mapCenter}
              bloodGroupFilter={bloodGroupFilter}
              donors={donors}
              bloodBanks={bloodBanks}
              requests={requests}
              onCenterChange={(coords) => setMapCenter(coords)}
            />
          )}

          {activeTab === 'requests' && (
            <RequestsView
              requests={requests}
              user={userAccount}
              contact={privateContact}
              ownedBank={ownedBank}
              onOpenNewRequest={() => setRequestModalOpen(true)}
              onRefresh={refreshDomainData}
            />
          )}

          {activeTab === 'donations' && (
            <DonationsView
              donations={donations}
              donorProfile={donorProfile}
              user={userAccount}
              onRefresh={refreshDomainData}
            />
          )}

          {activeTab === 'inventory' &&
            (ownedBank ? (
              <BloodBankView
                bank={ownedBank}
                donations={donations}
                ownerUid={userAccount.uid}
                onRefresh={refreshDomainData}
              />
            ) : (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center text-sm text-slate-500">
                Loading your blood bank inventory workspace...
              </div>
            ))}

          {activeTab === 'admin' && userAccount.role === 'admin' && (
            <AdminDashboard
              adminUid={userAccount.uid}
              users={allUsers}
              donors={donors}
              bloodBanks={bloodBanks}
              requests={requests}
              reports={adminReports}
              alreadySeeded={alreadySeeded}
              onRefresh={refreshDomainData}
            />
          )}

          {activeTab === 'profile' && (
            <div className="space-y-6">
              <ProfileView
                user={userAccount}
                contact={privateContact}
                donorProfile={donorProfile}
                onRefresh={async () => {
                  const acct = await getUserAccount(userAccount.uid);
                  if (acct) setUserAccount(acct);
                  const c = await getUserPrivateContact(userAccount.uid);
                  if (c) setPrivateContact(c);
                  await refreshDomainData();
                }}
              />
              <div className="lg:hidden flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => setSupportModalOpen(true)}
                  className="rounded-xl border border-slate-200 dark:border-slate-700 px-4 py-2.5 text-xs font-semibold cursor-pointer"
                >
                  {t.navSupport}
                </button>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="rounded-xl border border-red-200 dark:border-red-900 px-4 py-2.5 text-xs font-semibold text-[#C62828] dark:text-red-400 cursor-pointer"
                >
                  {t.signOut}
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (compact h-16, total sticky height stays compact) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md grid grid-cols-5 items-center">
        {navItems.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setActiveTab(item.key)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer ${
                active ? 'text-[#C62828] dark:text-red-400 font-semibold' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" />
              <span className="text-[10px] leading-none truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Notifications Drawer */}
      {notifOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 h-full border-l border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="font-display text-base font-bold">{t.navNotifications}</h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                className="rounded-lg p-2 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close alerts"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">{t.emptyNotifications}</p>
              ) : (
                notifications.map((n) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => n.id && !n.read && markNotificationRead(n.id)}
                    className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer ${
                      n.read
                        ? 'border-slate-200 dark:border-slate-800 opacity-75'
                        : 'border-[#C62828]/40 bg-[#FFEBEE]/50 dark:bg-red-950/20'
                    }`}
                  >
                    <p className="text-xs font-semibold text-[#263238] dark:text-slate-100">{n.title}</p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{n.message}</p>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Request & Support Modals */}
      <RequestModal
        open={requestModalOpen}
        defaultCity={userAccount.city}
        onClose={() => setRequestModalOpen(false)}
        onSubmit={handleCreateRequest}
      />

      <SupportModal
        open={supportModalOpen}
        onClose={() => setSupportModalOpen(false)}
        onSubmitReport={handleSubmitReport}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BloodLinkApp />
    </ErrorBoundary>
  );
}
