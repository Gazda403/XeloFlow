'use client';

import { Lock, Sparkles, Unlock } from 'lucide-react';
import { ImpulsePauseTool } from '@/components/tools/ImpulsePauseTool';
import { ProToolsCollection } from '@/components/tools/ProToolsCollection';
import type { PlannerSummary } from '@/lib/calculations';
import type {
  BillItem,
  PlannerState,
  SubKillDecision,
  WishlistItem,
} from '@/types/planner';

interface ToolsHubProps {
  state: PlannerState;
  summary: PlannerSummary;
  isProUnlocked: boolean;
  wishlist: WishlistItem[];
  subDecisions: Record<string, SubKillDecision>;
  onAddWishlist: (item: WishlistItem) => void;
  onRemoveWishlist: (id: string) => void;
  onSubDecisionChange: (billId: string, decision: SubKillDecision) => void;
  onAddSinkingFundBill: (bill: Omit<BillItem, 'id'>) => void;
  onOpenProGate: () => void;
}

export function ToolsHub({
  state,
  summary,
  isProUnlocked,
  wishlist,
  subDecisions,
  onAddWishlist,
  onRemoveWishlist,
  onSubDecisionChange,
  onAddSinkingFundBill,
  onOpenProGate,
}: ToolsHubProps) {
  return (
    <div id="section-tools" className="space-y-5">
      {/* Free vs Pro Banner */}
      <div className="glass-bento flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-black/6 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]">
            {isProUnlocked ? (
              <Unlock className="h-3.5 w-3.5 text-[#141312] dark:text-[#D4F268]" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#141312] dark:text-[#D4F268]" />
            )}
            <span>{isProUnlocked ? 'Pro Toolkit Unlocked' : '6 Execution Tools'}</span>
          </span>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE]">
            Paycheck Decision & Cashflow Tools
          </h2>
          <p className="mt-1 text-xs text-[#5C5852] dark:text-[#B9B2A8]">
            Tool #1 (Impulse Pause Check + 48h Wishlist) is 100% free. Tools #2–#6 unlock with Pro.
          </p>
        </div>

        {!isProUnlocked && (
          <button
            type="button"
            onClick={onOpenProGate}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-full bg-[#141312] px-5 text-xs font-bold text-[#D4F268] shadow-sm transition hover:bg-[#2A2826] active:scale-95 dark:bg-[#D4F268] dark:text-[#141312]"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Unlock All 5 Pro Tools</span>
          </button>
        )}
      </div>

      {/* Tool #1: Free */}
      <ImpulsePauseTool
        state={state}
        safeToSpendTotal={summary.safeToSpendTotal}
        daysUntilPayday={summary.daysUntilPayday}
        wishlist={wishlist}
        onAddWishlist={onAddWishlist}
        onRemoveWishlist={onRemoveWishlist}
      />

      {/* Tools #2–#6: Pro */}
      <ProToolsCollection
        state={state}
        summary={summary}
        isProUnlocked={isProUnlocked}
        subDecisions={subDecisions}
        onSubDecisionChange={onSubDecisionChange}
        onAddSinkingFundBill={onAddSinkingFundBill}
        onOpenProGate={onOpenProGate}
      />
    </div>
  );
}
