'use client';

import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Check,
  Pencil,
  Plus,
  Power,
  Receipt,
  Repeat,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { GUMROAD_LINKS } from '@/lib/brand';
import {
  detectPaycheckBillCollision,
  type SubscriptionDrainSummary,
} from '@/lib/calculations';
import { formatCurrency, getCurrencySymbol } from '@/lib/formatters';
import type { BillCategory, BillItem, CurrencyCode } from '@/types/planner';

interface BillsManagerProps {
  currency: CurrencyCode;
  bills: BillItem[];
  totalBillsDueBeforePayday: number;
  totalDebtMinimums: number;
  availableCashPool: number;
  subscriptionDrain: SubscriptionDrainSummary;
  hidePlaybookUpsell?: boolean;
  onAddBill: (bill: Omit<BillItem, 'id'>) => void;
  onUpdateBill: (id: string, patch: Partial<BillItem>) => void;
  onDeleteBill: (id: string) => void;
  onToggleAllSubs: (enableDueBeforePayday: boolean) => void;
}

const CATEGORIES: Array<{ value: BillCategory; label: string }> = [
  { value: 'housing', label: 'Housing' },
  { value: 'utility', label: 'Utility' },
  { value: 'subscription', label: 'Sub' },
  { value: 'transport', label: 'Transport' },
  { value: 'other', label: 'Other' },
];

