import type { CurrencyCode, LanguageCode } from '../types/savings';

export const CURRENCY_META: Record<
  CurrencyCode,
  { symbol: string; label: string; locale: string }
> = {
  BDT: { symbol: '৳', label: 'Bangladeshi Taka (৳)', locale: 'en-BD' },
  USD: { symbol: '$', label: 'US Dollar ($)', locale: 'en-US' },
  EUR: { symbol: '€', label: 'Euro (€)', locale: 'de-DE' },
  GBP: { symbol: '£', label: 'British Pound (£)', locale: 'en-GB' },
  INR: { symbol: '₹', label: 'Indian Rupee (₹)', locale: 'en-IN' },
};

const BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];

export function toLocalDigits(value: string | number, lang: LanguageCode): string {
  const str = String(value);
  if (lang !== 'bn') return str;
  return str.replace(/\d/g, (d) => BN_DIGITS[Number(d)] ?? d);
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'BDT',
  lang: LanguageCode = 'en',
  showDecimals = false
): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.BDT;
  const rounded = showDecimals ? safe : Math.round(safe * 100) / 100;
  const hasDecimals = Math.abs(rounded % 1) > 0.001;
  const formatted = rounded.toLocaleString('en-US', {
    minimumFractionDigits: showDecimals || hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  });
  return `${meta.symbol}${toLocalDigits(formatted, lang)}`;
}

export interface Translations {
  appName: string;
  appShortTag: string;
  // Nav
  navDashboard: string;
  navCalendar: string;
  navHistory: string;
  navReports: string;
  navCloud: string;
  navSettings: string;
  // Auth
  signInTitle: string;
  signInSubtitle: string;
  signInButton: string;
  signInPrivacyTitle: string;
  signInPrivacyBody: string;
  signInFeature1: string;
  signInFeature2: string;
  signInFeature3: string;
  switchAccount: string;
  signOut: string;
  reauthenticate: string;
  // Sync
  syncSynced: string;
  syncSyncing: string;
  syncUnsaved: string;
  syncOffline: string;
  syncError: string;
  syncAuthExpired: string;
  syncConflict: string;
  syncNow: string;
  lastSynced: string;
  neverSynced: string;
  // Dashboard
  welcomeBack: string;
  totalTarget: string;
  totalSaved: string;
  remainingTarget: string;
  todaysSavings: string;
  tomorrowsSavings: string;
  currentMonthSavings: string;
  completedDays: string;
  missedDays: string;
  remainingDays: string;
  outstandingDeposits: string;
  completionRate: string;
  saveTodayBtn: string;
  todaySavedDone: string;
  payOutstandingBtn: string;
  recentTransactions: string;
  monthlyGrowth: string;
  viewAllHistory: string;
  noTransactionsYet: string;
  noTransactionsHint: string;
  recordFirstDeposit: string;
  // Calendar
  monthlyView: string;
  yearlyView: string;
  monthlyTarget: string;
  actualSavings: string;
  outstandingBalance: string;
  cumulativeSavings: string;
  statusCompleted: string;
  statusPartial: string;
  statusMissed: string;
  statusToday: string;
  statusUpcoming: string;
  printCalendar: string;
  // History
  searchPlaceholder: string;
  allMonths: string;
  allStatuses: string;
  sortNewest: string;
  sortOldest: string;
  sortHighest: string;
  sortLowest: string;
  colId: string;
  colDate: string;
  colDay: string;
  colExpected: string;
  colDeposited: string;
  colRemaining: string;
  colStatus: string;
  colNotes: string;
  colActions: string;
  edit: string;
  delete: string;
  // Reports
  reportsTitle: string;
  downloadCSV: string;
  downloadJSON: string;
  printReport: string;
  dailySavingsChart: string;
  monthlySavingsChart: string;
  cumulativeChart: string;
  expectedVsActual: string;
  completedVsMissed: string;
  monthlyReport: string;
  annualReport: string;
  // Cloud & Backup
  cloudTitle: string;
  connectedAccount: string;
  driveStatus: string;
  cloudFileInfo: string;
  totalSavedTx: string;
  createBackup: string;
  restoreBackup: string;
  downloadBackup: string;
  importBackup: string;
  versionedBackups: string;
  noBackupsYet: string;
  // Settings
  settingsTitle: string;
  userProfile: string;
  challengeSettings: string;
  challengeName: string;
  startDate: string;
  startAmount: string;
  dailyIncrement: string;
  durationDays: string;
  currency: string;
  calculatedTarget: string;
  saveChanges: string;
  preferences: string;
  language: string;
  appearance: string;
  lightMode: string;
  darkMode: string;
  dailyReminder: string;
  reminderTime: string;
  dangerZone: string;
  startNewChallenge: string;
  resetChallenge: string;
  archivedChallenges: string;
  deploymentGuide: string;
  // Common
  cancel: string;
  confirm: string;
  save: string;
  close: string;
  day: string;
  days: string;
  notes: string;
  amount: string;
  date: string;
  offlineBanner: string;
}

