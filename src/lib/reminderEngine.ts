import type {
  CurrencyCode,
  LanguageCode,
  ReminderSound,
  TimeFormat,
  UserPreferences,
} from '../types/savings';
import { formatMoney, toLocalDigits } from './i18n';

export const DEFAULT_REMINDER_TIME = '20:00'; // 8:00 PM
export const ALL_WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

export const REMINDER_SOUNDS: Array<{ id: ReminderSound; labelEn: string; labelBn: string }> = [
  { id: 'chime', labelEn: 'Soft Chime', labelBn: 'নরম চাইম' },
  { id: 'bell', labelEn: 'Morning Bell', labelBn: 'ঘণ্টা ধ্বনি' },
  { id: 'gentle', labelEn: 'Gentle Pulse', labelBn: 'হালকা সুর' },
  { id: 'classic', labelEn: 'Classic Alarm', labelBn: 'ক্লাসিক অ্যালার্ম' },
  { id: 'silent', labelEn: 'Silent', labelBn: 'নীরব' },
];

export const WEEKDAY_OPTIONS: Array<{ day: number; shortEn: string; shortBn: string }> = [
  { day: 0, shortEn: 'Sun', shortBn: 'রবি' },
  { day: 1, shortEn: 'Mon', shortBn: 'সোম' },
  { day: 2, shortEn: 'Tue', shortBn: 'মঙ্গল' },
  { day: 3, shortEn: 'Wed', shortBn: 'বুধ' },
  { day: 4, shortEn: 'Thu', shortBn: 'বৃহঃ' },
  { day: 5, shortEn: 'Fri', shortBn: 'শুক্র' },
  { day: 6, shortEn: 'Sat', shortBn: 'শনি' },
];

export function getLocalTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  } catch {
    return 'UTC';
  }
}

export function getDefaultReminderPreferences(): Omit<UserPreferences, 'language' | 'theme'> {
  return {
    reminderEnabled: false,
    reminderTime: DEFAULT_REMINDER_TIME,
    reminderTimes: [DEFAULT_REMINDER_TIME],
    reminderDays: [...ALL_WEEKDAYS],
    reminderTimeFormat: '12h',
    reminderTimezone: getLocalTimezone(),
    reminderSound: 'chime',
    reminderVibration: true,
    reminderSkipIfDeposited: true,
    reminderStopWhenCompleted: true,
    skippedReminderDates: [],
  };
}

export function isValidHHMM(value: string): boolean {
  return /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
}

export function formatTimeDisplay(
  hhmm: string,
  format: TimeFormat,
  lang: LanguageCode = 'en'
): string {
  if (!isValidHHMM(hhmm)) return hhmm;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = mStr;

  if (format === '24h') {
    return toLocalDigits(`${String(h).padStart(2, '0')}:${m}`, lang);
  }

  const periodEn = h >= 12 ? 'PM' : 'AM';
  const periodBn = h >= 12 ? (h >= 18 ? 'রাত' : 'দুপুর/বিকাল') : h >= 5 ? 'সকাল' : 'রাত';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  const timeNum = toLocalDigits(`${hour12}:${m}`, lang);
  return lang === 'bn' ? `${timeNum} ${periodBn}` : `${timeNum} ${periodEn}`;
}

export function getNotificationPermissionStatus(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function requestBrowserNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  if (Notification.permission === 'granted') {
    return 'granted';
  }
  if (Notification.permission === 'denied') {
    return 'denied';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function triggerDeviceVibration(enabled: boolean): void {
  if (!enabled || !isVibrationSupported()) return;
  try {
    navigator.vibrate([220, 100, 220, 100, 320]);
  } catch {
    // Ignore restricted device vibration errors
  }
}

export function isWebPushSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

/**
 * Generates clean audible alarm tones using Web Audio API (no fragile external MP3 files).
 */
export function playAlarmSound(sound: ReminderSound): void {
  if (sound === 'silent' || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    const playTone = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType = 'sine',
      volume = 0.2
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);
      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.04);
    };

    switch (sound) {
      case 'chime':
        playTone(587.33, 0, 0.35, 'sine', 0.22); // D5
        playTone(880.0, 0.22, 0.55, 'sine', 0.18); // A5
        break;
      case 'bell':
        playTone(659.25, 0, 0.65, 'triangle', 0.24); // E5
        playTone(1318.5, 0, 0.35, 'sine', 0.12); // E6 harmonic
        playTone(659.25, 0.45, 0.65, 'triangle', 0.18);
        break;
      case 'gentle':
        playTone(440, 0, 0.4, 'sine', 0.14);
        playTone(523.25, 0.32, 0.45, 'sine', 0.14);
        playTone(659.25, 0.64, 0.6, 'sine', 0.14);
        break;
      case 'classic':
        playTone(880, 0, 0.18, 'square', 0.09);
        playTone(880, 0.24, 0.18, 'square', 0.09);
        playTone(880, 0.48, 0.18, 'square', 0.09);
        playTone(1046.5, 0.78, 0.28, 'square', 0.09);
        break;
    }

    window.setTimeout(() => {
      ctx.close().catch(() => {});
    }, 2000);
  } catch {
    // Browser autoplay policy may block audio until user interacts
  }
}

