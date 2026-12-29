'use client';

import { Calendar, Flame, ShieldCheck, Wallet } from 'lucide-react';
import type { PlannerSummary } from '@/lib/calculations';
import { formatCurrency, formatFullDate } from '@/lib/formatters';
import type { CurrencyCode } from '@/types/planner';

interface KpiSummaryStripProps {
  currency: CurrencyCode;
  nextPaydayDate: string;
  summary: PlannerSummary;
}

export function KpiSummaryStrip({
  currency,
  nextPaydayDate,
  summary,
}: KpiSummaryStripProps) {
  const {
    safeToSpendTotal,
    safeToSpendPerDay,
    daysUntilPayday,
    debtSimulation,
    totalBillsDueBeforePayday,
    availableCashPool,
  } = summary;

  const billCoveragePct =
    availableCashPool > 0
      ? Math.min(100, Math.round((safeToSpendTotal / availableCashPool) * 100))
      : 0;

  return (
    <section aria-label="Live Paycheck KPIs" className="grid min-w-0 grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
      {/* KPI 1: Primary Safe-to-Spend Total (Lime Hero Tile inspired by Homely reference) */}
      <div className="col-span-2 flex min-w-0 flex-col justify-between rounded-[28px] border border-[#cde95d] bg-[#D4F268] p-5 text-[#141312] shadow-[0_14px_34px_rgba(212,242,104,0.32)] sm:col-span-1">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#141312]/10">
            <Wallet className="h-4 w-4 text-[#141312]" />
          </span>
          <span className="rounded-full bg-[#141312] px-2.5 py-1 text-[11px] font-semibold text-[#D4F268] tabular-nums">
            {billCoveragePct}% free cash
          </span>
        </div>

        <div className="mt-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#141312]/70">
            Safe-to-Spend Total
          </p>
          <p className="font-display mt-1 text-3xl font-bold tracking-tight tabular-nums sm:text-[34px]">
            {formatCurrency(safeToSpendTotal, currency)}
          </p>
          <p className="mt-1 text-xs font-medium text-[#141312]/75 tabular-nums">
            After {formatCurrency(totalBillsDueBeforePayday, currency)} bills &{' '}
            {formatCurrency(summary.totalDebtMinimums, currency)} mins
          </p>
        </div>
      </div>

      {/* KPI 2: Safe-to-Spend Per Day */}
      <div className="glass-bento flex min-w-0 flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#141312]/5 dark:bg-white/10">
            <ShieldCheck className="h-4 w-4 text-[#141312] dark:text-[#D4F268]" />
          </span>
          <span className="text-[11px] font-semibold text-[#8A847C]">Daily Limit</span>
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium text-[#5C5852] dark:text-[#B9B2A8]">
            Safe Per Day
          </p>
          <p className="font-display mt-1 text-2xl font-bold tracking-tight text-[#141312] tabular-nums dark:text-[#F6F3EE] sm:text-3xl">
            {formatCurrency(safeToSpendPerDay, currency)}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#8A847C] tabular-nums">
            Zero-overdraft pacing
          </p>
        </div>
      </div>

      {/* KPI 3: Days Until Next Payday */}
      <div className="glass-bento flex min-w-0 flex-col justify-between p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#141312]/5 dark:bg-white/10">
            <Calendar className="h-4 w-4 text-[#141312] dark:text-[#F6F3EE]" />
          </span>
          <span className="rounded-full bg-[#141312]/6 px-2.5 py-0.5 text-[11px] font-semibold text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]">
            Next Cycle
          </span>
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium text-[#5C5852] dark:text-[#B9B2A8]">
            Days Until Payday
          </p>
          <p className="font-display mt-1 text-2xl font-bold tracking-tight text-[#141312] tabular-nums dark:text-[#F6F3EE] sm:text-3xl">
            {daysUntilPayday} {daysUntilPayday === 1 ? 'day' : 'days'}
          </p>
          <p className="mt-1 truncate text-[11px] font-medium text-[#8A847C]">
            {formatFullDate(nextPaydayDate)}
          </p>
        </div>
      </div>

      {/* KPI 4: Projected Debt-Free Date (Dark editorial contrast card inspired by Typography & Pin-on-ui) */}
      <div className="col-span-2 flex min-w-0 flex-col justify-between rounded-[28px] border border-black/10 bg-[#141312] p-5 text-[#FAF8F5] shadow-[0_14px_34px_rgba(20,19,18,0.16)] dark:border-white/10 dark:bg-[#1E1C1A] sm:col-span-1">
        <div className="flex items-center justify-between gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10">
            <Flame className="h-4 w-4 text-[#D4F268]" />
          </span>
          {debtSimulation.monthsSaved > 0 ? (
            <span className="rounded-full bg-[#D4F268] px-2.5 py-0.5 text-[11px] font-bold text-[#141312] tabular-nums">
              {debtSimulation.monthsSaved} mo faster
            </span>
          ) : (
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/75">
              Baseline
            </span>
          )}
        </div>
        <div className="mt-4">
          <p className="text-xs font-medium text-white/65">Projected Debt-Free</p>
          <p className="font-display mt-1 text-2xl font-bold tracking-tight text-white tabular-nums sm:text-[26px]">
            {debtSimulation.payoffLabel}
          </p>
          <p className="mt-1 text-[11px] font-medium text-[#D4F268] tabular-nums">
            {debtSimulation.interestSaved > 0
              ? `Saves ${formatCurrency(debtSimulation.interestSaved, currency)} interest`
              : 'Add extra monthly to accelerate'}
          </p>
        </div>
      </div>
    </section>
  );
}
