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

      {/* Section C2: Calendar Sync & Google Sheets / Excel Bridge */}
      <IntegrationsPanel
        state={state}
        summary={summary}
        isProUnlocked={isProUnlocked}
        onOpenProGate={() => onOpenExportModal('pdf')}
      />

      {/* Section D: Contextual Upsell Strip */}
      <section aria-label="Recommended Cashflow Toolkits">
        <div className="mb-3 flex items-center justify-between px-1">
          <h3 className="font-display text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
            Go Beyond This Paycheck
          </h3>
          <span className="text-xs font-medium text-[#8A847C]">
            Instant digital downloads
          </span>
        </div>

        <div
          className={`grid min-w-0 grid-cols-1 gap-4 ${
            showPartner ? 'md:grid-cols-3' : 'md:grid-cols-2'
          }`}
        >
          {/* Card 1: $24 PDF Playbook */}
          <a
            href={GUMROAD_LINKS.playbook}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-bento group flex flex-col justify-between overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div>
              <div className="relative mb-4 h-36 w-full overflow-hidden rounded-[20px] bg-[#F4EFEA]">
                <img
                  src="/images/playbook-sculpt.jpg"
                  alt="2027 No-Spend & Debt-Reset Playbook editorial illustration"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-full bg-[#141312]/90 px-3 py-1 text-[11px] font-bold text-[#D4F268] backdrop-blur-md">
                  $24 · PDF Playbook
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
                <BookOpen className="h-3.5 w-3.5" />
                <span>20-Page Printable Zine + Scripts</span>
              </div>
              <h4 className="font-display mt-1.5 text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
                The 2027 No-Spend &amp; Debt-Reset Playbook
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
                Word-for-word bill negotiation scripts, annual drain audit tables, and a 30-day impulse-spending reset manual.
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-black/6 pt-3 text-xs font-bold text-[#141312] dark:border-white/10 dark:text-[#D4F268]">
              <span>Get the $24 PDF on Gumroad</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#141312] text-white transition group-hover:bg-[#D4F268] group-hover:text-[#141312]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </a>

          {/* Card 2: $39 XeloFlow Income & Wealth Playbook (Interactive Guide) */}
          <a
            href={GUMROAD_LINKS.incomeGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="glass-bento group flex flex-col justify-between overflow-hidden p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
          >
            <div>
              <div className="relative mb-4 h-36 w-full overflow-hidden rounded-[20px] bg-[#22201E]">
                <img
                  src="/images/money-os-mockup.jpg"
                  alt="XeloFlow Income and Wealth Playbook Interactive Guide mockup"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <span className="absolute top-3 left-3 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-bold text-[#141312]">
                  $39 · Interactive Guide
                </span>
              </div>

              <div className="flex items-center gap-2 text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]">
                <FileSpreadsheet className="h-3.5 w-3.5 text-[#141312] dark:text-[#D4F268]" />
                <span>4-Track Portal · 16 Modules · Calculators</span>
              </div>
              <h4 className="font-display mt-1.5 text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
                XeloFlow Income &amp; Wealth Playbook
              </h4>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
                Grounded 4-track web guide on earning your first extra $500–$1,000/mo, script vault, reverse-calculator &amp; surplus routing.
              </p>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-black/6 pt-3 text-xs font-bold text-[#141312] dark:border-white/10 dark:text-[#D4F268]">
              <span>Get the $39 Guide on Gumroad</span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#141312] text-white transition group-hover:bg-[#D4F268] group-hover:text-[#141312]">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </a>

          {/* Card 3: Conditional Future Partner Slot */}
          {showPartner && (
            <a
              href={GUMROAD_LINKS.partnerUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="glass-bento group flex flex-col justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-lg"
            >
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F268]/60 px-3 py-1 text-[11px] font-bold text-[#141312]">
                  <Sparkles className="h-3 w-3" />
                  Featured Partner
                </span>
                <h4 className="font-display mt-3 text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
                  {GUMROAD_LINKS.partnerTitle}
                </h4>
                <p className="mt-2 text-xs leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
                  {GUMROAD_LINKS.partnerSubtitle}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-black/6 pt-3 text-xs font-bold text-[#141312] dark:border-white/10 dark:text-[#D4F268]">
                <span>Explore Partner Offer</span>
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/8 text-[#141312] dark:bg-white/10 dark:text-white">
                  <ArrowUpRight className="h-4 w-4" />
                </span>
              </div>
            </a>
          )}
        </div>

        {/* Full-Width $49 Complete Reset Bundle Card */}
        <a
          href={GUMROAD_LINKS.templateBundle}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-4 flex flex-col justify-between gap-4 rounded-[28px] border border-black/10 bg-[#141312] p-5 text-[#FAF8F5] shadow-[0_14px_34px_rgba(20,19,18,0.16)] transition hover:-translate-y-0.5 hover:shadow-xl dark:border-white/12 dark:bg-[#1E1C1A] sm:flex-row sm:items-center sm:p-6"
        >
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-extrabold text-[#141312]">
                $49 · Complete Reset Bundle
              </span>
              <span className="text-[11px] font-semibold text-white/65">
                Best Value · Save $14+
              </span>
            </div>
            <h4 className="font-display mt-2 text-lg font-bold text-white sm:text-xl">
              Both Playbooks ($24 + $39) + Money OS Templates + Full XeloFlow Pro
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-white/70">
              Includes the 20-page Debt-Reset PDF, the 4-Track Interactive Income Guide, Notion/Sheets Money OS, and full XeloFlow Pro Unlock (.ics schedule, .csv export, all 6 Pro tools).
            </p>
          </div>

          <div className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#D4F268] px-5 py-3 text-xs font-extrabold text-[#141312] transition group-hover:scale-105">
            <span>Get Complete Bundle ($49)</span>
            <ArrowUpRight className="h-4 w-4" />
          </div>
        </a>
      </section>
    </div>
  );
}