const en: Translations = {
  appName: 'Daily Savings – 365 Days Challenge',
  appShortTag: '365-Day Challenge',
  navDashboard: 'Dashboard',
  navCalendar: 'Savings Calendar',
  navHistory: 'Savings History',
  navReports: 'Reports',
  navCloud: 'Cloud & Backup',
  navSettings: 'Settings',
  signInTitle: 'Save consistently, stored privately in your Google Drive.',
  signInSubtitle:
    'Sign in with Google to start or restore your 365-day daily savings challenge. Every deposit, target, and backup lives securely in your private Google Drive app folder.',
  signInButton: 'Continue with Google',
  signInPrivacyTitle: 'Private by architecture',
  signInPrivacyBody:
    'Uses only the Google Drive appDataFolder permission. No external database, no shared tables, and no other user can ever read your savings data.',
  signInFeature1: 'Default ৳1 to ৳365 daily schedule totaling ৳66,795',
  signInFeature2: 'Automatic cloud sync and cross-device recovery',
  signInFeature3: 'Versioned Drive backups, CSV exports, and print reports',
  switchAccount: 'Switch Account',
  signOut: 'Log Out',
  reauthenticate: 'Reconnect Google',
  syncSynced: 'Synced',
  syncSyncing: 'Syncing',
  syncUnsaved: 'Unsaved changes',
  syncOffline: 'Connection lost',
  syncError: 'Sync failed',
  syncAuthExpired: 'Session expired',
  syncConflict: 'Sync conflict',
  syncNow: 'Sync Now',
  lastSynced: 'Last synced',
  neverSynced: 'Not synced yet',
  welcomeBack: 'Savings Overview',
  totalTarget: 'Total Savings Target',
  totalSaved: 'Total Amount Saved',
  remainingTarget: 'Remaining Target',
  todaysSavings: "Today's Savings",
  tomorrowsSavings: "Tomorrow's Savings",
  currentMonthSavings: "Current Month's Savings",
  completedDays: 'Completed Days',
  missedDays: 'Missed Days',
  remainingDays: 'Remaining Days',
  outstandingDeposits: 'Outstanding Deposits',
  completionRate: 'Completion Percentage',
  saveTodayBtn: "Save Today's Amount",
  todaySavedDone: "Today's Deposit Complete",
  payOutstandingBtn: 'Pay Outstanding Amount',
  recentTransactions: 'Recent Transactions',
  monthlyGrowth: 'Monthly Savings Growth',
  viewAllHistory: 'View all history',
  noTransactionsYet: 'No deposits recorded yet',
  noTransactionsHint:
    'Record your first deposit from the dashboard or click any date in the Savings Calendar.',
  recordFirstDeposit: 'Record Deposit',
  monthlyView: 'Monthly',
  yearlyView: 'Yearly',
  monthlyTarget: 'Monthly Target',
  actualSavings: 'Actual Savings',
  outstandingBalance: 'Outstanding Balance',
  cumulativeSavings: 'Cumulative Savings',
  statusCompleted: 'Completed',
  statusPartial: 'Partial',
  statusMissed: 'Missed',
  statusToday: 'Today',
  statusUpcoming: 'Upcoming',
  printCalendar: 'Print Calendar',
  searchPlaceholder: 'Search by ID, date, or notes...',
  allMonths: 'All Months',
  allStatuses: 'All Statuses',
  sortNewest: 'Date: Newest',
  sortOldest: 'Date: Oldest',
  sortHighest: 'Amount: Highest',
  sortLowest: 'Amount: Lowest',
  colId: 'Transaction ID',
  colDate: 'Date',
  colDay: 'Day',
  colExpected: 'Expected',
  colDeposited: 'Deposited',
  colRemaining: 'Remaining',
  colStatus: 'Status',
  colNotes: 'Notes',
  colActions: 'Actions',
  edit: 'Edit',
  delete: 'Delete',
  reportsTitle: 'Reports & Analytics',
  downloadCSV: 'Download CSV',
  downloadJSON: 'Download JSON',
  printReport: 'Print Report',
  dailySavingsChart: 'Daily Savings',
  monthlySavingsChart: 'Monthly Savings',
  cumulativeChart: 'Cumulative Savings Growth',
  expectedVsActual: 'Expected vs. Actual Savings',
  completedVsMissed: 'Completed vs. Missed Days',
  monthlyReport: 'Monthly Savings Report',
  annualReport: 'Annual Savings Summary',
  cloudTitle: 'Cloud & Backup',
  connectedAccount: 'Connected Google Account',
  driveStatus: 'Google Drive Status',
  cloudFileInfo: 'Cloud Data File',
  totalSavedTx: 'Total Saved Transactions',
  createBackup: 'Create Backup',
  restoreBackup: 'Restore',
  downloadBackup: 'Download Backup',
  importBackup: 'Import Backup',
  versionedBackups: 'Versioned Backups in Google Drive',
  noBackupsYet: 'No versioned backups created yet. Click Create Backup to save a snapshot in your Drive app folder.',
  settingsTitle: 'Settings',
  userProfile: 'Google Account Profile',
  challengeSettings: 'Challenge Configuration',
  challengeName: 'Challenge Name',
  startDate: 'Starting Date',
  startAmount: 'Starting Amount',
  dailyIncrement: 'Daily Increment',
  durationDays: 'Challenge Duration (days)',
  currency: 'Currency',
  calculatedTarget: 'Calculated Total Target',
  saveChanges: 'Save Changes',
  preferences: 'Preferences',
  language: 'Language',
  appearance: 'Appearance',
  lightMode: 'Light Mode',
  darkMode: 'Dark Mode',
  dailyReminder: 'Daily Reminder',
  reminderTime: 'Reminder Time',
  dangerZone: 'Challenge Lifecycle',
  startNewChallenge: 'Start New Challenge',
  resetChallenge: 'Reset Challenge',
  archivedChallenges: 'Archived Challenge History',
  deploymentGuide: 'Google Cloud & Deployment Guide',
  cancel: 'Cancel',
  confirm: 'Confirm',
  save: 'Save',
  close: 'Close',
  day: 'Day',
  days: 'days',
  notes: 'Notes',
  amount: 'Amount',
  date: 'Date',
  offlineBanner: 'Cloud saving is unavailable while offline. Reconnect to sync changes to Google Drive.',
};

