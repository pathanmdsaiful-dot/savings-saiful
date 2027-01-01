import { addDays, format, parseISO } from 'date-fns';
import type {
  AppData,
  ChallengeConfig,
  DashboardSummary,
  DayDepositStatus,
  DayScheduleItem,
  MonthlyStats,
  Transaction,
} from '../types/savings';
import { MONTH_NAMES_EN, MONTH_NAMES_SHORT_EN } from './i18n';
import {
  ALL_WEEKDAYS,
  DEFAULT_REMINDER_TIME,
  getDefaultReminderPreferences,
  getLocalTimezone,
  isValidHHMM,
} from './reminderEngine';

export const CURRENT_SCHEMA_VERSION = 1;

export function getTodayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function calculateDailyTarget(
  dayNumber: number,
  startAmount: number,
  dailyIncrement: number
): number {
  const safeDay = Math.max(1, Math.floor(dayNumber));
  return Math.round((startAmount + (safeDay - 1) * dailyIncrement) * 100) / 100;
}

export function calculateTotalTarget(config: Pick<ChallengeConfig, 'durationDays' | 'startAmount' | 'dailyIncrement'>): number {
  const n = Math.max(1, Math.floor(config.durationDays));
  const a = config.startAmount;
  const d = config.dailyIncrement;
  // Arithmetic series sum: n/2 * (2a + (n-1)d)
  return Math.round(((n * (2 * a + (n - 1) * d)) / 2) * 100) / 100;
}

export function getDateForDayNumber(startDate: string, dayNumber: number): string {
  const base = parseISO(startDate);
  return format(addDays(base, dayNumber - 1), 'yyyy-MM-dd');
}

export function createTransactionId(): string {
  const now = new Date();
  const datePart = format(now, 'yyyyMMdd');
  const randomPart = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `TX-${datePart}-${randomPart}`;
}

export function createChallengeId(): string {
  return `CH-${Date.now().toString(36).toUpperCase()}`;
}

export function getDeviceLabel(): string {
  if (typeof navigator === 'undefined') return 'Web Browser';
  const ua = navigator.userAgent;
  if (/android/i.test(ua)) return 'Android Browser';
  if (/iphone|ipad|ipod/i.test(ua)) return 'iOS Browser';
  if (/mac/i.test(ua)) return 'macOS Browser';
  if (/win/i.test(ua)) return 'Windows Browser';
  return 'Web Browser';
}

export function createDefaultChallenge(): ChallengeConfig {
  const now = new Date().toISOString();
  return {
    id: 'CH-2027-365',
    name: '365 Days Savings Challenge 2027',
    startDate: '2027-01-01',
    durationDays: 365,
    startAmount: 1,
    dailyIncrement: 1,
    currency: 'BDT',
    createdAt: now,
    updatedAt: now,
  };
}

export function createInitialAppData(): AppData {
  const now = new Date().toISOString();
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    revision: 1,
    updatedAt: now,
    preferences: {
      language: 'en',
      theme: 'light',
      ...getDefaultReminderPreferences(),
    },
    activeChallenge: createDefaultChallenge(),
    transactions: [],
    archivedChallenges: [],
    backupMetadata: {
      lastBackupAt: null,
      lastSyncedAt: now,
      lastModifiedByDevice: getDeviceLabel(),
      totalBackupsCreated: 0,
    },
  };
}

/**
 * Strips any accidental token/credential fields before saving to Drive or downloading JSON.
 */
export function sanitizeAppData(data: AppData): AppData {
  const clone = JSON.parse(JSON.stringify(data)) as Record<string, unknown>;
  const forbiddenKeys = [
    'accessToken',
    'refreshToken',
    'idToken',
    'token',
    'oauthToken',
    'clientSecret',
    'apiKey',
  ];

  const scrub = (obj: unknown) => {
    if (!obj || typeof obj !== 'object') return;
    if (Array.isArray(obj)) {
      obj.forEach(scrub);
      return;
    }
    const record = obj as Record<string, unknown>;
    for (const key of Object.keys(record)) {
      if (forbiddenKeys.includes(key)) {
        delete record[key];
      } else {
        scrub(record[key]);
      }
    }
  };
  scrub(clone);
  return clone as unknown as AppData;
}

