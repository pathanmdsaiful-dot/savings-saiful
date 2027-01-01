import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ArrowRight,
  CheckCircle2,
  Plus,
  Wallet,
} from 'lucide-react';
import type {
  ChallengeConfig,
  DashboardSummary,
  DayScheduleItem,
  LanguageCode,
  NavSection,
  SyncStatus,
} from '../types/savings';
import {
  formatDisplayDate,
  formatMoney,
  getTranslations,
  toLocalDigits,
} from '../lib/i18n';
import { SyncStatusBadge } from './SyncStatusBadge';

interface DashboardViewProps {
  challenge: ChallengeConfig;
  summary: DashboardSummary;
  language: LanguageCode;
  syncStatus: SyncStatus;
  lastSyncedAt: string | null;
  isBusy: boolean;
  onSyncNow: () => void;
  onReconnect: () => void;
  onSaveToday: () => void;
  onPayOutstanding: () => void;
  onSelectDay: (day: DayScheduleItem) => void;
  onNavigate: (section: NavSection) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  challenge,
  summary,
  language,
  syncStatus,
  lastSyncedAt,
  isBusy,
  onSyncNow,
  onReconnect,
  onSaveToday,
  onPayOutstanding,
  onSelectDay,
  onNavigate,
}) => {
  const t = getTranslations(language);
  const currency = challenge.currency;

  const todayItem =
    summary.schedule.find((s) => s.date === summary.todayDate) ?? null;
  const firstPendingDay =
    summary.schedule.find((s) => s.remainingAmount > 0) ?? summary.schedule[0] ?? null;
  const canSaveToday = todayItem ? todayItem.remainingAmount > 0 : Boolean(firstPendingDay);

  const chartData = summary.monthlyStats.map((m) => ({
    name: m.shortLabel,
    target: m.target,
    actual: m.actual,
    cumulativeTarget: m.cumulativeTarget,
    cumulativeActual: m.cumulativeActual,
  }));

  const primaryKPIs = [
    {
      label: t.totalTarget,
      value: formatMoney(summary.totalTarget, currency, language),
      sub: `${toLocalDigits(challenge.durationDays, language)} ${t.days}`,
      accent: 'text-slate-900 dark:text-slate-50',
    },
    {
      label: t.totalSaved,
      value: formatMoney(summary.totalSaved, currency, language),
      sub: `${toLocalDigits(summary.completionPercentage.toFixed(1), language)}% ${language === 'bn' ? 'সম্পন্ন' : 'complete'}`,
      accent: 'text-emerald-700 dark:text-emerald-400',
    },
    {
      label: t.remainingTarget,
      value: formatMoney(summary.remainingTarget, currency, language),
      sub: `${toLocalDigits(summary.remainingDays, language)} ${t.days}`,
      accent: 'text-slate-900 dark:text-slate-50',
    },
    {
      label: t.outstandingDeposits,
      value: formatMoney(summary.outstandingAmount, currency, language),
      sub: `${toLocalDigits(summary.missedDays, language)} ${t.missedDays.toLowerCase()}`,
      accent:
        summary.outstandingAmount > 0
          ? 'text-red-600 dark:text-red-400'
          : 'text-slate-900 dark:text-slate-50',
    },
  ];

  const secondaryKPIs = [
    {
      label: t.todaysSavings,
      value: todayItem
        ? formatMoney(todayItem.expectedAmount, currency, language)
        : formatMoney(0, currency, language),
      sub: todayItem
        ? `${t.colDeposited}: ${formatMoney(todayItem.depositedAmount, currency, language)}`
        : `${language === 'bn' ? 'শুরু:' : 'Starts:'} ${formatDisplayDate(challenge.startDate, language)}`,
    },
    {
      label: t.tomorrowsSavings,
      value: formatMoney(summary.tomorrowExpected, currency, language),
      sub: formatDisplayDate(summary.tomorrowDate, language),
    },
    {
      label: t.currentMonthSavings,
      value: formatMoney(summary.currentMonthSaved, currency, language),
      sub: `${language === 'bn' ? 'লক্ষ্য:' : 'Target:'} ${formatMoney(summary.currentMonthExpected, currency, language)}`,
    },
    {
      label: t.completionRate,
      value: `${toLocalDigits(summary.completionPercentage.toFixed(1), language)}%`,
      sub: `${toLocalDigits(summary.completedDays, language)} / ${toLocalDigits(challenge.durationDays, language)} ${t.days}`,
    },
    {
      label: t.completedDays,
      value: toLocalDigits(summary.completedDays, language),
      sub: t.statusCompleted,
    },
    {
      label: t.missedDays,
      value: toLocalDigits(summary.missedDays, language),
      sub: summary.missedDays > 0 ? (language === 'bn' ? 'পরিশোধ বাকি' : 'Pending catch-up') : (language === 'bn' ? 'কোনো বকেয়া নেই' : 'All caught up'),
    },
    {
      label: t.remainingDays,
      value: toLocalDigits(summary.remainingDays, language),
      sub: t.statusUpcoming,
    },
  ];

  return (
    <div className="space-y-6 animate-fade-up">
      {/* Header + Action row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {formatDisplayDate(challenge.startDate, language)} ·{' '}
            {toLocalDigits(challenge.durationDays, language)} {t.days} ·{' '}
            {formatMoney(challenge.startAmount, currency, language)} +{' '}
            {formatMoney(challenge.dailyIncrement, currency, language)}/{language === 'bn' ? 'দিন' : 'day'}
          </p>
          <h1 className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight text-slate-900 dark:text-slate-50 truncate">
            {challenge.name}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onSaveToday}
            disabled={isBusy || (!canSaveToday && Boolean(todayItem))}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {todayItem && todayItem.remainingAmount === 0 ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>{t.todaySavedDone}</span>
              </>
            ) : (
              <>
                <Plus className="w-4 h-4" />
                <span>
                  {todayItem
                    ? `${t.saveTodayBtn} (${formatMoney(todayItem.remainingAmount, currency, language)})`
                    : t.recordFirstDeposit}
                </span>
              </>
            )}
          </button>

          {summary.outstandingAmount > 0 && (
            <button
              type="button"
              onClick={onPayOutstanding}
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-white dark:bg-slate-900 border border-red-300 dark:border-red-900/80 text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>
                {t.payOutstandingBtn} ({formatMoney(summary.outstandingAmount, currency, language)})
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Cloud Sync Status Bar */}
      <SyncStatusBadge
        status={syncStatus}
        lastSyncedAt={lastSyncedAt}
        language={language}
        onSyncNow={onSyncNow}
        onReconnect={onReconnect}
      />

      {/* Animated Progress Section */}
      <section className="p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {t.completionRate}
            </p>
            <p className="mt-0.5 text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
              {formatMoney(summary.totalSaved, currency, language)}{' '}
              <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                / {formatMoney(summary.totalTarget, currency, language)}
              </span>
            </p>
          </div>
          <span className="text-2xl font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
            {toLocalDigits(summary.completionPercentage.toFixed(2), language)}%
          </span>
        </div>

        <div
          className="h-3 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
          role="progressbar"
          aria-valuenow={Math.round(summary.completionPercentage)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500 transition-transform duration-500 ease-out origin-left"
            style={{
              transform: `scaleX(${Math.max(0, Math.min(1, summary.completionPercentage / 100))})`,
            }}
          />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
          <span>
            {t.completedDays}: {toLocalDigits(summary.completedDays, language)} · {t.missedDays}:{' '}
            {toLocalDigits(summary.missedDays, language)} · {t.remainingDays}:{' '}
            {toLocalDigits(summary.remainingDays, language)}
          </span>
          <span>
            {t.remainingTarget}: {formatMoney(summary.remainingTarget, currency, language)}
          </span>
        </div>
      </section>

      {/* Primary KPI Strip (4 core metrics) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {primaryKPIs.map((item) => (
          <div
            key={item.label}
            className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{item.label}</p>
            <p className={`mt-2 text-2xl font-semibold tabular-nums tracking-tight ${item.accent}`}>
              {item.value}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {item.sub}
            </p>
          </div>
        ))}
      </section>

      {/* Secondary KPI Grid (remaining 7 metrics) */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
        {secondaryKPIs.map((item) => (
          <div
            key={item.label}
            className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800"
          >
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 leading-snug">
              {item.label}
            </p>
            <p className="mt-1.5 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100">
              {item.value}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate tabular-nums">
              {item.sub}
            </p>
          </div>
        ))}
      </section>

      {/* Chart + Recent Transactions */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Monthly Savings Growth Chart */}
        <section className="xl:col-span-7 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {t.monthlyGrowth}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {language === 'bn'
                  ? 'মাসিক লক্ষ্য বনাম প্রকৃত সঞ্চিত অর্থ'
                  : 'Planned monthly target compared to actual saved deposits'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{t.navReports}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex-1 min-h-[260px] w-full">
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="emeraldSavedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#059669" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="slateTargetGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#64748b" stopOpacity={0.14} />
                    <stop offset="95%" stopColor="#64748b" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  axisLine={false}
                  tickLine={false}
                  width={56}
                />
                <Tooltip
                  formatter={(value: unknown, name: unknown) => [
                    formatMoney(Number(value ?? 0), currency, language),
                    name === 'actual'
                      ? t.actualSavings
                      : t.monthlyTarget,
                  ]}
                  contentStyle={{
                    borderRadius: '10px',
                    border: '1px solid rgba(148,163,184,0.3)',
                    backgroundColor: 'rgba(15,23,42,0.94)',
                    color: '#f8fafc',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="target"
                  name="target"
                  stroke="#94a3b8"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  fill="url(#slateTargetGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="actual"
                  name="actual"
                  stroke="#059669"
                  strokeWidth={2.25}
                  fill="url(#emeraldSavedGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Recent Transactions */}
        <section className="xl:col-span-5 p-5 sm:p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col">
          <div className="flex items-center justify-between gap-3 mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              {t.recentTransactions}
            </h2>
            {summary.recentTransactions.length > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{t.viewAllHistory}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {summary.recentTransactions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-10 px-4">
              <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400">
                <Wallet className="w-5 h-5" />
              </div>
              <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
                {t.noTransactionsYet}
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
                {t.noTransactionsHint}
              </p>
              {firstPendingDay && (
                <button
                  type="button"
                  onClick={() => onSelectDay(firstPendingDay)}
                  className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.recordFirstDeposit}</span>
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800 flex-1">
              {summary.recentTransactions.map((tx) => {
                const dayMatch = summary.schedule.find((d) => d.date === tx.date);
                return (
                  <button
                    key={tx.id}
                    type="button"
                    onClick={() => dayMatch && onSelectDay(dayMatch)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/40 -mx-2 px-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {formatDisplayDate(tx.date, language)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate tabular-nums">
                        {t.day} {toLocalDigits(tx.dayNumber, language)}
                        {tx.notes ? ` · ${tx.notes}` : ` · ${tx.id}`}
                      </p>
                    </div>
                    <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                      +{formatMoney(tx.amount, currency, language)}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
