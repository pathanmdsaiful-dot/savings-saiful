import React, { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  BellRing,
  Plus,
  Trash2,
  Volume2,
  Vibrate,
  Globe2,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Info,
} from 'lucide-react';
import type {
  CurrencyCode,
  LanguageCode,
  PushStatusInfo,
  ReminderSound,
  TimeFormat,
  UserPreferences,
} from '../types/savings';
import {
  DEFAULT_REMINDER_TIME,
  REMINDER_SOUNDS,
  WEEKDAY_OPTIONS,
  buildSmartReminderMessage,
  formatTimeDisplay,
  getLocalTimezone,
  isVibrationSupported,
  playAlarmSound,
} from '../lib/reminderEngine';
import { toLocalDigits } from '../lib/i18n';

interface ReminderSettingsSectionProps {
  preferences: UserPreferences;
  currency: CurrencyCode;
  language: LanguageCode;
  totalSaved: number;
  remainingTarget: number;
  isChallengeCompleted: boolean;
  pushStatus: PushStatusInfo;
  isBusy: boolean;
  onUpdatePreferences: (next: UserPreferences) => Promise<void>;
  onEnableNotificationsAndPush: () => Promise<void>;
  onTestAlarm: () => Promise<void>;
}

export const ReminderSettingsSection: React.FC<ReminderSettingsSectionProps> = ({
  preferences,
  currency,
  language,
  totalSaved,
  remainingTarget,
  isChallengeCompleted,
  pushStatus,
  isBusy,
  onUpdatePreferences,
  onEnableNotificationsAndPush,
  onTestAlarm,
}) => {
  const [newTimeInput, setNewTimeInput] = useState(DEFAULT_REMINDER_TIME);
  const [testing, setTesting] = useState(false);

  const detectedTz = getLocalTimezone();
  const vibrationSupported = isVibrationSupported();

  useEffect(() => {
    if (!preferences.reminderTimezone && detectedTz) {
      void onUpdatePreferences({ ...preferences, reminderTimezone: detectedTz });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const smartPreview = buildSmartReminderMessage({
    language,
    currency,
    totalSaved,
    remainingTarget,
  });

  const handleToggleEnabled = async () => {
    const nextEnabled = !preferences.reminderEnabled;
    if (nextEnabled && pushStatus.permission === 'default') {
      await onEnableNotificationsAndPush();
    }
    await onUpdatePreferences({
      ...preferences,
      reminderEnabled: nextEnabled,
      reminderTimezone: preferences.reminderTimezone || detectedTz,
    });
  };

  const handleAddTime = async () => {
    if (!newTimeInput) return;
    if (preferences.reminderTimes.includes(newTimeInput)) return;
    if (preferences.reminderTimes.length >= 8) return;
    const nextTimes = [...preferences.reminderTimes, newTimeInput].sort();
    await onUpdatePreferences({
      ...preferences,
      reminderTimes: nextTimes,
      reminderTime: nextTimes[0],
    });
  };

  const handleRemoveTime = async (timeToRemove: string) => {
    if (preferences.reminderTimes.length <= 1) return;
    const nextTimes = preferences.reminderTimes.filter((t) => t !== timeToRemove);
    await onUpdatePreferences({
      ...preferences,
      reminderTimes: nextTimes,
      reminderTime: nextTimes[0],
    });
  };

  const handleUpdateTime = async (index: number, nextValue: string) => {
    if (!nextValue) return;
    const copy = [...preferences.reminderTimes];
    copy[index] = nextValue;
    const deduped = Array.from(new Set(copy)).sort();
    await onUpdatePreferences({
      ...preferences,
      reminderTimes: deduped,
      reminderTime: deduped[0],
    });
  };

  const handleToggleDay = async (day: number) => {
    const exists = preferences.reminderDays.includes(day);
    let nextDays: number[];
    if (exists) {
      if (preferences.reminderDays.length <= 1) return; // keep at least 1 day selected
      nextDays = preferences.reminderDays.filter((d) => d !== day);
    } else {
      nextDays = [...preferences.reminderDays, day].sort((a, b) => a - b);
    }
    await onUpdatePreferences({ ...preferences, reminderDays: nextDays });
  };

  const handleTest = async () => {
    setTesting(true);
    try {
      await onTestAlarm();
    } finally {
      setTesting(false);
    }
  };

  const permissionLabel =
    pushStatus.permission === 'granted'
      ? language === 'bn'
        ? 'অনুমোদিত'
        : 'Granted'
      : pushStatus.permission === 'denied'
        ? language === 'bn'
          ? 'বাতিল করা হয়েছে'
          : 'Blocked by browser'
        : pushStatus.permission === 'default'
          ? language === 'bn'
            ? 'অনুমতি চাওয়া হয়নি'
            : 'Not requested yet'
          : language === 'bn'
            ? 'সমর্থিত নয়'
            : 'Not supported';

  return (
    <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-6">
      {/* Header + Master Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 flex items-center gap-2">
            <BellRing className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>
              {language === 'bn'
                ? 'দৈনিক সঞ্চয় অ্যালার্ম ও রিমাইন্ডার'
                : 'Daily Savings Alarm & Reminder'}
            </span>
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 leading-relaxed max-w-xl">
            {language === 'bn'
              ? 'সকল রিমাইন্ডার সেটিংস আপনার গুগল ড্রাইভে সংরক্ষিত থাকে এবং অ্যাপ পুনরায় ইনস্টল করলেও ফিরে আসে।'
              : 'All reminder schedules sync to your Google Drive file and restore automatically across devices and reinstalls.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleToggleEnabled}
          disabled={isBusy}
          className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${
            preferences.reminderEnabled
              ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          {preferences.reminderEnabled ? (
            <>
              <Bell className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'চালু আছে' : 'Enabled'}</span>
            </>
          ) : (
            <>
              <BellOff className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'বন্ধ আছে' : 'Disabled'}</span>
            </>
          )}
        </button>
      </div>

      {/* Challenge completed banner */}
      {isChallengeCompleted && preferences.reminderStopWhenCompleted && (
        <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/70 flex items-center gap-2.5 text-xs text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>
            {language === 'bn'
              ? 'অভিনন্দন! চ্যালেঞ্জ সম্পন্ন হওয়ায় রিমাইন্ডার স্বয়ংক্রিয়ভাবে বন্ধ রয়েছে। নতুন চ্যালেঞ্জ শুরু করলে পুনরায় চালু হবে।'
              : 'Your savings challenge is complete, so reminders are automatically paused. They will resume when you start a new challenge.'}
          </span>
        </div>
      )}

      {/* Permission & Background Push Status */}
      <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1 text-xs">
            <div className="flex items-center gap-2">
              {pushStatus.permission === 'granted' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400" />
              )}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {language === 'bn' ? 'নোটিফিকেশন অনুমতি:' : 'Notification Permission:'}{' '}
                {permissionLabel}
              </span>
            </div>
            <p className="text-slate-500 dark:text-slate-400 pl-6">
              {language === 'bn' ? 'রিমাইন্ডার মোড:' : 'Reminder Mode:'}{' '}
              {language === 'bn'
                ? 'সার্ভিস ওয়ার্কার ও ব্রাউজার নোটিফিকেশন (সম্পূর্ণ ফ্রি, কোনো সার্ভার লাগে না)'
                : 'Browser & Service Worker notifications (free, no backend server required)'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {pushStatus.permission !== 'granted' && pushStatus.permission !== 'unsupported' && (
              <button
                type="button"
                onClick={onEnableNotificationsAndPush}
                disabled={isBusy}
                className="px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer whitespace-nowrap"
              >
                {language === 'bn' ? 'অনুমতি দিন ও সক্রিয় করুন' : 'Enable Notifications'}
              </button>
            )}
            <button
              type="button"
              onClick={handleTest}
              disabled={testing}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              {testing ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <BellRing className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              )}
              <span>{language === 'bn' ? 'টেস্ট অ্যালার্ম' : 'Test Alarm'}</span>
            </button>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-start gap-1.5 leading-relaxed">
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>
            {language === 'bn'
              ? 'সম্পূর্ণ ফ্রি ফ্রন্টএন্ড মোডে অ্যাপটি খোলা বা মিনিমাইজ থাকা অবস্থায় নির্ধারিত সময়ে শব্দ, ভাইব্রেশন ও নোটিফিকেশন অ্যাকশন কাজ করবে। অ্যাপ সম্পূর্ণ বন্ধ থাকা অবস্থায় অ্যালার্ম চাইলে আলাদা পুশ সার্ভার বা নেটিভ Android অ্যাপের AlarmManager ব্যবহার করতে হবে।'
              : 'In this free frontend-only mode, scheduled alarms, sounds, vibration, and notification actions fire while the app tab or PWA is open or minimized. Delivering alerts when completely force-closed requires a separate push server or native Android AlarmManager.'}
          </span>
        </p>
      </div>

      {/* Time Format & Timezone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'সময়ের ফরম্যাট' : 'Time Format'}</span>
          </p>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            {(['12h', '24h'] as TimeFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onUpdatePreferences({ ...preferences, reminderTimeFormat: fmt })}
                className={`py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                  preferences.reminderTimeFormat === fmt
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {fmt === '12h'
                  ? language === 'bn'
                    ? '১২-ঘণ্টা (8:00 PM)'
                    : '12-hour (8:00 PM)'
                  : language === 'bn'
                    ? '২৪-ঘণ্টা (20:00)'
                    : '24-hour (20:00)'}
              </button>
            ))}
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
            <Globe2 className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'স্থানীয় টাইমজোন' : 'Local Timezone'}</span>
          </p>
          <div className="flex items-center gap-2">
            <div className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
              {preferences.reminderTimezone || detectedTz}
            </div>
            {preferences.reminderTimezone !== detectedTz && (
              <button
                type="button"
                onClick={() =>
                  onUpdatePreferences({ ...preferences, reminderTimezone: detectedTz })
                }
                className="px-2.5 py-2 rounded-lg text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-100 cursor-pointer whitespace-nowrap"
              >
                {language === 'bn' ? 'সিঙ্ক' : 'Use Local'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Multiple Daily Reminder Times */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            {language === 'bn'
              ? 'দৈনিক রিমাইন্ডারের সময়সমূহ (ডিফল্ট রাত ৮:০০)'
              : 'Reminder Times (multiple per day supported)'}
          </p>
          <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
            {toLocalDigits(preferences.reminderTimes.length, language)} / {toLocalDigits(8, language)}
          </span>
        </div>

        <div className="space-y-2">
          {preferences.reminderTimes.map((timeStr, idx) => (
            <div
              key={`${timeStr}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/80"
            >
              <div className="flex items-center gap-3">
                <input
                  type="time"
                  value={timeStr}
                  onChange={(e) => handleUpdateTime(idx, e.target.value)}
                  className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs tabular-nums text-slate-900 dark:text-slate-100"
                />
                <span className="text-xs font-medium text-slate-700 dark:text-slate-300 tabular-nums">
                  {formatTimeDisplay(timeStr, preferences.reminderTimeFormat, language)}
                </span>
              </div>
              {preferences.reminderTimes.length > 1 && (
                <button
                  type="button"
                  onClick={() => handleRemoveTime(timeStr)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                  aria-label="Remove reminder time"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>

        {preferences.reminderTimes.length < 8 && (
          <div className="flex items-center gap-2 pt-1">
            <input
              type="time"
              value={newTimeInput}
              onChange={(e) => setNewTimeInput(e.target.value)}
              className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs tabular-nums text-slate-900 dark:text-slate-100"
            />
            <button
              type="button"
              onClick={handleAddTime}
              disabled={preferences.reminderTimes.includes(newTimeInput)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'নতুন সময় যোগ করুন' : 'Add Time'}</span>
            </button>
          </div>
        )}
      </div>

      {/* Reminder Days Selector */}
      <div>
        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
          {language === 'bn' ? 'রিমাইন্ডারের দিনসমূহ' : 'Reminder Days'}
        </p>
        <div className="grid grid-cols-7 gap-1.5">
          {WEEKDAY_OPTIONS.map((opt) => {
            const selected = preferences.reminderDays.includes(opt.day);
            return (
              <button
                key={opt.day}
                type="button"
                onClick={() => handleToggleDay(opt.day)}
                className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  selected
                    ? 'bg-emerald-700 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {language === 'bn' ? opt.shortBn : opt.shortEn}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sound & Vibration */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'নোটিফিকেশন সাউন্ড' : 'Notification Sound'}</span>
          </p>
          <div className="flex items-center gap-2">
            <select
              value={preferences.reminderSound}
              onChange={(e) =>
                onUpdatePreferences({
                  ...preferences,
                  reminderSound: e.target.value as ReminderSound,
                })
              }
              className="flex-1 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-900 dark:text-slate-100 cursor-pointer"
            >
              {REMINDER_SOUNDS.map((s) => (
                <option key={s.id} value={s.id}>
                  {language === 'bn' ? s.labelBn : s.labelEn}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => playAlarmSound(preferences.reminderSound)}
              disabled={preferences.reminderSound === 'silent'}
              className="px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-40 cursor-pointer whitespace-nowrap"
            >
              {language === 'bn' ? 'শুনুন' : 'Preview'}
            </button>
          </div>
        </div>

        <div>
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
            <Vibrate className="w-3.5 h-3.5" />
            <span>{language === 'bn' ? 'ভাইব্রেশন' : 'Vibration'}</span>
          </p>
          <button
            type="button"
            onClick={() =>
              onUpdatePreferences({
                ...preferences,
                reminderVibration: !preferences.reminderVibration,
              })
            }
            className="w-full px-3 py-2 rounded-lg text-xs font-medium flex items-center justify-between bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 cursor-pointer"
          >
            <span>
              {vibrationSupported
                ? language === 'bn'
                  ? 'মোবাইল ভাইব্রেশন'
                  : 'Vibrate on alert'
                : language === 'bn'
                  ? 'ডিভাইসে সমর্থিত নয়'
                  : 'Enabled for mobile devices'}
            </span>
            <span
              className={`font-semibold ${
                preferences.reminderVibration
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-400'
              }`}
            >
              {preferences.reminderVibration
                ? language === 'bn'
                  ? 'চালু'
                  : 'On'
                : language === 'bn'
                  ? 'বন্ধ'
                  : 'Off'}
            </span>
          </button>
        </div>
      </div>

      {/* Flexible Behavior Toggles */}
      <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
        <label className="flex items-start justify-between gap-4 py-1 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {language === 'bn'
                ? 'আজ জমা হলে রিমাইন্ডার স্বয়ংক্রিয়ভাবে বাদ দিন'
                : "Skip today's reminder after a deposit"}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'bn'
                ? 'আজ যেকোনো পরিমাণ জমা দিলেই আর রিমাইন্ডার পাঠানো হবে না।'
                : 'Automatically silences remaining alerts for the day once any deposit is saved.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={preferences.reminderSkipIfDeposited}
            onChange={(e) =>
              onUpdatePreferences({
                ...preferences,
                reminderSkipIfDeposited: e.target.checked,
              })
            }
            className="mt-1 h-4 w-4 accent-emerald-700 shrink-0 cursor-pointer"
          />
        </label>

        <label className="flex items-start justify-between gap-4 py-1 cursor-pointer">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {language === 'bn'
                ? 'চ্যালেঞ্জ শেষ হলে রিমাইন্ডার বন্ধ করুন'
                : 'Stop reminders when challenge completes'}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              {language === 'bn'
                ? 'নতুন চ্যালেঞ্জ শুরু করলে পুনরায় চালু হবে।'
                : 'Automatically resumes reminders when a new savings challenge starts.'}
            </p>
          </div>
          <input
            type="checkbox"
            checked={preferences.reminderStopWhenCompleted}
            onChange={(e) =>
              onUpdatePreferences({
                ...preferences,
                reminderStopWhenCompleted: e.target.checked,
              })
            }
            className="mt-1 h-4 w-4 accent-emerald-700 shrink-0 cursor-pointer"
          />
        </label>
      </div>

      {/* Smart Reminder Preview */}
      <div className="p-4 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-900/60 space-y-1.5">
        <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
          {language === 'bn'
            ? 'স্মার্ট রিমাইন্ডার বার্তার প্রিভিউ'
            : 'Smart Reminder Message Preview'}
        </p>
        <p className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          {smartPreview.title}
        </p>
        <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
          {smartPreview.body}
        </p>
      </div>
    </section>
  );
};
