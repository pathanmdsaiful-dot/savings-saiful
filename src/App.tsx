/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CloudOff,
  RefreshCw,
  Sun,
  Moon,
  Globe,
  AlertCircle,
} from 'lucide-react';
import type {
  AppData,
  AuthUserProfile,
  BackupFileItem,
  ChallengeConfig,
  CloudFileInfo,
  DayScheduleItem,
  LanguageCode,
  NavSection,
  PushStatusInfo,
  SyncStatus,
  ThemeMode,
  ToastMessage,
  Transaction,
  UserPreferences,
} from './types/savings';
import {
  calculateTotalTarget,
  computeDashboardSummary,
  createChallengeId,
  createDefaultChallenge,
  createInitialAppData,
  createTransactionId,
  generateCSVReport,
  getDeviceLabel,
  getTodayISO,
  sanitizeAppData,
  triggerFileDownload,
  validateAndNormalizeAppData,
} from './lib/savingsEngine';
import { formatMoney, getTranslations } from './lib/i18n';
import {
  buildNotificationOptions,
  buildSmartReminderMessage,
  getLocalDateAndTimeInZone,
  playAlarmSound,
  requestBrowserNotificationPermission,
  shouldReminderFireNow,
  triggerDeviceVibration,
} from './lib/reminderEngine';
import {
  getCurrentPushStatus,
  notifyServerSkipToday,
  requestServerSnooze,
  subscribeAndSyncWebPush,
  triggerServerTestPush,
} from './services/pushClient';
import {
  clearCachedToken,
  googleSignIn,
  googleSignOut,
  initAuth,
  refreshGoogleAccessToken,
} from './services/auth';
import {
  createDriveBackup,
  createPrimaryDataFile,
  deleteDriveBackup,
  downloadFileJson,
  DriveAuthError,
  DriveConflictError,
  DriveNetworkError,
  listDriveBackups,
  loadCloudData,
  PRIMARY_DATA_FILENAME,
  savePrimaryDataFile,
} from './services/driveStorage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import { BrandLogo } from './components/BrandLogo';
import { GoogleSignInScreen } from './components/GoogleSignInScreen';
import { SidebarNav } from './components/SidebarNav';
import { DashboardView } from './components/DashboardView';
import { CalendarView } from './components/CalendarView';
import { HistoryView } from './components/HistoryView';
import { ReportsView } from './components/ReportsView';
import { CloudBackupView } from './components/CloudBackupView';
import { SettingsView } from './components/SettingsView';
import { DepositModal } from './components/DepositModal';
import { QuickSaveModal } from './components/QuickSaveModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer } from './components/ToastContainer';
import { SyncStatusBadge } from './components/SyncStatusBadge';
import { PWAInstallButton } from './components/PWAInstallButton';

interface ConfirmState {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  variant: 'danger' | 'primary' | 'warning';
  action: () => Promise<void> | void;
}