const bn: Translations = {
  appName: 'দৈনিক সঞ্চয় – ৩৬৫ দিনের চ্যালেঞ্জ',
  appShortTag: '৩৬৫ দিনের চ্যালেঞ্জ',
  navDashboard: 'ড্যাশবোর্ড',
  navCalendar: 'সঞ্চয় ক্যালেন্ডার',
  navHistory: 'সঞ্চয়ের ইতিহাস',
  navReports: 'রিপোর্ট',
  navCloud: 'ক্লাউড ও ব্যাকআপ',
  navSettings: 'সেটিংস',
  signInTitle: 'প্রতিদিন সঞ্চয় করুন, গুগল ড্রাইভে নিরাপদে সংরক্ষণ করুন।',
  signInSubtitle:
    'আপনার ৩৬৫ দিনের দৈনিক সঞ্চয় চ্যালেঞ্জ শুরু বা পুনরুদ্ধার করতে গুগল দিয়ে সাইন ইন করুন। প্রতিটি জমা ও ব্যাকআপ আপনার ব্যক্তিগত গুগল ড্রাইভ অ্যাপ ফোল্ডারে সংরক্ষিত থাকবে।',
  signInButton: 'গুগল দিয়ে এগিয়ে যান',
  signInPrivacyTitle: 'সম্পূর্ণ ব্যক্তিগত সংরক্ষণ',
  signInPrivacyBody:
    'শুধুমাত্র গুগল ড্রাইভের ব্যক্তিগত appDataFolder অনুমতি ব্যবহার করে। কোনো বাহ্যিক ডেটাবেস নেই এবং অন্য কোনো ব্যবহারকারী আপনার তথ্য দেখতে পারবে না।',
  signInFeature1: 'ডিফল্ট ৳১ থেকে ৳৩৬৫ দৈনিক তালিকা, মোট লক্ষ্য ৳৬৬,৭৯৫',
  signInFeature2: 'স্বয়ংক্রিয় ক্লাউড সিঙ্ক ও একাধিক ডিভাইসে পুনরুদ্ধার',
  signInFeature3: 'ভার্সন করা ব্যাকআপ, CSV এক্সপোর্ট ও প্রিন্ট রিপোর্ট',
  switchAccount: 'অ্যাকাউন্ট পরিবর্তন',
  signOut: 'লগ আউট',
  reauthenticate: 'পুনরায় সংযোগ করুন',
  syncSynced: 'সিঙ্ক হয়েছে',
  syncSyncing: 'সিঙ্ক হচ্ছে',
  syncUnsaved: 'সংরক্ষণ বাকি',
  syncOffline: 'সংযোগ বিচ্ছিন্ন',
  syncError: 'সিঙ্ক ব্যর্থ',
  syncAuthExpired: 'সেশনের মেয়াদ শেষ',
  syncConflict: 'সিঙ্ক দ্বন্দ্ব',
  syncNow: 'এখনই সিঙ্ক করুন',
  lastSynced: 'সর্বশেষ সিঙ্ক',
  neverSynced: 'এখনো সিঙ্ক হয়নি',
  welcomeBack: 'সঞ্চয়ের সারসংক্ষেপ',
  totalTarget: 'মোট সঞ্চয়ের লক্ষ্য',
  totalSaved: 'মোট সঞ্চিত অর্থ',
  remainingTarget: 'বাকি লক্ষ্যমাত্রা',
  todaysSavings: 'আজকের সঞ্চয়',
  tomorrowsSavings: 'আগামীকালের সঞ্চয়',
  currentMonthSavings: 'চলতি মাসের সঞ্চয়',
  completedDays: 'সম্পন্ন দিন',
  missedDays: 'মিস করা দিন',
  remainingDays: 'বাকি দিন',
  outstandingDeposits: 'বকেয়া সঞ্চয়',
  completionRate: 'সম্পন্নের হার',
  saveTodayBtn: 'আজকের টাকা জমা করুন',
  todaySavedDone: 'আজকের জমা সম্পন্ন',
  payOutstandingBtn: 'বকেয়া পরিশোধ করুন',
  recentTransactions: 'সাম্প্রতিক লেনদেন',
  monthlyGrowth: 'মাসিক সঞ্চয়ের অগ্রগতি',
  viewAllHistory: 'সকল ইতিহাস দেখুন',
  noTransactionsYet: 'এখনো কোনো জমা রেকর্ড করা হয়নি',
  noTransactionsHint: 'ড্যাশবোর্ড থেকে অথবা ক্যালেন্ডারের যেকোনো তারিখে ক্লিক করে প্রথম জমা দিন।',
  recordFirstDeposit: 'জমা রেকর্ড করুন',
  monthlyView: 'মাসিক',
  yearlyView: 'বার্ষিক',
  monthlyTarget: 'মাসিক লক্ষ্য',
  actualSavings: 'প্রকৃত সঞ্চয়',
  outstandingBalance: 'বকেয়া পরিমাণ',
  cumulativeSavings: 'ক্রমবর্ধমান সঞ্চয়',
  statusCompleted: 'সম্পন্ন',
  statusPartial: 'আংশিক',
  statusMissed: 'মিস হয়েছে',
  statusToday: 'আজ',
  statusUpcoming: 'আসন্ন',
  printCalendar: 'ক্যালেন্ডার প্রিন্ট',
  searchPlaceholder: 'আইডি, তারিখ বা নোট দিয়ে খুঁজুন...',
  allMonths: 'সকল মাস',
  allStatuses: 'সকল অবস্থা',
  sortNewest: 'তারিখ: নতুন আগে',
  sortOldest: 'তারিখ: পুরোনো আগে',
  sortHighest: 'পরিমাণ: বেশি আগে',
  sortLowest: 'পরিমাণ: কম আগে',
  colId: 'লেনদেন আইডি',
  colDate: 'তারিখ',
  colDay: 'দিন',
  colExpected: 'নির্ধারিত',
  colDeposited: 'জমা',
  colRemaining: 'বাকি',
  colStatus: 'অবস্থা',
  colNotes: 'নোট',
  colActions: 'পদক্ষেপ',
  edit: 'সম্পাদনা',
  delete: 'মুছুন',
  reportsTitle: 'রিপোর্ট ও বিশ্লেষণ',
  downloadCSV: 'CSV ডাউনলোড',
  downloadJSON: 'JSON ডাউনলোড',
  printReport: 'রিপোর্ট প্রিন্ট',
  dailySavingsChart: 'দৈনিক সঞ্চয়',
  monthlySavingsChart: 'মাসিক সঞ্চয়',
  cumulativeChart: 'ক্রমবর্ধমান সঞ্চয়ের ধারা',
  expectedVsActual: 'নির্ধারিত বনাম প্রকৃত সঞ্চয়',
  completedVsMissed: 'সম্পন্ন বনাম মিস করা দিন',
  monthlyReport: 'মাসিক সঞ্চয় রিপোর্ট',
  annualReport: 'বার্ষিক সঞ্চয়ের সারসংক্ষেপ',
  cloudTitle: 'ক্লাউড ও ব্যাকআপ',
  connectedAccount: 'সংযুক্ত গুগল অ্যাকাউন্ট',
  driveStatus: 'গুগল ড্রাইভের অবস্থা',
  cloudFileInfo: 'ক্লাউড ডেটা ফাইল',
  totalSavedTx: 'মোট সংরক্ষিত লেনদেন',
  createBackup: 'ব্যাকআপ তৈরি করুন',
  restoreBackup: 'পুনরুদ্ধার',
  downloadBackup: 'ব্যাকআপ ডাউনলোড',
  importBackup: 'ব্যাকআপ ইমপোর্ট',
  versionedBackups: 'গুগল ড্রাইভে সংরক্ষিত ব্যাকআপসমূহ',
  noBackupsYet: 'এখনো কোনো ব্যাকআপ তৈরি হয়নি। নতুন ব্যাকআপ তৈরি করতে উপরের বোতামে ক্লিক করুন।',
  settingsTitle: 'সেটিংস',
  userProfile: 'গুগল অ্যাকাউন্ট প্রোফাইল',
  challengeSettings: 'চ্যালেঞ্জ কনফিগারেশন',
  challengeName: 'চ্যালেঞ্জের নাম',
  startDate: 'শুরুর তারিখ',
  startAmount: 'শুরুর পরিমাণ',
  dailyIncrement: 'দৈনিক বৃদ্ধি',
  durationDays: 'চ্যালেঞ্জের মেয়াদ (দিন)',
  currency: 'মুদ্রা',
  calculatedTarget: 'মোট হিসাবকৃত লক্ষ্য',
  saveChanges: 'পরিবর্তন সংরক্ষণ করুন',
  preferences: 'পছন্দসমূহ',
  language: 'ভাষা',
  appearance: 'থিম',
  lightMode: 'লাইট মোড',
  darkMode: 'ডার্ক মোড',
  dailyReminder: 'দৈনিক রিমাইন্ডার',
  reminderTime: 'রিমাইন্ডারের সময়',
  dangerZone: 'চ্যালেঞ্জ ব্যবস্থাপনা',
  startNewChallenge: 'নতুন চ্যালেঞ্জ শুরু করুন',
  resetChallenge: 'চ্যালেঞ্জ রিসেট করুন',
  archivedChallenges: 'পূর্ববর্তী চ্যালেঞ্জের ইতিহাস',
  deploymentGuide: 'গুগল ক্লাউড ও ডেপ্লয়মেন্ট নির্দেশিকা',
  cancel: 'বাতিল',
  confirm: 'নিশ্চিত করুন',
  save: 'সংরক্ষণ',
  close: 'বন্ধ করুন',
  day: 'দিন',
  days: 'দিন',
  notes: 'নোট',
  amount: 'পরিমাণ',
  date: 'তারিখ',
  offlineBanner: 'ইন্টারনেট সংযোগ না থাকায় ক্লাউড সংরক্ষণ বন্ধ আছে। সংযোগ ফিরে এলে গুগল ড্রাইভে সিঙ্ক করুন।',
};

