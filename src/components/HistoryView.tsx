import React, { useMemo, useState } from 'react';
import {
  Search,
  Pencil,
  Trash2,
  History as HistoryIcon,
  Plus,
} from 'lucide-react';
import type {
  ChallengeConfig,
  DashboardSummary,
  DayScheduleItem,
  LanguageCode,
  Transaction,
} from '../types/savings';
import {
  formatDisplayDate,
  formatMoney,
  formatMonthYear,
  getTranslations,
  toLocalDigits,
} from '../lib/i18n';

interface HistoryViewProps {
  challenge: ChallengeConfig;
  summary: DashboardSummary;
  transactions: Transaction[];
  language: LanguageCode;
  isBusy: boolean;
  onEditTransaction: (tx: Transaction, dayItem: DayScheduleItem) => void;
  onRequestDeleteTransaction: (tx: Transaction) => void;
  onRecordNewDeposit: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  challenge,
  summary,
  transactions,
  language,
  isBusy,
  onEditTransaction,
  onRequestDeleteTransaction,
  onRecordNewDeposit,
}) => {
  const t = getTranslations(language);
  const currency = challenge.currency;

  const [searchQuery, setSearchQuery] = useState('');
  const [monthFilter, setMonthFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'highest' | 'lowest'>('newest');

  const scheduleByDate = useMemo(() => {
    const map = new Map<string, DayScheduleItem>();
    for (const d of summary.schedule) {
      map.set(d.date, d);
    }
    return map;
  }, [summary.schedule]);

  const challengeTx = useMemo(
    () => transactions.filter((tx) => tx.challengeId === challenge.id),
    [transactions, challenge.id]
  );

  const enrichedRows = useMemo(() => {
    return challengeTx.map((tx) => {
      const dayItem = scheduleByDate.get(tx.date);
      const remaining = dayItem ? dayItem.remainingAmount : 0;
      const status = dayItem
        ? dayItem.depositedAmount >= dayItem.expectedAmount
          ? 'completed'
          : 'partial'
        : tx.amount >= tx.expectedAmount
          ? 'completed'
          : 'partial';
      return { tx, dayItem, remaining, status };
    });
  }, [challengeTx, scheduleByDate]);

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedRows
      .filter(({ tx, status }) => {
        if (q) {
          const hay = `${tx.id} ${tx.date} ${tx.notes} day ${tx.dayNumber}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (monthFilter !== 'all' && !tx.date.startsWith(monthFilter)) return false;
        if (statusFilter !== 'all' && status !== statusFilter) return false;
        if (dateFrom && tx.date < dateFrom) return false;
        if (dateTo && tx.date > dateTo) return false;
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case 'oldest':
            return a.tx.date.localeCompare(b.tx.date) || a.tx.createdAt.localeCompare(b.tx.createdAt);
          case 'highest':
            return b.tx.amount - a.tx.amount;
          case 'lowest':
            return a.tx.amount - b.tx.amount;
          case 'newest':
          default:
            return b.tx.date.localeCompare(a.tx.date) || b.tx.createdAt.localeCompare(a.tx.createdAt);
        }
      });
  }, [enrichedRows, searchQuery, monthFilter, statusFilter, dateFrom, dateTo, sortBy]);

  const filteredTotal = useMemo(
    () => Math.round(filteredRows.reduce((sum, r) => sum + r.tx.amount, 0) * 100) / 100,
    [filteredRows]
  );

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t.navHistory}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {toLocalDigits(filteredRows.length, language)}{' '}
            {language === 'bn' ? 'টি লেনদেন' : 'transactions'} ·{' '}
            {formatMoney(filteredTotal, currency, language)}
          </p>
        </div>

        <button
          type="button"
          onClick={onRecordNewDeposit}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.recordFirstDeposit}</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative sm:col-span-2 lg:col-span-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>

          <select
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 cursor-pointer"
            aria-label="Filter by month"
          >
            <option value="all">{t.allMonths}</option>
            {summary.monthlyStats.map((m) => (
              <option key={m.monthKey} value={m.monthKey}>
                {formatMonthYear(m.year, m.monthIndex, language)}
              </option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 cursor-pointer"
            aria-label="Filter by status"
          >
            <option value="all">{t.allStatuses}</option>
            <option value="completed">{t.statusCompleted}</option>
            <option value="partial">{t.statusPartial}</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) =>
              setSortBy(e.target.value as 'newest' | 'oldest' | 'highest' | 'lowest')
            }
            className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 cursor-pointer"
            aria-label="Sort transactions"
          >
            <option value="newest">{t.sortNewest}</option>
            <option value="oldest">{t.sortOldest}</option>
            <option value="highest">{t.sortHighest}</option>
            <option value="lowest">{t.sortLowest}</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
          <label className="flex items-center gap-2">
            <span>{language === 'bn' ? 'হতে:' : 'From:'}</span>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
          </label>
          <label className="flex items-center gap-2">
            <span>{language === 'bn' ? 'পর্যন্ত:' : 'To:'}</span>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs text-slate-900 dark:text-slate-100"
            />
          </label>
          {(searchQuery || monthFilter !== 'all' || statusFilter !== 'all' || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setMonthFilter('all');
                setStatusFilter('all');
                setDateFrom('');
                setDateTo('');
              }}
              className="text-emerald-700 dark:text-emerald-400 hover:underline font-medium cursor-pointer"
            >
              {language === 'bn' ? 'ফিল্টার মুছুন' : 'Clear filters'}
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden">
        {filteredRows.length === 0 ? (
          <div className="py-16 px-6 text-center flex flex-col items-center">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <HistoryIcon className="w-5 h-5" />
            </div>
            <p className="mt-3 text-sm font-medium text-slate-900 dark:text-slate-100">
              {challengeTx.length === 0
                ? t.noTransactionsYet
                : language === 'bn'
                  ? 'ফিল্টারের সাথে কোনো লেনদেন মেলেনি'
                  : 'No transactions match your current filters'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-sm">
              {challengeTx.length === 0
                ? t.noTransactionsHint
                : language === 'bn'
                  ? 'অনুসন্ধান শব্দ বা তারিখের পরিসর পরিবর্তন করে আবার চেষ্টা করুন।'
                  : 'Try adjusting your search query, month, status, or date range.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4">{t.colId}</th>
                  <th className="py-3 px-4">{t.colDate}</th>
                  <th className="py-3 px-4 text-right">{t.colDay}</th>
                  <th className="py-3 px-4 text-right">{t.colExpected}</th>
                  <th className="py-3 px-4 text-right">{t.colDeposited}</th>
                  <th className="py-3 px-4 text-right">{t.colRemaining}</th>
                  <th className="py-3 px-4">{t.colStatus}</th>
                  <th className="py-3 px-4">{t.colNotes}</th>
                  <th className="py-3 px-4 text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredRows.map(({ tx, dayItem, remaining, status }) => (
                  <tr
                    key={tx.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <td className="py-3 px-4 text-xs font-mono text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {tx.id}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatDisplayDate(tx.date, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-600 dark:text-slate-400 whitespace-nowrap">
                      {toLocalDigits(tx.dayNumber, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatMoney(tx.expectedAmount, currency, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      {formatMoney(tx.amount, currency, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {formatMoney(remaining, currency, language)}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          status === 'completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }
                      >
                        {status === 'completed' ? t.statusCompleted : t.statusPartial}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 dark:text-slate-400 max-w-[180px] truncate">
                      {tx.notes || '—'}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => dayItem && onEditTransaction(tx, dayItem)}
                          disabled={isBusy || !dayItem}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40 cursor-pointer"
                          title={t.edit}
                          aria-label={t.edit}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onRequestDeleteTransaction(tx)}
                          disabled={isBusy}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors disabled:opacity-40 cursor-pointer"
                          title={t.delete}
                          aria-label={t.delete}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
