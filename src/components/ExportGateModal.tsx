'use client';

import {
  ArrowUpRight,
  BookOpen,
  Check,
  FileText,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BRAND, GUMROAD_LINKS } from '@/lib/brand';
import type { PlannerSummary } from '@/lib/calculations';
import { formatCurrency } from '@/lib/formatters';
import type { CurrencyCode } from '@/types/planner';

interface ExportGateModalProps {
  isOpen: boolean;
  mode: 'pdf' | 'forecast' | 'tools' | 'license';
  currency: CurrencyCode;
  summary: PlannerSummary;
  isProUnlocked: boolean;
  isGuideUnlocked: boolean;
  onUnlockWithCode: (code: string) => Promise<{
    ok: boolean;
    error?: string;
    grantsPro?: boolean;
    grantsGuide?: boolean;
  }>;
  onClose: () => void;
}

export function ExportGateModal({
  isOpen,
  mode,
  currency,
  summary,
  isProUnlocked,
  isGuideUnlocked,
  onUnlockWithCode,
  onClose,
}: ExportGateModalProps) {
  const [licenseInput, setLicenseInput] = useState('');
  const [licenseError, setLicenseError] = useState('');
  const [licenseNotice, setLicenseNotice] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setLicenseError('');
    setLicenseNotice('');
    setIsVerifying(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isVerifying) return;
    setIsVerifying(true);
    setLicenseError('');
    setLicenseNotice('');

    const result = await onUnlockWithCode(licenseInput.trim());
    setIsVerifying(false);

    if (result.ok) {
      setLicenseError('');
      setLicenseInput('');
      if (result.grantsGuide) {
        setLicenseNotice(
          result.grantsPro
            ? 'Bundle verified! Both XeloFlow Pro and the Income & Wealth Playbook are unlocked.'
            : 'Income & Wealth Playbook verified! Tap "Open Playbook" below anytime.'
        );
      } else if (mode === 'license') {
        setLicenseNotice('XeloFlow Pro verified! All 5 Pro tools and PDF export are unlocked.');
      } else {
        onClose();
      }
    } else {
      setLicenseError(
        result.error || 'Invalid license key. Check your Gumroad receipt.'
      );
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141312]/45 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-lg overflow-hidden rounded-t-[32px] border border-white/80 bg-[#FAF8F5] p-6 shadow-2xl dark:border-white/15 dark:bg-[#1C1B19] sm:rounded-[32px] sm:p-7"
      >
        {/* Top Close & Badge */}
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141312]">
            <Sparkles className="h-3.5 w-3.5" />
            {BRAND.name} Pro Unlock · $29
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export modal"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/6 text-[#141312] transition hover:bg-black/12 dark:bg-white/10 dark:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="export-modal-title"
          className="font-display mt-4 text-2xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE]"
        >
          {mode === 'license'
            ? 'Activate Your Gumroad License'
            : isProUnlocked
            ? 'Print Your Clean 1-Page Paycheck Sheet'
            : mode === 'tools'
            ? 'Unlock All 5 Pro Cashflow Tools + PDF Export'
            : mode === 'forecast'
            ? 'Unlock Multi-Month Cashflow Forecast & Tools'
            : 'Export Clean 1-Page PDF Paycheck Plan'}
        </h2>
        <p className="mt-1.5 text-sm text-[#5C5852] dark:text-[#B9B2A8]">
          {mode === 'license'
            ? 'Enter a license key from XeloFlow Pro ($29), Income & Wealth Playbook ($39), or the Complete Reset Bundle ($59).'
            : isProUnlocked
            ? 'Your Pro Pack is active! Print or save your clean 1-page paycheck plan directly to PDF.'
            : 'Unlock Sinking Fund Splitter, Subscription Kill-Switch Scripts, Emergency Runway, Raise Reality Check, Payday Checklist, full .ics/.csv exports, and printable PDF.'}
        </p>

        {/* Preview Sheet */}
        <div className="relative mt-5 overflow-hidden rounded-[24px] border border-black/10 bg-white p-5 shadow-inner dark:border-white/10 dark:bg-[#141312]">
          <div className={`select-none space-y-3 ${isProUnlocked ? '' : 'blur-[4px] opacity-80'}`}>
            <div className="flex items-center justify-between border-b border-black/10 pb-3 dark:border-white/10">
              <div>
                <p className="font-display text-base font-bold text-[#141312] dark:text-white">
                  {BRAND.name} · Paycheck Allocation Sheet
                </p>
                <p className="text-xs text-[#8A847C]">
                  {summary.daysUntilPayday}-day cycle · Smart Split Summary
                </p>
              </div>
              <span className="rounded-full bg-[#D4F268] px-3 py-1 text-xs font-bold text-[#141312]">
                {formatCurrency(summary.safeToSpendTotal, currency)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#F4EFEA] p-3 dark:bg-white/5">
                <p className="text-[#8A847C]">Investing Bucket</p>
                <p className="font-bold text-[#141312] dark:text-white">
                  {formatCurrency(summary.buckets.investing, currency)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4EFEA] p-3 dark:bg-white/5">
                <p className="text-[#8A847C]">Emergency Buffer</p>
                <p className="font-bold text-[#141312] dark:text-white">
                  {formatCurrency(summary.buckets.emergency, currency)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4EFEA] p-3 dark:bg-white/5">
                <p className="text-[#8A847C]">Extra Debt Push</p>
                <p className="font-bold text-[#141312] dark:text-white">
                  {formatCurrency(summary.buckets.debtExtra, currency)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F4EFEA] p-3 dark:bg-white/5">
                <p className="text-[#8A847C]">Debt-Free Target</p>
                <p className="font-bold text-[#141312] dark:text-white">
                  {summary.debtSimulation.payoffLabel}
                </p>
              </div>
            </div>
          </div>

          {!isProUnlocked && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/35 backdrop-blur-[1px] dark:bg-black/35">
              <div className="flex items-center gap-2 rounded-full bg-[#141312] px-4 py-2 text-xs font-bold text-white shadow-lg dark:bg-[#D4F268] dark:text-[#141312]">
                <Lock className="h-3.5 w-3.5" />
                <span>5 Pro Tools + Printable PDF Export</span>
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        {isProUnlocked && mode !== 'license' ? (
          <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-[#141312] px-5 text-sm font-bold text-[#D4F268] shadow-md transition hover:bg-[#2A2826] active:scale-[0.98] dark:bg-[#D4F268] dark:text-[#141312]"
            >
              <FileText className="h-4 w-4" />
              <span>Print / Save as PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-12 rounded-full border border-black/12 bg-white px-5 text-sm font-semibold text-[#141312] transition hover:bg-black/5 dark:border-white/15 dark:bg-white/5 dark:text-[#F6F3EE]"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            {!isProUnlocked && (
              <div className="mt-6 flex flex-col items-center gap-2.5">
                <a
                  href={GUMROAD_LINKS.proExport}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-13 w-full items-center justify-center gap-2 rounded-full bg-[#D4F268] px-6 text-sm font-extrabold text-[#141312] shadow-[0_10px_24px_rgba(212,242,104,0.35)] transition hover:brightness-95 active:scale-[0.98]"
                >
                  <Sparkles className="h-4 w-4 shrink-0" />
                  <span>Unlock Pro on Gumroad ($29)</span>
                  <ArrowUpRight className="h-4 w-4 shrink-0" />
                </a>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-semibold text-[#8A847C] transition hover:bg-black/5 hover:text-[#141312] dark:hover:bg-white/10 dark:hover:text-[#F6F3EE]"
                >
                  Keep Free Tier
                </button>
              </div>
            )}

            {/* Direct Shortcut if Income Playbook is Already Unlocked */}
            {isGuideUnlocked && (
              <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 dark:border-[#D4F268]/30 dark:bg-[#D4F268]/10">
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#141312] dark:text-[#F6F3EE]">
                    Income &amp; Wealth Playbook Unlocked
                  </p>
                  <p className="text-[11px] text-[#5C5852] dark:text-[#B9B2A8]">
                    Access all 4 tracks &amp; calculators directly inside XeloFlow.
                  </p>
                </div>
                <Link
                  href="/playbook"
                  onClick={onClose}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#141312] px-4 py-2 text-xs font-extrabold text-[#D4F268] transition hover:bg-[#2A2826]"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Open Playbook</span>
                </Link>
              </div>
            )}

            {/* Gumroad License Key Verification (Pro $29, Playbook $39, or Bundle $59) */}
            <form
              onSubmit={handleUnlockSubmit}
              className="mt-4 border-t border-black/8 pt-4 dark:border-white/10"
            >
              <label
                htmlFor="gumroad-license-input"
                className="flex items-center gap-1.5 text-[11px] font-semibold text-[#8A847C]"
              >
                <KeyRound className="h-3 w-3" />
                <span>
                  Have a Gumroad key? (Pro $29, Income Playbook $39, or Bundle $59):
                </span>
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  id="gumroad-license-input"
                  type="text"
                  value={licenseInput}
                  disabled={isVerifying}
                  onChange={(e) => setLicenseInput(e.target.value)}
                  placeholder="Paste Gumroad license key"
                  className="h-10 flex-1 rounded-full border border-black/12 bg-white px-3.5 text-xs font-semibold text-[#141312] outline-none disabled:opacity-60 dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
                <button
                  type="submit"
                  disabled={isVerifying}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#D4F268] px-4 text-xs font-bold text-[#141312] transition hover:brightness-95 disabled:opacity-60"
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Unlock</span>
                    </>
                  )}
                </button>
              </div>
              {licenseError && (
                <p
                  role="alert"
                  className="mt-1.5 text-[11px] font-semibold text-red-600 dark:text-red-400"
                >
                  {licenseError}
                </p>
              )}
              {licenseNotice && (
                <p className="mt-1.5 text-[11px] font-semibold text-emerald-700 dark:text-[#D4F268]">
                  {licenseNotice}
                </p>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
}