export interface SmartReminderMessage {
  title: string;
  body: string;
}

export function buildSmartReminderMessage(params: {
  language: LanguageCode;
  currency: CurrencyCode;
  totalSaved: number;
  remainingTarget: number;
}): SmartReminderMessage {
  const { language, currency, totalSaved, remainingTarget } = params;
  const savedStr = formatMoney(totalSaved, currency, language);
  const remainingStr = formatMoney(remainingTarget, currency, language);

  if (language === 'bn') {
    return {
      title: '💰 আজকের সঞ্চয়ের সময় হয়েছে!',
      body: `আজ আপনার হাতে যত টাকা আছে, সেখান থেকে কিছু টাকা সঞ্চয় করুন।\nমোট সঞ্চয়: ${savedStr}\nঅবশিষ্ট লক্ষ্যমাত্রা: ${remainingStr}`,
    };
  }

  return {
    title: "💰 It's time to save!",
    body: `Save any amount you can afford today and get closer to your savings goal.\nTotal saved: ${savedStr} · Remaining goal: ${remainingStr}`,
  };
}

export function getLocalDateAndTimeInZone(
  date: Date,
  timeZone: string
): { dateStr: string; hhmm: string; weekday: number } {
  let tz = timeZone || 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
  } catch {
    tz = 'UTC';
  }

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: tz,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  }).formatToParts(date);

  const get = (type: string) => parts.find((p) => p.type === type)?.value || '';
  const year = get('year');
  const month = get('month');
  const day = get('day');
  const hour = get('hour').padStart(2, '0');
  const minute = get('minute').padStart(2, '0');
  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };

  return {
    dateStr: `${year}-${month}-${day}`,
    hhmm: `${hour}:${minute}`,
    weekday: weekdayMap[get('weekday')] ?? date.getDay(),
  };
}

export function shouldReminderFireNow(params: {
  preferences: UserPreferences;
  currentDateStr: string;
  currentWeekday: number;
  currentHHMM: string;
  depositedTodayAmount: number;
  isChallengeCompleted: boolean;
  lastSentKey: string | null;
}): { shouldFire: boolean; dedupKey: string } {
  const {
    preferences,
    currentDateStr,
    currentWeekday,
    currentHHMM,
    depositedTodayAmount,
    isChallengeCompleted,
    lastSentKey,
  } = params;

  const dedupKey = `${currentDateStr}_${currentHHMM}`;

  if (!preferences.reminderEnabled) return { shouldFire: false, dedupKey };
  if (lastSentKey === dedupKey) return { shouldFire: false, dedupKey };
  if (preferences.reminderStopWhenCompleted && isChallengeCompleted) {
    return { shouldFire: false, dedupKey };
  }
  if (!preferences.reminderDays.includes(currentWeekday)) {
    return { shouldFire: false, dedupKey };
  }
  if (preferences.skippedReminderDates.includes(currentDateStr)) {
    return { shouldFire: false, dedupKey };
  }
  if (preferences.reminderSkipIfDeposited && depositedTodayAmount > 0) {
    return { shouldFire: false, dedupKey };
  }
  if (!preferences.reminderTimes.includes(currentHHMM)) {
    return { shouldFire: false, dedupKey };
  }

  return { shouldFire: true, dedupKey };
}

export function buildNotificationOptions(params: {
  body: string;
  tag: string;
  vibration: boolean;
  language: LanguageCode;
  data?: Record<string, unknown>;
}): NotificationOptions {
  const { body, tag, vibration, language, data } = params;
  const actions =
    language === 'bn'
      ? [
          { action: 'save-now', title: 'এখনই জমা করুন' },
          { action: 'snooze-10', title: '১০ মি. পরে' },
          { action: 'snooze-30', title: '৩০ মি. পরে' },
          { action: 'snooze-60', title: '১ ঘণ্টা পরে' },
          { action: 'skip-today', title: 'আজ বাদ দিন' },
        ]
      : [
          { action: 'save-now', title: 'Save Now' },
          { action: 'snooze-10', title: 'Snooze 10m' },
          { action: 'snooze-30', title: 'Snooze 30m' },
          { action: 'snooze-60', title: 'In 1 Hour' },
          { action: 'skip-today', title: 'Skip Today' },
        ];

  return {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag,
    requireInteraction: true,
    ...(vibration ? { vibrate: [220, 100, 220, 100, 320] } : {}),
    data: {
      url: '/?action=quick-save',
      ...(data || {}),
    },
    actions,
  } as NotificationOptions;
}
