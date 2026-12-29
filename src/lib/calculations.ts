import type {
  BillItem,
  DebtItem,
  DebtStrategy,
  PlannerState,
  SplitRatios,
} from '@/types/planner';

const MAX_DEBT_MONTHS = 360;

export interface AutoSplitBuckets {
  investing: number;
  emergency: number;
  debtExtra: number;
  fun: number;
  ratios: SplitRatios;
}

export interface DebtSchedulePoint {
  month: number;
  label: string;
  minimumsOnlyBalance: number;
  strategyBalance: number;
}

export interface DebtSimulationResult {
  payoffDate: Date;
  payoffLabel: string;
  monthsToPayoff: number;
  totalInterestPaid: number;
  minimumsMonthsToPayoff: number;
  minimumsTotalInterest: number;
  monthsSaved: number;
  interestSaved: number;
  cappedAtMaxMonths: boolean;
  schedule: DebtSchedulePoint[];
  orderedDebtNames: string[];
}

export interface SubscriptionDrainSummary {
  monthlyTotal: number;
  annualTotal: number;
  count: number;
}

export interface PlannerSummary {
  daysUntilPayday: number;
  totalBillsDueBeforePayday: number;
  totalAllBills: number;
  totalDebtMinimums: number;
  availableCashPool: number;
  safeToSpendTotal: number;
  safeToSpendPerDay: number;
  buckets: AutoSplitBuckets;
  subscriptionDrain: SubscriptionDrainSummary;
  debtSimulation: DebtSimulationResult;
}

/**
 * Parse YYYY-MM-DD in local time to prevent UTC day-shift bugs across timezones.
 */
export function parseLocalISODate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

export function getDaysUntilPayday(
  nextPaydayDate: string,
  referenceDate: Date = new Date()
): number {
  const target = parseLocalISODate(nextPaydayDate);
  if (!target) return 1;

  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const diffMs = target.getTime() - todayStart.getTime();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  return Math.max(1, diffDays);
}

export function getTotalBillsDueBeforePayday(bills: BillItem[]): number {
  return bills.reduce((sum, bill) => {
    if (!bill.isDueBeforePayday) return sum;
    return sum + Math.max(0, Number(bill.amount) || 0);
  }, 0);
}

export function getTotalAllBills(bills: BillItem[]): number {
  return bills.reduce((sum, bill) => sum + Math.max(0, Number(bill.amount) || 0), 0);
}

export function getTotalDebtMinimums(debts: DebtItem[]): number {
  return debts.reduce((sum, debt) => sum + Math.max(0, Number(debt.minPayment) || 0), 0);
}

export function getAvailableCashPool(
  paycheckAmount: number,
  currentBankBalance: number,
  includeCurrentBalance: boolean
): number {
  const paycheck = Math.max(0, Number(paycheckAmount) || 0);
  const balance = includeCurrentBalance ? Number(currentBankBalance) || 0 : 0;
  return Math.max(0, paycheck + balance);
}

export function getSafeToSpendTotal(
  availableCashPool: number,
  totalBillsDueBeforePayday: number,
  totalDebtMinimums: number
): number {
  return Math.max(0, availableCashPool - totalBillsDueBeforePayday - totalDebtMinimums);
}

export function getSafeToSpendPerDay(
  safeToSpendTotal: number,
  daysUntilPayday: number
): number {
  return safeToSpendTotal / Math.max(1, daysUntilPayday);
}

export function normalizeSplitRatios(ratios: SplitRatios): SplitRatios {
  const keys: Array<keyof SplitRatios> = [
    'investingPct',
    'emergencyPct',
    'debtExtraPct',
    'funPct',
  ];
  const clamped = {
    investingPct: Math.max(0, Number(ratios.investingPct) || 0),
    emergencyPct: Math.max(0, Number(ratios.emergencyPct) || 0),
    debtExtraPct: Math.max(0, Number(ratios.debtExtraPct) || 0),
    funPct: Math.max(0, Number(ratios.funPct) || 0),
  };

  const total =
    clamped.investingPct +
    clamped.emergencyPct +
    clamped.debtExtraPct +
    clamped.funPct;

  if (total <= 0) {
    return { investingPct: 25, emergencyPct: 25, debtExtraPct: 25, funPct: 25 };
  }

  const normalized = {
    investingPct: Math.round((clamped.investingPct / total) * 100),
    emergencyPct: Math.round((clamped.emergencyPct / total) * 100),
    debtExtraPct: Math.round((clamped.debtExtraPct / total) * 100),
    funPct: Math.round((clamped.funPct / total) * 100),
  };

  const sumAfterRound =
    normalized.investingPct +
    normalized.emergencyPct +
    normalized.debtExtraPct +
    normalized.funPct;

  if (sumAfterRound !== 100) {
    let largestKey: keyof SplitRatios = 'funPct';
    for (const k of keys) {
      if (normalized[k] > normalized[largestKey]) {
        largestKey = k;
      }
    }
    normalized[largestKey] = Math.max(0, normalized[largestKey] + (100 - sumAfterRound));
  }

  return normalized;
}

