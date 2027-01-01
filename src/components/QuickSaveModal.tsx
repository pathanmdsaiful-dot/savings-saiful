import React, { useEffect, useState } from 'react';
import { X, BellRing, CheckCircle2, Clock, SkipForward, RefreshCw } from 'lucide-react';
import type {
  CurrencyCode,
  DashboardSummary,
  LanguageCode,
} from '../types/savings';
import { formatDisplayDate, formatMoney } from '../lib/i18n';
import { buildSmartReminderMessage } from '../lib/reminderEngine';

interface QuickSaveModalProps {
  open: boolean;
  currency: CurrencyCode;
  language: LanguageCode;
  summary: DashboardSummary;
  isBusy: boolean;
  fromAlarm?: boolean;
  onClose: () => void;
  onSaveFlexibleAmount: (amount: number, notes: string) => Promise<void>;
  onSnooze: (minutes: 10 | 30 | 60) => Promise<void>;
  onSkipToday: () => Promise<void>;
}

export const QuickSaveModal: React.FC<QuickSaveModalProps> = ({
  open,
  currency,
  language,
  summary,
  isBusy,
  fromAlarm = false,
  onClose,
  onSaveFlexibleAmount,
  onSnooze,
  onSkipToday,
}) => {
  const [amountInput, setAmountInput] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);
    setAmountInput(
      summary.todayRemaining > 0
        ? String(summary.todayRemaining)
        : summary.todayExpected > 0
          ? String(summary.todayExpected)
          : ''
    );
    setNotes('');
  }, [open, summary.todayRemaining, summary.todayExpected]);

  if (!open) return null;

  const busy = isBusy || submitting;
  const smart = buildSmartReminderMessage({
    language,
    currency,
    totalSaved: summary.totalSaved,
    remainingTarget: summary.remainingTarget,
  });

  const presets = Array.from(
    new Set(
      [
        summary.todayRemaining > 0 ? summary.todayRemaining : 0,
        50,
        100,
        200,
        500,
      ].filter((v) => v > 0)
    )
  ).slice(0, 4);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    const parsed = Number(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে ০-এর বেশি একটি সঠিক পরিমাণ লিখুন।'
          : 'Please enter any valid amount greater than 0.'
      );
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await onSaveFlexibleAmount(Math.round(parsed * 100) / 100, notes.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save deposit.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-[2px] p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-save-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden animate-fade-up">
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="quick-save-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-50"
              >
                {fromAlarm
                  ? smart.title
                  : language === 'bn'
                    ? 'দ্রুত সঞ্চয় জমা'
                    : 'Quick Save Deposit'}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {formatDisplayDate(summary.todayDate, language)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Personalized progress snapshot */}
          <div className="p-3.5 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-900/70 text-xs leading-relaxed text-emerald-950 dark:text-emerald-100 whitespace-pre-line">
            {smart.body}
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                {language === 'bn'
                  ? 'আজ আপনি যেকোনো সামর্থ্য অনুযায়ী পরিমাণ জমা করুন'
                  : 'Amount you can afford to save today'}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                disabled={busy}
                required
                placeholder="0"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-base font-semibold tabular-nums text-slate-900 dark:text-slate-100 focus:border-emerald-600"
              />
              <div className="mt-2 flex flex-wrap gap-2">
                {presets.map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setAmountInput(String(val))}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 hover:text-emerald-800 dark:hover:text-emerald-300 transition-colors tabular-nums cursor-pointer"
                  >
                    {formatMoney(val, currency, language)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {language === 'bn' ? 'নোট (ঐচ্ছিক)' : 'Note (optional)'}
              </label>
              <input
                type="text"
                maxLength={180}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={busy}
                placeholder={language === 'bn' ? 'যেমন: নগদ, বিকাশ...' : 'e.g., Cash, bKash, pocket money...'}
                className="w-full px-3.5 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100"
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors disabled:opacity-60 cursor-pointer"
            >
              {busy ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              <span>{language === 'bn' ? 'এখনই জমা করুন' : 'Save Now'}</span>
            </button>
          </form>

          {/* Snooze & Skip Today Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
            <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{language === 'bn' ? 'পরে মনে করিয়ে দিন' : 'Snooze Reminder'}</span>
            </p>
            <div className="grid grid-cols-3 gap-2">
              {([10, 30, 60] as const).map((mins) => (
                <button
                  key={mins}
                  type="button"
                  disabled={busy}
                  onClick={async () => {
                    await onSnooze(mins);
                    onClose();
                  }}
                  className="px-2 py-2 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {mins === 60
                    ? language === 'bn'
                      ? '১ ঘণ্টা'
                      : '1 Hour'
                    : language === 'bn'
                      ? `${mins === 10 ? '১০' : '৩০'} মি.`
                      : `${mins} Min`}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={async () => {
                await onSkipToday();
                onClose();
              }}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>
                {language === 'bn'
                  ? 'আজকের জন্য বাদ দিন (মিস হিসেবে গণ্য হবে না)'
                  : 'Skip Today (not marked missed)'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