export function getTranslations(lang: LanguageCode): Translations {
  return lang === 'bn' ? bn : en;
}

export const MONTH_NAMES_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const MONTH_NAMES_SHORT_EN = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export const MONTH_NAMES_BN = [
  'জানুয়ারি',
  'ফেব্রুয়ারি',
  'মার্চ',
  'এপ্রিল',
  'মে',
  'জুন',
  'জুলাই',
  'আগস্ট',
  'সেপ্টেম্বর',
  'অক্টোবর',
  'নভেম্বর',
  'ডিসেম্বর',
];

export const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEKDAYS_BN = ['রবি', 'সোম', 'মঙ্গল', 'বুধ', 'বৃহঃ', 'শুক্র', 'শনি'];

export function formatMonthYear(year: number, monthIndex: number, lang: LanguageCode): string {
  const m = lang === 'bn' ? MONTH_NAMES_BN[monthIndex] : MONTH_NAMES_EN[monthIndex];
  return `${m} ${toLocalDigits(year, lang)}`;
}

export function formatDisplayDate(dateStr: string, lang: LanguageCode): string {
  const parts = dateStr.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return dateStr;
  const [y, m, d] = parts;
  const month = lang === 'bn' ? MONTH_NAMES_BN[m - 1] : MONTH_NAMES_SHORT_EN[m - 1];
  return `${toLocalDigits(d, lang)} ${month} ${toLocalDigits(y, lang)}`;
}