/**
 * Rebalances the remaining 3 split buckets when one slider moves so all 4 always sum to 100%.
 */
export function rebalanceSplitRatios(
  current: SplitRatios,
  changedKey: keyof SplitRatios,
  rawNextValue: number
): SplitRatios {
  const nextVal = Math.max(0, Math.min(100, Math.round(rawNextValue)));
  const remaining = 100 - nextVal;
  const allKeys: Array<keyof SplitRatios> = [
    'investingPct',
    'emergencyPct',
    'debtExtraPct',
    'funPct',
  ];
  const otherKeys = allKeys.filter((k) => k !== changedKey);
  const otherSum = otherKeys.reduce((acc, k) => acc + Math.max(0, current[k]), 0);

  const updated: SplitRatios = {
    ...current,
    [changedKey]: nextVal,
  };

  if (otherSum <= 0) {
    const base = Math.floor(remaining / otherKeys.length);
    let remainder = remaining - base * otherKeys.length;
    for (const k of otherKeys) {
      updated[k] = base + (remainder > 0 ? 1 : 0);
      if (remainder > 0) remainder -= 1;
    }
    return updated;
  }

  let runningSum = nextVal;
  otherKeys.forEach((k, index) => {
    if (index === otherKeys.length - 1) {
      updated[k] = Math.max(0, 100 - runningSum);
    } else {
      const share = Math.round((Math.max(0, current[k]) / otherSum) * remaining);
      updated[k] = Math.max(0, share);
      runningSum += updated[k];
    }
  });

  return normalizeSplitRatios(updated);
}

export function getAutoSplitBuckets(
  safeToSpendTotal: number,
  ratios: SplitRatios
): AutoSplitBuckets {
  const normalized = normalizeSplitRatios(ratios);
  return {
    investing: (safeToSpendTotal * normalized.investingPct) / 100,
    emergency: (safeToSpendTotal * normalized.emergencyPct) / 100,
    debtExtra: (safeToSpendTotal * normalized.debtExtraPct) / 100,
    fun: (safeToSpendTotal * normalized.funPct) / 100,
    ratios: normalized,
  };
}

export function getAnnualSubscriptionDrain(bills: BillItem[]): SubscriptionDrainSummary {
  const subs = bills.filter((b) => b.isRecurringSub);
  const monthlyTotal = subs.reduce((sum, b) => sum + Math.max(0, Number(b.amount) || 0), 0);
  return {
    monthlyTotal,
    annualTotal: monthlyTotal * 12,
    count: subs.length,
  };
}

interface InternalDebt {
  id: string;
  name: string;
  balance: number;
  apr: number;
  minPayment: number;
}

function runAmortization(
  debts: DebtItem[],
  strategy: DebtStrategy,
  extraPerMonth: number,
  rollFreedMinimums: boolean
): {
  months: number;
  totalInterest: number;
  capped: boolean;
  balancesByMonth: number[];
} {
  const activeDebts: InternalDebt[] = debts
    .map((d) => ({
      id: d.id,
      name: d.name,
      balance: Math.max(0, Number(d.balance) || 0),
      apr: Math.max(0, Number(d.apr) || 0),
      minPayment: Math.max(0, Number(d.minPayment) || 0),
    }))
    .filter((d) => d.balance > 0.01);

  if (activeDebts.length === 0) {
    return { months: 0, totalInterest: 0, capped: false, balancesByMonth: [0] };
  }

  const totalInitialMinimums = activeDebts.reduce((s, d) => s + d.minPayment, 0);
  const monthlyBudget = totalInitialMinimums + Math.max(0, extraPerMonth);

  const initialTotal = activeDebts.reduce((s, d) => s + d.balance, 0);
  const balancesByMonth: number[] = [Math.round(initialTotal * 100) / 100];

  let totalInterest = 0;
  let months = 0;

  while (months < MAX_DEBT_MONTHS) {
    const remainingActive = activeDebts.filter((d) => d.balance > 0.01);
    if (remainingActive.length === 0) break;

    months += 1;

    // 1. Accrue monthly interest
    for (const debt of remainingActive) {
      const monthlyRate = debt.apr / 100 / 12;
      const interest = debt.balance * monthlyRate;
      debt.balance += interest;
      totalInterest += interest;
    }

    // 2. Pay minimum payments
    let spentThisMonth = 0;
    for (const debt of remainingActive) {
      const payment = Math.min(debt.balance, debt.minPayment);
      debt.balance -= payment;
      spentThisMonth += payment;
    }

    // 3. Apply extra budget (+ freed minimums if rolling over)
    let availableExtra = rollFreedMinimums
      ? Math.max(0, monthlyBudget - spentThisMonth)
      : Math.max(0, extraPerMonth);

    if (availableExtra > 0.001) {
      const prioritized = activeDebts
        .filter((d) => d.balance > 0.01)
        .sort((a, b) => {
          if (strategy === 'avalanche') {
            if (b.apr !== a.apr) return b.apr - a.apr;
            return a.balance - b.balance;
          }
          if (a.balance !== b.balance) return a.balance - b.balance;
          return b.apr - a.apr;
        });

      for (const target of prioritized) {
        if (availableExtra <= 0.001) break;
        const extraPayment = Math.min(target.balance, availableExtra);
        target.balance -= extraPayment;
        availableExtra -= extraPayment;
      }
    }

    const totalRemaining = activeDebts.reduce((s, d) => s + Math.max(0, d.balance), 0);
    balancesByMonth.push(Math.round(totalRemaining * 100) / 100);

    if (totalRemaining <= 0.01) {
      break;
    }
  }

  const stillRemaining = activeDebts.some((d) => d.balance > 0.01);
  return {
    months,
    totalInterest: Math.round(totalInterest * 100) / 100,
    capped: stillRemaining && months >= MAX_DEBT_MONTHS,
    balancesByMonth,
  };
}

