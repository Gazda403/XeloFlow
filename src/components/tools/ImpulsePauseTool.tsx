'use client';

import {
  Clock,
  Flame,
  Hourglass,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatCurrency, getCurrencySymbol } from '@/lib/formatters';
import {
  computeImpulsePauseMetrics,
  getDefaultHoursPerPaycheck,
} from '@/lib/toolsMath';
import type { PlannerState, WishlistItem } from '@/types/planner';

interface ImpulsePauseToolProps {
  state: PlannerState;
  safeToSpendTotal: number;
  daysUntilPayday: number;
  wishlist: WishlistItem[];
  onAddWishlist: (item: WishlistItem) => void;
  onRemoveWishlist: (id: string) => void;
}

function formatRemainingTime(unlockAt: number, nowMs: number): {
  label: string;
  ready: boolean;
} {
  const diff = unlockAt - nowMs;
  if (diff <= 0) {
    return { label: '48h cooled off · Ready to decide', ready: true };
  }
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return { label: `${hours}h ${mins}m left in cool-off`, ready: false };
}

export function ImpulsePauseTool({
  state,
  safeToSpendTotal,
  daysUntilPayday,
  wishlist,
  onAddWishlist,
  onRemoveWishlist,
}: ImpulsePauseToolProps) {
  const [itemName, setItemName] = useState('Sneakers / Weekend Buy');
  const [priceStr, setPriceStr] = useState('180');
  const [hoursStr, setHoursStr] = useState(() =>
    String(getDefaultHoursPerPaycheck(state.payFrequency))
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  const symbol = getCurrencySymbol(state.currency);
  const price = Math.max(0, Number(priceStr) || 0);
  const hoursPerPaycheck = Math.max(
    1,
    Number(hoursStr) || getDefaultHoursPerPaycheck(state.payFrequency)
  );

  const metrics = computeImpulsePauseMetrics(
    state,
    safeToSpendTotal,
    daysUntilPayday,
    price,
    hoursPerPaycheck
  );

  const handleSaveToWishlist = () => {
    if (price <= 0) return;
    const now = Date.now();
    onAddWishlist({
      id: `wish-${now}-${Math.random().toString(36).slice(2, 6)}`,
      name: itemName.trim() || 'Impulse Item',
      price,
      createdAt: now,
      unlockAt: now + 48 * 60 * 60 * 1000,
      hoursCost: metrics.hoursWorked,
    });
  };

  return (
    <section
      id="tool-impulse"
      className="glass-bento scroll-mt-24 overflow-hidden p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141312]">
            <Sparkles className="h-3.5 w-3.5" />
            Free Tool · #1
          </span>
          <h2 className="font-display mt-2 text-xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE] sm:text-2xl">
            &ldquo;Can I Afford This?&rdquo; Impulse Pause Check
          </h2>
          <p className="mt-1 text-xs text-[#5C5852] dark:text-[#B9B2A8]">
            See the real hours of life, daily allowance drop, and debt-free delay before buying.
          </p>
        </div>
      </div>

      {/* Inputs */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-12">
        <div className="sm:col-span-5">
          <label
            htmlFor="impulse-item-name"
            className="block text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]"
          >
            What are you tempted to buy?
          </label>
          <input
            id="impulse-item-name"
            type="text"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            placeholder="e.g. Sneakers or dinner"
            className="mt-1.5 h-11 w-full rounded-2xl border border-black/10 bg-white/85 px-3.5 text-sm font-semibold text-[#141312] outline-none focus:border-[#141312] dark:border-white/10 dark:bg-white/5 dark:text-white"
          />
        </div>

        <div className="sm:col-span-4">
          <label
            htmlFor="impulse-item-price"
            className="block text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]"
          >
            Price ({state.currency})
          </label>
          <div className="relative mt-1.5 flex items-center">
            <span className="pointer-events-none absolute left-3.5 text-xs font-bold text-[#8A847C]">
              {symbol}
            </span>
            <input
              id="impulse-item-price"
              type="number"
              min={0}
              step="any"
              inputMode="decimal"
              value={priceStr}
              onChange={(e) => setPriceStr(e.target.value)}
              className="h-11 w-full rounded-2xl border border-black/10 bg-white/85 pl-9 pr-3 text-sm font-bold text-[#141312] tabular-nums outline-none focus:border-[#141312] dark:border-white/10 dark:bg-white/5 dark:text-white"
            />
          </div>
        </div>

        <div className="sm:col-span-3">
          <label
            htmlFor="impulse-hours"
            className="block text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]"
          >
            Hours / Paycheck
          </label>
          <input
            id="impulse-hours"
            type="number"
            min={1}
            step={1}
            inputMode="decimal"
            value={hoursStr}
            onChange={(e) => setHoursStr(e.target.value)}
            className="mt-1.5 h-11 w-full rounded-2xl border border-black/10 bg-white/85 px-3.5 text-sm font-bold text-[#141312] tabular-nums outline-none focus:border-[#141312] dark:border-white/10 dark:bg-white/5 dark:text-white"
          />
        </div>
      </div>

      {/* 3 Gut-Punch Numbers */}
      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[22px] bg-[#141312] p-4 text-white dark:bg-white/10">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-white/65">
            <Clock className="h-3.5 w-3.5 text-[#D4F268]" />
            <span>Life Cost</span>
          </div>
          <p className="font-display mt-1.5 text-2xl font-bold text-[#D4F268] tabular-nums">
            {metrics.hoursWorked} hrs
          </p>
          <p className="mt-1 text-[11px] text-white/70">
            of work after taxes to pay for this
          </p>
        </div>

        <div className="rounded-[22px] border border-black/8 bg-white/85 p-4 dark:border-white/10 dark:bg-white/[0.05]">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
            <TrendingDown className="h-3.5 w-3.5 text-[#141312] dark:text-[#D4F268]" />
            <span>Daily Allowance Hit</span>
          </div>
          <p className="font-display mt-1.5 text-xl font-bold text-[#141312] tabular-nums dark:text-white">
            {metrics.status === 'overdraft_risk'
              ? `-${formatCurrency(metrics.shortfall, state.currency)} short`
              : `${formatCurrency(metrics.currentDailyAllowance, state.currency)} → ${formatCurrency(
                  metrics.newDailyAllowance,
                  state.currency
                )}/day`}
          </p>
          <p className="mt-1 text-[11px] text-[#8A847C] tabular-nums">
            {metrics.status === 'overdraft_risk'
              ? 'Exceeds your safe buffer before payday'
              : `Until next payday (${daysUntilPayday} days)`}
          </p>
        </div>

        <div className="rounded-[22px] border border-[#E9B896]/60 bg-[#E9B896]/22 p-4 dark:border-[#E9B896]/30 dark:bg-[#E9B896]/10">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
            <Flame className="h-3.5 w-3.5 text-[#141312] dark:text-[#D4F268]" />
            <span>Debt-Free Delay</span>
          </div>
          <p className="font-display mt-1.5 text-2xl font-bold text-[#141312] tabular-nums dark:text-white">
            {metrics.debtDelayDays > 0 ? `+${metrics.debtDelayDays} days` : '0 days'}
          </p>
          <p className="mt-1 text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
            {metrics.debtDelayDays > 0
              ? 'Pushes your debt-free date back'
              : 'No active debts in simulator'}
          </p>
        </div>
      </div>

      {/* Add to 48-Hour Wishlist CTA */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={handleSaveToWishlist}
          disabled={price <= 0}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#141312] px-5 text-xs font-bold text-[#D4F268] shadow-sm transition hover:bg-[#2A2826] active:scale-95 disabled:opacity-45 dark:bg-[#D4F268] dark:text-[#141312]"
        >
          <Hourglass className="h-4 w-4" />
          <span>Add to 48-Hour Wishlist</span>
          <Plus className="h-3.5 w-3.5" />
        </button>

        <span className="text-[11px] font-medium text-[#8A847C]">
          Saved locally · 48h cool-off rule cuts ~70% of regret buys
        </span>
      </div>

      {/* 48-Hour Cooling-Off Wishlist */}
      {wishlist.length > 0 && (
        <div className="mt-5 space-y-2 border-t border-black/8 pt-4 dark:border-white/10">
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#5C5852] dark:text-[#B9B2A8]">
              <ShoppingBag className="h-3.5 w-3.5" />
              48-Hour Cool-Off Queue ({wishlist.length})
            </h3>
            <span className="text-[11px] font-semibold text-[#141312] tabular-nums dark:text-[#D4F268]">
              Paused total:{' '}
              {formatCurrency(
                wishlist.reduce((s, w) => s + w.price, 0),
                state.currency
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {wishlist.map((item) => {
              const countdown = formatRemainingTime(item.unlockAt, nowMs);
              return (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-black/8 bg-white/80 px-3.5 py-2.5 dark:border-white/10 dark:bg-white/[0.04]"
                >
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#141312] dark:text-[#F6F3EE]">
                      {item.name} · {formatCurrency(item.price, state.currency)}
                    </p>
                    <p
                      className={`mt-0.5 text-[11px] font-semibold tabular-nums ${
                        countdown.ready
                          ? 'text-emerald-700 dark:text-[#D4F268]'
                          : 'text-[#8A847C]'
                      }`}
                    >
                      {countdown.label} ({item.hoursCost}h work)
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveWishlist(item.id)}
                    aria-label={`Skip and remove ${item.name}`}
                    title="Skip & keep cash"
                    className="flex h-8 shrink-0 items-center gap-1 rounded-full bg-black/6 px-2.5 text-[11px] font-semibold text-[#5C5852] transition hover:bg-[#D4F268] hover:text-[#141312] dark:bg-white/10 dark:text-[#B9B2A8]"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Skip</span>
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
