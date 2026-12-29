'use client';

import { AlertTriangle, Check, Flame, Pencil, Plus, Trash2, Trophy, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  computeDebtMinimumTrap,
  type DebtSimulationResult,
} from '@/lib/calculations';
import { formatCurrency, getCurrencySymbol } from '@/lib/formatters';
import type { CurrencyCode, DebtItem, DebtStrategy } from '@/types/planner';

interface DebtSimulatorProps {
  currency: CurrencyCode;
  debts: DebtItem[];
  strategy: DebtStrategy;
  extraDebtPerMonth: number;
  simulation: DebtSimulationResult;
  onStrategyChange: (strategy: DebtStrategy) => void;
  onExtraDebtChange: (amount: number) => void;
  onAddDebt: (debt: Omit<DebtItem, 'id'>) => void;
  onUpdateDebt: (id: string, patch: Partial<DebtItem>) => void;
  onDeleteDebt: (id: string) => void;
}

export function DebtSimulator({
  currency,
  debts,
  strategy,
  extraDebtPerMonth,
  simulation,
  onStrategyChange,
  onExtraDebtChange,
  onAddDebt,
  onUpdateDebt,
  onDeleteDebt,
}: DebtSimulatorProps) {
  const symbol = getCurrencySymbol(currency);
  const [mounted, setMounted] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<DebtItem | null>(null);

  const [newName, setNewName] = useState('');
  const [newBalance, setNewBalance] = useState('');
  const [newApr, setNewApr] = useState('');
  const [newMin, setNewMin] = useState('');

  useEffect(() => {
    setMounted(true);
  }, []);

  const totalDebtBalance = debts.reduce((s, d) => s + Math.max(0, d.balance), 0);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const name = newName.trim();
    const balance = Math.max(0, Number(newBalance) || 0);
    const apr = Math.max(0, Number(newApr) || 0);
    const minPayment = Math.max(1, Number(newMin) || 0);
    if (!name || balance <= 0) return;

    onAddDebt({ name, balance, apr, minPayment });
    setNewName('');
    setNewBalance('');
    setNewApr('');
    setNewMin('');
    setIsAdding(false);
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    onUpdateDebt(editDraft.id, {
      name: editDraft.name.trim(),
      balance: Math.max(0, Number(editDraft.balance) || 0),
      apr: Math.max(0, Number(editDraft.apr) || 0),
      minPayment: Math.max(0, Number(editDraft.minPayment) || 0),
    });
    setEditingId(null);
    setEditDraft(null);
  };

  return (
    <section id="section-debt" className="glass-bento min-w-0 scroll-mt-24 overflow-hidden p-5 sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141312] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#D4F268]">
            <Flame className="h-3.5 w-3.5" />
            Debt Kill-Switch Simulator
          </span>
          <h2 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE]">
            Avalanche vs. Snowball Payoff
          </h2>
          <p className="mt-1 text-xs text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
            Total active balance:{' '}
            <strong className="text-[#141312] dark:text-white">
              {formatCurrency(totalDebtBalance, currency)}
            </strong>{' '}
            · Attack order:{' '}
            <span className="font-semibold text-[#141312] dark:text-[#D4F268]">
              {simulation.orderedDebtNames.length > 0
                ? simulation.orderedDebtNames.join(' → ')
                : 'No active debts'}
            </span>
          </p>
        </div>

        {/* Avalanche vs Snowball Segmented Pill */}
        <div className="grid w-full grid-cols-2 rounded-full bg-black/6 p-1 dark:bg-white/10 sm:inline-flex sm:w-auto">
          <button
            type="button"
            onClick={() => onStrategyChange('avalanche')}
            className={`min-h-[42px] min-w-0 rounded-full px-2.5 py-1.5 text-center text-[11px] font-bold leading-tight transition sm:px-4 sm:text-xs ${
              strategy === 'avalanche'
                ? 'bg-[#141312] text-white shadow-sm dark:bg-[#D4F268] dark:text-[#141312]'
                : 'text-[#5C5852] hover:text-[#141312] dark:text-[#B9B2A8]'
            }`}
          >
            Avalanche · Lowest Int.
          </button>
          <button
            type="button"
            onClick={() => onStrategyChange('snowball')}
            className={`min-h-[42px] min-w-0 rounded-full px-2.5 py-1.5 text-center text-[11px] font-bold leading-tight transition sm:px-4 sm:text-xs ${
              strategy === 'snowball'
                ? 'bg-[#141312] text-white shadow-sm dark:bg-[#D4F268] dark:text-[#141312]'
                : 'text-[#5C5852] hover:text-[#141312] dark:text-[#B9B2A8]'
            }`}
          >
            Snowball · Quick Wins
          </button>
        </div>
      </div>

      {/* Interactive Extra Monthly Slider + Comparison Output */}
      <div className="mt-6 grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Slider + Comparison Cards + Debt List */}
        <div className="min-w-0 space-y-4 lg:col-span-5">
          {/* Extra Payment Slider Card */}
          <div className="rounded-[24px] border border-[#cde95d] bg-[#D4F268]/35 p-4 dark:border-[#D4F268]/30 dark:bg-[#D4F268]/10">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="extra-debt-slider"
                className="text-xs font-bold text-[#141312] dark:text-[#F6F3EE]"
              >
                Add extra toward debt / month
              </label>
              <span className="font-display rounded-full bg-[#141312] px-3 py-1 text-sm font-bold text-[#D4F268] tabular-nums">
                +{formatCurrency(extraDebtPerMonth, currency)}/mo
              </span>
            </div>
            <input
              id="extra-debt-slider"
              type="range"
              min={0}
              max={2000}
              step={25}
              value={extraDebtPerMonth}
              onChange={(e) => onExtraDebtChange(Number(e.target.value))}
              className="xelo-slider mt-3.5"
            />
            <div className="mt-1.5 flex justify-between text-[11px] font-medium text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
              <span>{formatCurrency(0, currency)}</span>
              <span>{formatCurrency(1000, currency)}</span>
              <span>{formatCurrency(2000, currency)}</span>
            </div>

            {/* Quick Extra Payment Chips */}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[0, 50, 100, 250, 500].map((chip) => {
                const isSelected = extraDebtPerMonth === chip;
                return (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => onExtraDebtChange(chip)}
                    className={`min-h-[32px] rounded-full px-3 text-[11px] font-bold tabular-nums transition active:scale-95 ${
                      isSelected
                        ? 'bg-[#141312] text-[#D4F268] shadow-sm'
                        : 'bg-white/80 text-[#141312] hover:bg-white dark:bg-white/10 dark:text-[#F6F3EE]'
                    }`}
                  >
                    +{formatCurrency(chip, currency)}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Delta Output Cards */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-[22px] bg-[#141312] p-4 text-white dark:bg-white/10">
              <p className="text-[11px] font-medium text-white/65">Payoff Date</p>
              <p className="font-display mt-1 text-lg font-bold text-white tabular-nums">
                {simulation.payoffLabel}
              </p>
              <p className="mt-1 text-[11px] font-semibold text-[#D4F268] tabular-nums">
                {simulation.monthsSaved > 0
                  ? `${simulation.monthsSaved} months faster`
                  : `${simulation.monthsToPayoff} mo baseline`}
              </p>
            </div>

            <div className="rounded-[22px] border border-black/8 bg-white/80 p-4 dark:border-white/10 dark:bg-white/[0.05]">
              <p className="text-[11px] font-medium text-[#5C5852] dark:text-[#B9B2A8]">
                Interest Saved
              </p>
              <p className="font-display mt-1 text-lg font-bold text-[#141312] tabular-nums dark:text-[#D4F268]">
                {formatCurrency(simulation.interestSaved, currency)}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-[#8A847C] tabular-nums">
                <Trophy className="h-3 w-3 text-[#141312] dark:text-[#D4F268]" />
                vs. minimums only
              </p>
            </div>
          </div>

          {/* Debts Header + Add Button */}
          <div className="flex items-center justify-between pt-1">
            <h3 className="text-sm font-bold text-[#141312] dark:text-[#F6F3EE]">
              Active Debts ({debts.length})
            </h3>
            <button
              type="button"
              onClick={() => setIsAdding((prev) => !prev)}
              className="flex h-9 items-center gap-1 rounded-full bg-black/8 px-3 text-xs font-semibold text-[#141312] transition hover:bg-black/14 dark:bg-white/10 dark:text-white"
            >
              {isAdding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
              {isAdding ? 'Close' : 'Add Debt'}
            </button>
          </div>

          {isAdding && (
            <form
              onSubmit={handleCreate}
              className="space-y-2.5 rounded-2xl border border-black/10 bg-white/85 p-3.5 dark:border-white/10 dark:bg-white/[0.06]"
            >
              <input
                type="text"
                placeholder="Debt name (e.g. Visa Card)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                required
                className="h-10 w-full rounded-xl border border-black/10 bg-white px-3 text-sm font-medium text-[#141312] outline-none dark:border-white/10 dark:bg-[#1C1B19] dark:text-white"
              />
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="number"
                  min={1}
                  step="any"
                  placeholder={`Bal (${symbol})`}
                  value={newBalance}
                  onChange={(e) => setNewBalance(e.target.value)}
                  required
                  className="h-10 rounded-xl border border-black/10 bg-white px-2.5 text-xs font-bold text-[#141312] tabular-nums outline-none dark:border-white/10 dark:bg-[#1C1B19] dark:text-white"
                />
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  placeholder="APR %"
                  value={newApr}
                  onChange={(e) => setNewApr(e.target.value)}
                  required
                  className="h-10 rounded-xl border border-black/10 bg-white px-2.5 text-xs font-bold text-[#141312] tabular-nums outline-none dark:border-white/10 dark:bg-[#1C1B19] dark:text-white"
                />
                <input
                  type="number"
                  min={1}
                  step="any"
                  placeholder={`Min (${symbol})`}
                  value={newMin}
                  onChange={(e) => setNewMin(e.target.value)}
                  required
                  className="h-10 rounded-xl border border-black/10 bg-white px-2.5 text-xs font-bold text-[#141312] tabular-nums outline-none dark:border-white/10 dark:bg-[#1C1B19] dark:text-white"
                />
              </div>
              <button
                type="submit"
                className="h-10 w-full rounded-xl bg-[#141312] text-xs font-bold text-[#D4F268]"
              >
                Add Debt
              </button>
            </form>
          )}

          {/* Debt List */}
          <div className="space-y-2">
            {debts.map((debt) => {
              const isEditing = editingId === debt.id && editDraft;

              if (isEditing && editDraft) {
                return (
                  <div
                    key={debt.id}
                    className="space-y-2 rounded-2xl border border-[#141312]/25 bg-white p-3 dark:border-[#D4F268]/40 dark:bg-[#1E1D1B]"
                  >
                    <input
                      type="text"
                      value={editDraft.name}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, name: e.target.value })
                      }
                      className="h-9 w-full rounded-lg border border-black/10 px-2.5 text-xs font-semibold dark:border-white/10 dark:bg-white/5 dark:text-white"
                    />
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="number"
                        value={editDraft.balance}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            balance: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="h-9 rounded-lg border border-black/10 px-2 text-xs font-bold tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
                      />
                      <input
                        type="number"
                        step="0.01"
                        value={editDraft.apr}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            apr: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="h-9 rounded-lg border border-black/10 px-2 text-xs font-bold tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
                      />
                      <input
                        type="number"
                        value={editDraft.minPayment}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            minPayment: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="h-9 rounded-lg border border-black/10 px-2 text-xs font-bold tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
                      />
                    </div>
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="flex h-8 items-center gap-1 rounded-full bg-[#141312] px-3 text-[11px] font-semibold text-white dark:bg-[#D4F268] dark:text-[#141312]"
                      >
                        <Check className="h-3 w-3" /> Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="h-8 rounded-full border border-black/10 px-3 text-[11px] font-semibold text-[#5C5852] dark:border-white/10 dark:text-[#B9B2A8]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                );
              }

              const trap = computeDebtMinimumTrap(debt);
              return (
                <div
                  key={debt.id}
                  className="flex flex-col gap-2 rounded-2xl border border-black/6 bg-white/75 px-3.5 py-3 dark:border-white/10 dark:bg-white/[0.05]"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold leading-snug text-[#141312] dark:text-[#F6F3EE]">
                        {debt.name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#8A847C] tabular-nums">
                        {debt.apr}% APR · Min {formatCurrency(debt.minPayment, currency)}/mo
                      </p>
                    </div>
                    <span className="font-display shrink-0 text-base font-bold text-[#141312] tabular-nums dark:text-[#F6F3EE]">
                      {formatCurrency(debt.balance, currency)}
                    </span>
                  </div>

                  {trap.isTrap && (
                    <div className="flex items-start gap-2 rounded-xl bg-[#F2C4CE]/35 px-2.5 py-2 text-[11px] leading-snug text-[#141312] tabular-nums dark:bg-[#F2C4CE]/15 dark:text-[#F6F3EE]">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#141312] dark:text-[#F2C4CE]" />
                      <span>
                        <strong>{debt.apr}% APR trap:</strong>{' '}
                        {formatCurrency(trap.monthlyInterest, currency)} of your{' '}
                        {formatCurrency(debt.minPayment, currency)} minimum goes straight to interest (
                        {trap.interestSharePct}%), leaving only{' '}
                        {formatCurrency(trap.principalPaid, currency)} for principal.
                      </span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-1 border-t border-black/5 pt-1.5 dark:border-white/5">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(debt.id);
                        setEditDraft({ ...debt });
                      }}
                      aria-label={`Edit ${debt.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-[#5C5852] transition hover:bg-black/6 hover:text-[#141312] dark:text-[#B9B2A8] dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <Pencil className="h-3 w-3" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteDebt(debt.id)}
                      aria-label={`Delete ${debt.name}`}
                      className="inline-flex h-8 items-center gap-1 rounded-full px-2.5 text-[11px] font-semibold text-[#5C5852] transition hover:bg-red-500/10 hover:text-red-600 dark:text-[#B9B2A8] dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3 w-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Dual-Line Area Chart */}
        <div className="flex min-w-0 flex-col justify-between rounded-[24px] border border-black/8 bg-white/75 p-4 dark:border-white/10 dark:bg-white/[0.04] sm:p-5 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-bold text-[#141312] dark:text-[#F6F3EE]">
                Balance Trajectory
              </h3>
              <p className="text-xs text-[#8A847C]">
                Minimums Only vs. {strategy === 'avalanche' ? 'Avalanche' : 'Snowball'} (+
                {formatCurrency(extraDebtPerMonth, currency)}/mo)
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="flex items-center gap-1.5 text-[#8A847C]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#9E978E]" />
                Minimums Only
              </span>
              <span className="flex items-center gap-1.5 text-[#141312] dark:text-[#D4F268]">
                <span className="h-2.5 w-2.5 rounded-full bg-[#D4F268] ring-1 ring-[#141312]/30" />
                Selected Strategy
              </span>
            </div>
          </div>

          <div className="mt-4 h-[260px] w-full sm:h-[310px]">
            {mounted && simulation.schedule.length > 1 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={simulation.schedule}
                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="strategyFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#D4F268" stopOpacity={0.65} />
                      <stop offset="95%" stopColor="#D4F268" stopOpacity={0.04} />
                    </linearGradient>
                    <linearGradient id="minFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8A847C" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#8A847C" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(138,132,124,0.16)" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 11, fill: '#8A847C' }}
                    minTickGap={28}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#8A847C' }}
                    tickFormatter={(val) =>
                      formatCurrency(Number(val), currency, { compact: true })
                    }
                    width={58}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatCurrency(Number(val) || 0, currency),
                      name === 'minimumsOnlyBalance'
                        ? 'Minimums Only'
                        : strategy === 'avalanche'
                        ? 'Avalanche Strategy'
                        : 'Snowball Strategy',
                    ]}
                    contentStyle={{
                      borderRadius: '16px',
                      border: '1px solid rgba(255,255,255,0.2)',
                      background: 'rgba(20,19,18,0.92)',
                      color: '#FAF8F5',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="minimumsOnlyBalance"
                    stroke="#8A847C"
                    strokeWidth={2}
                    strokeDasharray="5 4"
                    fill="url(#minFill)"
                  />
                  <Area
                    type="monotone"
                    dataKey="strategyBalance"
                    stroke="#141312"
                    strokeWidth={3}
                    fill="url(#strategyFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center rounded-2xl bg-black/5 text-xs text-[#8A847C]">
                Add an active debt to visualize payoff acceleration.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
