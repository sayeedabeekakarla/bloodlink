import type { Language } from '../types/bloodlink';

export interface Translations {
  brand: string;
  tagline: string;
  signInGoogle: string;
  signOut: string;
  getStarted: string;
  continueText: string;
  skip: string;
  // Roles
  roleDonor: string;
  rolePatient: string;
  roleBloodBank: string;
  roleAdmin: string;
  roleDonorDesc: string;
  rolePatientDesc: string;
  roleBloodBankDesc: string;
  // Navigation
  navOverview: string;
  navFindBlood: string;
  navMap: string;
  navRequests: string;
  navDonations: string;
  navInventory: string;
  navUsers: string;
  navVerify: string;
  navReports: string;
  navProfile: string;
  navSupport: string;
  navNotifications: string;
  // Actions
  newRequest: string;
  submitRequest: string;
  accept: string;
  decline: string;
  markFulfilled: string;
  cancelRequest: string;
  saveChanges: string;
  updateStock: string;
  logDonation: string;
  verifyNow: string;
  blockUser: string;
  unblockUser: string;
  seedSampleData: string;
  downloadBlueprints: string;
  shareContactConsent: string;
  viewContact: string;
  // Labels
  bloodGroup: string;
  allGroups: string;
  city: string;
  allCities: string;
  radius: string;
  units: string;
  urgency: string;
  critical: string;
  urgent: string;
  standard: string;
  available: string;
  unavailable: string;
  verified: string;
  pendingVerification: string;
  lowStock: string;
  eligible: string;
  deferred: string;
  eligibilityChecker: string;
  emptyRequests: string;
  emptyDonors: string;
  emptyBanks: string;
  emptyDonations: string;
  emptyNotifications: string;
  privacyNote: string;
  languageLabel: string;
  darkMode: string;
  lightMode: string;
}

const en: Translations = {
  brand: 'BloodLink',
  tagline: 'Connect donors, patients, hospitals, and verified blood banks in real time.',
  signInGoogle: 'Continue with Google',
  signOut: 'Sign Out',
  getStarted: 'Get Started',
  continueText: 'Continue',
  skip: 'Skip',
  roleDonor: 'Blood Donor',
  rolePatient: 'Patient / Requester',
  roleBloodBank: 'Hospital / Blood Bank',
  roleAdmin: 'Administrator',
  roleDonorDesc: 'Manage availability, respond to urgent requests, and track your donation history.',
  rolePatientDesc: 'Search compatible donors, check live blood bank stock, and submit emergency requests.',
  roleBloodBankDesc: 'Manage blood unit inventory, process incoming requests, and record donations.',
  navOverview: 'Overview',
  navFindBlood: 'Find Blood',
  navMap: 'Live Map',
  navRequests: 'Requests',
  navDonations: 'Donations',
  navInventory: 'Inventory',
  navUsers: 'Users',
  navVerify: 'Verification',
  navReports: 'Reports',
  navProfile: 'Profile',
  navSupport: 'Support',
  navNotifications: 'Alerts',
  newRequest: 'New Request',
  submitRequest: 'Submit Blood Request',
  accept: 'Accept Request',
  decline: 'Decline',
  markFulfilled: 'Mark Fulfilled',
  cancelRequest: 'Cancel',
  saveChanges: 'Save Changes',
  updateStock: 'Update Stock',
  logDonation: 'Record Donation',
  verifyNow: 'Verify',
  blockUser: 'Block',
  unblockUser: 'Unblock',
  seedSampleData: 'Load Regional Directory',
  downloadBlueprints: 'Download API & Schema Pack',
  shareContactConsent: 'Share Contact (Consent)',
  viewContact: 'View Consented Contact',
  bloodGroup: 'Blood Group',
  allGroups: 'All Groups',
  city: 'City',
  allCities: 'All Cities',
  radius: 'Distance',
  units: 'Units',
  urgency: 'Urgency',
  critical: 'Critical',
  urgent: 'Urgent',
  standard: 'Standard',
  available: 'Available to Donate',
  unavailable: 'Currently Unavailable',
  verified: 'Verified',
  pendingVerification: 'Pending Verification',
  lowStock: 'Low Stock',
  eligible: 'Eligible',
  deferred: 'Recovery Window',
  eligibilityChecker: 'Eligibility Calculator',
  emptyRequests: 'No blood requests match your current filter.',
  emptyDonors: 'No matching donors found in this radius.',
  emptyBanks: 'No blood banks registered for this filter yet.',
  emptyDonations: 'No donations recorded yet.',
  emptyNotifications: 'You have no new alerts right now.',
  privacyNote: 'Your phone number, email, and street address remain private until you explicitly consent to share them for an active request.',
  languageLabel: 'తెలుగు',
  darkMode: 'Dark Mode',
  lightMode: 'Light Mode',
};

