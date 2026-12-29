'use client';

import { Banknote, CalendarDays, Landmark } from 'lucide-react';
import { formatCurrency, formatFullDate, getCurrencySymbol } from '@/lib/formatters';
import type { CurrencyCode, PayFrequency } from '@/types/planner';

interface PaycheckInputsProps {
  currency: CurrencyCode;
  paycheckAmount: number;
  payFrequency: PayFrequency;
  nextPaydayDate: string;
  currentBankBalance: number;
  includeCurrentBalance: boolean;
  availableCashPool: number;
  onChange: (patch: {
    paycheckAmount?: number;
    payFrequency?: PayFrequency;
    nextPaydayDate?: string;
    currentBankBalance?: number;
    includeCurrentBalance?: boolean;
  }) => void;
}

const FREQUENCIES: Array<{ value: PayFrequency; label: string }> = [
  { value: 'weekly', label: 'Weekly' },
  { value: 'biweekly', label: 'Bi-weekly' },
  { value: 'semimonthly', label: 'Semi-mo' },
  { value: 'monthly', label: 'Monthly' },
];

export function PaycheckInputs({
  currency,
  paycheckAmount,
  payFrequency,
  nextPaydayDate,
  currentBankBalance,
  includeCurrentBalance,
  availableCashPool,
  onChange,
}: PaycheckInputsProps) {
  const symbol = getCurrencySymbol(currency);

  return (
    <div className="glass-bento min-w-0 overflow-hidden p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141312]/6 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]">
            <Banknote className="h-3.5 w-3.5" />
            Paycheck Engine
          </span>
          <h2 className="font-display mt-2 text-xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE]">
            Income & Payday Cycle
          </h2>
        </div>
        <div className="text-right">
          <p className="text-[11px] font-medium text-[#8A847C]">Cash Pool</p>
          <p className="font-display text-lg font-bold text-[#141312] tabular-nums dark:text-[#D4F268]">
            {formatCurrency(availableCashPool, currency)}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {/* Net Paycheck Amount */}
        <div>
          <label
            htmlFor="paycheck-amount"
            className="block text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]"
          >
            Net Paycheck Amount
          </label>
          <div className="relative mt-1.5 flex items-center">
            <span className="pointer-events-none absolute left-4 text-sm font-bold text-[#8A847C]">
              {symbol}
            </span>
            <input
              id="paycheck-amount"
              type="number"
              min={0}
              step={50}
              inputMode="decimal"
              value={paycheckAmount || ''}
              onChange={(e) =>
                onChange({ paycheckAmount: Math.max(0, Number(e.target.value) || 0) })
              }
              className="h-12 w-full rounded-2xl border border-black/10 bg-white/80 pl-11 pr-4 text-base font-bold text-[#141312] tabular-nums outline-none transition focus:border-[#141312] focus:ring-2 focus:ring-[#D4F268]/60 dark:border-white/10 dark:bg-white/5 dark:text-[#F6F3EE] dark:focus:border-[#D4F268]"
            />
          </div>
        </div>

        {/* Pay Frequency Pill Selector */}
        <div>
          <span className="block text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
            Pay Frequency
          </span>
          <div className="mt-1.5 grid grid-cols-2 gap-1.5 rounded-2xl bg-black/[0.04] p-1 dark:bg-white/[0.06] sm:grid-cols-4">
            {FREQUENCIES.map((freq) => {
              const active = payFrequency === freq.value;
              return (
                <button
                  key={freq.value}
                  type="button"
                  onClick={() => onChange({ payFrequency: freq.value })}
                  className={`min-h-[40px] rounded-xl px-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#141312] text-white shadow-sm dark:bg-[#D4F268] dark:text-[#141312]'
                      : 'text-[#5C5852] hover:text-[#141312] dark:text-[#B9B2A8] dark:hover:text-white'
                  }`}
                >
                  {freq.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Next Payday Date & Current Cash Balance */}
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label
              htmlFor="next-payday-date"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]"
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Next Payday Date
            </label>
            <input
              id="next-payday-date"
              type="date"
              value={nextPaydayDate}
              onChange={(e) => onChange({ nextPaydayDate: e.target.value })}
              className="mt-1.5 h-12 w-full min-w-0 max-w-full appearance-none rounded-2xl border border-black/10 bg-white/80 px-3.5 text-sm font-semibold text-[#141312] tabular-nums outline-none transition focus:border-[#141312] focus:ring-2 focus:ring-[#D4F268]/60 dark:border-white/10 dark:bg-white/5 dark:text-[#F6F3EE]"
            />
            <p className="mt-1 pl-1 text-[11px] font-medium text-[#8A847C]">
              Payday: <span className="font-semibold text-[#5C5852] dark:text-[#B9B2A8]">{formatFullDate(nextPaydayDate)}</span>
            </p>
          </div>

          <div className="min-w-0">
            <label
              htmlFor="current-balance"
              className="flex items-center gap-1.5 text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]"
            >
              <Landmark className="h-3.5 w-3.5" />
              Current Bank Balance
            </label>
            <div className="relative mt-1.5 flex items-center">
              <span className="pointer-events-none absolute left-3.5 text-xs font-bold text-[#8A847C]">
                {symbol}
              </span>
              <input
                id="current-balance"
                type="number"
                min={0}
                step={25}
                inputMode="decimal"
                disabled={!includeCurrentBalance}
                value={currentBankBalance || ''}
                onChange={(e) =>
                  onChange({
                    currentBankBalance: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="h-12 w-full rounded-2xl border border-black/10 bg-white/80 pl-10 pr-3 text-sm font-bold text-[#141312] tabular-nums outline-none transition focus:border-[#141312] focus:ring-2 focus:ring-[#D4F268]/60 disabled:opacity-45 dark:border-white/10 dark:bg-white/5 dark:text-[#F6F3EE]"
              />
            </div>
          </div>
        </div>

        {/* Toggle: Include Current Bank Balance vs Paycheck Only */}
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-black/6 bg-white/60 px-4 py-3 dark:border-white/10 dark:bg-white/[0.04]">
          <div>
            <p className="text-xs font-semibold text-[#141312] dark:text-[#F6F3EE]">
              Include current bank balance
            </p>
            <p className="text-[11px] text-[#8A847C]">
              {includeCurrentBalance
                ? 'Combining paycheck + current cash pool'
                : 'Calculating from paycheck only'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={includeCurrentBalance}
            aria-label="Include current bank balance"
            onClick={() => onChange({ includeCurrentBalance: !includeCurrentBalance })}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-1 transition-colors ${
              includeCurrentBalance
                ? 'bg-[#141312] dark:bg-[#D4F268]'
                : 'bg-black/15 dark:bg-white/20'
            }`}
          >
            <span
              className={`h-5 w-5 rounded-full bg-white shadow-sm transition-transform dark:bg-[#141312] ${
                includeCurrentBalance ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>
      </div>
    </div>
  );
}
