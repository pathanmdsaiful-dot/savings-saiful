import type {
  AppData,
  LanguageCode,
  PushStatusInfo,
  ReminderSound,
  UserPreferences,
} from '../types/savings';
import {
  buildNotificationOptions,
  buildSmartReminderMessage,
  getNotificationPermissionStatus,
  isWebPushSupported,
} from '../lib/reminderEngine';

export interface PushSyncPayload {
  preferences: UserPreferences;
  language: LanguageCode;
  currency: AppData['activeChallenge']['currency'];
  totalSaved: number;
  remainingTarget: number;
  depositedTodayAmount: number;
  isChallengeCompleted: boolean;
}

const activeSnoozeTimers = new Set<number>();

export async function getCurrentPushStatus(): Promise<PushStatusInfo> {
  const supported =
    typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator;
  const permission = getNotificationPermissionStatus();

  return {
    supported,
    permission,
    subscribed: supported && permission === 'granted',
    vapidConfigured: false,
    serverReachable: false,
  };
}

/**
 * Pure client-side mode (no paid backend server required).
 * Ensures Service Worker is ready and browser notification permission is active.
 */
export async function subscribeAndSyncWebPush(
  _accessToken: string,
  _payload: PushSyncPayload
): Promise<{ subscribed: boolean; vapidConfigured: boolean; message?: string }> {
  const supported = isWebPushSupported() || (typeof window !== 'undefined' && 'Notification' in window);
  if (!supported) {
    return {
      subscribed: false,
      vapidConfigured: false,
      message: 'Notifications are not supported in this browser.',
    };
  }
  if (Notification.permission !== 'granted') {
    return {
      subscribed: false,
      vapidConfigured: false,
      message: 'Notification permission has not been granted.',
    };
  }
  return { subscribed: true, vapidConfigured: false };
}

export async function unsubscribeWebPush(_accessToken: string | null): Promise<void> {
  for (const id of activeSnoozeTimers) {
    window.clearTimeout(id);
  }
  activeSnoozeTimers.clear();
}

export async function requestServerSnooze(
  _accessToken: string | null,
  minutes: 10 | 30 | 60,
  summary: {
    language: LanguageCode;
    currency: AppData['activeChallenge']['currency'];
    totalSaved: number;
    remainingTarget: number;
    sound: ReminderSound;
    vibration: boolean;
  }
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;

  const timerId = window.setTimeout(async () => {
    activeSnoozeTimers.delete(timerId);
    if (Notification.permission !== 'granted') return;
    const copy = buildSmartReminderMessage({
      language: summary.language,
      currency: summary.currency,
      totalSaved: summary.totalSaved,
      remainingTarget: summary.remainingTarget,
    });
    try {
      const reg = await navigator.serviceWorker?.ready;
      if (reg) {
        await reg.showNotification(
          copy.title,
          buildNotificationOptions({
            body: copy.body,
            tag: `daily-savings-snooze-${Date.now()}`,
            vibration: summary.vibration,
            language: summary.language,
          })
        );
      }
    } catch {
      // Ignore restricted notification context
    }
  }, minutes * 60_000);

  activeSnoozeTimers.add(timerId);
  return true;
}

export async function notifyServerSkipToday(
  _accessToken: string | null,
  _dateStr: string
): Promise<void> {
  for (const id of activeSnoozeTimers) {
    window.clearTimeout(id);
  }
  activeSnoozeTimers.clear();
}

export async function triggerServerTestPush(
  _accessToken: string,
  payload: {
    title: string;
    body: string;
    language: LanguageCode;
    vibration: boolean;
    sound: ReminderSound;
  }
): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission !== 'granted') return false;

  try {
    const reg = await navigator.serviceWorker?.ready;
    if (!reg) return false;
    await reg.showNotification(
      payload.title,
      buildNotificationOptions({
        body: payload.body,
        tag: `daily-savings-test-${Date.now()}`,
        vibration: payload.vibration,
        language: payload.language,
      })
    );
    return true;
  } catch {
    return false;
  }
}
