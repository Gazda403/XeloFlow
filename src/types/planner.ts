export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'BAM' | 'RSD';

export type BillCategory = 'housing' | 'utility' | 'subscription' | 'transport' | 'other';

export type PayFrequency = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';

export type DebtStrategy = 'avalanche' | 'snowball';

export type PrimaryGoal = 'crush_debt' | 'build_safety' | 'grow_wealth' | 'balanced_life';
export type CushionLevel = 'starter' | 'growing' | 'solid';
export type LifestyleMode = 'monk' | 'steady' | 'flexible';

export interface SmartSplitProfile {
  primaryGoal: PrimaryGoal;
  cushionLevel: CushionLevel;
  lifestyleMode: LifestyleMode;
  hasCustomized: boolean;
}

export interface BillItem {
  id: string;
  name: string;
  amount: number;
  dueDay: number; // 1-31
  category: BillCategory;
  isDueBeforePayday: boolean;
  isRecurringSub: boolean;
}

export interface DebtItem {
  id: string;
  name: string;
  balance: number;
  apr: number; // annual percentage rate (e.g., 19.99)
  minPayment: number;
}

export interface SplitRatios {
  investingPct: number; // e.g., 20
  emergencyPct: number; // e.g., 15
  debtExtraPct: number; // e.g., 15
  funPct: number;       // e.g., 50 (remainder of Safe-to-Spend)
}

export interface PlannerState {
  currency: CurrencyCode;
  paycheckAmount: number;
  payFrequency: PayFrequency;
  nextPaydayDate: string; // ISO YYYY-MM-DD
  currentBankBalance: number;
  includeCurrentBalance: boolean;
  bills: BillItem[];
  debts: DebtItem[];
  splitRatios: SplitRatios;
  debtStrategy: DebtStrategy;
  extraDebtPerMonth: number;
  smartProfile?: SmartSplitProfile;
}

export interface ScenarioSnapshot {
  id: string;
  name: string;
  updatedAt: string;
  state: PlannerState;
}

export interface WishlistItem {
  id: string;
  name: string;
  price: number;
  createdAt: number; // epoch ms
  unlockAt: number;  // createdAt + 48h
  hoursCost: number;
}

export type SubKillDecision = 'keep' | 'cancel' | 'negotiate';

export type AppViewTab = 'cockpit' | 'tools';
