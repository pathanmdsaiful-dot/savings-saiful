export type CurrencyCode = 'BDT' | 'USD' | 'EUR' | 'GBP' | 'INR';
export type LanguageCode = 'en' | 'bn';
export type ThemeMode = 'light' | 'dark';
export type NavSection =
  | 'dashboard'
  | 'calendar'
  | 'history'
  | 'reports'
  | 'cloud'
  | 'settings';

export type SyncStatus =
  | 'synced'
  | 'syncing'
  | 'unsaved'
  | 'offline'
  | 'error'
  | 'auth_expired'
  | 'conflict';

export type DayDepositStatus =
  | 'completed'
  | 'partial'
  | 'missed'
  | 'skipped'
  | 'today'
  | 'upcoming';

export type ReminderSound = 'chime' | 'bell' | 'gentle' | 'classic' | 'silent';
export type TimeFormat = '12h' | '24h';
export type ReminderActionType =
  | 'save-now'
  | 'snooze-10'
  | 'snooze-30'
  | 'snooze-60'
  | 'skip-today';

export interface ChallengeConfig {
  id: string;
  name: string;
  startDate: string; // YYYY-MM-DD
  durationDays: number;
  startAmount: number;
  dailyIncrement: number;
  currency: CurrencyCode;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  challengeId: string;
  date: string; // YYYY-MM-DD
  dayNumber: number;
  expectedAmount: number;
  amount: number;
  notes: string;
  createdAt: string;
  updatedAt: string;
  requestKey?: string; // prevents duplicate submissions
}

export interface ArchivedChallenge {
  challenge: ChallengeConfig;
  transactions: Transaction[];
  archivedAt: string;
  totalSaved: number;
  totalTarget: number;
}

export interface UserPreferences {
  language: LanguageCode;
  theme: ThemeMode;
  reminderEnabled: boolean;
  reminderTime: string; // primary HH:mm (backward compatible)
  reminderTimes: string[]; // multiple daily reminder times ['20:00', ...]
  reminderDays: number[]; // 0=Sun..6=Sat
  reminderTimeFormat: TimeFormat;
  reminderTimezone: string; // IANA timezone string
  reminderSound: ReminderSound;
  reminderVibration: boolean;
  reminderSkipIfDeposited: boolean;
  reminderStopWhenCompleted: boolean;
  skippedReminderDates: string[]; // YYYY-MM-DD explicitly skipped (not marked missed/overdue)
}

export interface BackupMetadata {
  lastBackupAt: string | null;
  lastSyncedAt: string | null;
  lastModifiedByDevice: string;
  totalBackupsCreated: number;
}

export interface AppData {
  schemaVersion: number;
  revision: number;
  updatedAt: string;
  preferences: UserPreferences;
  activeChallenge: ChallengeConfig;
  transactions: Transaction[];
  archivedChallenges: ArchivedChallenge[];
  backupMetadata: BackupMetadata;
}

export interface CloudFileInfo {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  modifiedTime?: string;
  createdTime?: string;
  headRevisionId?: string;
  appProperties?: Record<string, string>;
}

export interface BackupFileItem {
  id: string;
  name: string;
  size: number;
  createdTime: string;
  modifiedTime: string;
  revision?: string;
  transactionCount?: number;
  totalSaved?: number;
  label?: string;
}

export interface DayScheduleItem {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  expectedAmount: number;
  depositedAmount: number;
  remainingAmount: number;
  status: DayDepositStatus;
  isToday: boolean;
  isPast: boolean;
  isFuture: boolean;
  transactions: Transaction[];
}

export interface MonthlyStats {
  monthKey: string; // YYYY-MM
  year: number;
  monthIndex: number; // 0-11
  label: string;
  shortLabel: string;
  target: number;
  actual: number;
  outstanding: number;
  cumulativeTarget: number;
  cumulativeActual: number;
  completedDays: number;
  partialDays: number;
  missedDays: number;
  totalDaysInChallenge: number;
}

export interface DashboardSummary {
  totalTarget: number;
  totalSaved: number;
  remainingTarget: number;
  todayExpected: number;
  todaySaved: number;
  todayRemaining: number;
  todayDate: string;
  todayDayNumber: number | null;
  tomorrowExpected: number;
  tomorrowDate: string;
  currentMonthKey: string;
  currentMonthExpected: number;
  currentMonthSaved: number;
  completedDays: number;
  partialDays: number;
  missedDays: number;
  remainingDays: number;
  outstandingAmount: number;
  completionPercentage: number;
  missedDaysList: DayScheduleItem[];
  recentTransactions: Transaction[];
  monthlyStats: MonthlyStats[];
  schedule: DayScheduleItem[];
}

export interface AuthUserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  description?: string;
}

export interface PushStatusInfo {
  supported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  vapidConfigured: boolean;
  serverReachable: boolean;
}
