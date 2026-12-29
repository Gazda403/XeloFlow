import {
  computeImpulseCheck,
  getDaysUntilPayday,
  getTotalDebtMinimums,
  simulateDebtPayoff,
} from './calculations.ts';
import type {
  BillItem,
  DebtItem,
  DebtStrategy,
  PayFrequency,
  PlannerState,
} from '../types/planner.ts';

export function getDefaultHoursPerPaycheck(freq: PayFrequency): number {
  switch (freq) {
    case 'weekly':
      return 40;
    case 'biweekly':
      return 80;
    case 'semimonthly':
      return 86.7;
    case 'monthly':
      return 173.3;
  }
}

export function getPaychecksPerMonth(freq: PayFrequency): number {
  switch (freq) {
    case 'weekly':
      return 4.333;
    case 'biweekly':
      return 2.167;
    case 'semimonthly':
      return 2;
    case 'monthly':
      return 1;
  }
}

export function getDaysPerPaycheck(freq: PayFrequency): number {
  switch (freq) {
    case 'weekly':
      return 7;
    case 'biweekly':
      return 14;
    case 'semimonthly':
      return 15.2;
    case 'monthly':
      return 30.4;
  }
}

export interface ImpulsePauseMetrics {
  price: number;
  hoursWorked: number;
  currentDailyAllowance: number;
  newDailyAllowance: number;
  dailyDelta: number;
  shortfall: number;
  status: 'fits_today' | 'fits_cycle' | 'overdraft_risk';
  debtDelayDays: number;
}

export function computeImpulsePauseMetrics(
  state: PlannerState,
  safeToSpendTotal: number,
  daysUntilPayday: number,
  price: number,
  hoursPerPaycheck: number,
  referenceDate: Date = new Date()
): ImpulsePauseMetrics {
  const cleanPrice = Math.max(0, Number(price) || 0);
  const cleanHours = Math.max(1, Number(hoursPerPaycheck) || 80);
  const hourlyRate = Math.max(0, state.paycheckAmount) / cleanHours;
  const hoursWorked = hourlyRate > 0 ? cleanPrice / hourlyRate : 0;

  const currentDailyAllowance = safeToSpendTotal / Math.max(1, daysUntilPayday);
  const basic = computeImpulseCheck(safeToSpendTotal, daysUntilPayday, cleanPrice);

  let debtDelayDays = 0;
  const activeDebts = state.debts.filter((d) => d.balance > 0.01);
  if (cleanPrice > 0 && activeDebts.length > 0) {
    // Compare baseline payoff vs. adding the impulse cost onto the priority debt
    const baseline = simulateDebtPayoff(
      activeDebts,
      state.debtStrategy,
      state.extraDebtPerMonth,
      referenceDate
    );

    const ordered = [...activeDebts].sort((a, b) =>
      state.debtStrategy === 'avalanche' ? b.apr - a.apr : a.balance - b.balance
    );
    const targetId = ordered[0].id;
    const delayedDebts = activeDebts.map((d) =>
      d.id === targetId ? { ...d, balance: d.balance + cleanPrice } : d
    );
    const delayed = simulateDebtPayoff(
      delayedDebts,
      state.debtStrategy,
      state.extraDebtPerMonth,
      referenceDate
    );

    const monthDiff = Math.max(0, delayed.monthsToPayoff - baseline.monthsToPayoff);
    const monthlyVelocity =
      getTotalDebtMinimums(activeDebts) + Math.max(0, state.extraDebtPerMonth);

    if (monthDiff > 0) {
      debtDelayDays = Math.round(monthDiff * 30.4);
    } else if (monthlyVelocity > 0) {
      debtDelayDays = Math.max(1, Math.round((cleanPrice / monthlyVelocity) * 30.4));
    }
  }

  return {
    price: cleanPrice,
    hoursWorked: Math.round(hoursWorked * 10) / 10,
    currentDailyAllowance,
    newDailyAllowance: basic.newDailyAllowance,
    dailyDelta: basic.dailyDelta,
    shortfall: basic.shortfall,
    status: basic.status,
    debtDelayDays,
  };
}

export interface SinkingFundResult {
  daysUntilDue: number;
  remainingPaychecks: number;
  perPaycheckAmount: number;
  perMonthAmount: number;
}

export function computeSinkingFundPlan(
  targetAmount: number,
  dueDateISO: string,
  payFrequency: PayFrequency,
  referenceDate: Date = new Date()
): SinkingFundResult {
  const cleanTarget = Math.max(0, Number(targetAmount) || 0);
  const daysUntilDue = getDaysUntilPayday(dueDateISO, referenceDate);
  const daysPerCycle = getDaysPerPaycheck(payFrequency);
  const remainingPaychecks = Math.max(1, Math.ceil(daysUntilDue / daysPerCycle));
  const perPaycheckAmount = cleanTarget / remainingPaychecks;
  const perMonthAmount = perPaycheckAmount * getPaychecksPerMonth(payFrequency);

  return {
    daysUntilDue,
    remainingPaychecks,
    perPaycheckAmount,
    perMonthAmount,
  };
}

