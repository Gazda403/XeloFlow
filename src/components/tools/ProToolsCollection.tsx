'use client';

import {
  ArrowUpRight,
  Briefcase,
  Check,
  CheckSquare,
  Copy,
  FileText,
  Lock,
  PiggyBank,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Square,
} from 'lucide-react';
import { useState } from 'react';
import type { PlannerSummary } from '@/lib/calculations';
import { formatCurrency, formatFullDate, getCurrencySymbol } from '@/lib/formatters';
import {
  computeEmergencyRunway,
  computeRaiseComparison,
  computeSinkingFundPlan,
  getDefaultHoursPerPaycheck,
  getTopPriorityDebtName,
} from '@/lib/toolsMath';
import type { BillItem, PlannerState, SubKillDecision } from '@/types/planner';

interface ProToolsCollectionProps {
  state: PlannerState;
  summary: PlannerSummary;
  isProUnlocked: boolean;
  subDecisions: Record<string, SubKillDecision>;
  onSubDecisionChange: (billId: string, decision: SubKillDecision) => void;
  onAddSinkingFundBill: (bill: Omit<BillItem, 'id'>) => void;
  onOpenProGate: () => void;
}

interface ProToolGateProps {
  toolNumber: number;
  title: string;
  subtitle: string;
  teaserPill: string;
  icon: React.ReactNode;
  isProUnlocked: boolean;
  onUnlock: () => void;
  children: React.ReactNode;
}

