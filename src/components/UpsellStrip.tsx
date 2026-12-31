'use client';

import {
  ArrowUpRight,
  BookOpen,
  CalendarRange,
  Check,
  Copy,
  FileSpreadsheet,
  FileText,
  Lock,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { IntegrationsPanel } from '@/components/IntegrationsPanel';
import { BRAND, GUMROAD_LINKS } from '@/lib/brand';
import type { PlannerSummary } from '@/lib/calculations';
import { formatCurrency, formatFullDate } from '@/lib/formatters';
import type { CurrencyCode, PlannerState } from '@/types/planner';

interface UpsellStripProps {
  state: PlannerState;
  summary: PlannerSummary;
  isProUnlocked: boolean;
  isGuideUnlocked: boolean;
  onOpenExportModal: (mode: 'pdf' | 'forecast') => void;
}

function buildClipboardSummary(
  state: PlannerState,
  summary: PlannerSummary,
  currency: CurrencyCode
): string {
  const { buckets, debtSimulation, subscriptionDrain } = summary;
  return [
    `${BRAND.name} — Paycheck & Cashflow Summary`,
    `Next Payday: ${formatFullDate(state.nextPaydayDate)} (${summary.daysUntilPayday} days away)`,
    `Available Cash Pool: ${formatCurrency(summary.availableCashPool, currency)}`,
    `Bills Due Before Payday: -${formatCurrency(summary.totalBillsDueBeforePayday, currency)}`,
    `Debt Minimums: -${formatCurrency(summary.totalDebtMinimums, currency)}`,
    `----------------------------------------`,
    `Safe-to-Spend Total: ${formatCurrency(summary.safeToSpendTotal, currency)}`,
    `Safe-to-Spend / Day: ${formatCurrency(summary.safeToSpendPerDay, currency)}`,
    ``,
    `Auto-Split Plan:`,
    `• Investing (${buckets.ratios.investingPct}%): ${formatCurrency(buckets.investing, currency)}`,
    `• Emergency (${buckets.ratios.emergencyPct}%): ${formatCurrency(buckets.emergency, currency)}`,
    `• Extra Debt (${buckets.ratios.debtExtraPct}%): ${formatCurrency(buckets.debtExtra, currency)}`,
    `• Guilt-Free Fun (${buckets.ratios.funPct}%): ${formatCurrency(buckets.fun, currency)}`,
    ``,
    `Debt Strategy (${state.debtStrategy.toUpperCase()}):`,
    `• Projected Debt-Free: ${debtSimulation.payoffLabel} (${debtSimulation.monthsSaved} mo faster)`,
    `• Interest Saved: ${formatCurrency(debtSimulation.interestSaved, currency)}`,
    `• Subscription Leak: ${formatCurrency(subscriptionDrain.annualTotal, currency)}/yr`,
    ``,
    `Built with ${BRAND.name} (${BRAND.domain})`,
  ].join('\n');
}

export function UpsellStrip({
  state,
  summary,
  isProUnlocked,
  isGuideUnlocked,
  onOpenExportModal,
}: UpsellStripProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = buildClipboardSummary(state, summary, state.currency);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Fallback for restricted clipboard contexts
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const showPartner = Boolean(GUMROAD_LINKS.partnerUrl);

  return (
    <div id="section-share" className="min-w-0 scroll-mt-24 space-y-6">
      {/* Section C: Free Copy Summary + Pro PDF & Multi-Month Forecast Triggers */}
      <section className="glass-bento min-w-0 overflow-hidden p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/6 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]">
              Share & Export
            </span>
            <h2 className="font-display mt-2 text-xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE] sm:text-2xl">
              Lock in This Paycheck Plan
            </h2>
            <p className="mt-1 text-xs text-[#5C5852] dark:text-[#B9B2A8]">
              Copy a clean text breakdown for your Notes app for free, or generate a printable PDF sheet.
            </p>
          </div>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-black/12 bg-white px-5 text-xs font-bold text-[#141312] shadow-sm transition hover:bg-black/5 active:scale-95 dark:border-white/15 dark:bg-white/10 dark:text-white"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4 text-emerald-600 dark:text-[#D4F268]" />
                  <span>Copied to Clipboard!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Summary</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onOpenExportModal('pdf')}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#141312] px-5 text-xs font-bold text-[#D4F268] shadow-sm transition hover:bg-[#2A2826] active:scale-95 dark:bg-[#D4F268] dark:text-[#141312]"
            >
              {isProUnlocked ? (
                <FileText className="h-3.5 w-3.5" />
              ) : (
                <Lock className="h-3.5 w-3.5" />
              )}
              <span>Export Clean PDF Paycheck Plan</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenExportModal('forecast')}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#D4F268] px-5 text-xs font-bold text-[#141312] transition hover:brightness-95 active:scale-95"
            >
              <CalendarRange className="h-3.5 w-3.5" />
              <span>Multi-Month Forecast</span>
            </button>
          </div>
        </div>
      </section>

      {/* Contextual Comparison Strip right after Lock in This Paycheck Plan (before Calendar/Sheets bridges) */}
      {!(isProUnlocked && isGuideUnlocked) && (
        <section
          aria-label="Upgrade options"
          className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {!isProUnlocked && (
            <a
              href={GUMROAD_LINKS.proExport}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-[22px] border border-black/10 bg-white/75 px-4 py-3.5 transition hover:border-black/20 hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:hover:bg-white/[0.08]"
            >
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#5C5852] dark:text-[#B9B2A8]">
                  Cockpit Add-On
                </span>
                <p className="truncate text-sm font-bold text-[#141312] dark:text-[#F6F3EE]">
                  XeloFlow Pro Unlock · $29
                </p>
                <p className="truncate text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
                  5 Pro tools, printable PDF &amp; full .ics/.csv exports
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#141312] px-3.5 py-2 text-xs font-bold text-[#D4F268] dark:bg-[#D4F268] dark:text-[#141312]">
                <span>$29</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>
          )}

          {isProUnlocked && !isGuideUnlocked && (
            <div className="flex items-center justify-between gap-3 rounded-[22px] border border-emerald-500/25 bg-emerald-500/10 px-4 py-3.5 dark:border-[#D4F268]/25 dark:bg-[#D4F268]/10">
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-[#D4F268]">
                  Active License
                </span>
                <p className="truncate text-sm font-bold text-[#141312] dark:text-[#F6F3EE]">
                  XeloFlow Pro Unlocked
                </p>
                <p className="truncate text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
                  All 5 Pro tools, full .ics/.csv &amp; PDF exports ready
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D4F268] px-3 py-1.5 text-[11px] font-extrabold text-[#141312]">
                <Check className="h-3 w-3" />
                <span>Owned</span>
              </span>
            </div>
          )}

          {!isProUnlocked && !isGuideUnlocked ? (
            <a
              href={GUMROAD_LINKS.templateBundle}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-[22px] border border-black/15 bg-[#141312] px-4 py-3.5 text-white transition hover:bg-[#1E1C1A]"
            >
              <div className="min-w-0">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4F268]">
                  Best Value · Save $33
                </span>
                <p className="truncate text-sm font-bold text-white">
                  Complete Reset Bundle · $59
                </p>
                <p className="truncate text-[11px] text-white/70">
                  Pro ($29) + $24 Debt PDF + $39 Wealth Guide
                </p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D4F268] px-3.5 py-2 text-xs font-extrabold text-[#141312]">
                <span>$59</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>
          ) : (
            !isGuideUnlocked && (
              <a
                href={GUMROAD_LINKS.incomeGuide}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-[22px] border border-black/15 bg-[#141312] px-4 py-3.5 text-white transition hover:bg-[#1E1C1A]"
              >
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D4F268]">
                    Next Step · 4-Track Guide
                  </span>
                  <p className="truncate text-sm font-bold text-white">
                    Income &amp; Wealth Playbook · $39
                  </p>
                  <p className="truncate text-[11px] text-white/70">
                    16 modules, script vault &amp; extra $500–$1k/mo math
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D4F268] px-3.5 py-2 text-xs font-extrabold text-[#141312]">
                  <span>$39</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </span>
              </a>
            )
          )}
        </section>
      )}

      {/* Section C2: Calendar Sync & Google Sheets / Excel Bridge */}
      <IntegrationsPanel
        state={state}
        summary={summary}
        isProUnlocked={isProUnlocked}
        onOpenProGate={() => onOpenExportModal('pdf')}
      />

      {/* Section D: Compact Recap Offer Strip */}
      <section id="section-offers" aria-label="Recommended Cashflow Toolkits" className="scroll-mt-24">
        <div className="mb-3 flex items-center justify-between px-1">
          <h3 className="font-display text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
            Go Beyond This Paycheck
          </h3>
          <span className="text-xs font-medium text-[#8A847C]">
            Instant digital downloads
          </span>
        </div>

        <div
          className={`grid min-w-0 grid-cols-1 gap-3 ${
            showPartner ? 'md:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {/* Card 1: Compact $24 PDF Playbook Row */}
          {!(isProUnlocked && isGuideUnlocked) && (
            <a
              id="offer-playbook"
              href={GUMROAD_LINKS.playbook}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-bento group flex items-center justify-between gap-3.5 p-3.5 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#F4EFEA] sm:h-16 sm:w-16">
                  <img
                    src="/images/playbook-sculpt.jpg"
                    alt="2027 No-Spend & Debt-Reset Playbook editorial illustration"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#5C5852] dark:text-[#B9B2A8]">
                    <BookOpen className="h-3 w-3 shrink-0" />
                    <span>20-Page PDF + Scripts</span>
                  </span>
                  <h4 className="font-display truncate text-sm font-bold text-[#141312] dark:text-[#F6F3EE] sm:text-base">
                    2027 No-Spend &amp; Debt-Reset Playbook
                  </h4>
                  <p className="truncate text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
                    Bill negotiation scripts, drain tables &amp; 30-day reset.
                  </p>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#141312] px-3.5 py-2 text-xs font-extrabold text-[#D4F268] transition group-hover:bg-[#D4F268] group-hover:text-[#141312]">
                <span>$24</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>
          )}

          {/* Card 2: Compact $39 Interactive Guide Row (Swaps to /playbook if owned) */}
          {isGuideUnlocked ? (
            <Link
              id="offer-guide"
              href="/playbook"
              className="glass-bento group flex items-center justify-between gap-3.5 p-3.5 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#22201E] sm:h-16 sm:w-16">
                  <img
                    src="/images/money-os-mockup.jpg"
                    alt="XeloFlow Income and Wealth Playbook Interactive Guide mockup"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-emerald-700 dark:text-[#D4F268]">
                    <FileSpreadsheet className="h-3 w-3 shrink-0" />
                    <span>Unlocked · 4-Track Portal</span>
                  </span>
                  <h4 className="font-display truncate text-sm font-bold text-[#141312] dark:text-[#F6F3EE] sm:text-base">
                    XeloFlow Income &amp; Wealth Playbook
                  </h4>
                  <p className="truncate text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
                    Open your interactive portal, scripts &amp; calculators.
                  </p>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D4F268] px-3.5 py-2 text-xs font-extrabold text-[#141312] transition group-hover:brightness-95">
                <span>Open</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ) : (
            <a
              id="offer-guide"
              href={GUMROAD_LINKS.incomeGuide}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-bento group flex items-center justify-between gap-3.5 p-3.5 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-4"
            >
              <div className="flex min-w-0 items-center gap-3.5">
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl bg-[#22201E] sm:h-16 sm:w-16">
                  <img
                    src="/images/money-os-mockup.jpg"
                    alt="XeloFlow Income and Wealth Playbook Interactive Guide mockup"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#5C5852] dark:text-[#B9B2A8]">
                    <FileSpreadsheet className="h-3 w-3 shrink-0 text-[#141312] dark:text-[#D4F268]" />
                    <span>4-Track Portal · 16 Modules</span>
                  </span>
                  <h4 className="font-display truncate text-sm font-bold text-[#141312] dark:text-[#F6F3EE] sm:text-base">
                    XeloFlow Income &amp; Wealth Playbook
                  </h4>
                  <p className="truncate text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
                    Earn +$500–$1k/mo with calculators &amp; script vault.
                  </p>
                </div>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#D4F268] px-3.5 py-2 text-xs font-extrabold text-[#141312] transition group-hover:brightness-95">
                <span>$39</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </a>
          )}

          {/* Card 3: Conditional Future Partner Slot */}
          {showPartner && (
            <a
              href={GUMROAD_LINKS.partnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-bento group flex items-center justify-between gap-3.5 p-3.5 transition hover:-translate-y-0.5 hover:shadow-lg sm:p-4"
            >
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#D4F268]/60 px-2.5 py-0.5 text-[10px] font-bold text-[#141312]">
                  <Sparkles className="h-3 w-3" />
                  Featured Partner
                </span>
                <h4 className="font-display mt-1.5 truncate text-sm font-bold text-[#141312] dark:text-[#F6F3EE] sm:text-base">
                  {GUMROAD_LINKS.partnerTitle}
                </h4>
                <p className="truncate text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
                  {GUMROAD_LINKS.partnerSubtitle}
                </p>
              </div>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/8 text-[#141312] dark:bg-white/10 dark:text-white">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </a>
          )}
        </div>

        {/* Full-Width Dark Anchor Card (Ownership-Aware) */}
        {isProUnlocked && isGuideUnlocked ? (
          <div className="mt-3 flex flex-col justify-between gap-4 rounded-[26px] border border-black/10 bg-[#141312] p-5 text-[#FAF8F5] shadow-[0_14px_34px_rgba(20,19,18,0.16)] dark:border-white/12 dark:bg-[#1E1C1A] sm:flex-row sm:items-center sm:p-6">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-extrabold text-[#141312]">
                <Check className="h-3.5 w-3.5" />
                <span>Complete Ecosystem Active</span>
              </span>
              <h4 className="font-display mt-2 text-lg font-bold text-white">
                XeloFlow Pro + Income &amp; Wealth Playbook Unlocked
              </h4>
              <p className="mt-1 text-xs text-white/70">
                All 5 Pro tools, printable PDFs, full .ics/.csv exports, and the interactive 4-track guide are active.
              </p>
            </div>
            <Link
              href="/playbook"
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#D4F268] px-5 py-3 text-xs font-extrabold text-[#141312] transition hover:brightness-95"
            >
              <span>Open Wealth Guide</span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
        ) : !isProUnlocked && isGuideUnlocked ? (
          <a
            id="offer-bundle"
            href={GUMROAD_LINKS.proExport}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex flex-col justify-between gap-4 rounded-[26px] border border-black/10 bg-[#141312] p-5 text-[#FAF8F5] shadow-[0_14px_34px_rgba(20,19,18,0.16)] transition hover:-translate-y-0.5 hover:shadow-xl dark:border-white/12 dark:bg-[#1E1C1A] sm:flex-row sm:items-center sm:p-6"
          >
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-extrabold text-[#141312]">
                  $29 · XeloFlow Pro Unlock
                </span>
                <span className="text-[11px] font-semibold text-white/65">
                  Guide Unlocked · Add Cockpit Automation
                </span>
              </div>
              <h4 className="font-display mt-2 text-lg font-bold text-white sm:text-xl">
                Unlock All 5 Pro Cashflow Tools + Full Calendar &amp; CSV Exports
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                Includes Sinking Funds, Sub Kill-Switch scripts, Emergency Runway, Raise Reality Check, Payday Checklist, full .ics/.csv exports, and printable PDF.
              </p>
            </div>

            <div className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#D4F268] px-5 py-3 text-xs font-extrabold text-[#141312]">
              <span>Unlock Pro ($29)</span>
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </a>
        ) : isProUnlocked && !isGuideUnlocked ? (
          <a
            id="offer-bundle"
            href={GUMROAD_LINKS.incomeGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex flex-col justify-between gap-4 rounded-[26px] border border-black/10 bg-[#141312] p-5 text-[#FAF8F5] shadow-[0_14px_34px_rgba(20,19,18,0.16)] transition hover:-translate-y-0.5 hover:shadow-xl dark:border-white/12 dark:bg-[#1E1C1A] sm:flex-row sm:items-center sm:p-6"
          >
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-extrabold text-[#141312]">
                  $39 · Income &amp; Wealth Playbook
                </span>
                <span className="text-[11px] font-semibold text-white/65">
                  Pro Unlocked · Complete the System
                </span>
              </div>
              <h4 className="font-display mt-2 text-lg font-bold text-white sm:text-xl">
                Add Your First Extra $500–$1,000/mo &amp; Route Surplus Back Here
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                16-module interactive execution portal with outreach scripts, unit-economics math, and reverse income calculators.
              </p>
            </div>

            <div className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#D4F268] px-5 py-3 text-xs font-extrabold text-[#141312]">
              <span>Get Income Guide ($39)</span>
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </a>
        ) : (
          <a
            id="offer-bundle"
            href={GUMROAD_LINKS.templateBundle}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex flex-col justify-between gap-4 rounded-[26px] border border-black/10 bg-[#141312] p-5 text-[#FAF8F5] shadow-[0_14px_34px_rgba(20,19,18,0.16)] transition hover:-translate-y-0.5 hover:shadow-xl dark:border-white/12 dark:bg-[#1E1C1A] sm:flex-row sm:items-center sm:p-6"
          >
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-extrabold text-[#141312]">
                  $59 · Complete Reset Bundle
                </span>
                <span className="text-[11px] font-semibold text-white/65">
                  Best Value · Save $33
                </span>
              </div>
              <h4 className="font-display mt-2 text-lg font-bold text-white sm:text-xl">
                Both Playbooks ($24 + $39) + Full XeloFlow Pro ($29)
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-white/70">
                Includes the 20-page Debt-Reset PDF, the 4-Track Interactive Income Guide, and full XeloFlow Pro Unlock (.ics schedule, .csv export, printable PDF &amp; all 5 Pro tools).
              </p>
            </div>

            <div className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#D4F268] px-5 py-3 text-xs font-extrabold text-[#141312]">
              <span>Get Complete Bundle ($59)</span>
              <ArrowUpRight className="h-4 w-4" />
            </div>
          </a>
        )}
      </section>
    </div>
  );
}