function addMonths(baseDate: Date, monthsToAdd: number): Date {
  return new Date(baseDate.getFullYear(), baseDate.getMonth() + monthsToAdd, 1);
}

function formatShortMonth(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: '2-digit',
  }).format(date);
}

export function simulateDebtPayoff(
  debts: DebtItem[],
  strategy: DebtStrategy,
  extraDebtPerMonth: number,
  referenceDate: Date = new Date()
): DebtSimulationResult {
  const minRun = runAmortization(debts, strategy, 0, false);
  const strategyRun = runAmortization(debts, strategy, extraDebtPerMonth, true);

  const payoffDate = addMonths(referenceDate, strategyRun.months);
  const payoffLabel =
    strategyRun.months === 0
      ? 'Debt-Free Now'
      : new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' }).format(payoffDate);

  const maxLen = Math.max(minRun.balancesByMonth.length, strategyRun.balancesByMonth.length);
  const schedule: DebtSchedulePoint[] = [];

  for (let i = 0; i < maxLen; i++) {
    const pointDate = addMonths(referenceDate, i);
    schedule.push({
      month: i,
      label: i === 0 ? 'Now' : formatShortMonth(pointDate),
      minimumsOnlyBalance: minRun.balancesByMonth[i] ?? 0,
      strategyBalance: strategyRun.balancesByMonth[i] ?? 0,
    });
  }

  const orderedDebtNames = [...debts]
    .filter((d) => d.balance > 0)
    .sort((a, b) => {
      if (strategy === 'avalanche') {
        if (b.apr !== a.apr) return b.apr - a.apr;
        return a.balance - b.balance;
      }
      if (a.balance !== b.balance) return a.balance - b.balance;
      return b.apr - a.apr;
    })
    .map((d) => d.name);

  return {
    payoffDate,
    payoffLabel,
    monthsToPayoff: strategyRun.months,
    totalInterestPaid: strategyRun.totalInterest,
    minimumsMonthsToPayoff: minRun.months,
    minimumsTotalInterest: minRun.totalInterest,
    monthsSaved: Math.max(0, minRun.months - strategyRun.months),
    interestSaved: Math.max(
      0,
      Math.round((minRun.totalInterest - strategyRun.totalInterest) * 100) / 100
    ),
    cappedAtMaxMonths: strategyRun.capped,
    schedule,
    orderedDebtNames,
  };
}

export function computePlannerSummary(
  state: PlannerState,
  referenceDate: Date = new Date()
): PlannerSummary {
  const daysUntilPayday = getDaysUntilPayday(state.nextPaydayDate, referenceDate);
  const totalBillsDueBeforePayday = getTotalBillsDueBeforePayday(state.bills);
  const totalAllBills = getTotalAllBills(state.bills);
  const totalDebtMinimums = getTotalDebtMinimums(state.debts);
  const availableCashPool = getAvailableCashPool(
    state.paycheckAmount,
    state.currentBankBalance,
    state.includeCurrentBalance
  );
  const safeToSpendTotal = getSafeToSpendTotal(
    availableCashPool,
    totalBillsDueBeforePayday,
    totalDebtMinimums
  );
  const safeToSpendPerDay = getSafeToSpendPerDay(safeToSpendTotal, daysUntilPayday);
  const buckets = getAutoSplitBuckets(safeToSpendTotal, state.splitRatios);
  const subscriptionDrain = getAnnualSubscriptionDrain(state.bills);
  const debtSimulation = simulateDebtPayoff(
    state.debts,
    state.debtStrategy,
    state.extraDebtPerMonth,
    referenceDate
  );

  return {
    daysUntilPayday,
    totalBillsDueBeforePayday,
    totalAllBills,
    totalDebtMinimums,
    availableCashPool,
    safeToSpendTotal,
    safeToSpendPerDay,
    buckets,
    subscriptionDrain,
    debtSimulation,
  };
}

