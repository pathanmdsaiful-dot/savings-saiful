import React, { useRef } from 'react';
import {
  Cloud,
  RefreshCw,
  Download,
  Upload,
  Archive,
  RotateCcw,
  Trash2,
  ShieldCheck,
  AlertTriangle,
  HardDrive,
} from 'lucide-react';
import type {
  AppData,
  AuthUserProfile,
  BackupFileItem,
  CloudFileInfo,
  LanguageCode,
  SyncStatus,
} from '../types/savings';
import { formatMoney, getTranslations, toLocalDigits } from '../lib/i18n';
import { formatSyncTimestamp, SyncStatusBadge } from './SyncStatusBadge';
import { PRIMARY_DATA_FILENAME } from '../services/driveStorage';

interface CloudBackupViewProps {
  user: AuthUserProfile;
  appData: AppData;
  cloudFile: CloudFileInfo | null;
  backups: BackupFileItem[];
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  language: LanguageCode;
  isBusy: boolean;
  isLoadingBackups: boolean;
  conflictInfo: { remoteMeta: CloudFileInfo; remoteData: AppData } | null;
  onSyncNow: () => void;
  onReconnect: () => void;
  onCreateBackup: () => void;
  onRefreshBackups: () => void;
  onRequestRestoreBackup: (backup: BackupFileItem) => void;
  onRequestDeleteBackup: (backup: BackupFileItem) => void;
  onDownloadBackup: () => void;
  onImportBackupFile: (file: File) => void;
  onResolveConflictUseCloud: () => void;
  onResolveConflictKeepLocal: () => void;
}

function formatBytes(bytes?: number | string): string {
  const num = Number(bytes ?? 0);
  if (!Number.isFinite(num) || num <= 0) return '—';
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  return `${(num / (1024 * 1024)).toFixed(2)} MB`;
}

