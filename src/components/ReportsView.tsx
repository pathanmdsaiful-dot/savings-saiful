import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  Download,
  FileJson,
  Printer,
  CalendarDays,
} from 'lucide-react';
import type {
  ChallengeConfig,
  DashboardSummary,
  LanguageCode,
  NavSection,
} from '../types/savings';
import {
  formatDisplayDate,
  formatMoney,
  formatMonthYear,
  getTranslations,
  toLocalDigits,
} from '../lib/i18n';

interface ReportsViewProps {
  challenge: ChallengeConfig;
  summary: DashboardSummary;
  language: LanguageCode;
  onDownloadCSV: () => void;
  onDownloadJSON: () => void;
  onNavigate: (section: NavSection) => void;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  challenge,
  summary,
  language,
  onDownloadCSV,
  onDownloadJSON,
  onNavigate,
}) => {
  const t = getTranslations(language);
  const currency = challenge.currency;

  const monthlyData = useMemo(
    () =>
      summary.monthlyStats.map((m) => ({
        name: m.shortLabel,
        target: m.target,
        actual: m.actual,
        cumulativeTarget: m.cumulativeTarget,
        cumulativeActual: m.cumulativeActual,
      })),
    [summary.monthlyStats]
  );

  // Sample daily data up to 60 recent/active days around today or first 60 days so chart stays crisp
  const dailyData = useMemo(() => {
    const activeIndices = summary.schedule
      .map((s, idx) => (s.depositedAmount > 0 ? idx : -1))
      .filter((i) => i >= 0);
    const startIdx =
      activeIndices.length > 0 ? Math.max(0, activeIndices[0]) : 0;
    const slice = summary.schedule.slice(startIdx, startIdx + 45);
    return slice.map((d) => ({
      name: `D${d.dayNumber}`,
      expected: d.expectedAmount,
      deposited: d.depositedAmount,
    }));
  }, [summary.schedule]);

  const statusBreakdown = useMemo(
    () =>
      [
        { name: t.statusCompleted, value: summary.completedDays, color: '#059669' },
        { name: t.statusPartial, value: summary.partialDays, color: '#d97706' },
        { name: t.statusMissed, value: summary.missedDays, color: '#dc2626' },
        { name: t.statusUpcoming, value: summary.remainingDays, color: '#94a3b8' },
      ].filter((item) => item.value > 0),
    [summary, t]
  );

  const tooltipStyle = {
    borderRadius: '10px',
    border: '1px solid rgba(148,163,184,0.3)',
    backgroundColor: 'rgba(15,23,42,0.94)',
    color: '#f8fafc',
    fontSize: '12px',
  };

  return (
    <div className="space-y-6 animate-fade-up print-full">
      {/* Header & Exports */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            {t.reportsTitle}
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {challenge.name} · {formatDisplayDate(challenge.startDate, language)} ·{' '}
            {formatMoney(summary.totalTarget, currency, language)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={onDownloadCSV}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.downloadCSV}</span>
          </button>
          <button
            type="button"
            onClick={onDownloadJSON}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5" />
            <span>{t.downloadJSON}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>{t.printReport}</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('calendar')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarDays className="w-3.5 h-3.5" />
            <span>{t.printCalendar}</span>
          </button>
        </div>
      </div>

      {/* Annual Summary KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 print-break-inside-avoid">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.annualReport}</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {formatMoney(summary.totalTarget, currency, language)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            {toLocalDigits(challenge.durationDays, language)} {t.days}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.totalSaved}</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
            {formatMoney(summary.totalSaved, currency, language)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {toLocalDigits(summary.completionPercentage.toFixed(1), language)}%
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.remainingTarget}</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-slate-900 dark:text-slate-50">
            {formatMoney(summary.remainingTarget, currency, language)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {toLocalDigits(summary.remainingDays, language)} {t.days}
          </p>
        </div>
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 dark:text-slate-400">{t.outstandingDeposits}</p>
          <p className="mt-1.5 text-xl font-semibold tabular-nums text-red-600 dark:text-red-400">
            {formatMoney(summary.outstandingAmount, currency, language)}
          </p>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {toLocalDigits(summary.missedDays, language)} {t.missedDays.toLowerCase()}
          </p>
        </div>
      </section>

      {/* Chart Grid: 5 Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* 1. Expected vs Actual Monthly Bar Chart */}
        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 print-break-inside-avoid">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
            {t.expectedVsActual}
          </h2>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={52} />
                <Tooltip
                  formatter={(v: unknown) => formatMoney(Number(v ?? 0), currency, language)}
                  contentStyle={tooltipStyle}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Bar dataKey="target" name={t.monthlyTarget} fill="#cbd5e1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name={t.actualSavings} fill="#059669" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 2. Cumulative Savings Growth */}
        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 print-break-inside-avoid">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
            {t.cumulativeChart}
          </h2>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height={250}>
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="cumEmerald" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#047857" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#047857" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={56} />
                <Tooltip
                  formatter={(v: unknown) => formatMoney(Number(v ?? 0), currency, language)}
                  contentStyle={tooltipStyle}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Area
                  type="monotone"
                  dataKey="cumulativeTarget"
                  name={t.totalTarget}
                  stroke="#94a3b8"
                  fill="transparent"
                  strokeDasharray="4 4"
                  strokeWidth={1.75}
                />
                <Area
                  type="monotone"
                  dataKey="cumulativeActual"
                  name={t.cumulativeSavings}
                  stroke="#047857"
                  fill="url(#cumEmerald)"
                  strokeWidth={2.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 3. Daily Savings Line Chart */}
        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 print-break-inside-avoid">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
            {t.dailySavingsChart}{' '}
            <span className="text-xs font-normal text-slate-500">
              ({language === 'bn' ? 'প্রথম ৪৫ দিনের নমুনা' : '45-day window'})
            </span>
          </h2>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height={250}>
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.15} vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={5} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} width={48} />
                <Tooltip
                  formatter={(v: unknown) => formatMoney(Number(v ?? 0), currency, language)}
                  contentStyle={tooltipStyle}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line
                  type="monotone"
                  dataKey="expected"
                  name={t.colExpected}
                  stroke="#64748b"
                  strokeDasharray="3 3"
                  dot={false}
                  strokeWidth={1.75}
                />
                <Line
                  type="monotone"
                  dataKey="deposited"
                  name={t.colDeposited}
                  stroke="#059669"
                  dot={{ r: 2 }}
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* 4. Completed vs Missed Days Donut Chart */}
        <section className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 print-break-inside-avoid">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-50 mb-4">
            {t.completedVsMissed}
          </h2>
          <div className="h-[250px] w-full flex flex-col sm:flex-row items-center justify-center gap-4">
            <div className="w-full sm:w-56 h-[220px]">
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie
                    data={statusBreakdown}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={86}
                    paddingAngle={2}
                  >
                    {statusBreakdown.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={tooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <ul className="space-y-2.5 text-xs min-w-[140px]">
              {statusBreakdown.map((item) => (
                <li key={item.name} className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-300">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    <span>{item.name}</span>
                  </span>
                  <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {toLocalDigits(item.value, language)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </div>

      {/* 5. Monthly Savings Breakdown Bar + Table */}
      <section className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
            {t.monthlyReport}
          </h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 text-xs font-medium text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4">{language === 'bn' ? 'মাস' : 'Month'}</th>
                <th className="py-3 px-4 text-right">{t.days}</th>
                <th className="py-3 px-4 text-right">{t.monthlyTarget}</th>
                <th className="py-3 px-4 text-right">{t.actualSavings}</th>
                <th className="py-3 px-4 text-right">{t.outstandingBalance}</th>
                <th className="py-3 px-4 text-right">{t.cumulativeSavings}</th>
                <th className="py-3 px-4 text-right">{t.completionRate}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {summary.monthlyStats.map((m) => {
                const pct = m.target > 0 ? Math.min(100, (m.actual / m.target) * 100) : 0;
                return (
                  <tr
                    key={m.monthKey}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30"
                  >
                    <td className="py-3 px-4 text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {formatMonthYear(m.year, m.monthIndex, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-600 dark:text-slate-400">
                      {toLocalDigits(m.totalDaysInChallenge, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {formatMoney(m.target, currency, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                      {formatMoney(m.actual, currency, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-600 dark:text-slate-400">
                      {formatMoney(m.outstanding, currency, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-800 dark:text-slate-200">
                      {formatMoney(m.cumulativeActual, currency, language)}
                    </td>
                    <td className="py-3 px-4 text-xs text-right tabular-nums text-slate-700 dark:text-slate-300">
                      {toLocalDigits(pct.toFixed(1), language)}%
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold text-slate-900 dark:text-slate-100">
                <td className="py-3 px-4">{language === 'bn' ? 'সর্বমোট' : 'Total'}</td>
                <td className="py-3 px-4 text-right tabular-nums">
                  {toLocalDigits(challenge.durationDays, language)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums">
                  {formatMoney(summary.totalTarget, currency, language)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums text-emerald-700 dark:text-emerald-400">
                  {formatMoney(summary.totalSaved, currency, language)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums">
                  {formatMoney(summary.remainingTarget, currency, language)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums">
                  {formatMoney(summary.totalSaved, currency, language)}
                </td>
                <td className="py-3 px-4 text-right tabular-nums">
                  {toLocalDigits(summary.completionPercentage.toFixed(1), language)}%
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
};