/**
 * Validates imported or cloud-loaded JSON structure cleanly.
 */
export function validateAndNormalizeAppData(raw: unknown): AppData {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid savings data format: expected a JSON object.');
  }
  const candidate = raw as Partial<AppData>;

  if (
    !candidate.activeChallenge ||
    typeof candidate.activeChallenge.startDate !== 'string' ||
    typeof candidate.activeChallenge.durationDays !== 'number' ||
    candidate.activeChallenge.durationDays < 1
  ) {
    throw new Error('Invalid savings data: challenge configuration is missing or malformed.');
  }

  if (!Array.isArray(candidate.transactions)) {
    throw new Error('Invalid savings data: transactions list must be an array.');
  }

  const normalizedTx: Transaction[] = candidate.transactions.map((tx) => {
    if (
      !tx ||
      typeof tx.date !== 'string' ||
      typeof tx.amount !== 'number' ||
      !Number.isFinite(tx.amount) ||
      tx.amount < 0
    ) {
      throw new Error('Invalid savings data: encountered a malformed transaction record.');
    }
    return {
      id: typeof tx.id === 'string' && tx.id ? tx.id : createTransactionId(),
      challengeId:
        typeof tx.challengeId === 'string' && tx.challengeId
          ? tx.challengeId
          : candidate.activeChallenge!.id,
      date: tx.date,
      dayNumber: Number(tx.dayNumber) || 1,
      expectedAmount: Number(tx.expectedAmount) || 0,
      amount: Math.round(tx.amount * 100) / 100,
      notes: typeof tx.notes === 'string' ? tx.notes : '',
      createdAt: typeof tx.createdAt === 'string' ? tx.createdAt : new Date().toISOString(),
      updatedAt: typeof tx.updatedAt === 'string' ? tx.updatedAt : new Date().toISOString(),
      requestKey: typeof tx.requestKey === 'string' ? tx.requestKey : undefined,
    };
  });

  const defaultReminders = getDefaultReminderPreferences();
  const rawTimes = Array.isArray(candidate.preferences?.reminderTimes)
    ? candidate.preferences!.reminderTimes.filter(
        (t): t is string => typeof t === 'string' && isValidHHMM(t)
      )
    : [];
  const legacyTime =
    typeof candidate.preferences?.reminderTime === 'string' &&
    isValidHHMM(candidate.preferences.reminderTime)
      ? candidate.preferences.reminderTime
      : DEFAULT_REMINDER_TIME;
  const normalizedTimes = Array.from(
    new Set(rawTimes.length > 0 ? rawTimes : [legacyTime])
  ).sort();

  const rawDays = Array.isArray(candidate.preferences?.reminderDays)
    ? candidate.preferences!.reminderDays.filter(
        (d): d is number => typeof d === 'number' && Number.isInteger(d) && d >= 0 && d <= 6
      )
    : [];
  const normalizedDays = rawDays.length > 0 ? Array.from(new Set(rawDays)).sort() : [...ALL_WEEKDAYS];

  const skippedDates = Array.isArray(candidate.preferences?.skippedReminderDates)
    ? Array.from(
        new Set(
          candidate.preferences!.skippedReminderDates.filter(
            (d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d)
          )
        )
      ).slice(-400)
    : [];

  const validSounds = new Set(['chime', 'bell', 'gentle', 'classic', 'silent']);
  const rawSound = candidate.preferences?.reminderSound;
  const normalizedSound =
    typeof rawSound === 'string' && validSounds.has(rawSound)
      ? (rawSound as AppData['preferences']['reminderSound'])
      : defaultReminders.reminderSound;

  const now = new Date().toISOString();
  return sanitizeAppData({
    schemaVersion: Number(candidate.schemaVersion) || CURRENT_SCHEMA_VERSION,
    revision: Number(candidate.revision) || 1,
    updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : now,
    preferences: {
      language: candidate.preferences?.language === 'bn' ? 'bn' : 'en',
      theme: candidate.preferences?.theme === 'dark' ? 'dark' : 'light',
      reminderEnabled: Boolean(candidate.preferences?.reminderEnabled),
      reminderTime: normalizedTimes[0] ?? DEFAULT_REMINDER_TIME,
      reminderTimes: normalizedTimes,
      reminderDays: normalizedDays,
      reminderTimeFormat: candidate.preferences?.reminderTimeFormat === '24h' ? '24h' : '12h',
      reminderTimezone:
        typeof candidate.preferences?.reminderTimezone === 'string' &&
        candidate.preferences.reminderTimezone.length > 0
          ? candidate.preferences.reminderTimezone
          : getLocalTimezone(),
      reminderSound: normalizedSound,
      reminderVibration:
        typeof candidate.preferences?.reminderVibration === 'boolean'
          ? candidate.preferences.reminderVibration
          : defaultReminders.reminderVibration,
      reminderSkipIfDeposited:
        typeof candidate.preferences?.reminderSkipIfDeposited === 'boolean'
          ? candidate.preferences.reminderSkipIfDeposited
          : defaultReminders.reminderSkipIfDeposited,
      reminderStopWhenCompleted:
        typeof candidate.preferences?.reminderStopWhenCompleted === 'boolean'
          ? candidate.preferences.reminderStopWhenCompleted
          : defaultReminders.reminderStopWhenCompleted,
      skippedReminderDates: skippedDates,
    },
    activeChallenge: {
      id: candidate.activeChallenge.id || 'CH-2027-365',
      name: candidate.activeChallenge.name || '365 Days Savings Challenge 2027',
      startDate: candidate.activeChallenge.startDate,
      durationDays: Math.min(3650, Math.max(1, Math.floor(candidate.activeChallenge.durationDays))),
      startAmount: Math.max(0, Number(candidate.activeChallenge.startAmount) || 0),
      dailyIncrement: Math.max(0, Number(candidate.activeChallenge.dailyIncrement) || 0),
      currency: candidate.activeChallenge.currency || 'BDT',
      createdAt: candidate.activeChallenge.createdAt || now,
      updatedAt: candidate.activeChallenge.updatedAt || now,
    },
    transactions: normalizedTx,
    archivedChallenges: Array.isArray(candidate.archivedChallenges)
      ? candidate.archivedChallenges
      : [],
    backupMetadata: {
      lastBackupAt: candidate.backupMetadata?.lastBackupAt ?? null,
      lastSyncedAt: candidate.backupMetadata?.lastSyncedAt ?? now,
      lastModifiedByDevice: candidate.backupMetadata?.lastModifiedByDevice || getDeviceLabel(),
      totalBackupsCreated: Number(candidate.backupMetadata?.totalBackupsCreated) || 0,
    },
  });
}