export interface ImpulseCheckResult {
  purchaseAmount: number;
  remainingTotal: number;
  newDailyAllowance: number;
  dailyDelta: number;
  shortfall: number;
  status: 'fits_today' | 'fits_cycle' | 'overdraft_risk';
}

export function computeImpulseCheck(
  safeToSpendTotal: number,
  daysUntilPayday: number,
  purchaseAmount: number
): ImpulseCheckResult {
  const safeDays = Math.max(1, daysUntilPayday);
  const currentDaily = safeToSpendTotal / safeDays;
  const cleanPurchase = Math.max(0, Number(purchaseAmount) || 0);
  const rawRemaining = safeToSpendTotal - cleanPurchase;
  const remainingTotal = Math.max(0, rawRemaining);
  const newDailyAllowance = remainingTotal / safeDays;
  const shortfall = rawRemaining < 0 ? Math.abs(rawRemaining) : 0;

  let status: ImpulseCheckResult['status'] = 'fits_cycle';
  if (rawRemaining < 0) {
    status = 'overdraft_risk';
  } else if (cleanPurchase <= currentDaily) {
    status = 'fits_today';
  }

  return {
    purchaseAmount: cleanPurchase,
    remainingTotal,
    newDailyAllowance,
    dailyDelta: Math.max(0, currentDaily - newDailyAllowance),
    shortfall,
    status,
  };
}

export interface BillCollisionAlert {
  severity: 'danger' | 'warning';
  title: string;
  detail: string;
}

export function detectPaycheckBillCollision(
  availableCashPool: number,
  totalBillsDueBeforePayday: number,
  totalDebtMinimums: number,
  bills: BillItem[]
): BillCollisionAlert | null {
  const totalObligations = totalBillsDueBeforePayday + totalDebtMinimums;
  if (availableCashPool <= 0 && totalObligations > 0) {
    return {
      severity: 'danger',
      title: 'Zero cash pool for upcoming bills',
      detail: 'Add your paycheck or bank balance to cover your upcoming due bills.',
    };
  }

  if (totalObligations > availableCashPool) {
    const gap = totalObligations - availableCashPool;
    return {
      severity: 'danger',
      title: 'Overdraft Collision Detected',
      detail: `Your due bills + debt minimums exceed your cash pool by ${Math.round(
        gap
      ).toLocaleString()}. Toggle off non-essential subscriptions or include your bank balance.`,
    };
  }

  const dueBills = bills.filter((b) => b.isDueBeforePayday && b.amount > 0);
  if (dueBills.length === 0 || availableCashPool <= 0) return null;

  const largestDueBill = dueBills.reduce((max, b) => (b.amount > max.amount ? b : max));
  const shareOfPool = largestDueBill.amount / availableCashPool;
  const remainingAfterAll = availableCashPool - totalObligations;

  if (shareOfPool >= 0.35 || remainingAfterAll < availableCashPool * 0.25) {
    return {
      severity: 'warning',
      title: `Heavy Bill Collision: ${largestDueBill.name} (Day ${largestDueBill.dueDay})`,
      detail: `${largestDueBill.name} alone takes ${Math.round(
        shareOfPool * 100
      )}% of this cycle's cash pool—leaving tighter daily headroom before payday.`,
    };
  }

  return null;
}

export interface DebtMinimumTrapInfo {
  monthlyInterest: number;
  principalPaid: number;
  interestSharePct: number;
  isTrap: boolean;
}

export function computeDebtMinimumTrap(debt: DebtItem): DebtMinimumTrapInfo {
  const balance = Math.max(0, Number(debt.balance) || 0);
  const apr = Math.max(0, Number(debt.apr) || 0);
  const minPayment = Math.max(0, Number(debt.minPayment) || 0);

  const monthlyInterest = (balance * (apr / 100)) / 12;
  const principalPaid = Math.max(0, minPayment - monthlyInterest);
  const interestSharePct =
    minPayment > 0 ? Math.min(100, Math.round((monthlyInterest / minPayment) * 100)) : 0;

  return {
    monthlyInterest,
    principalPaid,
    interestSharePct,
    isTrap: apr >= 15 && balance > 0 && monthlyInterest > 0,
  };
}