export function BillsManager({
  currency,
  bills,
  totalBillsDueBeforePayday,
  totalDebtMinimums,
  availableCashPool,
  subscriptionDrain,
  hidePlaybookUpsell = false,
  onAddBill,
  onUpdateBill,
  onDeleteBill,
  onToggleAllSubs,
}: BillsManagerProps) {
  const symbol = getCurrencySymbol(currency);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // New bill draft
  const [newName, setNewName] = useState('');
  const [newAmount, setNewAmount] = useState('');
  const [newDueDay, setNewDueDay] = useState('15');
  const [newCategory, setNewCategory] = useState<BillCategory>('utility');
  const [newDueBefore, setNewDueBefore] = useState(true);
  const [newIsSub, setNewIsSub] = useState(false);

  // Edit bill draft
  const [editDraft, setEditDraft] = useState<BillItem | null>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    const amountNum = Math.max(0, Number(newAmount) || 0);
    if (!trimmed || amountNum <= 0) return;

    onAddBill({
      name: trimmed,
      amount: amountNum,
      dueDay: Math.min(31, Math.max(1, Math.round(Number(newDueDay) || 1))),
      category: newCategory,
      isDueBeforePayday: newDueBefore,
      isRecurringSub: newIsSub || newCategory === 'subscription',
    });

    setNewName('');
    setNewAmount('');
    setNewDueDay('15');
    setNewCategory('utility');
    setNewDueBefore(true);
    setNewIsSub(false);
    setIsAdding(false);
  };

  const startEditing = (bill: BillItem) => {
    setEditingId(bill.id);
    setEditDraft({ ...bill });
  };

  const saveEdit = () => {
    if (!editDraft || !editDraft.name.trim()) return;
    onUpdateBill(editDraft.id, {
      name: editDraft.name.trim(),
      amount: Math.max(0, Number(editDraft.amount) || 0),
      dueDay: Math.min(31, Math.max(1, Math.round(Number(editDraft.dueDay) || 1))),
      category: editDraft.category,
      isDueBeforePayday: editDraft.isDueBeforePayday,
      isRecurringSub: editDraft.isRecurringSub,
    });
    setEditingId(null);
    setEditDraft(null);
  };

  const collisionAlert = detectPaycheckBillCollision(
    availableCashPool,
    totalBillsDueBeforePayday,
    totalDebtMinimums,
    bills
  );

  const activeSubsDueCount = bills.filter(
    (b) => b.isRecurringSub && b.isDueBeforePayday
  ).length;
  const allSubsPaused = subscriptionDrain.count > 0 && activeSubsDueCount === 0;

  return (
    <div id="section-bills" className="glass-bento min-w-0 scroll-mt-24 overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141312]/6 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]">
            <Receipt className="h-3.5 w-3.5" />
            Bills & Subscriptions
          </span>
          <h2 className="font-display mt-2 text-xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE]">
            Due Before Payday
          </h2>
          <p className="mt-0.5 text-xs text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
            Reserved now:{' '}
            <strong className="text-[#141312] dark:text-white">
              {formatCurrency(totalBillsDueBeforePayday, currency)}
            </strong>{' '}
            across {bills.filter((b) => b.isDueBeforePayday).length} active bills
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAdding((prev) => !prev)}
          className="flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#141312] px-4 text-xs font-semibold text-white transition hover:bg-[#2A2826] active:scale-95 dark:bg-[#D4F268] dark:text-[#141312]"
        >
          {isAdding ? <X className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
          {isAdding ? 'Close' : 'Add Bill'}
        </button>
      </div>

      {/* Paycheck-to-Bill Collision Warning */}
      {collisionAlert && (
        <div
          role="alert"
          className={`mt-4 flex items-start gap-3 rounded-2xl border px-4 py-3 ${
            collisionAlert.severity === 'danger'
              ? 'border-red-500/35 bg-red-500/10 text-red-900 dark:border-red-400/30 dark:bg-red-500/15 dark:text-red-200'
              : 'border-amber-500/35 bg-amber-500/12 text-[#141312] dark:border-amber-400/30 dark:bg-amber-500/15 dark:text-amber-100'
          }`}
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-amber-300" />
          <div>
            <p className="text-xs font-bold">{collisionAlert.title}</p>
            <p className="mt-0.5 text-[11px] leading-relaxed opacity-85">
              {collisionAlert.detail}
            </p>
          </div>
        </div>
      )}

      {/* Subscription Leak Banner + 30-Day Reset Toggle */}
      {subscriptionDrain.count > 0 && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-[#E9B896]/60 bg-[#E9B896]/20 px-4 py-3 dark:border-[#E9B896]/30 dark:bg-[#E9B896]/10">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#141312] text-[#D4F268]">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs font-bold text-[#141312] tabular-nums dark:text-[#F6F3EE]">
                Your {subscriptionDrain.count} recurring subscriptions drain{' '}
                <span className="underline decoration-[#141312]/40 underline-offset-2 dark:decoration-[#D4F268]">
                  {formatCurrency(subscriptionDrain.annualTotal, currency)}/year
                </span>
              </p>
              <p className="text-[11px] text-[#5C5852] tabular-nums dark:text-[#B9B2A8]">
                {formatCurrency(subscriptionDrain.monthlyTotal, currency)}/mo silent leak — preview cutting them below.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onToggleAllSubs(allSubsPaused)}
            className={`inline-flex min-h-[38px] w-full items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition active:scale-[0.99] ${
              allSubsPaused
                ? 'bg-[#D4F268] text-[#141312]'
                : 'bg-[#141312] text-[#D4F268] hover:bg-[#2A2826]'
            }`}
          >
            {allSubsPaused ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restore Subscriptions</span>
              </>
            ) : (
              <>
                <Power className="h-3.5 w-3.5" />
                <span>Toggle All Subs Off (30-Day Reset)</span>
              </>
            )}
          </button>
        </div>
      )}

      {/* Contextual Inline Offer: $24 Debt-Reset Playbook */}
      {!hidePlaybookUpsell && (
        <a
          href={GUMROAD_LINKS.playbook}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 flex items-center justify-between gap-3 rounded-2xl border border-black/10 bg-white/75 px-3.5 py-2.5 transition hover:border-black/20 hover:bg-white dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#141312] text-[#D4F268]">
              <BookOpen className="h-3.5 w-3.5" />
            </span>
            <p className="truncate text-xs font-semibold text-[#141312] dark:text-[#F6F3EE]">
              The 2027 No-Spend &amp; Debt-Reset Playbook{' '}
              <span className="hidden font-normal text-[#5C5852] dark:text-[#B9B2A8] sm:inline">
                · Cancellation &amp; APR scripts
              </span>
            </p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-extrabold text-[#141312]">
            <span>$24 PDF</span>
            <ArrowUpRight className="h-3 w-3" />
          </span>
        </a>
      )}

      {/* Inline Add Bill Form */}
      {isAdding && (
        <form
          onSubmit={handleCreate}
          className="mt-4 space-y-3 rounded-2xl border border-black/10 bg-white/85 p-4 dark:border-white/10 dark:bg-white/[0.06]"
        >
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Bill name (e.g. Electric)"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
              className="h-11 rounded-xl border border-black/10 bg-white px-3 text-sm font-medium text-[#141312] outline-none focus:border-[#141312] dark:border-white/10 dark:bg-[#1C1B19] dark:text-white sm:col-span-2"
            />
            <div className="relative flex items-center">
              <span className="pointer-events-none absolute left-3 text-xs font-bold text-[#8A847C]">
                {symbol}
              </span>
              <input
                type="number"
                min={1}
                step="any"
                inputMode="decimal"
                placeholder="Amount"
                value={newAmount}
                onChange={(e) => setNewAmount(e.target.value)}
                required
                className="h-11 w-full rounded-xl border border-black/10 bg-white pl-9 pr-3 text-sm font-bold text-[#141312] tabular-nums outline-none focus:border-[#141312] dark:border-white/10 dark:bg-[#1C1B19] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            <select
              value={newCategory}
              onChange={(e) => {
                const cat = e.target.value as BillCategory;
                setNewCategory(cat);
                if (cat === 'subscription') setNewIsSub(true);
              }}
              aria-label="Bill category"
              className="h-11 rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold text-[#141312] outline-none dark:border-white/10 dark:bg-[#1C1B19] dark:text-white"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>

            <input
              type="number"
              min={1}
              max={31}
              value={newDueDay}
              onChange={(e) => setNewDueDay(e.target.value)}
              aria-label="Due day of month"
              placeholder="Due day"
              className="h-11 rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold text-[#141312] tabular-nums outline-none dark:border-white/10 dark:bg-[#1C1B19] dark:text-white"
            />

            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold text-[#141312] dark:border-white/10 dark:bg-[#1C1B19] dark:text-white">
              <input
                type="checkbox"
                checked={newDueBefore}
                onChange={(e) => setNewDueBefore(e.target.checked)}
                className="h-4 w-4 accent-[#141312]"
              />
              <span>Due now</span>
            </label>

            <label className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-black/10 bg-white px-3 text-xs font-semibold text-[#141312] dark:border-white/10 dark:bg-[#1C1B19] dark:text-white">
              <input
                type="checkbox"
                checked={newIsSub}
                onChange={(e) => setNewIsSub(e.target.checked)}
                className="h-4 w-4 accent-[#141312]"
              />
              <span>Sub leak</span>
            </label>
          </div>

          <button
            type="submit"
            className="h-11 w-full rounded-xl bg-[#D4F268] text-xs font-bold text-[#141312] transition hover:brightness-95"
          >
            Save Bill to Cycle
          </button>
        </form>
      )}

      {/* Bills List */}
      <div className="mt-4 space-y-2.5">
        {bills.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-black/15 px-4 py-6 text-center text-xs text-[#8A847C] dark:border-white/15">
            No bills added yet. Tap <strong>Add Bill</strong> above to reserve upcoming expenses.
          </div>
        ) : (
          bills.map((bill) => {
            const isEditing = editingId === bill.id && editDraft;

            if (isEditing && editDraft) {
              return (
                <div
                  key={bill.id}
                  className="space-y-2.5 rounded-2xl border border-[#141312]/25 bg-white p-3.5 dark:border-[#D4F268]/40 dark:bg-[#1E1D1B]"
                >
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      type="text"
                      value={editDraft.name}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, name: e.target.value })
                      }
                      className="h-10 rounded-xl border border-black/10 px-3 text-sm font-semibold text-[#141312] dark:border-white/10 dark:bg-white/5 dark:text-white sm:col-span-2"
                    />
                    <input
                      type="number"
                      min={0}
                      step="any"
                      value={editDraft.amount}
                      onChange={(e) =>
                        setEditDraft({
                          ...editDraft,
                          amount: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="h-10 rounded-xl border border-black/10 px-3 text-sm font-bold text-[#141312] tabular-nums dark:border-white/10 dark:bg-white/5 dark:text-white"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <select
                        value={editDraft.category}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            category: e.target.value as BillCategory,
                          })
                        }
                        className="h-9 rounded-lg border border-black/10 px-2.5 text-xs font-semibold dark:border-white/10 dark:bg-[#141312] dark:text-white"
                      >
                        {CATEGORIES.map((c) => (
                          <option key={c.value} value={c.value}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        max={31}
                        value={editDraft.dueDay}
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            dueDay: Math.min(31, Math.max(1, Number(e.target.value) || 1)),
                          })
                        }
                        className="h-9 w-16 rounded-lg border border-black/10 px-2 text-xs font-semibold tabular-nums dark:border-white/10 dark:bg-[#141312] dark:text-white"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="flex h-9 items-center gap-1 rounded-full bg-[#141312] px-3 text-xs font-semibold text-white dark:bg-[#D4F268] dark:text-[#141312]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                        className="flex h-9 items-center justify-center rounded-full border border-black/10 px-3 text-xs font-semibold text-[#5C5852] dark:border-white/10 dark:text-[#B9B2A8]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              );
            }

            return (
              <div
                key={bill.id}
                className={`flex flex-col gap-2.5 rounded-2xl border px-4 py-3 transition sm:flex-row sm:items-center sm:justify-between ${
                  bill.isDueBeforePayday
                    ? 'border-black/8 bg-white/85 dark:border-white/12 dark:bg-white/[0.06]'
                    : 'border-black/5 bg-white/45 opacity-75 dark:border-white/5 dark:bg-white/[0.02]'
                }`}
              >
                <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={bill.isDueBeforePayday}
                    aria-label={`Toggle ${bill.name} due before payday`}
                    onClick={() =>
                      onUpdateBill(bill.id, {
                        isDueBeforePayday: !bill.isDueBeforePayday,
                      })
                    }
                    className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${
                      bill.isDueBeforePayday
                        ? 'bg-[#D4F268]'
                        : 'bg-black/15 dark:bg-white/15'
                    }`}
                  >
                    <span
                      className={`h-5 w-5 rounded-full bg-[#141312] shadow-sm transition-transform ${
                        bill.isDueBeforePayday ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="truncate text-sm font-semibold text-[#141312] dark:text-[#F6F3EE]">
                        {bill.name}
                      </span>
                      <span className="rounded-full bg-black/5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]">
                        Day {bill.dueDay}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBill(bill.id, { isRecurringSub: !bill.isRecurringSub })
                        }
                        title="Toggle recurring subscription leak flag"
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                          bill.isRecurringSub
                            ? 'bg-[#F2C4CE]/60 text-[#141312] dark:bg-[#F2C4CE]/25 dark:text-[#F2C4CE]'
                            : 'bg-black/5 text-[#8A847C] hover:bg-black/10 dark:bg-white/5'
                        }`}
                      >
                        <Repeat className="h-2.5 w-2.5" />
                        {bill.isRecurringSub ? 'Sub' : 'One-off'}
                      </button>
                    </div>
                    <p className="text-[11px] text-[#8A847C]">
                      {bill.isDueBeforePayday
                        ? 'Deducted before payday'
                        : 'Not due this cycle'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-black/5 pt-2 sm:border-t-0 sm:pt-0">
                  <span className="font-display text-base font-bold text-[#141312] tabular-nums dark:text-[#F6F3EE]">
                    {formatCurrency(bill.amount, currency)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditing(bill)}
                      aria-label={`Edit ${bill.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#5C5852] transition hover:bg-black/6 hover:text-[#141312] dark:text-[#B9B2A8] dark:hover:bg-white/10 dark:hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteBill(bill.id)}
                      aria-label={`Delete ${bill.name}`}
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#5C5852] transition hover:bg-red-500/10 hover:text-red-600 dark:text-[#B9B2A8] dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