export function computeDashboardSummary(
  challenge: ChallengeConfig,
  transactions: Transaction[],
  referenceTodayISO: string = getTodayISO(),
  skippedReminderDates: string[] = []
): DashboardSummary {
  const skippedSet = new Set(skippedReminderDates);
  const challengeTx = transactions.filter((t) => t.challengeId === challenge.id);
  const txByDate = new Map<string, Transaction[]>();

  for (const tx of challengeTx) {
    const existing = txByDate.get(tx.date);
    if (existing) {
      existing.push(tx);
    } else {
      txByDate.set(tx.date, [tx]);
    }
  }

  const schedule: DayScheduleItem[] = [];
  let totalTarget = 0;
  let totalSaved = 0;
  let completedDays = 0;
  let partialDays = 0;
  let missedDays = 0;
  let remainingDays = 0;
  let outstandingAmount = 0;
  const missedDaysList: DayScheduleItem[] = [];

  const monthlyMap = new Map<
    string,
    {
      year: number;
      monthIndex: number;
      target: number;
      actual: number;
      completedDays: number;
      partialDays: number;
      missedDays: number;
      totalDaysInChallenge: number;
    }
  >();

  for (let dayNum = 1; dayNum <= challenge.durationDays; dayNum++) {
    const date = getDateForDayNumber(challenge.startDate, dayNum);
    const expectedAmount = calculateDailyTarget(
      dayNum,
      challenge.startAmount,
      challenge.dailyIncrement
    );
    const dayTxs = txByDate.get(date) ?? [];
    const depositedAmount =
      Math.round(dayTxs.reduce((sum, t) => sum + t.amount, 0) * 100) / 100;
    const remainingAmount = Math.max(
      0,
      Math.round((expectedAmount - depositedAmount) * 100) / 100
    );

    const isToday = date === referenceTodayISO;
    const isPast = date < referenceTodayISO;
    const isFuture = date > referenceTodayISO;

    let status: DayDepositStatus;
    const isSkipped = skippedSet.has(date);
    if (depositedAmount >= expectedAmount && expectedAmount >= 0) {
      status = 'completed';
      completedDays += 1;
    } else if (depositedAmount > 0 && depositedAmount < expectedAmount) {
      status = 'partial';
      partialDays += 1;
      if (!isSkipped && (isPast || isToday)) {
        outstandingAmount += remainingAmount;
        if (isPast) {
          missedDays += 1;
        }
      }
      if (isFuture || isToday) {
        remainingDays += 1;
      }
    } else if (isSkipped) {
      // Skipped days are never marked missed or overdue
      status = 'skipped';
      if (isFuture || isToday) {
        remainingDays += 1;
      }
    } else if (isToday) {
      status = 'today';
      remainingDays += 1;
    } else if (isPast) {
      status = 'missed';
      missedDays += 1;
      outstandingAmount += remainingAmount;
    } else {
      status = 'upcoming';
      remainingDays += 1;
    }

    const item: DayScheduleItem = {
      date,
      dayNumber: dayNum,
      expectedAmount,
      depositedAmount,
      remainingAmount,
      status,
      isToday,
      isPast,
      isFuture,
      transactions: dayTxs,
    };

    schedule.push(item);

    if (isPast && !isSkipped && depositedAmount < expectedAmount) {
      missedDaysList.push(item);
    }

    totalTarget += expectedAmount;
    totalSaved += depositedAmount;

    // Accumulate monthly breakdown
    const monthKey = date.slice(0, 7);
    const [yearStr, monthStr] = monthKey.split('-');
    const year = Number(yearStr);
    const monthIndex = Number(monthStr) - 1;
    const bucket = monthlyMap.get(monthKey) ?? {
      year,
      monthIndex,
      target: 0,
      actual: 0,
      completedDays: 0,
      partialDays: 0,
      missedDays: 0,
      totalDaysInChallenge: 0,
    };
    bucket.target += expectedAmount;
    bucket.actual += depositedAmount;
    bucket.totalDaysInChallenge += 1;
    if (status === 'completed') bucket.completedDays += 1;
    if (status === 'partial') bucket.partialDays += 1;
    if (status === 'missed' || (status === 'partial' && isPast)) bucket.missedDays += 1;
    monthlyMap.set(monthKey, bucket);
  }

  totalTarget = Math.round(totalTarget * 100) / 100;
  totalSaved = Math.round(totalSaved * 100) / 100;
  outstandingAmount = Math.round(outstandingAmount * 100) / 100;
  const remainingTarget = Math.max(0, Math.round((totalTarget - totalSaved) * 100) / 100);
  const completionPercentage =
    totalTarget > 0 ? Math.min(100, Math.round((totalSaved / totalTarget) * 10000) / 100) : 0;

  // Build ordered monthly stats with cumulative values
  const sortedMonthKeys = Array.from(monthlyMap.keys()).sort();
  let cumTarget = 0;
  let cumActual = 0;
  const monthlyStats: MonthlyStats[] = sortedMonthKeys.map((monthKey) => {
    const b = monthlyMap.get(monthKey)!;
    const target = Math.round(b.target * 100) / 100;
    const actual = Math.round(b.actual * 100) / 100;
    cumTarget = Math.round((cumTarget + target) * 100) / 100;
    cumActual = Math.round((cumActual + actual) * 100) / 100;
    return {
      monthKey,
      year: b.year,
      monthIndex: b.monthIndex,
      label: `${MONTH_NAMES_EN[b.monthIndex]} ${b.year}`,
      shortLabel: `${MONTH_NAMES_SHORT_EN[b.monthIndex]} ${String(b.year).slice(-2)}`,
      target,
      actual,
      outstanding: Math.max(0, Math.round((target - actual) * 100) / 100),
      cumulativeTarget: cumTarget,
      cumulativeActual: cumActual,
      completedDays: b.completedDays,
      partialDays: b.partialDays,
      missedDays: b.missedDays,
      totalDaysInChallenge: b.totalDaysInChallenge,
    };
  });

  // Today and tomorrow info
  const todayItem = schedule.find((s) => s.date === referenceTodayISO);
  const tomorrowISO = format(addDays(parseISO(referenceTodayISO), 1), 'yyyy-MM-dd');
  const tomorrowItem = schedule.find((s) => s.date === tomorrowISO);

  // If challenge hasn't started yet, show Day 1 preview for Tomorrow or clearly indicate today is 0
  const todayExpected = todayItem ? todayItem.expectedAmount : 0;
  const todaySaved = todayItem ? todayItem.depositedAmount : 0;
  const todayRemaining = todayItem ? todayItem.remainingAmount : 0;
  const tomorrowExpected = tomorrowItem
    ? tomorrowItem.expectedAmount
    : !todayItem && schedule[0] && referenceTodayISO < schedule[0].date
      ? schedule[0].expectedAmount
      : 0;

  const currentMonthKey = referenceTodayISO.slice(0, 7);
  const activeMonthStats = monthlyStats.find((m) => m.monthKey === currentMonthKey);

  const recentTransactions = [...challengeTx]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 6);

  return {
    totalTarget,
    totalSaved,
    remainingTarget,
    todayExpected,
    todaySaved,
    todayRemaining,
    todayDate: referenceTodayISO,
    todayDayNumber: todayItem ? todayItem.dayNumber : null,
    tomorrowExpected,
    tomorrowDate: tomorrowItem ? tomorrowItem.date : schedule[0]?.date ?? tomorrowISO,
    currentMonthKey,
    currentMonthExpected: activeMonthStats?.target ?? 0,
    currentMonthSaved: activeMonthStats?.actual ?? 0,
    completedDays,
    partialDays,
    missedDays,
    remainingDays,
    outstandingAmount,
    completionPercentage,
    missedDaysList,
    recentTransactions,
    monthlyStats,
    schedule,
  };
}

export function generateCSVReport(
  challenge: ChallengeConfig,
  schedule: DayScheduleItem[]
): string {
  const header = [
    'Challenge Name',
    'Date',
    'Day Number',
    'Expected Amount',
    'Deposited Amount',
    'Remaining Amount',
    'Status',
    'Transaction Count',
    'Notes',
  ];

  const escapeCSV = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = schedule.map((day) => {
    const notes = day.transactions
      .map((t) => t.notes)
      .filter(Boolean)
      .join(' | ');
    return [
      challenge.name,
      day.date,
      day.dayNumber,
      day.expectedAmount,
      day.depositedAmount,
      day.remainingAmount,
      day.status,
      day.transactions.length,
      notes,
    ]
      .map(escapeCSV)
      .join(',');
  });

  return [header.join(','), ...rows].join('\n');
}

export function triggerFileDownload(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