export interface RaiseComparisonResult {
  currentMonthlyNet: number;
  newMonthlyNetAfterCosts: number;
  netMonthlyGain: number;
  netAnnualGain: number;
  extraTowardDebt: number;
  baselinePayoffLabel: string;
  boostedPayoffLabel: string;
  monthsFasterWithRaise: number;
  interestSavedWithRaise: number;
}

export function computeRaiseComparison(
  state: PlannerState,
  newOfferNetPaycheck: number,
  extraMonthlyWorkCosts: number,
  extraTaxDragPct: number,
  referenceDate: Date = new Date()
): RaiseComparisonResult {
  const cyclesPerMonth = getPaychecksPerMonth(state.payFrequency);
  const currentMonthlyNet = Math.max(0, state.paycheckAmount) * cyclesPerMonth;
  const grossNewMonthly = Math.max(0, Number(newOfferNetPaycheck) || 0) * cyclesPerMonth;
  const taxMultiplier = 1 - Math.min(60, Math.max(0, extraTaxDragPct)) / 100;
  const newMonthlyNetAfterCosts = Math.max(
    0,
    grossNewMonthly * taxMultiplier - Math.max(0, Number(extraMonthlyWorkCosts) || 0)
  );

  const netMonthlyGain = newMonthlyNetAfterCosts - currentMonthlyNet;
  const netAnnualGain = netMonthlyGain * 12;
  const extraTowardDebt = Math.max(0, netMonthlyGain * 0.5);

  const baseline = simulateDebtPayoff(
    state.debts,
    state.debtStrategy,
    state.extraDebtPerMonth,
    referenceDate
  );
  const boosted = simulateDebtPayoff(
    state.debts,
    state.debtStrategy,
    state.extraDebtPerMonth + extraTowardDebt,
    referenceDate
  );

  return {
    currentMonthlyNet,
    newMonthlyNetAfterCosts,
    netMonthlyGain,
    netAnnualGain,
    extraTowardDebt,
    baselinePayoffLabel: baseline.payoffLabel,
    boostedPayoffLabel: boosted.payoffLabel,
    monthsFasterWithRaise: Math.max(0, baseline.monthsToPayoff - boosted.monthsToPayoff),
    interestSavedWithRaise: Math.max(
      0,
      Math.round((baseline.totalInterestPaid - boosted.totalInterestPaid) * 100) / 100
    ),
  };
}

export interface EmergencyRunwayResult {
  monthlySurvivalBurn: number;
  weeklySurvivalBurn: number;
  runwayWeeks: number;
  runwayMonths: number;
  target3MonthsAmount: number;
  target6MonthsAmount: number;
  paychecksTo3Months: number;
  paychecksTo6Months: number;
}

export function computeEmergencyRunway(
  currentBankBalance: number,
  bills: BillItem[],
  debts: DebtItem[],
  payFrequency: PayFrequency,
  extraSavedPerPaycheck: number
): EmergencyRunwayResult {
  // Survival burn = essential non-subscription bills + debt minimum payments
  const survivalBills = bills
    .filter((b) => !b.isRecurringSub)
    .reduce((sum, b) => sum + Math.max(0, Number(b.amount) || 0), 0);
  const debtMins = getTotalDebtMinimums(debts);
  const monthlySurvivalBurn = Math.max(1, survivalBills + debtMins);
  const weeklySurvivalBurn = monthlySurvivalBurn / 4.333;

  const cleanCash = Math.max(0, Number(currentBankBalance) || 0);
  const runwayMonths = cleanCash / monthlySurvivalBurn;
  const runwayWeeks = cleanCash / weeklySurvivalBurn;

  const target3MonthsAmount = monthlySurvivalBurn * 3;
  const target6MonthsAmount = monthlySurvivalBurn * 6;
  const savePerCycle = Math.max(1, Number(extraSavedPerPaycheck) || 1);

  const gap3 = Math.max(0, target3MonthsAmount - cleanCash);
  const gap6 = Math.max(0, target6MonthsAmount - cleanCash);

  return {
    monthlySurvivalBurn,
    weeklySurvivalBurn,
    runwayWeeks: Math.round(runwayWeeks * 10) / 10,
    runwayMonths: Math.round(runwayMonths * 10) / 10,
    target3MonthsAmount,
    target6MonthsAmount,
    paychecksTo3Months: gap3 === 0 ? 0 : Math.ceil(gap3 / savePerCycle),
    paychecksTo6Months: gap6 === 0 ? 0 : Math.ceil(gap6 / savePerCycle),
  };
}

export function getTopPriorityDebtName(
  debts: DebtItem[],
  strategy: DebtStrategy
): string | null {
  const active = debts.filter((d) => d.balance > 0.01);
  if (active.length === 0) return null;
  const sorted = [...active].sort((a, b) =>
    strategy === 'avalanche' ? b.apr - a.apr : a.balance - b.balance
  );
  return sorted[0].name;
}
