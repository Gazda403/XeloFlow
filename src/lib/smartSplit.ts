import {
  getAnnualSubscriptionDrain,
  getAvailableCashPool,
  getDaysUntilPayday,
  getSafeToSpendPerDay,
  getSafeToSpendTotal,
  getTotalBillsDueBeforePayday,
  getTotalDebtMinimums,
  normalizeSplitRatios,
} from './calculations.ts';
import type {
  DebtStrategy,
  PayFrequency,
  PlannerState,
  SmartSplitProfile,
  SplitRatios,
} from '@/types/planner';

export interface SmartSplitRecommendation {
  ratios: SplitRatios;
  recommendedStrategy: DebtStrategy;
  recommendedExtraDebtPerMonth: number;
  headline: string;
  personaBadge: string;
  insights: string[];
}

const GOAL_BASE_WEIGHTS: Record<SmartSplitProfile['primaryGoal'], SplitRatios> = {
  crush_debt: { investingPct: 10, emergencyPct: 14, debtExtraPct: 52, funPct: 24 },
  build_safety: { investingPct: 12, emergencyPct: 54, debtExtraPct: 12, funPct: 22 },
  grow_wealth: { investingPct: 50, emergencyPct: 14, debtExtraPct: 12, funPct: 24 },
  balanced_life: { investingPct: 24, emergencyPct: 18, debtExtraPct: 18, funPct: 40 },
};

const GOAL_META: Record<
  SmartSplitProfile['primaryGoal'],
  { badge: string; headline: string }
> = {
  crush_debt: {
    badge: 'Debt-Eliminator Mode',
    headline: 'Heavy principal attack while protecting bills and sanity.',
  },
  build_safety: {
    badge: 'Fortress Buffer Mode',
    headline: 'Front-loading liquid cash so surprises never trigger overdrafts.',
  },
  grow_wealth: {
    badge: 'Compound Growth Mode',
    headline: 'Maximizing long-term investing velocity on every paycheck.',
  },
  balanced_life: {
    badge: 'Balanced Flow Mode',
    headline: 'Steady wealth + debt progress with room for guilt-free living.',
  },
};

function paychecksPerMonth(freq: PayFrequency): number {
  switch (freq) {
    case 'weekly':
      return 4.33;
    case 'biweekly':
      return 2.165;
    case 'semimonthly':
      return 2;
    case 'monthly':
      return 1;
  }
}

export function generateSmartSplit(
  state: PlannerState,
  profile: SmartSplitProfile
): SmartSplitRecommendation {
  const base = { ...GOAL_BASE_WEIGHTS[profile.primaryGoal] };

  // 1. Adjust for emergency cushion status
  if (profile.cushionLevel === 'starter') {
    base.emergencyPct += 16;
    base.investingPct = Math.max(4, base.investingPct - 8);
    base.funPct = Math.max(10, base.funPct - 8);
  } else if (profile.cushionLevel === 'growing') {
    base.emergencyPct += 6;
    base.funPct = Math.max(12, base.funPct - 6);
  } else {
    // solid 3-6+ months
    const freed = Math.min(10, Math.max(0, base.emergencyPct - 6));
    base.emergencyPct -= freed;
    base.investingPct += Math.round(freed * 0.6);
    base.debtExtraPct += freed - Math.round(freed * 0.6);
  }

  // 2. Adjust for lifestyle preference
  if (profile.lifestyleMode === 'monk') {
    const trimmed = Math.min(14, Math.max(0, base.funPct - 10));
    base.funPct -= trimmed;
    if (profile.primaryGoal === 'grow_wealth') {
      base.investingPct += trimmed;
    } else {
      base.debtExtraPct += Math.round(trimmed * 0.65);
      base.investingPct += trimmed - Math.round(trimmed * 0.65);
    }
  } else if (profile.lifestyleMode === 'flexible') {
    base.funPct += 12;
    base.investingPct = Math.max(5, base.investingPct - 6);
    base.debtExtraPct = Math.max(5, base.debtExtraPct - 6);
  }

  // 3. Data-aware adjustments from real bills & debts
  const activeDebts = state.debts.filter((d) => d.balance > 0.01);
  const highestApr = activeDebts.reduce((max, d) => Math.max(max, d.apr), 0);
  const smallestBalance = activeDebts.reduce(
    (min, d) => Math.min(min, d.balance),
    Infinity
  );

  const availablePool = getAvailableCashPool(
    state.paycheckAmount,
    state.currentBankBalance,
    state.includeCurrentBalance
  );
  const billsDue = getTotalBillsDueBeforePayday(state.bills);
  const debtMins = getTotalDebtMinimums(state.debts);
  const safeToSpend = getSafeToSpendTotal(availablePool, billsDue, debtMins);
  const days = getDaysUntilPayday(state.nextPaydayDate);
  const perDay = getSafeToSpendPerDay(safeToSpend, days);
  const subDrain = getAnnualSubscriptionDrain(state.bills);

  const insights: string[] = [];

  if (activeDebts.length === 0) {
    // Zero debt -> reallocate debtExtraPct to investing & emergency!
    base.investingPct += Math.round(base.debtExtraPct * 0.7);
    base.emergencyPct += Math.round(base.debtExtraPct * 0.3);
    base.debtExtraPct = 0;
    insights.push(
      'Zero active debts detected — 100% of your extra debt slice was redirected into wealth & cash reserves.'
    );
  } else if (highestApr >= 18) {
    if (profile.primaryGoal !== 'build_safety') {
      base.debtExtraPct += 8;
      base.funPct = Math.max(10, base.funPct - 8);
    }
    insights.push(
      `High-APR alert (${highestApr.toFixed(1)}%): shifted extra weight to debt payoff to outpace compounding interest.`
    );
  }

  if (availablePool > 0 && safeToSpend < availablePool * 0.28) {
    base.emergencyPct += 6;
    base.investingPct = Math.max(4, base.investingPct - 6);
    insights.push(
      `Tight cycle buffer (${Math.round(perDay)}/day): reinforced Emergency Buffer to prevent mid-cycle overdrafts.`
    );
  }

  if (subDrain.annualTotal >= 600) {
    insights.push(
      `Subscription scan: cutting half of your ${subDrain.count} recurring subs frees ~${Math.round(
        subDrain.monthlyTotal / 2
      )}/mo right back into your Safe-to-Spend.`
    );
  }

  const recommendedStrategy: DebtStrategy =
    highestApr >= 15 || activeDebts.length <= 1
      ? 'avalanche'
      : smallestBalance <= 1500
      ? 'snowball'
      : 'avalanche';

  if (activeDebts.length > 1) {
    insights.push(
      recommendedStrategy === 'avalanche'
        ? `Recommended Avalanche: targets your ${highestApr.toFixed(1)}% APR balance first to minimize total interest.`
        : `Recommended Snowball: knocks out your smallest balance first for an immediate cashflow win.`
    );
  }

  const ratios = normalizeSplitRatios(base);
  const cycleExtraDebt = (safeToSpend * ratios.debtExtraPct) / 100;
  const monthlyExtraDebt = Math.min(
    2000,
    Math.max(0, Math.round((cycleExtraDebt * paychecksPerMonth(state.payFrequency)) / 25) * 25)
  );

  return {
    ratios,
    recommendedStrategy,
    recommendedExtraDebtPerMonth: monthlyExtraDebt,
    headline: GOAL_META[profile.primaryGoal].headline,
    personaBadge: GOAL_META[profile.primaryGoal].badge,
    insights: insights.slice(0, 3),
  };
}
