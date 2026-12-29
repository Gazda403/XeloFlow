import type { PlannerState, ScenarioSnapshot } from '@/types/planner';

export function getDefaultNextPaydayISO(referenceDate: Date = new Date()): string {
  const target = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + 11
  );
  const year = target.getFullYear();
  const month = String(target.getMonth() + 1).padStart(2, '0');
  const day = String(target.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createDefaultPlannerState(referenceDate: Date = new Date()): PlannerState {
  return {
    currency: 'USD',
    paycheckAmount: 3150,
    payFrequency: 'biweekly',
    nextPaydayDate: getDefaultNextPaydayISO(referenceDate),
    currentBankBalance: 640,
    includeCurrentBalance: true,
    bills: [
      {
        id: 'bill-rent',
        name: 'Apartment Rent',
        amount: 1250,
        dueDay: 1,
        category: 'housing',
        isDueBeforePayday: true,
        isRecurringSub: false,
      },
      {
        id: 'bill-phone',
        name: 'Mobile & Fiber',
        amount: 92,
        dueDay: 5,
        category: 'utility',
        isDueBeforePayday: true,
        isRecurringSub: false,
      },
      {
        id: 'bill-streaming',
        name: 'Netflix + Spotify Duo',
        amount: 34,
        dueDay: 8,
        category: 'subscription',
        isDueBeforePayday: true,
        isRecurringSub: true,
      },
      {
        id: 'bill-gym',
        name: 'Equinox / Gym Club',
        amount: 68,
        dueDay: 14,
        category: 'subscription',
        isDueBeforePayday: false,
        isRecurringSub: true,
      },
      {
        id: 'bill-cloud',
        name: 'iCloud + AI Tools',
        amount: 28,
        dueDay: 19,
        category: 'subscription',
        isDueBeforePayday: true,
        isRecurringSub: true,
      },
      {
        id: 'bill-insurance',
        name: 'Car Insurance',
        amount: 165,
        dueDay: 22,
        category: 'transport',
        isDueBeforePayday: false,
        isRecurringSub: false,
      },
    ],
    debts: [
      {
        id: 'debt-cc',
        name: 'Sapphire Credit Card',
        balance: 4800,
        apr: 22.99,
        minPayment: 145,
      },
      {
        id: 'debt-auto',
        name: 'Civic Auto Loan',
        balance: 11200,
        apr: 6.49,
        minPayment: 285,
      },
    ],
    splitRatios: {
      investingPct: 20,
      emergencyPct: 15,
      debtExtraPct: 15,
      funPct: 50,
    },
    debtStrategy: 'avalanche',
    extraDebtPerMonth: 250,
    smartProfile: {
      primaryGoal: 'balanced_life',
      cushionLevel: 'growing',
      lifestyleMode: 'steady',
      hasCustomized: false,
    },
  };
}

export function createDefaultScenarios(
  referenceDate: Date = new Date()
): ScenarioSnapshot[] {
  const base = createDefaultPlannerState(referenceDate);
  const nowIso = referenceDate.toISOString();

  const noSpendState: PlannerState = {
    ...base,
    bills: base.bills.map((b) =>
      b.isRecurringSub ? { ...b, isDueBeforePayday: false } : b
    ),
    splitRatios: {
      investingPct: 15,
      emergencyPct: 15,
      debtExtraPct: 50,
      funPct: 20,
    },
    extraDebtPerMonth: 500,
    smartProfile: {
      primaryGoal: 'crush_debt',
      cushionLevel: 'growing',
      lifestyleMode: 'monk',
      hasCustomized: true,
    },
  };

  const sideHustleState: PlannerState = {
    ...base,
    paycheckAmount: base.paycheckAmount + 650,
    splitRatios: {
      investingPct: 35,
      emergencyPct: 15,
      debtExtraPct: 25,
      funPct: 25,
    },
    extraDebtPerMonth: 450,
    smartProfile: {
      primaryGoal: 'grow_wealth',
      cushionLevel: 'solid',
      lifestyleMode: 'steady',
      hasCustomized: true,
    },
  };

  return [
    {
      id: 'scenario-current',
      name: 'Current Reality',
      updatedAt: nowIso,
      state: base,
    },
    {
      id: 'scenario-nospend',
      name: 'No-Spend January',
      updatedAt: nowIso,
      state: noSpendState,
    },
    {
      id: 'scenario-hustle',
      name: 'Side-Hustle Boost',
      updatedAt: nowIso,
      state: sideHustleState,
    },
  ];
}