export default function App() {
  const isOnline = useOnlineStatus();

  // Auth state (gated strictly — zero fake/demo data before sign-in)
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUserProfile | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  // Pre-auth UI preferences (light/dark & language toggle only; never savings data)
  const [guestLanguage, setGuestLanguage] = useState<LanguageCode>('en');
  const [guestTheme, setGuestTheme] = useState<ThemeMode>('light');

  // Navigation
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');

  // Cloud savings state (Google Drive appDataFolder is the sole source of truth)
  const [appData, setAppData] = useState<AppData | null>(null);
  const [cloudFile, setCloudFile] = useState<CloudFileInfo | null>(null);
  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced');
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Conflict state
  const [conflictInfo, setConflictInfo] = useState<{
    remoteMeta: CloudFileInfo;
    remoteData: AppData;
  } | null>(null);

  // Backups
  const [backups, setBackups] = useState<BackupFileItem[]>([]);
  const [isLoadingBackups, setIsLoadingBackups] = useState(false);

  // Modals & Toasts
  const [depositModalState, setDepositModalState] = useState<{
    open: boolean;
    dayItem: DayScheduleItem | null;
    editingTransaction: Transaction | null;
  }>({ open: false, dayItem: null, editingTransaction: null });
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null);
  const [quickSaveState, setQuickSaveState] = useState<{ open: boolean; fromAlarm: boolean }>({
    open: false,
    fromAlarm: false,
  });
  const [pushStatus, setPushStatus] = useState<PushStatusInfo>({
    supported: false,
    permission: 'default',
    subscribed: false,
    vapidConfigured: false,
    serverReachable: false,
  });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const isSavingRef = useRef(false);
  const pendingLaunchActionRef = useRef<string | null>(null);
  const lastSentReminderKeyRef = useRef<string | null>(null);

  // Effective language and theme
  const language: LanguageCode = appData?.preferences.language ?? guestLanguage;
  const theme: ThemeMode = appData?.preferences.theme ?? guestTheme;
  const t = getTranslations(language);

  // Apply Tailwind v4 `.dark` class and `data-lang` to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-lang', language);
    root.setAttribute('lang', language);
  }, [theme, language]);

  // Toast helper
  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 4800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  // Track offline state cleanly
  useEffect(() => {
    if (!isOnline) {
      setSyncStatus('offline');
    } else if (syncStatus === 'offline') {
      setSyncStatus(hasUnsavedChanges ? 'unsaved' : 'synced');
    }
  }, [isOnline, syncStatus, hasUnsavedChanges]);

  // Dashboard computed summary (respects explicitly skipped days so they are never marked missed)
  const summary = useMemo(() => {
    if (!appData) return null;
    return computeDashboardSummary(
      appData.activeChallenge,
      appData.transactions,
      getTodayISO(),
      appData.preferences.skippedReminderDates
    );
  }, [appData]);

  const isChallengeCompleted = Boolean(
    summary && summary.totalTarget > 0 && summary.totalSaved >= summary.totalTarget
  );

  // Load backups list from Google Drive appDataFolder
  const fetchBackupsList = useCallback(
    async (token: string) => {
      if (!navigator.onLine) return;
      setIsLoadingBackups(true);
      try {
        const list = await listDriveBackups(token);
        setBackups(list);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearCachedToken();
          setAccessToken(null);
          setSyncStatus('auth_expired');
        }
      } finally {
        setIsLoadingBackups(false);
      }
    },
    []
  );

  // Initial hydrate from Google Drive after sign-in (NEVER overwrites existing cloud data)
  const hydrateFromDrive = useCallback(
    async (token: string, silentRefresh = false) => {
      if (!navigator.onLine) {
        setSyncStatus('offline');
        if (!silentRefresh) {
          setLoadError('Internet connection unavailable. Cloud data cannot be loaded right now.');
        }
        return;
      }

      if (!silentRefresh) {
        setIsInitialLoading(true);
        setLoadError(null);
      }
      setSyncStatus('syncing');

      try {
        const result = await loadCloudData(token);
        if (result.isNewFile) {
          // Safe creation for brand new user only after Drive confirmed file does not exist
          const initial = createInitialAppData();
          const created = await createPrimaryDataFile(token, initial);
          setCloudFile(created.fileMeta);
          setAppData(created.data);
          setLastSyncedAt(created.fileMeta.modifiedTime || created.data.updatedAt);
          setHasUnsavedChanges(false);
          setConflictInfo(null);
          setSyncStatus('synced');
          if (!silentRefresh) {
            pushToast(
              'success',
              language === 'bn' ? 'গুগল ড্রাইভ ফাইল তৈরি হয়েছে' : 'Cloud file initialized',
              PRIMARY_DATA_FILENAME
            );
          }
        } else if (result.data && result.fileMeta) {
          setCloudFile(result.fileMeta);
          setAppData(result.data);
          setLastSyncedAt(result.fileMeta.modifiedTime || result.data.updatedAt);
          setHasUnsavedChanges(false);
          setConflictInfo(null);
          setSyncStatus('synced');
        }
        await fetchBackupsList(token);
      } catch (err) {
        if (err instanceof DriveAuthError) {
          clearCachedToken();
          setAccessToken(null);
          setSyncStatus('auth_expired');
          if (!silentRefresh) setNeedsAuth(true);
          setAuthError(err.message);
        } else if (err instanceof DriveConflictError) {
          setCloudFile(err.remoteFileMeta);
          setAppData(err.remoteData);
          setLastSyncedAt(err.remoteFileMeta.modifiedTime || err.remoteData.updatedAt);
          setSyncStatus('synced');
        } else if (err instanceof DriveNetworkError) {
          setSyncStatus('offline');
          if (!silentRefresh) setLoadError(err.message);
        } else {
          setSyncStatus('error');
          if (!silentRefresh) {
            setLoadError(
              err instanceof Error ? err.message : 'Failed to load savings data from Google Drive.'
            );
          }
        }
      } finally {
        if (!silentRefresh) setIsInitialLoading(false);
      }
    },
    [fetchBackupsList, language, pushToast]
  );

  // Initialize Firebase Auth listener
  useEffect(() => {
    const unsubscribe = initAuth(
      (profile, token) => {
        setUser(profile);
        setAccessToken(token);
        setNeedsAuth(false);
        setIsCheckingAuth(false);
      },
      () => {
        setUser(null);
        setAccessToken(null);
        setNeedsAuth(true);
        setIsCheckingAuth(false);
      }
    );
    return unsubscribe;
  }, []);

  // Refresh cloud data when user returns to app / becomes online
  useEffect(() => {
    const handleVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        accessToken &&
        !needsAuth &&
        !hasUnsavedChanges &&
        !isSavingRef.current &&
        navigator.onLine &&
        !conflictInfo
      ) {
        hydrateFromDrive(accessToken, true);
      }
    };

    const handleOnlineRefresh = () => {
      if (accessToken && !needsAuth && !hasUnsavedChanges && !isSavingRef.current && !conflictInfo) {
        hydrateFromDrive(accessToken, true);
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('online', handleOnlineRefresh);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('online', handleOnlineRefresh);
    };
  }, [accessToken, needsAuth, hasUnsavedChanges, conflictInfo, hydrateFromDrive]);

  // Check Web Push capability & permission status on mount and after sign-in
  const refreshPushStatus = useCallback(async () => {
    const info = await getCurrentPushStatus();
    setPushStatus(info);
  }, []);

  useEffect(() => {
    void refreshPushStatus();
  }, [refreshPushStatus, user]);

  // Capture notification launch URL actions (?action=quick-save or ?reminderAction=...)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const launchAction = params.get('action') || params.get('reminderAction');
    if (launchAction) {
      pendingLaunchActionRef.current = launchAction;
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, '', cleanUrl);
    }
  }, []);

  // Pure frontend scheduled reminder engine (no backend server required).
  // Fires alarm sound, vibration, Service Worker notification, and Quick Save modal while app/PWA is open or minimized.
  useEffect(() => {
    if (!appData || !summary || !appData.preferences.reminderEnabled) return;

    const checkSchedule = async () => {
      const { dateStr, hhmm, weekday } = getLocalDateAndTimeInZone(
        new Date(),
        appData.preferences.reminderTimezone
      );

      const check = shouldReminderFireNow({
        preferences: appData.preferences,
        currentDateStr: dateStr,
        currentWeekday: weekday,
        currentHHMM: hhmm,
        depositedTodayAmount: summary.todaySaved,
        isChallengeCompleted,
        lastSentKey: lastSentReminderKeyRef.current,
      });

      if (!check.shouldFire) return;
      lastSentReminderKeyRef.current = check.dedupKey;

      const smart = buildSmartReminderMessage({
        language: appData.preferences.language,
        currency: appData.activeChallenge.currency,
        totalSaved: summary.totalSaved,
        remainingTarget: summary.remainingTarget,
      });

      playAlarmSound(appData.preferences.reminderSound);
      triggerDeviceVibration(appData.preferences.reminderVibration);

      let shownViaSw = false;
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        try {
          const reg = await navigator.serviceWorker?.ready;
          if (reg) {
            await reg.showNotification(
              smart.title,
              buildNotificationOptions({
                body: smart.body,
                tag: `daily-savings-reminder-${check.dedupKey}`,
                vibration: appData.preferences.reminderVibration,
                language: appData.preferences.language,
              })
            );
            shownViaSw = true;
          }
        } catch {
          // Restricted browser context; fall back to in-app Quick Save modal and toast
        }
      }

      if (!shownViaSw || document.visibilityState === 'visible') {
        pushToast('info', smart.title, smart.body);
        setQuickSaveState({ open: true, fromAlarm: true });
      }
    };

    void checkSchedule();
    const timer = window.setInterval(() => {
      void checkSchedule();
    }, 20_000);

    return () => {
      window.clearInterval(timer);
    };
  }, [appData, summary, isChallengeCompleted, pushToast]);

  // Core Drive persist function — NEVER reports success until Drive confirms write!
  const persistToDrive = useCallback(
    async (
      nextData: AppData,
      options?: {
        forceOverwrite?: boolean;
        successTitle?: string;
        successDescription?: string;
      }
    ): Promise<boolean> => {
      if (!accessToken) {
        setSyncStatus('auth_expired');
        setAppData(nextData);
        setHasUnsavedChanges(true);
        pushToast(
          'warning',
          t.syncAuthExpired,
          language === 'bn'
            ? 'পরিবর্তন সংরক্ষণ করতে পুনরায় গুগল অ্যাকাউন্ট সংযোগ করুন।'
            : 'Please reconnect your Google account to save changes to Drive.'
        );
        return false;
      }

      if (!navigator.onLine) {
        setSyncStatus('offline');
        setAppData(nextData);
        setHasUnsavedChanges(true);
        pushToast('warning', t.syncOffline, t.offlineBanner);
        return false;
      }

      if (isSavingRef.current) return false;
      isSavingRef.current = true;
      setIsBusy(true);
      setSyncStatus('syncing');

      try {
        const expectedRevision = appData?.revision ?? nextData.revision;
        const payloadToSave: AppData = {
          ...nextData,
          backupMetadata: {
            ...nextData.backupMetadata,
            lastModifiedByDevice: getDeviceLabel(),
          },
        };

        const saved = cloudFile
          ? await savePrimaryDataFile(
              accessToken,
              cloudFile.id,
              payloadToSave,
              expectedRevision,
              Boolean(options?.forceOverwrite)
            )
          : await createPrimaryDataFile(accessToken, payloadToSave);

        setCloudFile(saved.fileMeta);
        setAppData(saved.data);
        setLastSyncedAt(saved.fileMeta.modifiedTime || saved.data.updatedAt);
        setHasUnsavedChanges(false);
        setConflictInfo(null);
        setSyncStatus('synced');

        if (options?.successTitle) {
          pushToast('success', options.successTitle, options.successDescription);
        }
        return true;
      } catch (err) {
        // Keep local copy safely in memory so user doesn't lose work during retry/reauth
        setAppData(nextData);
        setHasUnsavedChanges(true);

        if (err instanceof DriveConflictError) {
          setConflictInfo({ remoteMeta: err.remoteFileMeta, remoteData: err.remoteData });
          setSyncStatus('conflict');
          pushToast(
            'warning',
            t.syncConflict,
            language === 'bn'
              ? 'ক্লাউড ও ব্যাকআপ পেজ থেকে কোন সংস্করণটি রাখবেন তা নির্বাচন করুন।'
              : 'Newer data exists in Google Drive. Resolve the conflict in Cloud & Backup.'
          );
          setActiveNav('cloud');
        } else if (err instanceof DriveAuthError) {
          clearCachedToken();
          setAccessToken(null);
          setSyncStatus('auth_expired');
          pushToast('error', t.syncAuthExpired, err.message);
        } else if (err instanceof DriveNetworkError) {
          setSyncStatus('offline');
          pushToast('warning', t.syncOffline, err.message);
        } else {
          setSyncStatus('error');
          pushToast(
            'error',
            t.syncError,
            err instanceof Error ? err.message : 'Unable to confirm save in Google Drive.'
          );
        }
        return false;
      } finally {
        isSavingRef.current = false;
        setIsBusy(false);
      }
    },
    [accessToken, appData, cloudFile, language, pushToast, t]
  );

  // Google Sign-In handler
  const handleSignIn = async (forceAccountSelect = false) => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      const result = await googleSignIn(forceAccountSelect);
      setUser(result.user);
      setAccessToken(result.accessToken);
      setNeedsAuth(false);
      await hydrateFromDrive(result.accessToken, false);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google sign-in was cancelled or blocked. Please allow pop-ups and try again.';
      setAuthError(msg);
    } finally {
      setIsSigningIn(false);
    }
  };

  // Reconnect expired token without dropping current in-memory changes
  const handleReconnect = async () => {
    try {
      const result = await refreshGoogleAccessToken();
      setUser(result.user);
      setAccessToken(result.accessToken);
      if (hasUnsavedChanges && appData) {
        await persistToDrive(appData, {
          successTitle: t.syncSynced,
          successDescription:
            language === 'bn'
              ? 'পেন্ডিং পরিবর্তনগুলো গুগল ড্রাইভে সংরক্ষিত হয়েছে।'
              : 'Pending changes saved to Google Drive.',
        });
      } else {
        await hydrateFromDrive(result.accessToken, false);
      }
    } catch (err) {
      pushToast(
        'error',
        t.syncAuthExpired,
        err instanceof Error ? err.message : 'Re-authentication failed.'
      );
    }
  };

  const handleLogout = async () => {
    await googleSignOut();
    setUser(null);
    setAccessToken(null);
    setAppData(null);
    setCloudFile(null);
    setBackups([]);
    setConflictInfo(null);
    setHasUnsavedChanges(false);
    setLoadError(null);
    setNeedsAuth(true);
    setActiveNav('dashboard');
  };

  const handleSwitchAccount = async () => {
    if (hasUnsavedChanges) {
      setConfirmState({
        open: true,
        title: language === 'bn' ? 'সংরক্ষণ না হওয়া পরিবর্তন রয়েছে' : 'Unsaved Changes Detected',
        description:
          language === 'bn'
            ? 'অ্যাকাউন্ট পরিবর্তন করলে বর্তমান সংরক্ষণ না হওয়া পরিবর্তন হারিয়ে যাবে।'
            : 'Switching accounts before syncing will discard unsaved in-memory edits. Continue?',
        confirmLabel: t.switchAccount,
        variant: 'warning',
        action: async () => {
          setConfirmState(null);
          await handleLogout();
          await handleSignIn(true);
        },
      });
      return;
    }
    await handleLogout();
    await handleSignIn(true);
  };

  // Manual Sync Now
  const handleSyncNow = async () => {
    if (!accessToken) {
      await handleReconnect();
      return;
    }
    if (hasUnsavedChanges && appData) {
      await persistToDrive(appData, {
        successTitle: t.syncSynced,
        successDescription:
          language === 'bn'
            ? 'গুগল ড্রাইভে সফলভাবে সংরক্ষিত হয়েছে।'
            : 'All changes confirmed in Google Drive.',
      });
    } else {
      await hydrateFromDrive(accessToken, false);
    }
  };

  // Add Deposit (prevents duplicates with requestKey)
  const handleAddDeposit = async ({
    dayItem,
    amount,
    notes,
    requestKey,
  }: {
    dayItem: DayScheduleItem;
    amount: number;
    notes: string;
    requestKey: string;
  }) => {
    if (!appData) return;
    if (appData.transactions.some((tx) => tx.requestKey && tx.requestKey === requestKey)) {
      return;
    }

    const now = new Date().toISOString();
    const newTx: Transaction = {
      id: createTransactionId(),
      challengeId: appData.activeChallenge.id,
      date: dayItem.date,
      dayNumber: dayItem.dayNumber,
      expectedAmount: dayItem.expectedAmount,
      amount,
      notes,
      createdAt: now,
      updatedAt: now,
      requestKey,
    };

    const nextData: AppData = {
      ...appData,
      transactions: [...appData.transactions, newTx],
    };

    await persistToDrive(nextData, {
      successTitle:
        language === 'bn' ? 'জমা গুগল ড্রাইভে সংরক্ষিত হয়েছে' : 'Deposit saved to Google Drive',
      successDescription: `${formatMoney(amount, appData.activeChallenge.currency, language)} · ${dayItem.date}`,
    });
  };

  // Update existing transaction
  const handleUpdateTransaction = async (
    tx: Transaction,
    amount: number,
    notes: string
  ) => {
    if (!appData) return;
    const nextData: AppData = {
      ...appData,
      transactions: appData.transactions.map((item) =>
        item.id === tx.id
          ? { ...item, amount, notes, updatedAt: new Date().toISOString() }
          : item
      ),
    };

    await persistToDrive(nextData, {
      successTitle: language === 'bn' ? 'লেনদেন আপডেট হয়েছে' : 'Transaction updated',
      successDescription: `${tx.id} · ${formatMoney(amount, appData.activeChallenge.currency, language)}`,
    });
  };

  // Request delete transaction with explicit confirmation
  const handleRequestDeleteTransaction = (tx: Transaction) => {
    if (!appData) return;
    setConfirmState({
      open: true,
      title: language === 'bn' ? 'লেনদেন মুছে ফেলবেন?' : 'Delete Transaction?',
      description:
        language === 'bn'
          ? `${tx.id} (${formatMoney(tx.amount, appData.activeChallenge.currency, language)}, ${tx.date}) স্থায়ীভাবে মুছে ফেলতে চান?`
          : `Permanently delete ${tx.id} (${formatMoney(tx.amount, appData.activeChallenge.currency, language)} on ${tx.date}) and sync to Google Drive?`,
      confirmLabel: t.delete,
      variant: 'danger',
      action: async () => {
        setConfirmState(null);
        const nextData: AppData = {
          ...appData,
          transactions: appData.transactions.filter((item) => item.id !== tx.id),
        };
        setDepositModalState({ open: false, dayItem: null, editingTransaction: null });
        await persistToDrive(nextData, {
          successTitle: language === 'bn' ? 'লেনদেন মুছে ফেলা হয়েছে' : 'Transaction deleted',
          successDescription: tx.id,
        });
      },
    });
  };

  // Quick Save Today's Amount
  const handleSaveToday = () => {
    if (!appData || !summary) return;
    const todayItem = summary.schedule.find((s) => s.date === summary.todayDate);
    if (!todayItem) {
      // Challenge hasn't started yet or already ended — open first remaining day modal
      const targetDay =
        summary.schedule.find((s) => s.remainingAmount > 0) ?? summary.schedule[0];
      if (targetDay) {
        setDepositModalState({ open: true, dayItem: targetDay, editingTransaction: null });
      }
      return;
    }

    setDepositModalState({ open: true, dayItem: todayItem, editingTransaction: null });
  };

  // Pay All Outstanding Missed Deposits (with explicit confirmation listing count & total)
  const handlePayOutstanding = () => {
    if (!appData || !summary || summary.missedDaysList.length === 0) return;
    const totalDue = summary.outstandingAmount;
    const count = summary.missedDaysList.length;

    setConfirmState({
      open: true,
      title: language === 'bn' ? 'সকল বকেয়া পরিশোধ করবেন?' : 'Pay All Outstanding Deposits?',
      description:
        language === 'bn'
          ? `${count}টি মিস করা দিনের মোট ${formatMoney(totalDue, appData.activeChallenge.currency, language)} বকেয়া জমা হিসেবে রেকর্ড করে গুগল ড্রাইভে সিঙ্ক করা হবে।`
          : `Record catch-up deposits for ${count} missed day(s) totaling ${formatMoney(totalDue, appData.activeChallenge.currency, language)} and sync to Google Drive?`,
      confirmLabel: t.confirm,
      variant: 'primary',
      action: async () => {
        setConfirmState(null);
        const now = new Date().toISOString();
        const catchupTxs: Transaction[] = summary.missedDaysList
          .filter((d) => d.remainingAmount > 0)
          .map((d) => ({
            id: createTransactionId(),
            challengeId: appData.activeChallenge.id,
            date: d.date,
            dayNumber: d.dayNumber,
            expectedAmount: d.expectedAmount,
            amount: d.remainingAmount,
            notes: language === 'bn' ? 'বকেয়া পরিশোধ' : 'Outstanding catch-up deposit',
            createdAt: now,
            updatedAt: now,
          }));

        const nextData: AppData = {
          ...appData,
          transactions: [...appData.transactions, ...catchupTxs],
        };
        await persistToDrive(nextData, {
          successTitle:
            language === 'bn' ? 'সকল বকেয়া পরিশোধ হয়েছে' : 'Outstanding deposits recorded',
          successDescription: `${catchupTxs.length} day(s) · ${formatMoney(totalDue, appData.activeChallenge.currency, language)}`,
        });
      },
    });
  };

  // Flexible Quick Save deposit (saves any amount the user can afford today)
  const handleSaveFlexibleQuickDeposit = useCallback(
    async (amount: number, notes: string) => {
      if (!appData || !summary) return;
      const targetDay =
        summary.schedule.find((s) => s.date === summary.todayDate) ??
        summary.schedule.find((s) => s.remainingAmount > 0) ??
        summary.schedule[0];
      if (!targetDay) return;

      const requestKey = `qs-${targetDay.date}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await handleAddDeposit({
        dayItem: targetDay,
        amount,
        notes: notes || (language === 'bn' ? 'দ্রুত সঞ্চয় জমা' : 'Quick Save deposit'),
        requestKey,
      });
    },
    [appData, summary, language, handleAddDeposit]
  );

  // Snooze reminder for 10, 30, or 60 minutes (uses backend Web Push when subscribed)
  const handleSnoozeReminder = useCallback(
    async (minutes: 10 | 30 | 60) => {
      if (!appData || !summary) return;
      const sentToServer = await requestServerSnooze(accessToken, minutes, {
        language: appData.preferences.language,
        currency: appData.activeChallenge.currency,
        totalSaved: summary.totalSaved,
        remainingTarget: summary.remainingTarget,
        sound: appData.preferences.reminderSound,
        vibration: appData.preferences.reminderVibration,
      });

      const label =
        minutes === 60
          ? language === 'bn'
            ? '১ ঘণ্টা'
            : '1 hour'
          : language === 'bn'
            ? `${minutes === 10 ? '১০' : '৩০'} মিনিট`
            : `${minutes} minutes`;

      pushToast(
        'info',
        language === 'bn' ? 'রিমাইন্ডার স্থগিত করা হয়েছে' : 'Reminder snoozed',
        sentToServer
          ? language === 'bn'
            ? `${label} পরে পুনরায় পুশ নোটিফিকেশন পাঠানো হবে।`
            : `Scheduled a push reminder in ${label}.`
          : language === 'bn'
            ? `${label} পরে মনে করিয়ে দেওয়া হবে (ব্যাকগ্রাউন্ড পুশ নিবন্ধিত নয়)।`
            : `Snooze noted for ${label}. Enable device Web Push for background delivery.`
      );
    },
    [accessToken, appData, summary, language, pushToast]
  );

  // Skip Today's reminder (stored in Google Drive, never marks day as missed or overdue)
  const handleSkipTodayReminder = useCallback(async () => {
    if (!appData || !summary) return;
    const today = summary.todayDate;
    const alreadySkipped = appData.preferences.skippedReminderDates.includes(today);
    if (!alreadySkipped) {
      const nextData: AppData = {
        ...appData,
        preferences: {
          ...appData.preferences,
          skippedReminderDates: [...appData.preferences.skippedReminderDates, today],
        },
      };
      await persistToDrive(nextData, {
        successTitle:
          language === 'bn' ? 'আজকের রিমাইন্ডার বাদ দেওয়া হয়েছে' : 'Skipped today',
        successDescription:
          language === 'bn'
            ? 'এই দিনটি মিস বা বকেয়া হিসেবে গণ্য হবে না।'
            : 'This day will not be marked as missed or overdue.',
      });
    }
    await notifyServerSkipToday(accessToken, today);
  }, [accessToken, appData, summary, language, persistToDrive]);

  // Enable notification permission & register Web Push subscription
  const handleEnableNotificationsAndPush = useCallback(async () => {
    const permission = await requestBrowserNotificationPermission();
    if (permission !== 'granted') {
      await refreshPushStatus();
      pushToast(
        'warning',
        language === 'bn' ? 'নোটিফিকেশন অনুমতি মেলেনি' : 'Notification permission required',
        permission === 'denied'
          ? language === 'bn'
            ? 'ব্রাউজার সেটিংস থেকে নোটিফিকেশন অনুমতি চালু করুন।'
            : 'Notifications are blocked in your browser settings. Please allow them to receive reminders.'
          : language === 'bn'
            ? 'অ্যালার্ম পেতে নোটিফিকেশন অনুমতি দিন।'
            : 'Grant permission to receive daily savings alarms.'
      );
      return;
    }

    if (accessToken && appData && summary) {
      try {
        await subscribeAndSyncWebPush(accessToken, {
          preferences: appData.preferences,
          language: appData.preferences.language,
          currency: appData.activeChallenge.currency,
          totalSaved: summary.totalSaved,
          remainingTarget: summary.remainingTarget,
          depositedTodayAmount: summary.todaySaved,
          isChallengeCompleted,
        });
        await refreshPushStatus();
        pushToast(
          'success',
          language === 'bn' ? 'নোটিফিকেশন সক্রিয় হয়েছে' : 'Notifications enabled',
          language === 'bn'
            ? 'অ্যাপ বা PWA খোলা/মিনিমাইজ থাকলে নির্ধারিত সময়ে অ্যালার্ম ও রিমাইন্ডার পাবেন।'
            : 'You will receive scheduled alarms and reminders while the app or PWA is open or minimized.'
        );
      } catch (err) {
        await refreshPushStatus();
        pushToast(
          'warning',
          language === 'bn' ? 'অনুমতি মিলেছে, কিন্তু পুশ নিবন্ধন ব্যর্থ' : 'Permission granted, push setup incomplete',
          err instanceof Error ? err.message : 'Unable to register device push subscription.'
        );
      }
    } else {
      await refreshPushStatus();
    }
  }, [accessToken, appData, summary, isChallengeCompleted, language, pushToast, refreshPushStatus]);

  // Test Alarm button: plays sound, vibrates, sends real push or SW notification, and opens Quick Save modal
  const handleTestAlarm = useCallback(async () => {
    if (!appData || !summary) return;

    playAlarmSound(appData.preferences.reminderSound);
    triggerDeviceVibration(appData.preferences.reminderVibration);

    const smart = buildSmartReminderMessage({
      language: appData.preferences.language,
      currency: appData.activeChallenge.currency,
      totalSaved: summary.totalSaved,
      remainingTarget: summary.remainingTarget,
    });

    let deliveredViaPush = false;
    if (accessToken && pushStatus.subscribed) {
      deliveredViaPush = await triggerServerTestPush(accessToken, {
        title: smart.title,
        body: smart.body,
        language: appData.preferences.language,
        vibration: appData.preferences.reminderVibration,
        sound: appData.preferences.reminderSound,
      });
    }

    if (!deliveredViaPush && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      try {
        const reg = await navigator.serviceWorker?.ready;
        if (reg) {
          await reg.showNotification(
            smart.title,
            buildNotificationOptions({
              body: smart.body,
              tag: `daily-savings-test-${Date.now()}`,
              vibration: appData.preferences.reminderVibration,
              language: appData.preferences.language,
            })
          );
        }
      } catch {
        // Fallback to in-app Quick Save dialog below
      }
    }

    setQuickSaveState({ open: true, fromAlarm: true });
    pushToast(
      'success',
      language === 'bn' ? 'টেস্ট অ্যালার্ম চালু হয়েছে' : 'Test alarm triggered',
      deliveredViaPush
        ? language === 'bn'
          ? 'Web Push সার্ভিস ওয়ার্কারের মাধ্যমে নোটিফিকেশন পাঠানো হয়েছে।'
          : 'Sent through your Web Push Service Worker subscription.'
        : language === 'bn'
          ? 'শব্দ, ভাইব্রেশন ও কুইক সেভ ডায়ালগ চালু হয়েছে।'
          : 'Sound, vibration, and Quick Save dialog triggered.'
    );
  }, [accessToken, appData, summary, pushStatus.subscribed, language, pushToast]);

  // Listen to Service Worker messages (push alarm fired / notification action clicked)
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

    const handleSWMessage = (event: MessageEvent) => {
      const data = event.data as {
        type?: string;
        action?: string;
        payload?: { sound?: string; vibration?: boolean };
      };
      if (!data?.type) return;

      if (data.type === 'ALARM_FIRED' && appData) {
        playAlarmSound(appData.preferences.reminderSound);
        triggerDeviceVibration(appData.preferences.reminderVibration);
      }

      if (data.type === 'REMINDER_ACTION') {
        const act = data.action || 'save-now';
        if (act === 'save-now') {
          setQuickSaveState({ open: true, fromAlarm: true });
        } else if (act === 'snooze-10') {
          void handleSnoozeReminder(10);
        } else if (act === 'snooze-30') {
          void handleSnoozeReminder(30);
        } else if (act === 'snooze-60') {
          void handleSnoozeReminder(60);
        } else if (act === 'skip-today') {
          void handleSkipTodayReminder();
        }
      }
    };

    navigator.serviceWorker.addEventListener('message', handleSWMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', handleSWMessage);
    };
  }, [appData, handleSnoozeReminder, handleSkipTodayReminder]);

  // Execute launch URL action once cloud data finishes loading
  useEffect(() => {
    if (!appData || !summary || !pendingLaunchActionRef.current) return;
    const act = pendingLaunchActionRef.current;
    pendingLaunchActionRef.current = null;
    if (act === 'quick-save' || act === 'save-now') {
      setQuickSaveState({ open: true, fromAlarm: true });
    } else if (act === 'snooze-10') {
      void handleSnoozeReminder(10);
    } else if (act === 'snooze-30') {
      void handleSnoozeReminder(30);
    } else if (act === 'snooze-60') {
      void handleSnoozeReminder(60);
    } else if (act === 'skip-today') {
      void handleSkipTodayReminder();
    }
  }, [appData, summary, handleSnoozeReminder, handleSkipTodayReminder]);

  // Update challenge configuration
  const handleSaveChallengeConfig = async (
    next: Omit<ChallengeConfig, 'id' | 'createdAt' | 'updatedAt'>
  ) => {
    if (!appData) return;
    const nextData: AppData = {
      ...appData,
      activeChallenge: {
        ...appData.activeChallenge,
        ...next,
        updatedAt: new Date().toISOString(),
      },
    };
    await persistToDrive(nextData, {
      successTitle:
        language === 'bn' ? 'চ্যালেঞ্জ সেটিংস সংরক্ষিত হয়েছে' : 'Challenge settings saved',
    });
  };

  // Update preferences
  const handleSavePreferences = async (prefs: UserPreferences) => {
    if (!appData) {
      setGuestLanguage(prefs.language);
      setGuestTheme(prefs.theme);
      return;
    }
    const nextData: AppData = {
      ...appData,
      preferences: prefs,
    };
    await persistToDrive(nextData, {
      successTitle: language === 'bn' ? 'পছন্দসমূহ সংরক্ষিত হয়েছে' : 'Preferences saved',
    });
  };

  // Start New Challenge (archives previous challenge history)
  const handleRequestStartNewChallenge = () => {
    if (!appData || !summary) return;
    setConfirmState({
      open: true,
      title: language === 'bn' ? 'নতুন চ্যালেঞ্জ শুরু করবেন?' : 'Start New Challenge?',
      description:
        language === 'bn'
          ? `বর্তমান "${appData.activeChallenge.name}" চ্যালেঞ্জের সকল লেনদেন ইতিহাসে আর্কাইভ করে নতুন ৩৬৫ দিনের চ্যালেঞ্জ শুরু করা হবে।`
          : `Archive "${appData.activeChallenge.name}" (${summary.recentTransactions.length > 0 ? appData.transactions.filter((x) => x.challengeId === appData.activeChallenge.id).length : 0} transactions saved) and start a fresh 365-day challenge?`,
      confirmLabel: t.startNewChallenge,
      variant: 'primary',
      action: async () => {
        setConfirmState(null);
        const now = new Date().toISOString();
        const activeTxs = appData.transactions.filter(
          (tx) => tx.challengeId === appData.activeChallenge.id
        );
        const archivedEntry = {
          challenge: appData.activeChallenge,
          transactions: activeTxs,
          archivedAt: now,
          totalSaved: summary.totalSaved,
          totalTarget: calculateTotalTarget(appData.activeChallenge),
        };
        const freshChallenge: ChallengeConfig = {
          ...createDefaultChallenge(),
          id: createChallengeId(),
          name: `365 Days Savings Challenge ${new Date().getFullYear()}`,
          currency: appData.activeChallenge.currency,
          createdAt: now,
          updatedAt: now,
        };
        const nextData: AppData = {
          ...appData,
          activeChallenge: freshChallenge,
          transactions: appData.transactions.filter(
            (tx) => tx.challengeId !== appData.activeChallenge.id
          ),
          archivedChallenges: [archivedEntry, ...appData.archivedChallenges],
        };
        await persistToDrive(nextData, {
          successTitle:
            language === 'bn' ? 'নতুন চ্যালেঞ্জ শুরু হয়েছে' : 'New challenge started',
          successDescription:
            language === 'bn'
              ? 'পূর্ববর্তী চ্যালেঞ্জের ইতিহাস সংরক্ষিত রয়েছে।'
              : 'Previous challenge history has been archived.',
        });
      },
    });
  };

  // Reset Active Challenge
  const handleRequestResetChallenge = () => {
    if (!appData) return;
    const count = appData.transactions.filter(
      (tx) => tx.challengeId === appData.activeChallenge.id
    ).length;

    setConfirmState({
      open: true,
      title: language === 'bn' ? 'চ্যালেঞ্জ রিসেট করবেন?' : 'Reset Active Challenge?',
      description:
        language === 'bn'
          ? `এতে বর্তমান চ্যালেঞ্জের সকল ${count}টি লেনদেন মুছে যাবে। আগে একটি ব্যাকআপ তৈরি করে নেওয়ার পরামর্শ দেওয়া হচ্ছে।`
          : `This will permanently delete all ${count} transaction(s) in "${appData.activeChallenge.name}" and reset progress to zero. Consider creating a backup first.`,
      confirmLabel: t.resetChallenge,
      variant: 'danger',
      action: async () => {
        setConfirmState(null);
        const nextData: AppData = {
          ...appData,
          transactions: appData.transactions.filter(
            (tx) => tx.challengeId !== appData.activeChallenge.id
          ),
        };
        await persistToDrive(nextData, {
          successTitle: language === 'bn' ? 'চ্যালেঞ্জ রিসেট হয়েছে' : 'Challenge reset',
        });
      },
    });
  };

  // Create Versioned Backup in Drive
  const handleCreateBackup = async () => {
    if (!appData || !accessToken) {
      await handleReconnect();
      return;
    }
    setIsBusy(true);
    try {
      const created = await createDriveBackup(accessToken, appData, 'Manual Snapshot');
      setBackups((prev) => [created, ...prev]);
      const nextData: AppData = {
        ...appData,
        backupMetadata: {
          ...appData.backupMetadata,
          lastBackupAt: created.createdTime,
          totalBackupsCreated: appData.backupMetadata.totalBackupsCreated + 1,
        },
      };
      await persistToDrive(nextData, {
        successTitle:
          language === 'bn' ? 'ব্যাকআপ তৈরি হয়েছে' : 'Backup created in Google Drive',
        successDescription: created.name,
      });
    } catch (err) {
      if (err instanceof DriveAuthError) {
        clearCachedToken();
        setAccessToken(null);
        setSyncStatus('auth_expired');
      }
      pushToast(
        'error',
        language === 'bn' ? 'ব্যাকআপ ব্যর্থ হয়েছে' : 'Backup failed',
        err instanceof Error ? err.message : 'Unable to create backup.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  // Restore Backup from Google Drive (with confirmation)
  const handleRequestRestoreBackup = (backup: BackupFileItem) => {
    setConfirmState({
      open: true,
      title: language === 'bn' ? 'ব্যাকআপ পুনরুদ্ধার করবেন?' : 'Restore Backup Snapshot?',
      description:
        language === 'bn'
          ? `"${backup.name}" ব্যাকআপ দিয়ে বর্তমান সকল ক্লাউড ডেটা প্রতিস্থাপন করতে চান?`
          : `Replace your current savings data with backup "${backup.name}" and overwrite the active Google Drive file?`,
      confirmLabel: t.restoreBackup,
      variant: 'warning',
      action: async () => {
        setConfirmState(null);
        if (!accessToken) {
          await handleReconnect();
          return;
        }
        setIsBusy(true);
        try {
          const restored = await downloadFileJson(accessToken, backup.id);
          await persistToDrive(restored, {
            forceOverwrite: true,
            successTitle:
              language === 'bn' ? 'ব্যাকআপ পুনরুদ্ধার সম্পন্ন' : 'Backup restored',
            successDescription: backup.name,
          });
        } catch (err) {
          pushToast(
            'error',
            language === 'bn' ? 'পুনরুদ্ধার ব্যর্থ হয়েছে' : 'Restore failed',
            err instanceof Error ? err.message : 'Unable to restore backup file.'
          );
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  // Delete Backup from Google Drive (with confirmation)
  const handleRequestDeleteBackup = (backup: BackupFileItem) => {
    setConfirmState({
      open: true,
      title: language === 'bn' ? 'ব্যাকআপ ফাইল মুছবেন?' : 'Delete Backup File?',
      description:
        language === 'bn'
          ? `গুগল ড্রাইভ থেকে "${backup.name}" স্থায়ীভাবে মুছে ফেলতে চান?`
          : `Permanently delete backup "${backup.name}" from your Google Drive app folder?`,
      confirmLabel: t.delete,
      variant: 'danger',
      action: async () => {
        setConfirmState(null);
        if (!accessToken) {
          await handleReconnect();
          return;
        }
        setIsBusy(true);
        try {
          await deleteDriveBackup(accessToken, backup.id);
          setBackups((prev) => prev.filter((item) => item.id !== backup.id));
          pushToast(
            'success',
            language === 'bn' ? 'ব্যাকআপ মুছে ফেলা হয়েছে' : 'Backup deleted',
            backup.name
          );
        } catch (err) {
          pushToast(
            'error',
            language === 'bn' ? 'মুছতে ব্যর্থ হয়েছে' : 'Delete failed',
            err instanceof Error ? err.message : 'Unable to delete backup.'
          );
        } finally {
          setIsBusy(false);
        }
      },
    });
  };

  // Export CSV / JSON
  const handleDownloadCSV = () => {
    if (!appData || !summary) return;
    const csv = generateCSVReport(appData.activeChallenge, summary.schedule);
    triggerFileDownload(
      csv,
      `daily_savings_report_${appData.activeChallenge.startDate}.csv`,
      'text/csv;charset=utf-8;'
    );
  };

  const handleDownloadJSON = () => {
    if (!appData) return;
    const safe = sanitizeAppData(appData);
    triggerFileDownload(
      JSON.stringify(safe, null, 2),
      `daily_savings_backup_${new Date().toISOString().slice(0, 10)}.json`,
      'application/json;charset=utf-8;'
    );
  };

  // Import JSON backup file (strict validation + confirmation)
  const handleImportBackupFile = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      const validated = validateAndNormalizeAppData(parsed);

      setConfirmState({
        open: true,
        title: language === 'bn' ? 'ব্যাকআপ ফাইল ইমপোর্ট করবেন?' : 'Import Backup Data?',
        description:
          language === 'bn'
            ? `"${validated.activeChallenge.name}" (${validated.transactions.length}টি লেনদেন) দিয়ে বর্তমান ডেটা প্রতিস্থাপন করে গুগল ড্রাইভে সংরক্ষণ করবেন?`
            : `Replace your current savings data with "${validated.activeChallenge.name}" (${validated.transactions.length} transactions) and save to Google Drive?`,
        confirmLabel: t.importBackup,
        variant: 'warning',
        action: async () => {
          setConfirmState(null);
          await persistToDrive(validated, {
            forceOverwrite: true,
            successTitle:
              language === 'bn' ? 'ব্যাকআপ ইমপোর্ট সম্পন্ন' : 'Backup imported & synced',
            successDescription: `${validated.transactions.length} transactions restored.`,
          });
        },
      });
    } catch (err) {
      pushToast(
        'error',
        language === 'bn' ? 'অবৈধ ব্যাকআপ ফাইল' : 'Invalid backup file',
        err instanceof Error ? err.message : 'Please select a valid daily_savings_data JSON file.'
      );
    }
  };

  // Conflict resolution handlers
  const handleResolveConflictUseCloud = () => {
    if (!conflictInfo) return;
    setCloudFile(conflictInfo.remoteMeta);
    setAppData(conflictInfo.remoteData);
    setLastSyncedAt(conflictInfo.remoteMeta.modifiedTime || conflictInfo.remoteData.updatedAt);
    setHasUnsavedChanges(false);
    setConflictInfo(null);
    setSyncStatus('synced');
    pushToast(
      'success',
      language === 'bn' ? 'ড্রাইভের নতুন ডেটা লোড হয়েছে' : 'Loaded latest data from Drive'
    );
  };

  const handleResolveConflictKeepLocal = async () => {
    if (!appData) return;
    await persistToDrive(appData, {
      forceOverwrite: true,
      successTitle:
        language === 'bn' ? 'এই ডিভাইসের সংস্করণ সংরক্ষিত হয়েছে' : 'Local version saved to Drive',
    });
  };

  // Loading state while checking auth
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-4">
        <BrandLogo size={48} />
        <RefreshCw className="w-5 h-5 animate-spin text-emerald-700 dark:text-emerald-400" />
      </div>
    );
  }

  // Signed-out gate (mandatory Google Sign-In)
  if (needsAuth || !user) {
    return (
      <>
        <GoogleSignInScreen
          onSignIn={() => handleSignIn(false)}
          isSigningIn={isSigningIn}
          errorMessage={authError}
          language={guestLanguage}
          onToggleLanguage={setGuestLanguage}
          theme={guestTheme}
          onToggleTheme={setGuestTheme}
        />
        <ToastContainer toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  // Authenticated initial Drive fetch state
  if (isInitialLoading || (!appData && !loadError)) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-4 p-6 text-center">
        <BrandLogo size={48} />
        <div className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          <RefreshCw className="w-4 h-4 animate-spin text-emerald-600" />
          <span>
            {language === 'bn'
              ? 'গুগল ড্রাইভ থেকে আপনার সঞ্চয় ডেটা লোড হচ্ছে...'
              : 'Loading your private savings data from Google Drive...'}
          </span>
        </div>
      </div>
    );
  }

  // Load Error fallback (never writes empty default data on failure!)
  if (loadError || !appData || !summary) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-6">
        <div className="max-w-md w-full p-7 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
            {language === 'bn' ? 'ক্লাউড ডেটা লোড করা যায়নি' : 'Could Not Load Cloud Data'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {loadError || 'Unable to connect to Google Drive.'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-500">
            {language === 'bn'
              ? 'নিরাপত্তার জন্য কোনো খালি ডেটা তৈরি করা হয়নি।'
              : 'For your safety, no existing Drive data was modified or overwritten.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => accessToken && hydrateFromDrive(accessToken, false)}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
            >
              {language === 'bn' ? 'আবার চেষ্টা করুন' : 'Retry'}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-lg text-sm font-medium bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              {t.signOut}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Sidebar (Desktop) & Bottom Nav (Mobile) */}
      <SidebarNav
        active={activeNav}
        onSelect={setActiveNav}
        user={user}
        language={language}
        missedCount={summary.missedDays}
        onSwitchAccount={handleSwitchAccount}
        onLogout={handleLogout}
      />

      {/* Main Content Shell */}
      <div className="lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-10">
        {/* Compact Top Header */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 bg-slate-50/90 dark:bg-slate-950/90 backdrop-blur border-b border-slate-200/80 dark:border-slate-800/80 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden">
              <BrandLogo size={28} />
            </div>
            <span className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate whitespace-nowrap">
              {activeNav === 'dashboard'
                ? t.navDashboard
                : activeNav === 'calendar'
                  ? t.navCalendar
                  : activeNav === 'history'
                    ? t.navHistory
                    : activeNav === 'reports'
                      ? t.navReports
                      : activeNav === 'cloud'
                        ? t.navCloud
                        : t.navSettings}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <SyncStatusBadge
              compact
              status={syncStatus}
              lastSyncedAt={lastSyncedAt}
              language={language}
              onSyncNow={handleSyncNow}
              onReconnect={handleReconnect}
            />
            <PWAInstallButton language={language} compact className="hidden md:inline-flex" />
            <button
              type="button"
              onClick={() =>
                handleSavePreferences({
                  ...appData.preferences,
                  language: language === 'en' ? 'bn' : 'en',
                })
              }
              className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle language"
            >
              <Globe className="w-3.5 h-3.5" />
              <span>{language === 'en' ? 'বাং' : 'EN'}</span>
            </button>
            <button
              type="button"
              onClick={() =>
                handleSavePreferences({
                  ...appData.preferences,
                  theme: theme === 'light' ? 'dark' : 'light',
                })
              }
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Toggle dark mode"
            >
              {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
          </div>
        </header>

        {/* Offline Connectivity Banner */}
        {!isOnline && (
          <div className="px-4 sm:px-6 lg:px-8 pt-4 no-print">
            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-xs font-medium text-amber-900 dark:text-amber-200">
              <CloudOff className="w-4 h-4 shrink-0" />
              <span>{t.offlineBanner}</span>
            </div>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeNav === 'dashboard' && (
            <DashboardView
              challenge={appData.activeChallenge}
              summary={summary}
              language={language}
              syncStatus={syncStatus}
              lastSyncedAt={lastSyncedAt}
              isBusy={isBusy}
              onSyncNow={handleSyncNow}
              onReconnect={handleReconnect}
              onSaveToday={handleSaveToday}
              onPayOutstanding={handlePayOutstanding}
              onSelectDay={(day) =>
                setDepositModalState({ open: true, dayItem: day, editingTransaction: null })
              }
              onNavigate={setActiveNav}
            />
          )}

          {activeNav === 'calendar' && (
            <CalendarView
              challenge={appData.activeChallenge}
              summary={summary}
              language={language}
              onSelectDay={(day) =>
                setDepositModalState({ open: true, dayItem: day, editingTransaction: null })
              }
              onPayOutstanding={handlePayOutstanding}
            />
          )}

          {activeNav === 'history' && (
            <HistoryView
              challenge={appData.activeChallenge}
              summary={summary}
              transactions={appData.transactions}
              language={language}
              isBusy={isBusy}
              onEditTransaction={(tx, dayItem) =>
                setDepositModalState({ open: true, dayItem, editingTransaction: tx })
              }
              onRequestDeleteTransaction={handleRequestDeleteTransaction}
              onRecordNewDeposit={handleSaveToday}
            />
          )}

          {activeNav === 'reports' && (
            <ReportsView
              challenge={appData.activeChallenge}
              summary={summary}
              language={language}
              onDownloadCSV={handleDownloadCSV}
              onDownloadJSON={handleDownloadJSON}
              onNavigate={setActiveNav}
            />
          )}

          {activeNav === 'cloud' && (
            <CloudBackupView
              user={user}
              appData={appData}
              cloudFile={cloudFile}
              backups={backups}
              syncStatus={syncStatus}
              lastSyncedAt={lastSyncedAt}
              language={language}
              isBusy={isBusy}
              isLoadingBackups={isLoadingBackups}
              conflictInfo={conflictInfo}
              onSyncNow={handleSyncNow}
              onReconnect={handleReconnect}
              onCreateBackup={handleCreateBackup}
              onRefreshBackups={() => accessToken && fetchBackupsList(accessToken)}
              onRequestRestoreBackup={handleRequestRestoreBackup}
              onRequestDeleteBackup={handleRequestDeleteBackup}
              onDownloadBackup={handleDownloadJSON}
              onImportBackupFile={handleImportBackupFile}
              onResolveConflictUseCloud={handleResolveConflictUseCloud}
              onResolveConflictKeepLocal={handleResolveConflictKeepLocal}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              user={user}
              appData={appData}
              totalSaved={summary.totalSaved}
              remainingTarget={summary.remainingTarget}
              isChallengeCompleted={isChallengeCompleted}
              pushStatus={pushStatus}
              isBusy={isBusy}
              onSaveChallengeConfig={handleSaveChallengeConfig}
              onSavePreferences={handleSavePreferences}
              onEnableNotificationsAndPush={handleEnableNotificationsAndPush}
              onTestAlarm={handleTestAlarm}
              onRequestStartNewChallenge={handleRequestStartNewChallenge}
              onRequestResetChallenge={handleRequestResetChallenge}
              onSwitchAccount={handleSwitchAccount}
              onLogout={handleLogout}
            />
          )}
        </main>
      </div>

      {/* Deposit / Edit Transaction Modal */}
      <DepositModal
        open={depositModalState.open}
        dayItem={depositModalState.dayItem}
        editingTransaction={depositModalState.editingTransaction}
        currency={appData.activeChallenge.currency}
        language={language}
        isBusy={isBusy}
        onClose={() =>
          setDepositModalState({ open: false, dayItem: null, editingTransaction: null })
        }
        onAddDeposit={handleAddDeposit}
        onUpdateTransaction={handleUpdateTransaction}
        onRequestDeleteTransaction={handleRequestDeleteTransaction}
      />

      {/* Explicit Confirmation Modal for Destructive / Bulk Actions */}
      <ConfirmModal
        open={Boolean(confirmState?.open)}
        title={confirmState?.title || ''}
        description={confirmState?.description || ''}
        confirmLabel={confirmState?.confirmLabel || t.confirm}
        cancelLabel={t.cancel}
        variant={confirmState?.variant || 'danger'}
        isLoading={isBusy}
        onConfirm={() => {
          confirmState?.action();
        }}
        onCancel={() => setConfirmState(null)}
      />

      {/* Quick Save Flexible Deposit / Alarm Dialog */}
      <QuickSaveModal
        open={quickSaveState.open}
        currency={appData.activeChallenge.currency}
        language={language}
        summary={summary}
        isBusy={isBusy}
        fromAlarm={quickSaveState.fromAlarm}
        onClose={() => setQuickSaveState({ open: false, fromAlarm: false })}
        onSaveFlexibleAmount={handleSaveFlexibleQuickDeposit}
        onSnooze={handleSnoozeReminder}
        onSkipToday={handleSkipTodayReminder}
      />

      {/* Toasts */}
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
