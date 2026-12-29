'use client';

import { AnimatePresence, m } from 'framer-motion';
import {
  Compass,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  Wand2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';
import type { PlannerSummary } from '@/lib/calculations';
import { formatCurrency } from '@/lib/formatters';
import type { SmartSplitRecommendation } from '@/lib/smartSplit';
import type { CurrencyCode, SplitRatios } from '@/types/planner';

interface SplitAllocatorProps {
  currency: CurrencyCode;
  summary: PlannerSummary;
  splitRatios: SplitRatios;
  recommendation: SmartSplitRecommendation;
  isCalculating: boolean;
  calcStepIndex: number;
  chartRevealKey: number;
  hasCustomized: boolean;
  onUpdateRatio: (key: keyof SplitRatios, nextValue: number) => void;
  onApplyPreset: (ratios: SplitRatios) => void;
  onOpenQuiz: () => void;
  onRunSmartOptimize: () => void;
}

const CALC_STEPS = [
  'Scanning bills, payday window & debt APRs...',
  'Detecting subscription leaks & cash cushion...',
  'Generating your custom paycheck split...',
];

const SPLIT_PRESETS: Array<{
  id: string;
  label: string;
  tag: string;
  ratios: SplitRatios;
}> = [
  {
    id: 'payoff-sprint',
    label: 'Payoff Sprint',
    tag: '55% Debt',
    ratios: { investingPct: 10, emergencyPct: 15, debtExtraPct: 55, funPct: 20 },
  },
  {
    id: 'balanced-reset',
    label: 'Balanced Reset',
    tag: '20/20/20/40',
    ratios: { investingPct: 20, emergencyPct: 20, debtExtraPct: 20, funPct: 40 },
  },
  {
    id: 'wealth-builder',
    label: 'Wealth Builder',
    tag: '45% Invest',
    ratios: { investingPct: 45, emergencyPct: 15, debtExtraPct: 15, funPct: 25 },
  },
];

const BUCKET_META: Array<{
  key: keyof SplitRatios;
  amountKey: 'investing' | 'emergency' | 'debtExtra' | 'fun';
  label: string;
  subtitle: string;
  color: string;
  pillBg: string;
}> = [
  {
    key: 'investingPct',
    amountKey: 'investing',
    label: 'Investing / Wealth',
    subtitle: 'Index funds, ETFs, compounding',
    color: '#141312',
    pillBg: 'bg-[#141312] text-[#D4F268]',
  },
  {
    key: 'emergencyPct',
    amountKey: 'emergency',
    label: 'Emergency Buffer',
    subtitle: 'High-yield cash safety net',
    color: '#E9B896',
    pillBg: 'bg-[#E9B896]/45 text-[#141312] dark:text-[#F6F3EE]',
  },
  {
    key: 'debtExtraPct',
    amountKey: 'debtExtra',
    label: 'Extra Debt Payoff',
    subtitle: 'Principal crush acceleration',
    color: '#F2C4CE',
    pillBg: 'bg-[#F2C4CE]/55 text-[#141312] dark:text-[#F6F3EE]',
  },
  {
    key: 'funPct',
    amountKey: 'fun',
    label: 'Guilt-Free Fun',
    subtitle: 'Dining, travel & everyday joy',
    color: '#D4F268',
    pillBg: 'bg-[#D4F268] text-[#141312]',
  },
];

export function SplitAllocator({
  currency,
  summary,
  splitRatios,
  recommendation,
  isCalculating,
  calcStepIndex,
  chartRevealKey,
  hasCustomized,
  onUpdateRatio,
  onApplyPreset,
  onOpenQuiz,
  onRunSmartOptimize,
}: SplitAllocatorProps) {
  const [mounted, setMounted] = useState(false);
  const [activeSliceIndex, setActiveSliceIndex] = useState<number | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const {
    safeToSpendTotal,
    safeToSpendPerDay,
    daysUntilPayday,
    availableCashPool,
    totalBillsDueBeforePayday,
    totalDebtMinimums,
    buckets,
  } = summary;

  const dailyPctOfPool =
    availableCashPool > 0
      ? Math.min(100, Math.round((safeToSpendTotal / availableCashPool) * 100))
      : 0;

  const pieData = [
    { name: 'Bills Due', value: Math.max(0, totalBillsDueBeforePayday), color: '#8A847C' },
    { name: 'Debt Mins', value: Math.max(0, totalDebtMinimums), color: '#5C5852' },
    { name: 'Investing', value: Math.max(0, buckets.investing), color: '#141312' },
    { name: 'Emergency', value: Math.max(0, buckets.emergency), color: '#E9B896' },
    { name: 'Extra Debt', value: Math.max(0, buckets.debtExtra), color: '#F2C4CE' },
    { name: 'Guilt-Free Fun', value: Math.max(0, buckets.fun), color: '#D4F268' },
  ].filter((d) => d.value > 0);

  const focusedSlice =
    activeSliceIndex !== null && pieData[activeSliceIndex]
      ? pieData[activeSliceIndex]
      : null;

  return (
    <div className="min-w-0 space-y-4">
      {/* Safe-to-Spend Hero Gauge Card + Smart Split Rules Engine */}
      <div className="glass-bento relative min-w-0 overflow-hidden p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141312]">
                <Sparkles className="h-3.5 w-3.5" />
                {hasCustomized ? recommendation.personaBadge : 'Auto-Split Cockpit'}
              </span>
              <span className="rounded-full bg-black/6 px-2.5 py-1 text-[11px] font-semibold text-[#5C5852] tabular-nums dark:bg-white/10 dark:text-[#B9B2A8]">
                {dailyPctOfPool}% free cash
              </span>
            </div>

            <h2 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE] sm:text-3xl">
              {formatCurrency(safeToSpendPerDay, currency)}
              <span className="text-base font-medium text-[#8A847C]"> / day allowance</span>
            </h2>
            <p className="mt-1 text-xs text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
              {formatCurrency(safeToSpendTotal, currency)} unallocated across the next{' '}
              {daysUntilPayday} {daysUntilPayday === 1 ? 'day' : 'days'}.
            </p>
          </div>
        </div>

        {/* Smart Split Rules Bar (Honest deterministic wording) */}
        <div className="mt-4 rounded-2xl border border-black/8 bg-white/80 p-3.5 dark:border-white/10 dark:bg-white/[0.05]">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="flex items-start gap-2.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141312] text-[#D4F268]">
                <Compass className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#141312] dark:text-[#F6F3EE]">
                  {hasCustomized
                    ? 'Smart Split Rules Active'
                    : 'Smart Split Rules'}
                </p>
                <p className="text-[11px] leading-snug text-[#5C5852] dark:text-[#B9B2A8]">
                  {hasCustomized
                    ? recommendation.headline
                    : 'Answer 3 quick questions to build custom paycheck rules tailored to your bills & debt APRs.'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onOpenQuiz}
                className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#141312] px-3.5 text-xs font-bold text-[#D4F268] shadow-sm transition hover:bg-[#2A2826] active:scale-95 dark:bg-[#D4F268] dark:text-[#141312] sm:flex-initial"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>{hasCustomized ? 'Edit Split Quiz' : 'Personalize Split'}</span>
              </button>

              <button
                type="button"
                onClick={onRunSmartOptimize}
                disabled={isCalculating}
                className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-black/12 bg-[#D4F268] px-3.5 text-xs font-bold text-[#141312] transition hover:brightness-95 active:scale-95 disabled:opacity-60 sm:flex-initial"
              >
                <Wand2 className={`h-3.5 w-3.5 ${isCalculating ? 'animate-spin' : ''}`} />
                <span>{isCalculating ? 'Calculating...' : 'Recalculate Split'}</span>
              </button>
            </div>
          </div>

          {/* Data-Aware Rules Insights */}
          {recommendation.insights.length > 0 && (
            <div className="mt-3 flex flex-col gap-1.5 border-t border-black/6 pt-2.5 dark:border-white/10">
              {recommendation.insights.map((insight, idx) => (
                <p
                  key={idx}
                  className="flex items-start gap-1.5 text-[11px] leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]"
                >
                  <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#141312] dark:bg-[#D4F268]" />
                  <span>{insight}</span>
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Daily Allowance Gauge Bar */}
        <div className="mt-5">
          <div className="flex items-center justify-between text-[11px] font-semibold text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
            <span>
              Obligations ({formatCurrency(totalBillsDueBeforePayday + totalDebtMinimums, currency)})
            </span>
            <span>Safe-to-Spend ({formatCurrency(safeToSpendTotal, currency)})</span>
          </div>
          <div className="mt-2 flex h-3.5 w-full overflow-hidden rounded-full bg-black/8 p-0.5 dark:bg-white/10">
            {availableCashPool > 0 && (
              <>
                <div
                  className="h-full rounded-l-full bg-[#141312]/25 transition-all duration-500 dark:bg-white/25"
                  style={{ width: `${Math.max(0, 100 - dailyPctOfPool)}%` }}
                />
                <div
                  className="h-full rounded-r-full bg-[#D4F268] transition-all duration-500"
                  style={{ width: `${dailyPctOfPool}%` }}
                />
              </>
            )}
          </div>
        </div>

        {/* Horizontal Stacked Paycheck Allocation Bar + Animated Donut */}
        <div className="relative mt-6 border-t border-black/8 pt-5 dark:border-white/10">
          <AnimatePresence mode="wait">
            {isCalculating ? (
              <m.div
                key="calculating-overlay"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.25 }}
                className="flex min-h-[240px] flex-col items-center justify-center rounded-[24px] border border-black/8 bg-white/85 p-6 text-center dark:border-white/10 dark:bg-white/[0.04]"
              >
                <div className="relative flex h-16 w-16 items-center justify-center">
                  <span className="absolute inset-0 animate-ping rounded-full bg-[#D4F268]/60" />
                  <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#141312] text-[#D4F268] shadow-lg">
                    <Sparkles className="h-6 w-6 animate-pulse" />
                  </span>
                </div>
                <p className="font-display mt-4 text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
                  Calculating Your Custom Split
                </p>
                <p className="mt-1 text-xs font-medium text-[#5C5852] dark:text-[#B9B2A8]">
                  {CALC_STEPS[calcStepIndex] ?? CALC_STEPS[0]}
                </p>
                <div className="mt-4 h-1.5 w-48 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
                  <m.div
                    initial={{ width: '10%' }}
                    animate={{ width: `${((calcStepIndex + 1) / CALC_STEPS.length) * 100}%` }}
                    transition={{ duration: 0.35 }}
                    className="h-full rounded-full bg-[#D4F268]"
                  />
                </div>
              </m.div>
            ) : (
              <m.div
                key={`chart-reveal-${chartRevealKey}`}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                className="grid min-w-0 grid-cols-1 items-center gap-5 sm:grid-cols-5"
              >
                {/* Interactive Animated Donut with Center Stat */}
                <div className="relative h-52 w-full min-w-0 sm:col-span-2">
                  {mounted && pieData.length > 0 ? (
                    <>
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            key={`pie-${chartRevealKey}`}
                            data={pieData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius="60%"
                            outerRadius="88%"
                            paddingAngle={3}
                            stroke="none"
                            startAngle={90}
                            endAngle={-270}
                            isAnimationActive={true}
                            animationBegin={50}
                            animationDuration={1050}
                            animationEasing="ease-out"
                            onMouseEnter={(_, idx) => setActiveSliceIndex(idx)}
                            onMouseLeave={() => setActiveSliceIndex(null)}
                            onClick={(_, idx) =>
                              setActiveSliceIndex((prev) => (prev === idx ? null : idx))
                            }
                          >
                            {pieData.map((entry, idx) => (
                              <Cell
                                key={entry.name}
                                fill={entry.color}
                                opacity={
                                  activeSliceIndex === null || activeSliceIndex === idx
                                    ? 1
                                    : 0.42
                                }
                                style={{ cursor: 'pointer', transition: 'opacity 0.2s ease' }}
                              />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(val) => formatCurrency(Number(val) || 0, currency)}
                            contentStyle={{
                              borderRadius: '16px',
                              border: '1px solid rgba(255,255,255,0.6)',
                              background: 'rgba(20,19,18,0.92)',
                              color: '#fff',
                              fontSize: '12px',
                            }}
                            itemStyle={{ color: '#D4F268', fontWeight: 700 }}
                          />
                        </PieChart>
                      </ResponsiveContainer>

                      {/* Center Donut Readout */}
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 text-center">
                        <span className="max-w-[96px] truncate text-[10px] font-semibold uppercase tracking-wider text-[#8A847C]">
                          {focusedSlice ? focusedSlice.name : 'Cash Pool'}
                        </span>
                        <span className="font-display mt-0.5 text-lg font-bold text-[#141312] tabular-nums dark:text-[#F6F3EE]">
                          {formatCurrency(
                            focusedSlice ? focusedSlice.value : availableCashPool,
                            currency
                          )}
                        </span>
                        {focusedSlice && availableCashPool > 0 && (
                          <span className="text-[10px] font-bold text-[#5C5852] tabular-nums dark:text-[#D4F268]">
                            {Math.round((focusedSlice.value / availableCashPool) * 100)}%
                          </span>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex h-full items-center justify-center rounded-2xl bg-black/5 text-xs text-[#8A847C]">
                      Add paycheck to chart
                    </div>
                  )}
                </div>

                {/* Stacked Bar + Interactive Legend */}
                <div className="min-w-0 space-y-2.5 sm:col-span-3">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#8A847C]">
                    Total Cash Pool Split ({formatCurrency(availableCashPool, currency)})
                  </p>
                  <div className="flex h-4 w-full overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
                    {availableCashPool > 0 &&
                      pieData.map((segment, idx) => (
                        <m.div
                          key={`${segment.name}-${chartRevealKey}`}
                          initial={{ width: 0 }}
                          animate={{
                            width: `${(segment.value / availableCashPool) * 100}%`,
                          }}
                          transition={{
                            duration: 0.7,
                            delay: idx * 0.06,
                            ease: 'easeOut',
                          }}
                          onMouseEnter={() => setActiveSliceIndex(idx)}
                          onMouseLeave={() => setActiveSliceIndex(null)}
                          title={`${segment.name}: ${formatCurrency(segment.value, currency)}`}
                          style={{ backgroundColor: segment.color }}
                          className="h-full cursor-pointer first:rounded-l-full last:rounded-r-full"
                        />
                      ))}
                  </div>
                  <div className="grid grid-cols-1 gap-x-3 gap-y-1.5 pt-1 sm:grid-cols-2">
                    {pieData.map((segment, idx) => (
                      <button
                        key={segment.name}
                        type="button"
                        onMouseEnter={() => setActiveSliceIndex(idx)}
                        onMouseLeave={() => setActiveSliceIndex(null)}
                        onClick={() =>
                          setActiveSliceIndex((prev) => (prev === idx ? null : idx))
                        }
                        className={`flex min-w-0 items-center justify-between gap-2 rounded-lg px-1.5 py-0.5 text-left text-xs transition ${
                          activeSliceIndex === idx
                            ? 'bg-black/6 dark:bg-white/10'
                            : 'hover:bg-black/[0.03]'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-1.5 truncate text-[#5C5852] dark:text-[#B9B2A8]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full border border-black/10"
                            style={{ backgroundColor: segment.color }}
                          />
                          <span className="truncate">{segment.name}</span>
                        </span>
                        <span className="shrink-0 font-semibold text-[#141312] tabular-nums dark:text-[#F6F3EE]">
                          {formatCurrency(segment.value, currency)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              </m.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Auto-Split Interactive Sliders + One-Click Presets */}
      <div className="glass-bento min-w-0 overflow-hidden p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
              Smart Split Rules
            </h3>
            <p className="text-xs text-[#5C5852] dark:text-[#B9B2A8]">
              Pick a starting preset or drag any slider—all 4 always equal 100%
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#141312] px-3 py-1 text-xs font-bold text-[#D4F268] tabular-nums dark:bg-[#D4F268] dark:text-[#141312]">
            <TrendingUp className="h-3.5 w-3.5" />
            100% Balanced
          </span>
        </div>

        {/* 3 One-Click Starting Presets */}
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {SPLIT_PRESETS.map((preset) => {
            const isActive =
              splitRatios.investingPct === preset.ratios.investingPct &&
              splitRatios.emergencyPct === preset.ratios.emergencyPct &&
              splitRatios.debtExtraPct === preset.ratios.debtExtraPct &&
              splitRatios.funPct === preset.ratios.funPct;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onApplyPreset(preset.ratios)}
                className={`flex min-h-[42px] items-center justify-between gap-2 rounded-2xl border px-3.5 py-2 text-left text-xs font-bold transition active:scale-[0.98] ${
                  isActive
                    ? 'border-[#141312] bg-[#141312] text-white shadow-sm dark:border-[#D4F268] dark:bg-[#D4F268] dark:text-[#141312]'
                    : 'border-black/8 bg-white/80 text-[#141312] hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-[#F6F3EE]'
                }`}
              >
                <span className="truncate">{preset.label}</span>
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                    isActive
                      ? 'bg-[#D4F268] text-[#141312] dark:bg-[#141312] dark:text-[#D4F268]'
                      : 'bg-black/6 text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]'
                  }`}
                >
                  {preset.tag}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {BUCKET_META.map((item, idx) => {
            const pct = buckets.ratios[item.key];
            const amount = buckets[item.amountKey];
            return (
              <m.div
                key={`${item.key}-${chartRevealKey}`}
                initial={{ opacity: 0.65, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: idx * 0.04 }}
                className="rounded-2xl border border-black/6 bg-white/70 p-4 dark:border-white/10 dark:bg-white/[0.04]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-[#141312] dark:text-[#F6F3EE]">
                      {item.label}
                    </p>
                    <p className="text-[11px] text-[#8A847C]">{item.subtitle}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${item.pillBg}`}
                  >
                    {pct}%
                  </span>
                </div>

                <div className="mt-3 flex items-center justify-between gap-3">
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={1}
                    value={pct}
                    aria-label={`${item.label} percentage`}
                    onChange={(e) => onUpdateRatio(item.key, Number(e.target.value))}
                    className="xelo-slider flex-1"
                  />
                  <span className="font-display min-w-[74px] text-right text-base font-bold text-[#141312] tabular-nums dark:text-[#F6F3EE]">
                    {formatCurrency(amount, currency)}
                  </span>
                </div>
              </m.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
