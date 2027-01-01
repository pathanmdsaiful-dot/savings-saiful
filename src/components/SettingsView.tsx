import React, { useEffect, useState } from 'react';
import {
  Save,
  Sun,
  Moon,
  Globe,
  Users,
  LogOut,
  PlusCircle,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Smartphone,
  Archive,
} from 'lucide-react';
import type {
  AppData,
  AuthUserProfile,
  ChallengeConfig,
  CurrencyCode,
  LanguageCode,
  PushStatusInfo,
  ThemeMode,
  UserPreferences,
} from '../types/savings';
import { ReminderSettingsSection } from './ReminderSettingsSection';
import {
  CURRENCY_META,
  formatDisplayDate,
  formatMoney,
  getTranslations,
  toLocalDigits,
} from '../lib/i18n';
import { calculateTotalTarget } from '../lib/savingsEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  user: AuthUserProfile;
  appData: AppData;
  totalSaved: number;
  remainingTarget: number;
  isChallengeCompleted: boolean;
  pushStatus: PushStatusInfo;
  isBusy: boolean;
  onSaveChallengeConfig: (next: Omit<ChallengeConfig, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSavePreferences: (prefs: UserPreferences) => Promise<void>;
  onEnableNotificationsAndPush: () => Promise<void>;
  onTestAlarm: () => Promise<void>;
  onRequestStartNewChallenge: () => void;
  onRequestResetChallenge: () => void;
  onSwitchAccount: () => void;
  onLogout: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  appData,
  totalSaved,
  remainingTarget,
  isChallengeCompleted,
  pushStatus,
  isBusy,
  onSaveChallengeConfig,
  onSavePreferences,
  onEnableNotificationsAndPush,
  onTestAlarm,
  onRequestStartNewChallenge,
  onRequestResetChallenge,
  onSwitchAccount,
  onLogout,
}) => {
  const { activeChallenge, preferences, archivedChallenges } = appData;
  const language = preferences.language;
  const t = getTranslations(language);

  const [name, setName] = useState(activeChallenge.name);
  const [startDate, setStartDate] = useState(activeChallenge.startDate);
  const [startAmount, setStartAmount] = useState(String(activeChallenge.startAmount));
  const [dailyIncrement, setDailyIncrement] = useState(String(activeChallenge.dailyIncrement));
  const [durationDays, setDurationDays] = useState(String(activeChallenge.durationDays));
  const [currency, setCurrency] = useState<CurrencyCode>(activeChallenge.currency);
  const [formError, setFormError] = useState<string | null>(null);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    setName(activeChallenge.name);
    setStartDate(activeChallenge.startDate);
    setStartAmount(String(activeChallenge.startAmount));
    setDailyIncrement(String(activeChallenge.dailyIncrement));
    setDurationDays(String(activeChallenge.durationDays));
    setCurrency(activeChallenge.currency);
  }, [activeChallenge]);

  const previewTarget = calculateTotalTarget({
    startAmount: Math.max(0, Number(startAmount) || 0),
    dailyIncrement: Math.max(0, Number(dailyIncrement) || 0),
    durationDays: Math.max(1, Math.min(3650, Math.floor(Number(durationDays) || 1))),
  });

  const handleSubmitChallenge = async (e: React.FormEvent) => {
    e.preventDefault();
    const sAmt = Number(startAmount);
    const inc = Number(dailyIncrement);
    const dur = Math.floor(Number(durationDays));

    if (!name.trim()) {
      setFormError('Challenge name is required.');
      return;
    }
    if (!startDate) {
      setFormError('Starting date is required.');
      return;
    }
    if (!Number.isFinite(sAmt) || sAmt < 0) {
      setFormError('Starting amount must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(inc) || inc < 0) {
      setFormError('Daily increment must be 0 or greater.');
      return;
    }
    if (!Number.isFinite(dur) || dur < 1 || dur > 3650) {
      setFormError('Duration must be between 1 and 3,650 days.');
      return;
    }

    setFormError(null);
    await onSaveChallengeConfig({
      name: name.trim(),
      startDate,
      startAmount: sAmt,
      dailyIncrement: inc,
      durationDays: dur,
      currency,
    });
  };

  return (
    <div className="space-y-6 animate-fade-up max-w-4xl">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {t.settingsTitle}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {language === 'bn'
            ? 'সকল পরিবর্তন স্বয়ংক্রিয়ভাবে আপনার গুগল ড্রাইভে সংরক্ষিত হয়।'
            : 'All configuration and preference changes automatically sync to Google Drive.'}
        </p>
      </div>

      {/* User Profile Card */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
          {t.userProfile}
        </h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-emerald-700 text-white text-lg font-semibold flex items-center justify-center shrink-0">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {user.displayName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onSwitchAccount}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
            >
              <Users className="w-3.5 h-3.5" />
              <span>{t.switchAccount}</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 border border-red-200 dark:border-red-900/70 hover:bg-red-100 dark:hover:bg-red-900/50 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.signOut}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Preferences: Language, Theme, Reminder, PWA */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-5">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          {t.preferences}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Language */}
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              <Globe className="w-3.5 h-3.5" />
              <span>{t.language}</span>
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['en', 'bn'] as LanguageCode[]).map((langCode) => (
                <button
                  key={langCode}
                  type="button"
                  onClick={() => onSavePreferences({ ...preferences, language: langCode })}
                  className={`py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    preferences.language === langCode
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {langCode === 'en' ? 'English' : 'বাংলা'}
                </button>
              ))}
            </div>
          </div>

          {/* Theme */}
          <div>
            <p className="text-xs font-medium text-slate-600 dark:text-slate-300 mb-2 flex items-center gap-1.5">
              {preferences.theme === 'dark' ? (
                <Moon className="w-3.5 h-3.5" />
              ) : (
                <Sun className="w-3.5 h-3.5" />
              )}
              <span>{t.appearance}</span>
            </p>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
              {(['light', 'dark'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onSavePreferences({ ...preferences, theme: mode })}
                  className={`py-2 rounded-md text-xs font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    preferences.theme === mode
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {mode === 'light' ? (
                    <>
                      <Sun className="w-3.5 h-3.5" />
                      <span>{t.lightMode}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      <span>{t.darkMode}</span>
                    </>
                  )}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Install PWA section */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>{language === 'bn' ? 'অ্যাপ ইনস্টলেশন (PWA)' : 'App Installation (PWA)'}</span>
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {language === 'bn'
                ? 'Android, iOS, Windows বা ডেস্কটপে অ্যাপ হিসেবে ইনস্টল করুন।'
                : 'Install to your home screen or desktop. Cloud data restores automatically when signing in.'}
            </p>
          </div>
          <PWAInstallButton language={language} compact />
        </div>
      </section>

      {/* Daily Savings Alarm & Reminder Section */}
      <ReminderSettingsSection
        preferences={preferences}
        currency={activeChallenge.currency}
        language={language}
        totalSaved={totalSaved}
        remainingTarget={remainingTarget}
        isChallengeCompleted={isChallengeCompleted}
        pushStatus={pushStatus}
        isBusy={isBusy}
        onUpdatePreferences={onSavePreferences}
        onEnableNotificationsAndPush={onEnableNotificationsAndPush}
        onTestAlarm={onTestAlarm}
      />

      {/* Challenge Configuration Form */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
          {t.challengeSettings}
        </h2>

        <form onSubmit={handleSubmitChallenge} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.challengeName}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.startDate}
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.currency}
              </label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 cursor-pointer"
              >
                {(Object.keys(CURRENCY_META) as CurrencyCode[]).map((code) => (
                  <option key={code} value={code}>
                    {CURRENCY_META[code].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.startAmount}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={startAmount}
                onChange={(e) => setStartAmount(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.dailyIncrement}
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={dailyIncrement}
                onChange={(e) => setDailyIncrement(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.durationDays}
              </label>
              <input
                type="number"
                step="1"
                min="1"
                max="3650"
                value={durationDays}
                onChange={(e) => setDurationDays(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/70 flex flex-col justify-center">
              <p className="text-[11px] font-medium text-emerald-800 dark:text-emerald-300">
                {t.calculatedTarget}
              </p>
              <p className="mt-0.5 text-lg font-semibold tabular-nums text-emerald-900 dark:text-emerald-200">
                {formatMoney(previewTarget, currency, language)}
              </p>
            </div>
          </div>

          {formError && (
            <p className="text-xs text-red-600 dark:text-red-400" role="alert">
              {formError}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{t.saveChanges}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Challenge Lifecycle (Start New / Reset) */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
          {t.dangerZone}
        </h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onRequestStartNewChallenge}
            disabled={isBusy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-colors cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t.startNewChallenge}</span>
          </button>
          <button
            type="button"
            onClick={onRequestResetChallenge}
            disabled={isBusy}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-slate-800 border border-red-300 dark:border-red-900/80 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>{t.resetChallenge}</span>
          </button>
        </div>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {language === 'bn'
            ? 'নতুন চ্যালেঞ্জ শুরু করলে বর্তমান চ্যালেঞ্জের সকল ইতিহাস নিচে সংরক্ষিত থাকবে।'
            : 'Starting a new challenge archives the current challenge and preserves its complete transaction history.'}
        </p>

        {archivedChallenges.length > 0 && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
              <Archive className="w-3.5 h-3.5" />
              <span>{t.archivedChallenges}</span>
            </p>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {archivedChallenges.map((arch) => (
                <div
                  key={`${arch.challenge.id}-${arch.archivedAt}`}
                  className="py-2.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      {arch.challenge.name}
                    </p>
                    <p className="text-slate-500 dark:text-slate-400">
                      {formatDisplayDate(arch.challenge.startDate, language)} ·{' '}
                      {toLocalDigits(arch.transactions.length, language)} tx
                    </p>
                  </div>
                  <span className="font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                    {formatMoney(arch.totalSaved, arch.challenge.currency, language)} /{' '}
                    {formatMoney(arch.totalTarget, arch.challenge.currency, language)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Collapsible 10-Step Google Cloud & Deployment Instructions */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <button
          type="button"
          onClick={() => setShowGuide((v) => !v)}
          className="w-full px-5 sm:px-6 py-4 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
        >
          <span className="text-sm font-semibold text-slate-900 dark:text-slate-50">
            {t.deploymentGuide}
          </span>
          {showGuide ? (
            <ChevronUp className="w-4 h-4 text-slate-500" />
          ) : (
            <ChevronDown className="w-4 h-4 text-slate-500" />
          )}
        </button>

        {showGuide && (
          <div className="px-5 sm:px-6 pb-6 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs leading-relaxed text-slate-600 dark:text-slate-300 space-y-3">
            <ol className="list-decimal list-inside space-y-2.5">
              <li>
                <strong>Create a Google Cloud Project:</strong> Open Google Cloud Console and create a new project (e.g., <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">daily-savings-365</code>).
              </li>
              <li>
                <strong>Enable Google Drive API:</strong> Go to <em>APIs &amp; Services → Library</em>, search for <strong>Google Drive API</strong>, and click <strong>Enable</strong>.
              </li>
              <li>
                <strong>Configure Consent Screen:</strong> Go to <em>Google Auth Platform / OAuth consent screen</em>, add app name, support email, and the minimal scope <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">https://www.googleapis.com/auth/drive.appdata</code>.
              </li>
              <li>
                <strong>Create OAuth Web Client ID:</strong> Under <em>Credentials → Create Credentials → OAuth client ID</em>, choose <strong>Web application</strong>. Replace placeholder <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">YOUR_GOOGLE_OAUTH_CLIENT_ID</code>.
              </li>
              <li>
                <strong>Authorized JavaScript Origins:</strong> Add your deployment domain placeholder <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">https://YOUR_DEPLOYMENT_DOMAIN</code> (and <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">http://localhost:3000</code> for local testing).
              </li>
              <li>
                <strong>Connect Google Authentication:</strong> Link your Web OAuth Client ID and Firebase Auth config inside <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">firebase-applet-config.json</code>. Never commit client secrets in frontend code.
              </li>
              <li>
                <strong>Verify Drive appDataFolder Storage:</strong> Sign in with Google, approve Drive app data permission, and confirm <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">daily_savings_data.json</code> appears in the Cloud &amp; Backup tab.
              </li>
              <li>
                <strong>Deploy as HTTPS PWA:</strong> Build using <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">npm run build</code> and host the <code className="font-mono bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">dist/</code> directory over HTTPS (Cloud Run, Firebase Hosting, Netlify, or Vercel).
              </li>
              <li>
                <strong>Test Cloud Sync:</strong> Add a deposit, verify the status reads <strong>Synced</strong>, then open the app on another device or incognito window and sign in with the same Google Account to confirm automatic loading.
              </li>
              <li>
                <strong>Test Reinstall Recovery:</strong> Uninstall the PWA or clear all browser site data, reinstall from your HTTPS domain, and sign in with the same Google Account—all transactions, settings, and versioned backups restore from Google Drive.
              </li>
            </ol>
          </div>
        )}
      </section>
    </div>
  );
};
