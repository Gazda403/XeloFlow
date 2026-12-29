'use client';

import { AlertCircle, CheckCircle2, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import { computeImpulseCheck } from '@/lib/calculations';
import { formatCurrency, getCurrencySymbol } from '@/lib/formatters';
import type { CurrencyCode } from '@/types/planner';

interface ImpulseCheckBarProps {
  currency: CurrencyCode;
  safeToSpendTotal: number;
  safeToSpendPerDay: number;
  daysUntilPayday: number;
}

const QUICK_TEST_PRICES = [45, 120, 180];

export function ImpulseCheckBar({
  currency,
  safeToSpendTotal,
  safeToSpendPerDay,
  daysUntilPayday,
}: ImpulseCheckBarProps) {
  const [priceInput, setPriceInput] = useState('');
  const symbol = getCurrencySymbol(currency);

  const numericPrice = Math.max(0, Number(priceInput) || 0);
  const hasAmount = numericPrice > 0;
  const result = computeImpulseCheck(safeToSpendTotal, daysUntilPayday, numericPrice);

  return (
    <section
      aria-label="Impulse purchase affordability check"
      className="glass-bento flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5"
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141312] text-[#D4F268]">
          <ShoppingBag className="h-4 w-4" />
        </span>
        <div>
          <p className="text-xs font-bold text-[#141312] dark:text-[#F6F3EE]">
            Can I afford this right now?
          </p>
          <p className="text-[11px] text-[#8A847C]">
            Type a purchase price before buying
          </p>
        </div>

        {/* Input + quick sample pills */}
        <div className="flex items-center gap-1.5 sm:ml-2">
          <div className="relative flex items-center">
            <span className="pointer-events-none absolute left-3 text-xs font-bold text-[#8A847C]">
              {symbol}
            </span>
            <input
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              placeholder="180"
              aria-label="Impulse purchase amount"
              value={priceInput}
              onChange={(e) => setPriceInput(e.target.value)}
              className="h-10 w-28 rounded-full border border-black/12 bg-white/90 pl-8 pr-7 text-xs font-bold text-[#141312] tabular-nums outline-none transition focus:border-[#141312] focus:ring-2 focus:ring-[#D4F268]/60 dark:border-white/15 dark:bg-white/10 dark:text-white sm:w-32"
            />
            {priceInput && (
              <button
                type="button"
                onClick={() => setPriceInput('')}
                aria-label="Clear purchase check"
                className="absolute right-2 flex h-5 w-5 items-center justify-center rounded-full text-[#8A847C] hover:bg-black/8 hover:text-[#141312] dark:hover:text-white"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          <div className="hidden items-center gap-1 sm:flex">
            {QUICK_TEST_PRICES.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setPriceInput(String(preset))}
                className="h-8 rounded-full border border-black/8 bg-white/70 px-2.5 text-[11px] font-semibold text-[#5C5852] tabular-nums transition hover:bg-white hover:text-[#141312] dark:border-white/10 dark:bg-white/5 dark:text-[#B9B2A8]"
              >
                {formatCurrency(preset, currency)}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live Verdict */}
      <div className="min-w-0">
        {!hasAmount ? (
          <p className="text-xs font-medium text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
            Today&apos;s limit:{' '}
            <strong className="text-[#141312] dark:text-[#D4F268]">
              {formatCurrency(safeToSpendPerDay, currency)}/day
            </strong>{' '}
            ({formatCurrency(safeToSpendTotal, currency)} buffer)
          </p>
        ) : result.status === 'overdraft_risk' ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-red-500/12 px-3.5 py-2 text-xs font-bold text-red-700 tabular-nums dark:bg-red-500/20 dark:text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Overdraft risk: {formatCurrency(result.shortfall, currency)} short of bills & mins
            </span>
          </div>
        ) : result.status === 'fits_today' ? (
          <div className="inline-flex items-center gap-2 rounded-full bg-[#D4F268] px-3.5 py-2 text-xs font-bold text-[#141312] tabular-nums">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>
              Fits today&apos;s buffer · Drops daily from{' '}
              {formatCurrency(safeToSpendPerDay, currency)} to{' '}
              {formatCurrency(result.newDailyAllowance, currency)}/day
            </span>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 rounded-full bg-[#E9B896]/40 px-3.5 py-2 text-xs font-bold text-[#141312] tabular-nums dark:bg-[#E9B896]/20 dark:text-[#FAF8F5]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>
              Fits cycle, skips today&apos;s cap · Drops from{' '}
              {formatCurrency(safeToSpendPerDay, currency)}/day to{' '}
              {formatCurrency(result.newDailyAllowance, currency)}/day
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
