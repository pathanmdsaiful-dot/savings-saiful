import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Printer,
  Check,
  AlertCircle,
  Clock,
  Calendar as CalendarIcon,
} from 'lucide-react';
import type {
  ChallengeConfig,
  DashboardSummary,
  DayDepositStatus,
  DayScheduleItem,
  LanguageCode,
} from '../types/savings';
import {
  MONTH_NAMES_BN,
  MONTH_NAMES_EN,
  WEEKDAYS_BN,
  WEEKDAYS_EN,
  formatMoney,
  formatMonthYear,
  getTranslations,
  toLocalDigits,
} from '../lib/i18n';

interface CalendarViewProps {
  challenge: ChallengeConfig;
  summary: DashboardSummary;
  language: LanguageCode;
  onSelectDay: (day: DayScheduleItem) => void;
  onPayOutstanding: () => void;
}

function getDayCellClasses(status: DayDepositStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800/80 text-emerald-950 dark:text-emerald-100 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50';
    case 'partial':
      return 'bg-amber-50 dark:bg-amber-950/45 border-amber-300 dark:border-amber-800/80 text-amber-950 dark:text-amber-100 hover:bg-amber-100/80 dark:hover:bg-amber-900/50';
    case 'missed':
      return 'bg-red-50 dark:bg-red-950/45 border-red-300 dark:border-red-800/80 text-red-950 dark:text-red-100 hover:bg-red-100/80 dark:hover:bg-red-900/50';
    case 'skipped':
      return 'bg-slate-100 dark:bg-slate-800/70 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800';
    case 'today':
      return 'bg-sky-50 dark:bg-sky-950/50 border-sky-400 dark:border-sky-600 text-sky-950 dark:text-sky-100 hover:bg-sky-100/80 dark:hover:bg-sky-900/50';
    default:
      return 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800';
  }
}

function getMiniDayColor(status: DayDepositStatus): string {
  switch (status) {
    case 'completed':
      return 'bg-emerald-500 text-white';
    case 'partial':
      return 'bg-amber-500 text-white';
    case 'missed':
      return 'bg-red-500 text-white';
    case 'skipped':
      return 'bg-slate-400 dark:bg-slate-600 text-white';
    case 'today':
      return 'bg-sky-600 text-white';
    default:
      return 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300';
  }
}