function ProToolGate({
  toolNumber,
  title,
  subtitle,
  teaserPill,
  icon,
  isProUnlocked,
  onUnlock,
  children,
}: ProToolGateProps) {
  return (
    <section className="glass-bento relative overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D4F268]">
              {isProUnlocked ? icon : <Lock className="h-3 w-3" />}
              <span>{isProUnlocked ? `Pro Tool · #${toolNumber}` : `Pro · #${toolNumber}`}</span>
            </span>
            <span className="rounded-full bg-[#D4F268]/60 px-2.5 py-1 text-[11px] font-bold text-[#141312] tabular-nums dark:bg-[#D4F268]/20 dark:text-[#D4F268]">
              {teaserPill}
            </span>
          </div>
          <h3 className="font-display mt-2 text-lg font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE] sm:text-xl">
            {title}
          </h3>
          <p className="mt-0.5 text-xs text-[#5C5852] dark:text-[#B9B2A8]">{subtitle}</p>
        </div>
      </div>

      {isProUnlocked ? (
        <div className="mt-4">{children}</div>
      ) : (
        <div className="relative mt-4 overflow-hidden rounded-[22px] border border-black/8 bg-white/60 p-4 dark:border-white/10 dark:bg-white/[0.03]">
          <div className="pointer-events-none select-none blur-[5px] opacity-65">
            {children}
          </div>
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2.5 bg-[#FAF8F5]/55 p-4 text-center backdrop-blur-[2px] dark:bg-[#141312]/65">
            <button
              type="button"
              onClick={onUnlock}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#141312] px-5 text-xs font-bold text-[#D4F268] shadow-lg transition hover:bg-[#2A2826] active:scale-95 dark:bg-[#D4F268] dark:text-[#141312]"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Unlock Pro Toolkit</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <span className="text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
              Includes all 5 Pro tools + 1-page printable PDF sheet
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

export function ProToolsCollection({
  state,
  summary,
  isProUnlocked,
  subDecisions,
  onSubDecisionChange,
  onAddSinkingFundBill,
  onOpenProGate,
}: ProToolsCollectionProps) {
  const symbol = getCurrencySymbol(state.currency);

  // Tool #2: Sinking Fund State
  const [sfName, setSfName] = useState('Car Registration & Travel');
  const [sfTarget, setSfTarget] = useState('600');
  const [sfDueDate, setSfDueDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 4);
    return d.toISOString().slice(0, 10);
  });
  const [sfAddedToast, setSfAddedToast] = useState(false);

  const sinkingPlan = computeSinkingFundPlan(
    Math.max(0, Number(sfTarget) || 0),
    sfDueDate,
    state.payFrequency
  );

  // Tool #3: Raise / Job-Hop Simulator State
  const [newOfferStr, setNewOfferStr] = useState(() =>
    String(Math.round(state.paycheckAmount * 1.18))
  );
  const [extraCostsStr, setExtraCostsStr] = useState('120');
  const [taxDragStr, setTaxDragStr] = useState('4');

  const raiseResult = computeRaiseComparison(
    state,
    Math.max(0, Number(newOfferStr) || 0),
    Math.max(0, Number(extraCostsStr) || 0),
    Math.max(0, Number(taxDragStr) || 0)
  );

  // Tool #4: Subscription Kill Switch Scripts State
  const recurringSubs = [...state.bills]
    .filter((b) => b.isRecurringSub)
    .sort((a, b) => b.amount - a.amount);
  const [expandedScriptId, setExpandedScriptId] = useState<string | null>(null);
  const [copiedScriptKey, setCopiedScriptKey] = useState<string | null>(null);

  const reclaimedAnnual = recurringSubs.reduce((sum, sub) => {
    const decision = subDecisions[sub.id] ?? 'keep';
    if (decision === 'cancel') return sum + sub.amount * 12;
    if (decision === 'negotiate') return sum + sub.amount * 12 * 0.35;
    return sum;
  }, 0);

  // Tool #5: Emergency Runway State
  const [runwayExtraSave, setRunwayExtraSave] = useState(() =>
    Math.max(50, Math.round(summary.buckets.emergency / 25) * 25 || 250)
  );
  const runway = computeEmergencyRunway(
    state.currentBankBalance,
    state.bills,
    state.debts,
    state.payFrequency,
    runwayExtraSave
  );

  // Tool #6: Payday Transfer Checklist State
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});
  const [cyclesCompleted, setCyclesCompleted] = useState(0);

  const topDebtName = getTopPriorityDebtName(state.debts, state.debtStrategy);
  const checkingHold = summary.totalBillsDueBeforePayday + summary.totalDebtMinimums;
  const checklistSteps = [
    {
      id: 'checking',
      title: `Leave ${formatCurrency(checkingHold, state.currency)} in Checking`,
      detail: 'Covers bills due before payday + debt minimums automatically',
    },
    {
      id: 'investing',
      title: `Move ${formatCurrency(summary.buckets.investing, state.currency)} to Investing`,
      detail: `${summary.buckets.ratios.investingPct}% Safe-to-Spend wealth transfer`,
    },
    {
      id: 'emergency',
      title: `Move ${formatCurrency(summary.buckets.emergency, state.currency)} to Emergency Buffer`,
      detail: `${summary.buckets.ratios.emergencyPct}% high-yield cash reserve`,
    },
    {
      id: 'debt',
      title: `Send ${formatCurrency(summary.buckets.debtExtra, state.currency)} extra toward ${
        topDebtName ?? 'Debt / Sinking Goal'
      }`,
      detail: `${state.debtStrategy === 'avalanche' ? 'Avalanche' : 'Snowball'} priority target`,
    },
  ];

  const handleCopyScript = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback ignored
    }
    setCopiedScriptKey(key);
    window.setTimeout(() => setCopiedScriptKey(null), 2000);
  };

  const hoursDefault = getDefaultHoursPerPaycheck(state.payFrequency);

  return (
    <div className="space-y-5">
      {/* Tool #2: Sinking Fund Target Splitter */}
      <ProToolGate
        toolNumber={2}
        title="Sinking Fund Target Splitter"
        subtitle="Turn irregular bills (car registration, holiday gifts, travel) into an automatic per-paycheck slice."
        teaserPill={`${formatCurrency(sinkingPlan.perPaycheckAmount, state.currency)} / paycheck`}
        icon={<PiggyBank className="h-3.5 w-3.5" />}
        isProUnlocked={isProUnlocked}
        onUnlock={onOpenProGate}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
              Goal / Irregular Bill
            </label>
            <input
              type="text"
              value={sfName}
              onChange={(e) => setSfName(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-black/10 bg-white/85 px-3 text-xs font-semibold text-[#141312] dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
              Target Amount ({symbol})
            </label>
            <input
              type="number"
              min={1}
              value={sfTarget}
              onChange={(e) => setSfTarget(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-black/10 bg-white/85 px-3 text-xs font-bold text-[#141312] tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
              Due Date ({formatFullDate(sfDueDate)})
            </label>
            <input
              type="date"
              value={sfDueDate}
              onChange={(e) => setSfDueDate(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-black/10 bg-white/85 px-3 text-xs font-semibold text-[#141312] tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#141312] p-4 text-white dark:bg-white/10">
          <div>
            <p className="text-[11px] text-white/65">
              Across {sinkingPlan.remainingPaychecks} remaining paychecks ({sinkingPlan.daysUntilDue} days)
            </p>
            <p className="font-display text-xl font-bold text-[#D4F268] tabular-nums">
              Reserve {formatCurrency(sinkingPlan.perPaycheckAmount, state.currency)} / paycheck
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onAddSinkingFundBill({
                name: `Sinking: ${sfName.trim() || 'Target Fund'}`,
                amount: Math.round(sinkingPlan.perPaycheckAmount),
                dueDay: new Date(sfDueDate).getDate() || 15,
                category: 'other',
                isDueBeforePayday: true,
                isRecurringSub: false,
              });
              setSfAddedToast(true);
              window.setTimeout(() => setSfAddedToast(false), 2400);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#D4F268] px-4 text-xs font-bold text-[#141312] transition hover:brightness-95 active:scale-95"
          >
            {sfAddedToast ? <Check className="h-3.5 w-3.5" /> : <PiggyBank className="h-3.5 w-3.5" />}
            <span>{sfAddedToast ? 'Added to Bills!' : 'Reserve in My Bills'}</span>
          </button>
        </div>
      </ProToolGate>

      {/* Tool #3: Raise / Job-Hop / Freelance Reality Check */}
      <ProToolGate
        toolNumber={3}
        title="Raise / Job-Hop / Freelance Reality Check"
        subtitle="Compare your current paycheck against a new offer after extra commute, gear, and tax drag."
        teaserPill={
          raiseResult.netMonthlyGain >= 0
            ? `+${formatCurrency(raiseResult.netMonthlyGain, state.currency)}/mo net`
            : `${formatCurrency(raiseResult.netMonthlyGain, state.currency)}/mo`
        }
        icon={<Briefcase className="h-3.5 w-3.5" />}
        isProUnlocked={isProUnlocked}
        onUnlock={onOpenProGate}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label className="block text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
              New Offer Net / Paycheck ({symbol})
            </label>
            <input
              type="number"
              min={0}
              value={newOfferStr}
              onChange={(e) => setNewOfferStr(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-black/10 bg-white/85 px-3 text-xs font-bold text-[#141312] tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
              Extra Commute/Gear ({symbol}/mo)
            </label>
            <input
              type="number"
              min={0}
              value={extraCostsStr}
              onChange={(e) => setExtraCostsStr(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-black/10 bg-white/85 px-3 text-xs font-bold text-[#141312] tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
              Extra Tax Bracket Drag (%)
            </label>
            <input
              type="number"
              min={0}
              max={50}
              value={taxDragStr}
              onChange={(e) => setTaxDragStr(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-black/10 bg-white/85 px-3 text-xs font-bold text-[#141312] tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-2xl border border-black/8 bg-white/80 p-4 dark:border-white/10 dark:bg-white/[0.04]">
            <p className="text-[11px] font-semibold text-[#8A847C]">Real Net Monthly Gain</p>
            <p className="font-display mt-1 text-2xl font-bold text-[#141312] tabular-nums dark:text-[#D4F268]">
              {raiseResult.netMonthlyGain >= 0 ? '+' : ''}
              {formatCurrency(raiseResult.netMonthlyGain, state.currency)}/mo
            </p>
            <p className="mt-0.5 text-[11px] text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
              {formatCurrency(raiseResult.netAnnualGain, state.currency)}/year real cash difference ({hoursDefault}h cycle)
            </p>
          </div>
          <div className="rounded-2xl bg-[#141312] p-4 text-white dark:bg-white/10">
            <p className="text-[11px] font-semibold text-white/65">
              If 50% (+{formatCurrency(raiseResult.extraTowardDebt, state.currency)}/mo) hits debt
            </p>
            <p className="font-display mt-1 text-2xl font-bold text-[#D4F268] tabular-nums">
              {raiseResult.boostedPayoffLabel}
            </p>
            <p className="mt-0.5 text-[11px] text-white/75 tabular-nums">
              {raiseResult.monthsFasterWithRaise > 0
                ? `${raiseResult.monthsFasterWithRaise} months faster · saves ${formatCurrency(
                    raiseResult.interestSavedWithRaise,
                    state.currency
                  )}`
                : 'Matches current debt-free timeline'}
            </p>
          </div>
        </div>
      </ProToolGate>

      {/* Tool #4: Subscription Kill Switch Queue */}
      <ProToolGate
        toolNumber={4}
        title="Subscription &ldquo;Kill Switch&rdquo; Queue"
        subtitle="Ranked by Annual Drain with one-tap status tags and copy-paste cancellation & retention scripts."
        teaserPill={`${recurringSubs.length} subs · ${formatCurrency(
          summary.subscriptionDrain.annualTotal,
          state.currency
        )}/yr`}
        icon={<Scissors className="h-3.5 w-3.5" />}
        isProUnlocked={isProUnlocked}
        onUnlock={onOpenProGate}
      >
        {reclaimedAnnual > 0 && (
          <div className="mb-3 rounded-2xl bg-[#D4F268] px-4 py-2.5 text-xs font-bold text-[#141312] tabular-nums">
            Reclaiming {formatCurrency(reclaimedAnnual, state.currency)}/year from your Cancel & Negotiate queue
          </div>
        )}

        <div className="space-y-2.5">
          {recurringSubs.length === 0 ? (
            <p className="text-xs text-[#8A847C]">
              No recurring subscriptions flagged in your bills list yet.
            </p>
          ) : (
            recurringSubs.map((sub) => {
              const decision = subDecisions[sub.id] ?? 'keep';
              const isScriptOpen = expandedScriptId === sub.id;
              const cancelScript = `Hi team, please cancel my ${sub.name} subscription effective immediately before the next billing cycle on day ${sub.dueDay}. Please confirm cancellation and ensure no auto-renewal charges are processed. Thank you!`;
              const negotiateScript = `Hi! I've been a loyal ${sub.name} customer, but I'm tightening my monthly budget. Before I cancel my ${formatCurrency(
                sub.amount,
                state.currency
              )}/mo plan, can you apply a 30–50% retention discount or loyalty rate for the next 6–12 months?`;

              return (
                <div
                  key={sub.id}
                  className="rounded-2xl border border-black/8 bg-white/80 p-3.5 dark:border-white/10 dark:bg-white/[0.04]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#141312] dark:text-[#F6F3EE]">
                        {sub.name}
                      </p>
                      <p className="text-[11px] font-semibold text-[#8A847C] tabular-nums">
                        {formatCurrency(sub.amount, state.currency)}/mo ·{' '}
                        <span className="text-[#141312] dark:text-[#D4F268]">
                          {formatCurrency(sub.amount * 12, state.currency)}/yr drain
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {(['keep', 'negotiate', 'cancel'] as SubKillDecision[]).map((opt) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => onSubDecisionChange(sub.id, opt)}
                          className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                            decision === opt
                              ? opt === 'cancel'
                                ? 'bg-red-600 text-white'
                                : opt === 'negotiate'
                                ? 'bg-[#D4F268] text-[#141312]'
                                : 'bg-[#141312] text-white'
                              : 'bg-black/6 text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]'
                          }`}
                        >
                          {opt === 'cancel' ? 'Cancel' : opt}
                        </button>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedScriptId(isScriptOpen ? null : sub.id)
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-black/10 px-2.5 py-1 text-[11px] font-semibold text-[#141312] dark:border-white/15 dark:text-[#F6F3EE]"
                      >
                        <FileText className="h-3 w-3" />
                        <span>{isScriptOpen ? 'Hide Scripts' : 'Scripts'}</span>
                      </button>
                    </div>
                  </div>

                  {isScriptOpen && (
                    <div className="mt-3 grid grid-cols-1 gap-2.5 border-t border-black/8 pt-3 dark:border-white/10 sm:grid-cols-2">
                      <div className="rounded-xl bg-[#F4EFEA] p-3 text-[11px] dark:bg-[#141312]">
                        <div className="flex items-center justify-between font-bold text-[#141312] dark:text-[#D4F268]">
                          <span>Cancel Script</span>
                          <button
                            type="button"
                            onClick={() => handleCopyScript(`c-${sub.id}`, cancelScript)}
                            className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] text-[#141312]"
                          >
                            {copiedScriptKey === `c-${sub.id}` ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedScriptKey === `c-${sub.id}` ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
                          {cancelScript}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#F4EFEA] p-3 text-[11px] dark:bg-[#141312]">
                        <div className="flex items-center justify-between font-bold text-[#141312] dark:text-[#D4F268]">
                          <span>Negotiation Script</span>
                          <button
                            type="button"
                            onClick={() => handleCopyScript(`n-${sub.id}`, negotiateScript)}
                            className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-[10px] text-[#141312]"
                          >
                            {copiedScriptKey === `n-${sub.id}` ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedScriptKey === `n-${sub.id}` ? 'Copied' : 'Copy'}</span>
                          </button>
                        </div>
                        <p className="mt-1.5 leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
                          {negotiateScript}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </ProToolGate>

      {/* Tool #5: Emergency Runway Countdown */}
      <ProToolGate
        toolNumber={5}
        title="Emergency Runway Countdown"
        subtitle="Measures survival weeks using only your current cash balance + bare-minimum bills & debt minimums."
        teaserPill={`${runway.runwayWeeks} weeks runway`}
        icon={<ShieldCheck className="h-3.5 w-3.5" />}
        isProUnlocked={isProUnlocked}
        onUnlock={onOpenProGate}
      >
        <div className="rounded-2xl bg-[#141312] p-4 text-white dark:bg-white/10">
          <p className="text-xs text-white/70">
            If your income stopped today (survival burn{' '}
            {formatCurrency(runway.monthlySurvivalBurn, state.currency)}/mo):
          </p>
          <p className="font-display mt-1 text-2xl font-bold text-[#D4F268] tabular-nums">
            You survive {runway.runwayWeeks} weeks ({runway.runwayMonths} months)
          </p>
        </div>

        <div className="mt-4 rounded-2xl border border-black/8 bg-white/80 p-4 dark:border-white/10 dark:bg-white/[0.04]">
          <div className="flex items-center justify-between text-xs font-bold text-[#141312] dark:text-[#F6F3EE]">
            <span>Emergency savings / paycheck</span>
            <span className="tabular-nums text-[#141312] dark:text-[#D4F268]">
              {formatCurrency(runwayExtraSave, state.currency)} / paycheck
            </span>
          </div>
          <input
            type="range"
            min={50}
            max={1500}
            step={25}
            value={runwayExtraSave}
            onChange={(e) => setRunwayExtraSave(Number(e.target.value))}
            className="xelo-slider mt-3"
          />
          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-xl bg-black/[0.04] p-3 dark:bg-white/[0.06]">
              <p className="text-[11px] text-[#8A847C]">
                3-Month Goal ({formatCurrency(runway.target3MonthsAmount, state.currency)})
              </p>
              <p className="font-display mt-0.5 text-base font-bold text-[#141312] tabular-nums dark:text-white">
                {runway.paychecksTo3Months === 0
                  ? 'Already Funded!'
                  : `${runway.paychecksTo3Months} paychecks`}
              </p>
            </div>
            <div className="rounded-xl bg-black/[0.04] p-3 dark:bg-white/[0.06]">
              <p className="text-[11px] text-[#8A847C]">
                6-Month Goal ({formatCurrency(runway.target6MonthsAmount, state.currency)})
              </p>
              <p className="font-display mt-0.5 text-base font-bold text-[#141312] tabular-nums dark:text-white">
                {runway.paychecksTo6Months === 0
                  ? 'Already Funded!'
                  : `${runway.paychecksTo6Months} paychecks`}
              </p>
            </div>
          </div>
        </div>
      </ProToolGate>

      {/* Tool #6: Payday Transfer Checklist (Execution Mode) */}
      <ProToolGate
        toolNumber={6}
        title="Payday Transfer Checklist (Execution Mode)"
        subtitle="Your finished split turned into a 4-step payday morning transfer runbook."
        teaserPill={`${Object.values(checkedSteps).filter(Boolean).length}/4 done`}
        icon={<CheckSquare className="h-3.5 w-3.5" />}
        isProUnlocked={isProUnlocked}
        onUnlock={onOpenProGate}
      >
        <div className="space-y-2">
          {checklistSteps.map((step) => {
            const done = Boolean(checkedSteps[step.id]);
            return (
              <button
                key={step.id}
                type="button"
                onClick={() =>
                  setCheckedSteps((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                }
                className={`flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition ${
                  done
                    ? 'border-[#D4F268] bg-[#D4F268]/30 dark:bg-[#D4F268]/15'
                    : 'border-black/8 bg-white/80 dark:border-white/10 dark:bg-white/[0.04]'
                }`}
              >
                {done ? (
                  <CheckSquare className="h-5 w-5 shrink-0 text-[#141312] dark:text-[#D4F268]" />
                ) : (
                  <Square className="h-5 w-5 shrink-0 text-[#8A847C]" />
                )}
                <div>
                  <p
                    className={`text-sm font-bold tabular-nums ${
                      done
                        ? 'line-through opacity-75 text-[#141312] dark:text-white'
                        : 'text-[#141312] dark:text-[#F6F3EE]'
                    }`}
                  >
                    {step.title}
                  </p>
                  <p className="text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">{step.detail}</p>
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#8A847C]">
            Cycles completed locally: <strong>{cyclesCompleted}</strong>
          </span>
          <button
            type="button"
            onClick={() => {
              setCheckedSteps({});
              setCyclesCompleted((c) => c + 1);
            }}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#141312] px-4 text-xs font-bold text-[#D4F268] transition hover:bg-[#2A2826] active:scale-95"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Complete Cycle & Reset</span>
          </button>
        </div>
      </ProToolGate>
    </div>
  );
}
