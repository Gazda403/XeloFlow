'use client';

import { BRAND } from '@/lib/brand';
import type { PlannerSummary } from '@/lib/calculations';
import { formatCurrency, formatFullDate } from '@/lib/formatters';
import { getTopPriorityDebtName } from '@/lib/toolsMath';
import type { PlannerState } from '@/types/planner';

interface PrintPaycheckSheetProps {
  state: PlannerState;
  summary: PlannerSummary;
}

export function PrintPaycheckSheet({ state, summary }: PrintPaycheckSheetProps) {
  const { buckets, debtSimulation, subscriptionDrain } = summary;
  const checkingHold = summary.totalBillsDueBeforePayday + summary.totalDebtMinimums;
  const topDebtName = getTopPriorityDebtName(state.debts, state.debtStrategy);
  const dueBills = state.bills.filter((b) => b.isDueBeforePayday);

  return (
    <section
      id="print-paycheck-sheet"
      aria-hidden="true"
      className="hidden bg-white text-[#141312] print:block"
    >
      <div className="mx-auto max-w-[7.6in] space-y-4 p-4">
        {/* Editorial Header */}
        <div className="flex items-center justify-between border-b-2 border-[#141312] pb-3">
          <div className="flex items-center gap-3">
            <img
              src="/images/xeloflow-logo.jpg"
              alt={`${BRAND.name} logo`}
              className="h-10 w-10 rounded-full border border-black/15 object-cover object-top"
            />
            <div>
              <h1 className="font-display text-xl font-extrabold tracking-tight text-[#141312]">
                {BRAND.name} — Paycheck Allocation Sheet
              </h1>
              <p className="text-[11px] font-medium text-[#5C5852]">
                Next Payday: {formatFullDate(state.nextPaydayDate)} ({summary.daysUntilPayday}{' '}
                {summary.daysUntilPayday === 1 ? 'day' : 'days'}) · {state.payFrequency} cycle
              </p>
            </div>
          </div>

          <div className="rounded-full bg-[#D4F268] px-3.5 py-1.5 text-xs font-extrabold text-[#141312] tabular-nums">
            Cash Pool: {formatCurrency(summary.availableCashPool, state.currency)}
          </div>
        </div>

        {/* 4 KPI Strip */}
        <div className="grid grid-cols-4 gap-2.5">
          <div className="rounded-2xl border border-[#141312]/15 bg-[#D4F268] p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#141312]/70">
              Safe-to-Spend Total
            </p>
            <p className="font-display mt-1 text-xl font-extrabold tabular-nums">
              {formatCurrency(summary.safeToSpendTotal, state.currency)}
            </p>
          </div>

          <div className="rounded-2xl border border-black/12 bg-[#F4EFEA] p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#5C5852]">
              Safe Per Day
            </p>
            <p className="font-display mt-1 text-xl font-extrabold tabular-nums">
              {formatCurrency(summary.safeToSpendPerDay, state.currency)}
            </p>
          </div>

          <div className="rounded-2xl border border-black/12 bg-[#F4EFEA] p-3">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#5C5852]">
              Bills + Debt Mins
            </p>
            <p className="font-display mt-1 text-xl font-extrabold tabular-nums">
              {formatCurrency(checkingHold, state.currency)}
            </p>
          </div>

          <div className="rounded-2xl bg-[#141312] p-3 text-white">
            <p className="text-[9px] font-bold uppercase tracking-wider text-[#D4F268]">
              Debt-Free Target
            </p>
            <p className="font-display mt-1 text-base font-extrabold tabular-nums">
              {debtSimulation.payoffLabel}
            </p>
            <p className="text-[9px] text-[#D4F268] tabular-nums">
              Saves {formatCurrency(debtSimulation.interestSaved, state.currency)} interest
            </p>
          </div>
        </div>

        {/* Auto-Split Buckets + 4-Step Payday Transfer Runbook */}
        <div className="grid grid-cols-2 gap-3">
          {/* Auto-Split Buckets */}
          <div className="rounded-2xl border border-black/12 p-3.5">
            <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#141312]">
              Auto-Split Buckets (100% of Safe-to-Spend)
            </h2>
            <div className="mt-2.5 space-y-2 text-xs tabular-nums">
              <div className="flex items-center justify-between border-b border-black/8 pb-1.5">
                <span>Investing / Wealth ({buckets.ratios.investingPct}%)</span>
                <strong>{formatCurrency(buckets.investing, state.currency)}</strong>
              </div>
              <div className="flex items-center justify-between border-b border-black/8 pb-1.5">
                <span>Emergency Buffer ({buckets.ratios.emergencyPct}%)</span>
                <strong>{formatCurrency(buckets.emergency, state.currency)}</strong>
              </div>
              <div className="flex items-center justify-between border-b border-black/8 pb-1.5">
                <span>Extra Debt Payoff ({buckets.ratios.debtExtraPct}%)</span>
                <strong>{formatCurrency(buckets.debtExtra, state.currency)}</strong>
              </div>
              <div className="flex items-center justify-between">
                <span>Guilt-Free Fun ({buckets.ratios.funPct}%)</span>
                <strong>{formatCurrency(buckets.fun, state.currency)}</strong>
              </div>
            </div>
          </div>

          {/* 4-Step Payday Transfer Runbook */}
          <div className="rounded-2xl border border-black/12 bg-[#FAF8F5] p-3.5">
            <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#141312]">
              Payday Morning 4-Step Runbook
            </h2>
            <div className="mt-2.5 space-y-2 text-xs tabular-nums">
              <div className="flex items-center gap-2">
                <span className="inline-block h-3.5 w-3.5 shrink-0 rounded border border-[#141312]" />
                <span>
                  Leave <strong>{formatCurrency(checkingHold, state.currency)}</strong> in Checking for bills &amp; mins
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block h-3.5 w-3.5 shrink-0 rounded border border-[#141312]" />
                <span>
                  Move <strong>{formatCurrency(buckets.investing, state.currency)}</strong> to Investing
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block h-3.5 w-3.5 shrink-0 rounded border border-[#141312]" />
                <span>
                  Move <strong>{formatCurrency(buckets.emergency, state.currency)}</strong> to Emergency Buffer
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-block h-3.5 w-3.5 shrink-0 rounded border border-[#141312]" />
                <span>
                  Send <strong>{formatCurrency(buckets.debtExtra, state.currency)}</strong> extra to{' '}
                  {topDebtName ?? 'Debt Goal'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bills Due Before Payday & Active Debts */}
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-black/12 p-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#141312]">
                Bills Reserved This Cycle ({dueBills.length})
              </h2>
              <span className="text-[11px] font-bold tabular-nums">
                {formatCurrency(summary.totalBillsDueBeforePayday, state.currency)}
              </span>
            </div>
            <div className="mt-2 space-y-1 text-[11px] tabular-nums">
              {dueBills.length === 0 ? (
                <p className="text-[#8A847C]">No bills toggled due before payday.</p>
              ) : (
                dueBills.map((b) => (
                  <div key={b.id} className="flex items-center justify-between">
                    <span className="truncate pr-2">
                      {b.name} (Day {b.dueDay})
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(b.amount, state.currency)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-black/12 p-3.5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xs font-extrabold uppercase tracking-wider text-[#141312]">
                Active Debts ({state.debtStrategy.toUpperCase()})
              </h2>
              <span className="text-[11px] font-bold tabular-nums">
                +{formatCurrency(state.extraDebtPerMonth, state.currency)}/mo extra
              </span>
            </div>
            <div className="mt-2 space-y-1 text-[11px] tabular-nums">
              {state.debts.length === 0 ? (
                <p className="text-[#8A847C]">Zero active debts.</p>
              ) : (
                state.debts.map((d) => (
                  <div key={d.id} className="flex items-center justify-between">
                    <span className="truncate pr-2">
                      {d.name} ({d.apr}% APR)
                    </span>
                    <span className="font-semibold">
                      {formatCurrency(d.balance, state.currency)}
                    </span>
                  </div>
                ))
              )}
            </div>
            <p className="mt-2 border-t border-black/8 pt-1.5 text-[10px] font-semibold text-[#5C5852] tabular-nums">
              Recurring Subscription Leak: {formatCurrency(subscriptionDrain.annualTotal, state.currency)}
              /yr ({subscriptionDrain.count} flagged)
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-black/10 pt-2 text-[10px] font-semibold text-[#8A847C]">
          <span>Generated locally by {BRAND.name} ({BRAND.domain})</span>
          <span>100% client-side · Zero bank credentials stored</span>
        </div>
      </div>
    </section>
  );
}