const te: Translations = {
  brand: 'బ్లడ్‌లింక్ (BloodLink)',
  tagline: 'రక్త దాతలు, రోగులు, ఆసుపత్రులు మరియు ధృవీకరించిన బ్లడ్ బ్యాంకులను తక్షణమే అనుసంధానించండి.',
  signInGoogle: 'Google తో కొనసాగండి',
  signOut: 'సైన్ అవుట్',
  getStarted: 'ప్రారంభించండి',
  continueText: 'కొనసాగించండి',
  skip: 'దాటవేయండి',
  roleDonor: 'రక్త దాత',
  rolePatient: 'రోగి / అభ్యర్థించేవారు',
  roleBloodBank: 'ఆసుపత్రి / బ్లడ్ బ్యాంక్',
  roleAdmin: 'నిర్వాహకులు',
  roleDonorDesc: 'అందుబాటును నిర్వహించండి, అత్యవసర అభ్యర్థనలకు స్పందించండి మరియు రక్తదాన చరిత్రను చూడండి.',
  rolePatientDesc: 'సరిపోయే దాతలను వెతకండి, బ్లడ్ బ్యాంక్ నిల్వలను చూడండి మరియు అత్యవసర అభ్యర్థనలు పంపండి.',
  roleBloodBankDesc: 'రక్త నిల్వలను నిర్వహించండి, అభ్యర్థనలను స్వీకరించండి మరియు రక్తదాన రికార్డులను నమోదు చేయండి.',
  navOverview: 'సమీక్ష',
  navFindBlood: 'రక్తం వెతకండి',
  navMap: 'మ్యాప్',
  navRequests: 'అభ్యర్థనలు',
  navDonations: 'రక్తదానాలు',
  navInventory: 'నిల్వలు',
  navUsers: 'వినియోగదారులు',
  navVerify: 'ధృవీకరణ',
  navReports: 'ఫిర్యాదులు',
  navProfile: 'ప్రొఫైల్',
  navSupport: 'సహాయం',
  navNotifications: 'హెచ్చరికలు',
  newRequest: 'కొత్త అభ్యర్థన',
  submitRequest: 'అభ్యర్థన పంపండి',
  accept: 'అంగీకరించండి',
  decline: 'తిరస్కరించండి',
  markFulfilled: 'పూర్తయిందిగా గుర్తించండి',
  cancelRequest: 'రద్దు చేయండి',
  saveChanges: 'మార్పులు సేవ్ చేయండి',
  updateStock: 'నిల్వ అప్‌డేట్ చేయండి',
  logDonation: 'రక్తదానం నమోదు',
  verifyNow: 'ధృవీకరించండి',
  blockUser: 'బ్లాక్ చేయండి',
  unblockUser: 'అన్‌బ్లాక్ చేయండి',
  seedSampleData: 'ప్రాంతీయ బ్లడ్ బ్యాంకులను లోడ్ చేయండి',
  downloadBlueprints: 'API & స్కీమా ప్యాక్ డౌన్‌లోడ్',
  shareContactConsent: 'సంప్రదింపు వివరాలు పంచుకోండి',
  viewContact: 'అనుమతించిన వివరాలు చూడండి',
  bloodGroup: 'రక్త వర్గం',
  allGroups: 'అన్ని వర్గాలు',
  city: 'నగరం',
  allCities: 'అన్ని నగరాలు',
  radius: 'దూరం',
  units: 'యూనిట్లు',
  urgency: 'అవసర తీవ్రత',
  critical: 'అత్యవసరం',
  urgent: 'తక్షణమే',
  standard: 'సాధారణం',
  available: 'రక్తదానానికి అందుబాటులో',
  unavailable: 'ప్రస్తుతం అందుబాటులో లేరు',
  verified: 'ధృవీకరించబడింది',
  pendingVerification: 'ధృవీకరణ పెండింగ్‌లో ఉంది',
  lowStock: 'తక్కువ నిల్వ',
  eligible: 'అర్హులు',
  deferred: 'విశ్రాంతి సమయం',
  eligibilityChecker: 'అర్హత కాలిక్యులేటర్',
  emptyRequests: 'ప్రస్తుత ఫిల్టర్‌కు సరిపోయే అభ్యర్థనలు లేవు.',
  emptyDonors: 'ఈ పరిధిలో దాతలు కనుగొనబడలేదు.',
  emptyBanks: 'ఈ ఫిల్టర్‌కు బ్లడ్ బ్యాంకులు నమోదు కాలేదు.',
  emptyDonations: 'ఇప్పటివరకు రక్తదానాలు నమోదు కాలేదు.',
  emptyNotifications: 'కొత్త హెచ్చరికలు ఏవీ లేవు.',
  privacyNote: 'మీరు స్పష్టంగా అనుమతించే వరకు మీ ఫోన్ నంబర్, ఇమెయిల్ మరియు చిరునామా గోప్యంగా ఉంటాయి.',
  languageLabel: 'English',
  darkMode: 'డార్క్ మోడ్',
  lightMode: 'లైట్ మోడ్',
};

export function getTranslations(lang: Language): Translations {
  return lang === 'te' ? te : en;
}
