'use client';

import { BookmarkCheck, Layers, Save } from 'lucide-react';
import { computePlannerSummary } from '@/lib/calculations';
import { formatCurrency } from '@/lib/formatters';
import type { PlannerState, ScenarioSnapshot } from '@/types/planner';

interface ScenarioBarProps {
  scenarios: ScenarioSnapshot[];
  activeScenarioId: string;
  currentState: PlannerState;
  onSelectScenario: (id: string) => void;
  onSaveToActiveScenario: () => void;
}

export function ScenarioBar({
  scenarios,
  activeScenarioId,
  onSelectScenario,
  onSaveToActiveScenario,
}: ScenarioBarProps) {
  return (
    <section
      aria-label="Local Scenario Snapshots"
      className="glass-bento flex flex-col gap-3 px-4 py-3.5 sm:px-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#141312]/8 text-[#141312] dark:bg-white/10 dark:text-[#D4F268]">
            <Layers className="h-3.5 w-3.5" />
          </span>
          <div>
            <p className="text-xs font-bold text-[#141312] dark:text-[#F6F3EE]">
              Local Scenarios{' '}
              <span className="font-medium text-[#8A847C]">· Compare what-if plans</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onSaveToActiveScenario}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-black/10 bg-white/85 px-3 text-[11px] font-bold text-[#141312] transition hover:bg-white active:scale-95 dark:border-white/15 dark:bg-white/10 dark:text-[#D4F268]"
        >
          <Save className="h-3 w-3" />
          <span>Update Snapshot</span>
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {scenarios.map((scenario) => {
          const isActive = scenario.id === activeScenarioId;
          const snapSummary = computePlannerSummary(scenario.state);
          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onSelectScenario(scenario.id)}
              className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition active:scale-[0.99] ${
                isActive
                  ? 'border-[#141312] bg-[#141312] text-white shadow-sm dark:border-[#D4F268] dark:bg-[#D4F268] dark:text-[#141312]'
                  : 'border-black/8 bg-white/70 text-[#141312] hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:text-[#F6F3EE]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  {isActive && <BookmarkCheck className="h-3.5 w-3.5 shrink-0 text-[#D4F268] dark:text-[#141312]" />}
                  <span className="truncate text-xs font-bold">{scenario.name}</span>
                </div>
                <p
                  className={`mt-0.5 text-[11px] tabular-nums ${
                    isActive
                      ? 'text-white/75 dark:text-[#141312]/75'
                      : 'text-[#8A847C]'
                  }`}
                >
                  Debt-free: {snapSummary.debtSimulation.payoffLabel}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-bold tabular-nums ${
                  isActive
                    ? 'bg-[#D4F268] text-[#141312] dark:bg-[#141312] dark:text-[#D4F268]'
                    : 'bg-black/6 text-[#141312] dark:bg-white/10 dark:text-[#F6F3EE]'
                }`}
              >
                {formatCurrency(snapSummary.safeToSpendPerDay, scenario.state.currency)}/d
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