export const CalendarView: React.FC<CalendarViewProps> = ({
  challenge,
  summary,
  language,
  onSelectDay,
  onPayOutstanding,
}) => {
  const t = getTranslations(language);
  const currency = challenge.currency;

  const challengeStartParts = challenge.startDate.split('-').map(Number);
  const defaultYear = challengeStartParts[0] || new Date().getFullYear();
  const defaultMonth = (challengeStartParts[1] || 1) - 1;

  const [viewMode, setViewMode] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedYear, setSelectedYear] = useState<number>(defaultYear);
  const [selectedMonth, setSelectedMonth] = useState<number>(defaultMonth);

  const scheduleByDate = useMemo(() => {
    const map = new Map<string, DayScheduleItem>();
    for (const item of summary.schedule) {
      map.set(item.date, item);
    }
    return map;
  }, [summary.schedule]);

  // Available years spanning challenge + buffer
  const availableYears = useMemo(() => {
    const years = new Set<number>();
    for (const item of summary.schedule) {
      years.add(Number(item.date.slice(0, 4)));
    }
    years.add(defaultYear);
    return Array.from(years).sort((a, b) => a - b);
  }, [summary.schedule, defaultYear]);

  const monthKey = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}`;
  const monthStats = summary.monthlyStats.find((m) => m.monthKey === monthKey);

  // Build monthly calendar grid cells (leading blanks + days of month)
  const monthGrid = useMemo(() => {
    const firstDay = new Date(selectedYear, selectedMonth, 1).getDay();
    const totalDays = new Date(selectedYear, selectedMonth + 1, 0).getDate();
    const cells: Array<{ dayOfMonth: number | null; dateStr?: string; item?: DayScheduleItem }> = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ dayOfMonth: null });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dateStr = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({
        dayOfMonth: d,
        dateStr,
        item: scheduleByDate.get(dateStr),
      });
    }
    return cells;
  }, [selectedYear, selectedMonth, scheduleByDate]);

  const handlePrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const weekdays = language === 'bn' ? WEEKDAYS_BN : WEEKDAYS_EN;
  const monthNames = language === 'bn' ? MONTH_NAMES_BN : MONTH_NAMES_EN;

  return (
    <div className="space-y-6 animate-fade-up print-full">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t.navCalendar}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {challenge.name} ·{' '}
            {viewMode === 'monthly'
              ? formatMonthYear(selectedYear, selectedMonth, language)
              : toLocalDigits(selectedYear, language)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          {/* Segmented View Toggle */}
          <div className="inline-flex p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'monthly'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.monthlyView}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('yearly')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'yearly'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-50 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
              }`}
            >
              {t.yearlyView}
            </button>
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.printCalendar}</span>
          </button>
        </div>
      </div>

      {/* Month & Year Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 no-print">
        <div className="flex items-center gap-2">
          {viewMode === 'monthly' && (
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
          )}

          {viewMode === 'monthly' && (
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(Number(e.target.value))}
              className="px-3 py-2 rounded-lg text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer"
              aria-label="Select month"
            >
              {monthNames.map((name, idx) => (
                <option key={name} value={idx}>
                  {name}
                </option>
              ))}
            </select>
          )}

          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(Number(e.target.value))}
            className="px-3 py-2 rounded-lg text-sm font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 cursor-pointer tabular-nums"
            aria-label="Select year"
          >
            {availableYears.map((yr) => (
              <option key={yr} value={yr}>
                {toLocalDigits(yr, language)}
              </option>
            ))}
          </select>

          {viewMode === 'monthly' && (
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Color Legend (accessible: color swatch + explicit text) */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-emerald-500 inline-block" />
            <span>{t.statusCompleted}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-amber-500 inline-block" />
            <span>{t.statusPartial}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-red-500 inline-block" />
            <span>{t.statusMissed}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-sky-600 inline-block" />
            <span>{t.statusToday}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-slate-400 inline-block" />
            <span>{language === 'bn' ? 'বাদ দেওয়া' : 'Skipped'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-sm bg-slate-300 dark:bg-slate-600 inline-block" />
            <span>{t.statusUpcoming}</span>
          </span>
        </div>
      </div>

      {/* Monthly Summary Strip */}
      {viewMode === 'monthly' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.monthlyTarget}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {formatMoney(monthStats?.target ?? 0, currency, language)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.actualSavings}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatMoney(monthStats?.actual ?? 0, currency, language)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.outstandingBalance}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {formatMoney(monthStats?.outstanding ?? 0, currency, language)}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              {t.cumulativeSavings}
            </p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {formatMoney(monthStats?.cumulativeActual ?? 0, currency, language)}
            </p>
          </div>
        </div>
      )}

      {/* Missed Savings Catch-up Notice (if any) */}
      {summary.outstandingAmount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/70 no-print">
          <div className="flex items-center gap-2.5 text-xs text-red-800 dark:text-red-300">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>
              {language === 'bn'
                ? `${toLocalDigits(summary.missedDays, language)}টি মিস করা দিনের মোট বকেয়া ${formatMoney(summary.outstandingAmount, currency, language)}।`
                : `${summary.missedDays} missed day(s) with ${formatMoney(summary.outstandingAmount, currency, language)} outstanding.`}
            </span>
          </div>
          <button
            type="button"
            onClick={onPayOutstanding}
            className="px-3 py-1.5 rounded-lg text-xs font-medium bg-red-600 hover:bg-red-700 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            {t.payOutstandingBtn}
          </button>
        </div>
      )}

      {/* MONTHLY CALENDAR VIEW */}
      {viewMode === 'monthly' ? (
        <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-3 sm:p-5 overflow-x-auto">
          <div className="min-w-[540px]">
            {/* Weekday headers */}
            <div className="grid grid-cols-7 gap-2 mb-2">
              {weekdays.map((dayName) => (
                <div
                  key={dayName}
                  className="text-center text-xs font-medium text-slate-500 dark:text-slate-400 py-1.5"
                >
                  {dayName}
                </div>
              ))}
            </div>

            {/* Day cells */}
            <div className="grid grid-cols-7 gap-2">
              {monthGrid.map((cell, idx) => {
                if (cell.dayOfMonth === null) {
                  return <div key={`empty-${idx}`} className="min-h-[84px] sm:min-h-[96px]" />;
                }

                const item = cell.item;
                if (!item) {
                  return (
                    <div
                      key={cell.dateStr}
                      className="min-h-[84px] sm:min-h-[96px] p-2.5 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-900/40 text-slate-400 dark:text-slate-600 flex flex-col justify-between"
                    >
                      <span className="text-xs font-medium tabular-nums">
                        {toLocalDigits(cell.dayOfMonth, language)}
                      </span>
                      <span className="text-[10px]">—</span>
                    </div>
                  );
                }

                const StatusIcon =
                  item.status === 'completed'
                    ? Check
                    : item.status === 'partial'
                      ? Clock
                      : item.status === 'missed'
                        ? AlertCircle
                        : item.status === 'today'
                          ? CalendarIcon
                          : null;

                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() => onSelectDay(item)}
                    className={`min-h-[84px] sm:min-h-[96px] p-2 sm:p-2.5 rounded-xl border text-left transition-colors flex flex-col justify-between cursor-pointer ${getDayCellClasses(item.status)}`}
                    aria-label={`${cell.dateStr}, Day ${item.dayNumber}, Target ${item.expectedAmount}, Deposited ${item.depositedAmount}, ${item.status}`}
                  >
                    <div className="flex items-start justify-between gap-1">
                      <span className="text-xs sm:text-sm font-semibold tabular-nums">
                        {toLocalDigits(cell.dayOfMonth, language)}
                      </span>
                      <span className="text-[10px] opacity-70 tabular-nums">
                        #{toLocalDigits(item.dayNumber, language)}
                      </span>
                    </div>

                    <div className="mt-1 space-y-0.5">
                      <p className="text-xs sm:text-[13px] font-semibold tabular-nums leading-tight">
                        {formatMoney(item.expectedAmount, currency, language)}
                      </p>
                      <div className="flex items-center justify-between gap-1 text-[10px] opacity-85">
                        <span className="truncate tabular-nums">
                          {item.status === 'completed'
                            ? t.statusCompleted
                            : item.status === 'partial'
                              ? `${formatMoney(item.depositedAmount, currency, language)}`
                            : item.status === 'missed'
                              ? t.statusMissed
                              : item.status === 'skipped'
                                ? language === 'bn'
                                  ? 'বাদ দেওয়া'
                                  : 'Skipped'
                                : item.status === 'today'
                                  ? t.statusToday
                                  : t.statusUpcoming}
                        </span>
                        {StatusIcon && <StatusIcon className="w-3 h-3 shrink-0" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      ) : (
        /* YEARLY CALENDAR VIEW */
        <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {Array.from({ length: 12 }).map((_, mIdx) => {
            const firstWeekday = new Date(selectedYear, mIdx, 1).getDay();
            const daysCount = new Date(selectedYear, mIdx + 1, 0).getDate();
            const mKey = `${selectedYear}-${String(mIdx + 1).padStart(2, '0')}`;
            const stats = summary.monthlyStats.find((s) => s.monthKey === mKey);

            return (
              <div
                key={mKey}
                className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 print-break-inside-avoid"
              >
                <div className="flex items-baseline justify-between gap-2 mb-3">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMonth(mIdx);
                      setViewMode('monthly');
                    }}
                    className="text-sm font-semibold text-slate-900 dark:text-slate-50 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer"
                  >
                    {monthNames[mIdx]}
                  </button>
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    {formatMoney(stats?.actual ?? 0, currency, language)} /{' '}
                    {formatMoney(stats?.target ?? 0, currency, language)}
                  </span>
                </div>

                <div className="grid grid-cols-7 gap-1 mb-1">
                  {weekdays.map((wd) => (
                    <span
                      key={`${mKey}-${wd}`}
                      className="text-center text-[10px] text-slate-400 dark:text-slate-500"
                    >
                      {wd.charAt(0)}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: firstWeekday }).map((__, bi) => (
                    <span key={`${mKey}-b-${bi}`} className="h-7" />
                  ))}
                  {Array.from({ length: daysCount }).map((__, dIdx) => {
                    const d = dIdx + 1;
                    const dateStr = `${selectedYear}-${String(mIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                    const item = scheduleByDate.get(dateStr);
                    if (!item) {
                      return (
                        <span
                          key={dateStr}
                          className="h-7 rounded-md flex items-center justify-center text-[10px] text-slate-300 dark:text-slate-700 tabular-nums"
                        >
                          {toLocalDigits(d, language)}
                        </span>
                      );
                    }
                    return (
                      <button
                        key={dateStr}
                        type="button"
                        onClick={() => onSelectDay(item)}
                        title={`${dateStr} · Day ${item.dayNumber} · ${formatMoney(item.expectedAmount, currency, language)} (${item.status})`}
                        className={`h-7 rounded-md flex items-center justify-center text-[10px] font-medium tabular-nums transition-opacity hover:opacity-80 cursor-pointer ${getMiniDayColor(item.status)}`}
                      >
                        {toLocalDigits(d, language)}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
};
