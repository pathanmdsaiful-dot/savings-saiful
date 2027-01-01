import React from 'react';
import {
  CheckCircle2,
  RefreshCw,
  CloudOff,
  AlertCircle,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import type { LanguageCode, SyncStatus } from '../types/savings';
import { getTranslations } from '../lib/i18n';

interface SyncStatusBadgeProps {
  status: SyncStatus;
  lastSyncedAt: string | null;
  language: LanguageCode;
  onSyncNow: () => void;
  onReconnect: () => void;
  compact?: boolean;
}

export function formatSyncTimestamp(iso: string | null, lang: LanguageCode): string {
  const t = getTranslations(lang);
  if (!iso) return t.neverSynced;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return t.neverSynced;
  return date.toLocaleString(lang === 'bn' ? 'bn-BD' : 'en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const SyncStatusBadge: React.FC<SyncStatusBadgeProps> = ({
  status,
  lastSyncedAt,
  language,
  onSyncNow,
  onReconnect,
  compact = false,
}) => {
  const t = getTranslations(language);

  const meta: Record<
    SyncStatus,
    { label: string; colorClass: string; Icon: React.ElementType; spin?: boolean }
  > = {
    synced: {
      label: t.syncSynced,
      colorClass: 'text-emerald-700 dark:text-emerald-400',
      Icon: CheckCircle2,
    },
    syncing: {
      label: t.syncSyncing,
      colorClass: 'text-sky-700 dark:text-sky-400',
      Icon: RefreshCw,
      spin: true,
    },
    unsaved: {
      label: t.syncUnsaved,
      colorClass: 'text-amber-700 dark:text-amber-400',
      Icon: Clock,
    },
    offline: {
      label: t.syncOffline,
      colorClass: 'text-amber-700 dark:text-amber-400',
      Icon: CloudOff,
    },
    error: {
      label: t.syncError,
      colorClass: 'text-red-700 dark:text-red-400',
      Icon: AlertCircle,
    },
    auth_expired: {
      label: t.syncAuthExpired,
      colorClass: 'text-red-700 dark:text-red-400',
      Icon: ShieldAlert,
    },
    conflict: {
      label: t.syncConflict,
      colorClass: 'text-amber-700 dark:text-amber-400',
      Icon: AlertCircle,
    },
  };

  const current = meta[status];
  const Icon = current.Icon;

  if (compact) {
    return (
      <div className="flex items-center gap-2 shrink-0">
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap ${current.colorClass}`}>
          <Icon className={`w-3.5 h-3.5 ${current.spin ? 'animate-spin' : ''}`} />
          <span>{current.label}</span>
        </span>
        {status === 'auth_expired' ? (
          <button
            type="button"
            onClick={onReconnect}
            className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.reauthenticate}
          </button>
        ) : (
          <button
            type="button"
            onClick={onSyncNow}
            disabled={status === 'syncing' || status === 'offline'}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            title={t.syncNow}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${status === 'syncing' ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{t.syncNow}</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3 px-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
      <div className="flex items-center gap-3 text-xs min-w-0">
        <span className={`inline-flex items-center gap-1.5 font-medium whitespace-nowrap ${current.colorClass}`}>
          <Icon className={`w-4 h-4 ${current.spin ? 'animate-spin' : ''}`} />
          <span>{current.label}</span>
        </span>
        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
          ·
        </span>
        <span className="text-slate-500 dark:text-slate-400 tabular-nums truncate">
          {t.lastSynced}: {formatSyncTimestamp(lastSyncedAt, language)}
        </span>
      </div>

      {status === 'auth_expired' ? (
        <button
          type="button"
          onClick={onReconnect}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.reauthenticate}
        </button>
      ) : (
        <button
          type="button"
          onClick={onSyncNow}
          disabled={status === 'syncing' || status === 'offline'}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${status === 'syncing' ? 'animate-spin' : ''}`} />
          <span>{t.syncNow}</span>
        </button>
      )}
    </div>
  );
};
