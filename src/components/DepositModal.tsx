import React, { useEffect, useState } from 'react';
import { X, Pencil, Trash2, CheckCircle2, RefreshCw } from 'lucide-react';
import type {
  CurrencyCode,
  DayScheduleItem,
  LanguageCode,
  Transaction,
} from '../types/savings';
import {
  formatDisplayDate,
  formatMoney,
  getTranslations,
  toLocalDigits,
} from '../lib/i18n';

interface DepositModalProps {
  open: boolean;
  dayItem: DayScheduleItem | null;
  editingTransaction?: Transaction | null;
  currency: CurrencyCode;
  language: LanguageCode;
  isBusy: boolean;
  onClose: () => void;
  onAddDeposit: (payload: {
    dayItem: DayScheduleItem;
    amount: number;
    notes: string;
    requestKey: string;
  }) => Promise<void>;
  onUpdateTransaction: (tx: Transaction, amount: number, notes: string) => Promise<void>;
  onRequestDeleteTransaction: (tx: Transaction) => void;
}

export const DepositModal: React.FC<DepositModalProps> = ({
  open,
  dayItem,
  editingTransaction = null,
  currency,
  language,
  isBusy,
  onClose,
  onAddDeposit,
  onUpdateTransaction,
  onRequestDeleteTransaction,
}) => {
  const t = getTranslations(language);
  const [amountInput, setAmountInput] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [activeEditTx, setActiveEditTx] = useState<Transaction | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open || !dayItem) return;
    setError(null);
    setSubmitting(false);
    if (editingTransaction) {
      setActiveEditTx(editingTransaction);
      setAmountInput(String(editingTransaction.amount));
      setNotes(editingTransaction.notes || '');
    } else {
      setActiveEditTx(null);
      const suggested =
        dayItem.remainingAmount > 0 ? dayItem.remainingAmount : dayItem.expectedAmount;
      setAmountInput(String(suggested));
      setNotes('');
    }
  }, [open, dayItem, editingTransaction]);

  if (!open || !dayItem) return null;

  const busy = isBusy || submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return; // Prevent duplicate submissions

    const parsed = Number(amountInput);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError(
        language === 'bn'
          ? 'অনুগ্রহ করে ০-এর বেশি একটি সঠিক পরিমাণ লিখুন।'
          : 'Please enter a valid deposit amount greater than 0.'
      );
      return;
    }

    if (parsed > 100000000) {
      setError(
        language === 'bn'
          ? 'পরিমাণটি অত্যন্ত বড়। অনুগ্রহ করে সঠিক সংখ্যা লিখুন।'
          : 'Deposit amount exceeds the maximum allowed limit.'
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      if (activeEditTx) {
        await onUpdateTransaction(activeEditTx, Math.round(parsed * 100) / 100, notes.trim());
      } else {
        const requestKey = `${dayItem.date}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        await onAddDeposit({
          dayItem,
          amount: Math.round(parsed * 100) / 100,
          notes: notes.trim(),
          requestKey,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save transaction.');
    } finally {
      setSubmitting(false);
    }
  };

  const statusLabel =
    dayItem.status === 'completed'
      ? t.statusCompleted
      : dayItem.status === 'partial'
        ? t.statusPartial
        : dayItem.status === 'missed'
          ? t.statusMissed
          : dayItem.status === 'today'
            ? t.statusToday
            : t.statusUpcoming;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4 no-print"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden animate-fade-up max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 tabular-nums">
              {t.day} {toLocalDigits(dayItem.dayNumber, language)} · {statusLabel}
            </p>
            <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
              {formatDisplayDate(dayItem.date, language)}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label={t.close}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Summary strip (unboxed subtle surface) */}
          <div className="grid grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80">
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.colExpected}</p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatMoney(dayItem.expectedAmount, currency, language)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.colDeposited}</p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {formatMoney(dayItem.depositedAmount, currency, language)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.colRemaining}</p>
              <p className="mt-0.5 text-sm font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {formatMoney(dayItem.remainingAmount, currency, language)}
              </p>
            </div>
          </div>

          {/* Deposit / Edit form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {activeEditTx
                  ? language === 'bn'
                    ? `লেনদেন সম্পাদনা (${activeEditTx.id})`
                    : `Edit Transaction (${activeEditTx.id})`
                  : language === 'bn'
                    ? 'নতুন জমা রেকর্ড করুন'
                    : 'Record Deposit'}
              </p>
              {activeEditTx && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveEditTx(null);
                    setAmountInput(
                      String(dayItem.remainingAmount > 0 ? dayItem.remainingAmount : dayItem.expectedAmount)
                    );
                    setNotes('');
                  }}
                  className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  {language === 'bn' ? 'নতুন জমা দিন' : 'Switch to new deposit'}
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.amount}
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                disabled={busy}
                className="w-full px-3.5 py-2.5 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm tabular-nums text-slate-900 dark:text-slate-100 focus:border-emerald-600"
                placeholder="0.00"
              />
              {/* Quick amount shortcuts for full or partial deposit */}
              {!activeEditTx && dayItem.remainingAmount > 0 && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setAmountInput(String(dayItem.remainingAmount))}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/50 transition-colors tabular-nums cursor-pointer"
                  >
                    {language === 'bn' ? 'সম্পূর্ণ বাকি' : 'Full Remaining'} (
                    {formatMoney(dayItem.remainingAmount, currency, language)})
                  </button>
                  {dayItem.remainingAmount >= 2 && (
                    <button
                      type="button"
                      onClick={() =>
                        setAmountInput(
                          String(Math.round((dayItem.remainingAmount / 2) * 100) / 100)
                        )
                      }
                      className="px-2.5 py-1 rounded-md text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors tabular-nums cursor-pointer"
                    >
                      {language === 'bn' ? 'অর্ধেক' : '50% Partial'} (
                      {formatMoney(
                        Math.round((dayItem.remainingAmount / 2) * 100) / 100,
                        currency,
                        language
                      )}
                      )
                    </button>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                {t.notes}
              </label>
              <textarea
                rows={2}
                maxLength={240}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                disabled={busy}
                className="w-full px-3.5 py-2 rounded-lg bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 focus:border-emerald-600 resize-none"
                placeholder={
                  language === 'bn'
                    ? 'ঐচ্ছিক নোট (যেমন: বিকাশ, নগদ, ব্যাংক)...'
                    : 'Optional note (e.g., Cash, bKash, Bank)...'
                }
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 dark:text-red-400" role="alert">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={onClose}
                disabled={busy}
                className="px-4 py-2 rounded-lg text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={busy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-emerald-700 hover:bg-emerald-800 text-white transition-colors disabled:opacity-60 cursor-pointer"
              >
                {busy ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>{activeEditTx ? t.saveChanges : t.save}</span>
              </button>
            </div>
          </form>

          {/* Existing transactions for this date */}
          {dayItem.transactions.length > 0 && (
            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2.5">
                {language === 'bn' ? 'এই তারিখের লেনদেনসমূহ' : 'Deposits Recorded on This Date'}
              </p>
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {dayItem.transactions.map((tx) => (
                  <div
                    key={tx.id}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900 dark:text-slate-100 tabular-nums">
                        {formatMoney(tx.amount, currency, language)}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {tx.id}
                        {tx.notes ? ` · ${tx.notes}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveEditTx(tx);
                          setAmountInput(String(tx.amount));
                          setNotes(tx.notes || '');
                          setError(null);
                        }}
                        disabled={busy}
                        className="p-2 rounded-lg text-slate-500 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                        aria-label={t.edit}
                        title={t.edit}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onRequestDeleteTransaction(tx)}
                        disabled={busy}
                        className="p-2 rounded-lg text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                        aria-label={t.delete}
                        title={t.delete}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