export const CloudBackupView: React.FC<CloudBackupViewProps> = ({
  user,
  appData,
  cloudFile,
  backups,
  syncStatus,
  lastSyncedAt,
  language,
  isBusy,
  isLoadingBackups,
  conflictInfo,
  onSyncNow,
  onReconnect,
  onCreateBackup,
  onRefreshBackups,
  onRequestRestoreBackup,
  onRequestDeleteBackup,
  onDownloadBackup,
  onImportBackupFile,
  onResolveConflictUseCloud,
  onResolveConflictKeepLocal,
}) => {
  const t = getTranslations(language);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="space-y-6 animate-fade-up">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          {t.cloudTitle}
        </h1>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          {language === 'bn'
            ? 'আপনার ব্যক্তিগত গুগল ড্রাইভ appDataFolder-এ সংরক্ষিত ডেটা ও ব্যাকআপ ব্যবস্থাপনা।'
            : 'Manage your private Google Drive appDataFolder file, revisions, and versioned backups.'}
        </p>
      </div>

      {/* Conflict Resolution Panel (shown only when remote revision is newer) */}
      {conflictInfo && (
        <div className="p-5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                {language === 'bn'
                  ? 'একাধিক ডিভাইস থেকে নতুন ডেটা পাওয়া গেছে'
                  : 'Sync conflict detected'}
              </h2>
              <p className="mt-1 text-xs text-amber-800 dark:text-amber-300 leading-relaxed">
                {language === 'bn'
                  ? `গুগল ড্রাইভে একটি নতুন রিভিশন (v${conflictInfo.remoteData.revision}, ${conflictInfo.remoteData.transactions.length}টি লেনদেন) রয়েছে। কোন সংস্করণটি রাখবেন তা নির্বাচন করুন।`
                  : `Google Drive contains a newer revision (v${conflictInfo.remoteData.revision}, ${conflictInfo.remoteData.transactions.length} transactions) saved from another session or device. Choose which version to keep to avoid accidental overwriting.`}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2.5 pl-8">
            <button
              type="button"
              onClick={onResolveConflictUseCloud}
              disabled={isBusy}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer"
            >
              {language === 'bn' ? 'ড্রাইভের নতুন ডেটা লোড করুন' : 'Load Latest from Drive'}
            </button>
            <button
              type="button"
              onClick={onResolveConflictKeepLocal}
              disabled={isBusy}
              className="px-3.5 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-amber-400 dark:border-amber-700 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/50 transition-colors cursor-pointer"
            >
              {language === 'bn'
                ? `এই ডিভাইসের সংস্করণ রাখুন (v${appData.revision})`
                : `Overwrite with This Device (v${appData.revision})`}
            </button>
          </div>
        </div>
      )}

      {/* Sync status bar */}
      <SyncStatusBadge
        status={syncStatus}
        lastSyncedAt={lastSyncedAt}
        language={language}
        onSyncNow={onSyncNow}
        onReconnect={onReconnect}
      />

      {/* Info cards grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Connected Google Account */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {t.connectedAccount}
          </p>
          <div className="mt-4 flex items-center gap-3.5">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-full object-cover border border-slate-200 dark:border-slate-700"
              />
            ) : (
              <div className="w-12 h-12 rounded-full bg-emerald-700 text-white text-lg font-semibold flex items-center justify-center">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-50 truncate">
                {user.displayName}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>
                  {language === 'bn'
                    ? 'ব্যক্তিগত appDataFolder সংযুক্ত'
                    : 'Private appDataFolder connected'}
                </span>
              </p>
            </div>
          </div>
        </div>

        {/* Primary Cloud File Info */}
        <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.cloudFileInfo}
            </p>
            <HardDrive className="w-4 h-4 text-slate-400" />
          </div>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">
                {language === 'bn' ? 'ফাইলের নাম' : 'File Name'}
              </dt>
              <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                {cloudFile?.name || PRIMARY_DATA_FILENAME}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">
                {language === 'bn' ? 'রিভিশন' : 'Revision'}
              </dt>
              <dd className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                v{toLocalDigits(appData.revision, language)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t.totalSavedTx}</dt>
              <dd className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                {toLocalDigits(appData.transactions.length, language)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">
                {language === 'bn' ? 'ফাইলের আকার' : 'File Size'}
              </dt>
              <dd className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                {formatBytes(cloudFile?.size)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-3">
              <dt className="text-slate-500 dark:text-slate-400">{t.lastSynced}</dt>
              <dd className="font-medium tabular-nums text-slate-900 dark:text-slate-100">
                {formatSyncTimestamp(lastSyncedAt, language)}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Action Buttons Strip */}
      <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={onSyncNow}
          disabled={isBusy || syncStatus === 'offline'}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
          <span>{t.syncNow}</span>
        </button>

        <button
          type="button"
          onClick={onCreateBackup}
          disabled={isBusy || syncStatus === 'offline'}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <Archive className="w-4 h-4" />
          <span>{t.createBackup}</span>
        </button>

        <button
          type="button"
          onClick={onDownloadBackup}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          <span>{t.downloadBackup}</span>
        </button>

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isBusy}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
        >
          <Upload className="w-4 h-4" />
          <span>{t.importBackup}</span>
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onImportBackupFile(file);
            }
            e.target.value = '';
          }}
        />
      </section>

      {/* Versioned Backups List */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Cloud className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50">
              {t.versionedBackups}
            </h2>
          </div>
          <button
            type="button"
            onClick={onRefreshBackups}
            disabled={isLoadingBackups || syncStatus === 'offline'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingBackups ? 'animate-spin' : ''}`} />
            <span>{language === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
          </button>
        </div>

        {isLoadingBackups ? (
          <div className="p-6 space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-12 rounded-xl bg-slate-100 dark:bg-slate-800 animate-pulse"
              />
            ))}
          </div>
        ) : backups.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {t.noBackupsYet}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {backups.map((b) => (
              <div
                key={b.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-xs font-mono font-medium text-slate-900 dark:text-slate-100 truncate">
                    {b.name}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatSyncTimestamp(b.createdTime, language)} · {formatBytes(b.size)}
                    {b.revision ? ` · v${toLocalDigits(b.revision, language)}` : ''}
                    {typeof b.transactionCount === 'number'
                      ? ` · ${toLocalDigits(b.transactionCount, language)} tx`
                      : ''}
                    {typeof b.totalSaved === 'number'
                      ? ` · ${formatMoney(b.totalSaved, appData.activeChallenge.currency, language)}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRequestRestoreBackup(b)}
                    disabled={isBusy}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{t.restoreBackup}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRequestDeleteBackup(b)}
                    disabled={isBusy}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50 cursor-pointer"
                    title={t.delete}
                    aria-label={t.delete}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
