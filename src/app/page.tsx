'use client';

import { domAnimation, LazyMotion, m } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpen,
  KeyRound,
  LayoutGrid,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BillsManager } from '@/components/BillsManager';
import { DebtSimulator } from '@/components/DebtSimulator';
import { ExportGateModal } from '@/components/ExportGateModal';
import { Header } from '@/components/Header';
import { ImpulseCheckBar } from '@/components/ImpulseCheckBar';
import { KpiSummaryStrip } from '@/components/KpiSummaryStrip';
import { MobileDock } from '@/components/MobileDock';
import { PaycheckInputs } from '@/components/PaycheckInputs';
import { PrintPaycheckSheet } from '@/components/PrintPaycheckSheet';
import { PromoSlideUp } from '@/components/PromoSlideUp';
import { ScenarioBar } from '@/components/ScenarioBar';
import { SmartSplitWizard } from '@/components/SmartSplitWizard';
import { SplitAllocator } from '@/components/SplitAllocator';
import { ToolsHub } from '@/components/ToolsHub';
import { UpsellStrip } from '@/components/UpsellStrip';
import {
  exportLocalBackupJson,
  restoreLocalBackupJson,
} from '@/lib/backupExport';
import { BRAND, GUMROAD_LINKS } from '@/lib/brand';
import { computePlannerSummary, rebalanceSplitRatios } from '@/lib/calculations';
import { createDefaultPlannerState, createDefaultScenarios } from '@/lib/defaultData';
import { downloadFile } from '@/lib/icsExport';
import { generateSmartSplit } from '@/lib/smartSplit';
import type {
  AppViewTab,
  BillItem,
  DebtItem,
  PlannerState,
  ScenarioSnapshot,
  SmartSplitProfile,
  SplitRatios,
  SubKillDecision,
  WishlistItem,
} from '@/types/planner';

const THEME_STORAGE_KEY = 'xeloflow_theme_v1';
const SCENARIOS_STORAGE_KEY = 'xeloflow_scenarios_v1';
const ACTIVE_SCENARIO_STORAGE_KEY = 'xeloflow_active_scenario_v1';
const WISHLIST_STORAGE_KEY = 'xeloflow_wishlist_v1';
const SUB_DECISIONS_STORAGE_KEY = 'xeloflow_sub_actions_v1';
const PRO_UNLOCK_STORAGE_KEY = 'xeloflow_pro_v1';
const PRO_LICENSE_STORAGE_KEY = 'xeloflow_pro_license_v1';
const GUIDE_UNLOCKED_STORAGE_KEY = 'xeloflow_guide_unlocked_v1';
const GUIDE_LICENSE_STORAGE_KEY = 'xeloflow_guide_license_v1';

const DEFAULT_SMART_PROFILE: SmartSplitProfile = {
  primaryGoal: 'balanced_life',
  cushionLevel: 'growing',
  lifestyleMode: 'steady',
  hasCustomized: false,
};

export default function HomePage() {
  const [state, setState] = useState<PlannerState>(() => createDefaultPlannerState());
  const [scenarios, setScenarios] = useState<ScenarioSnapshot[]>(() =>
    createDefaultScenarios()
  );
  const [activeScenarioId, setActiveScenarioId] = useState<string>('scenario-current');
  const [activeView, setActiveView] = useState<AppViewTab>('cockpit');
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const [subDecisions, setSubDecisions] = useState<Record<string, SubKillDecision>>({});
  const [isProUnlocked, setIsProUnlocked] = useState(false);
  const [isGuideUnlocked, setIsGuideUnlocked] = useState(false);

  const [hydrated, setHydrated] = useState(false);
  const [isDark, setIsDark] = useState(false);
  const [modalState, setModalState] = useState<{
    open: boolean;
    mode: 'pdf' | 'forecast' | 'tools' | 'license';
  }>({ open: false, mode: 'pdf' });

  // Smart Split Quiz & Calculating Animation State
  const [quizOpen, setQuizOpen] = useState(false);
  const [isCalculating, setIsCalculating] = useState(false);
  const [calcStepIndex, setCalcStepIndex] = useState(0);
  const [chartRevealKey, setChartRevealKey] = useState(1);
  const calcTimersRef = useRef<number[]>([]);

  // Hydrate persisted planner state, scenarios, tools state & theme preference
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(BRAND.storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as Partial<PlannerState>;
        if (parsed && typeof parsed === 'object') {
          setState((prev) => ({
            ...prev,
            ...parsed,
            bills: Array.isArray(parsed.bills) ? parsed.bills : prev.bills,
            debts: Array.isArray(parsed.debts) ? parsed.debts : prev.debts,
            splitRatios: parsed.splitRatios
              ? { ...prev.splitRatios, ...parsed.splitRatios }
              : prev.splitRatios,
            smartProfile: parsed.smartProfile
              ? { ...DEFAULT_SMART_PROFILE, ...parsed.smartProfile }
              : prev.smartProfile ?? DEFAULT_SMART_PROFILE,
          }));
        }
      }

      const savedScenarios = window.localStorage.getItem(SCENARIOS_STORAGE_KEY);
      if (savedScenarios) {
        const parsedScenarios = JSON.parse(savedScenarios) as ScenarioSnapshot[];
        if (Array.isArray(parsedScenarios) && parsedScenarios.length > 0) {
          setScenarios(parsedScenarios);
        }
      }

      const savedActiveScenarioId = window.localStorage.getItem(
        ACTIVE_SCENARIO_STORAGE_KEY
      );
      if (savedActiveScenarioId) {
        setActiveScenarioId(savedActiveScenarioId);
      }

      const savedWishlist = window.localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWishlist) {
        const parsedWish = JSON.parse(savedWishlist) as WishlistItem[];
        if (Array.isArray(parsedWish)) setWishlist(parsedWish);
      }

      const savedSubDecisions = window.localStorage.getItem(SUB_DECISIONS_STORAGE_KEY);
      if (savedSubDecisions) {
        const parsedSubs = JSON.parse(savedSubDecisions) as Record<
          string,
          SubKillDecision
        >;
        if (parsedSubs && typeof parsedSubs === 'object') {
          setSubDecisions(parsedSubs);
        }
      }

      const savedPro = window.localStorage.getItem(PRO_UNLOCK_STORAGE_KEY);
      if (savedPro === 'true') {
        setIsProUnlocked(true);
      }

      const savedGuide = window.localStorage.getItem(GUIDE_UNLOCKED_STORAGE_KEY);
      if (savedGuide === 'true') {
        setIsGuideUnlocked(true);
      }

      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark') {
        setIsDark(true);
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    } catch {
      // Ignore malformed localStorage
    } finally {
      setHydrated(true);
    }
  }, []);

  // Persist planner state, scenarios & tools data to localStorage
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(BRAND.storageKey, JSON.stringify(state));
      window.localStorage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(scenarios));
      window.localStorage.setItem(ACTIVE_SCENARIO_STORAGE_KEY, activeScenarioId);
      window.localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
      window.localStorage.setItem(
        SUB_DECISIONS_STORAGE_KEY,
        JSON.stringify(subDecisions)
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [state, scenarios, activeScenarioId, wishlist, subDecisions, hydrated]);

  useEffect(() => {
    return () => {
      calcTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const clearCalcTimers = () => {
    calcTimersRef.current.forEach((id) => window.clearTimeout(id));
    calcTimersRef.current = [];
  };

  const activeProfile = state.smartProfile ?? DEFAULT_SMART_PROFILE;

  const summary = useMemo(() => computePlannerSummary(state), [state]);
  const recommendation = useMemo(
    () => generateSmartSplit(state, activeProfile),
    [state, activeProfile]
  );

  const runSmartCalculation = (profileToUse: SmartSplitProfile) => {
    clearCalcTimers();
    setQuizOpen(false);
    setActiveView('cockpit');
    setIsCalculating(true);
    setCalcStepIndex(0);

    const cockpitEl = document.getElementById('section-cockpit');
    if (cockpitEl && window.innerWidth < 1024) {
      cockpitEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    const t1 = window.setTimeout(() => setCalcStepIndex(1), 420);
    const t2 = window.setTimeout(() => setCalcStepIndex(2), 840);
    const t3 = window.setTimeout(() => {
      setState((prev) => {
        const nextProfile = { ...profileToUse, hasCustomized: true };
        const rec = generateSmartSplit(prev, nextProfile);
        return {
          ...prev,
          splitRatios: rec.ratios,
          debtStrategy: rec.recommendedStrategy,
          extraDebtPerMonth: rec.recommendedExtraDebtPerMonth,
          smartProfile: nextProfile,
        };
      });
      setIsCalculating(false);
      setChartRevealKey((k) => k + 1);
    }, 1260);

    calcTimersRef.current = [t1, t2, t3];
  };

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        window.localStorage.setItem(THEME_STORAGE_KEY, 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        window.localStorage.setItem(THEME_STORAGE_KEY, 'light');
      }
      return next;
    });
  };

  const handleResetDemo = () => {
    clearCalcTimers();
    setIsCalculating(false);
    const fresh = createDefaultPlannerState();
    const freshScenarios = createDefaultScenarios();
    setState(fresh);
    setScenarios(freshScenarios);
    setWishlist([]);
    setSubDecisions({});
    setActiveScenarioId('scenario-current');
    setChartRevealKey((k) => k + 1);
    try {
      window.localStorage.setItem(BRAND.storageKey, JSON.stringify(fresh));
      window.localStorage.setItem(SCENARIOS_STORAGE_KEY, JSON.stringify(freshScenarios));
      window.localStorage.setItem(ACTIVE_SCENARIO_STORAGE_KEY, 'scenario-current');
      window.localStorage.removeItem(WISHLIST_STORAGE_KEY);
      window.localStorage.removeItem(SUB_DECISIONS_STORAGE_KEY);
      window.localStorage.removeItem('xeloflow_sheets_webhook_v1');
    } catch {
      // Ignore
    }
  };

  const handleVerifyProLicense = async (
    rawCode: string
  ): Promise<{
    ok: boolean;
    error?: string;
    grantsPro?: boolean;
    grantsGuide?: boolean;
  }> => {
    const licenseKey = rawCode.trim();
    if (!licenseKey) {
      return { ok: false, error: 'Please enter your Gumroad license key.' };
    }

    try {
      const res = await fetch('/api/gumroad/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ licenseKey }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        verifiedAt?: string;
        grantsPro?: boolean;
        grantsGuide?: boolean;
      };

      if (!res.ok || !data.ok) {
        return {
          ok: false,
          error:
            data.error ||
            'License key not recognized. Double-check your Gumroad receipt.',
        };
      }

      const grantsPro = data.grantsPro ?? true;
      const grantsGuide = Boolean(data.grantsGuide);
      const verifiedAt = data.verifiedAt || new Date().toISOString();

      if (grantsPro) {
        setIsProUnlocked(true);
      }
      if (grantsGuide) {
        setIsGuideUnlocked(true);
      }
      try {
        if (grantsPro) {
          window.localStorage.setItem(PRO_UNLOCK_STORAGE_KEY, 'true');
          window.localStorage.setItem(
            PRO_LICENSE_STORAGE_KEY,
            JSON.stringify({ key: licenseKey, verifiedAt })
          );
        }
        if (grantsGuide) {
          window.localStorage.setItem(GUIDE_UNLOCKED_STORAGE_KEY, 'true');
          window.localStorage.setItem(
            GUIDE_LICENSE_STORAGE_KEY,
            JSON.stringify({ key: licenseKey, verifiedAt })
          );
        }
      } catch {
        // Ignore storage quota errors
      }
      return { ok: true, grantsPro, grantsGuide };
    } catch {
      return {
        ok: false,
        error:
          'Could not reach Gumroad to verify your key. Check your internet connection and try again.',
      };
    }
  };

  const handleExportBackup = () => {
    const json = exportLocalBackupJson();
    const dateStamp = new Date().toISOString().slice(0, 10);
    downloadFile(
      json,
      `xeloflow-backup-${dateStamp}.json`,
      'application/json;charset=utf-8'
    );
  };

  const handleRestoreBackup = (rawJson: string): boolean => {
    const ok = restoreLocalBackupJson(rawJson);
    if (!ok) return false;
    window.location.reload();
    return true;
  };

  const handleToggleProMode = () => {
    setIsProUnlocked((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(PRO_UNLOCK_STORAGE_KEY, String(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handleSelectScenario = (id: string) => {
    const found = scenarios.find((s) => s.id === id);
    if (!found) return;
    setActiveScenarioId(id);
    setState(found.state);
    setChartRevealKey((k) => k + 1);
  };

  const handleSaveToActiveScenario = () => {
    const nowIso = new Date().toISOString();
    setScenarios((prev) =>
      prev.map((s) =>
        s.id === activeScenarioId ? { ...s, updatedAt: nowIso, state } : s
      )
    );
  };

  const handleAddBill = (bill: Omit<BillItem, 'id'>) => {
    const id = `bill-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setState((prev) => ({
      ...prev,
      bills: [...prev.bills, { ...bill, id }],
    }));
  };

  const handleUpdateBill = (id: string, patch: Partial<BillItem>) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) => (b.id === id ? { ...b, ...patch } : b)),
    }));
  };

  const handleDeleteBill = (id: string) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.filter((b) => b.id !== id),
    }));
  };

  const handleToggleAllSubs = (enableDueBeforePayday: boolean) => {
    setState((prev) => ({
      ...prev,
      bills: prev.bills.map((b) =>
        b.isRecurringSub ? { ...b, isDueBeforePayday: enableDueBeforePayday } : b
      ),
    }));
  };

  const handleUpdateRatio = (key: keyof SplitRatios, nextValue: number) => {
    setState((prev) => ({
      ...prev,
      splitRatios: rebalanceSplitRatios(prev.splitRatios, key, nextValue),
    }));
  };

  const handleApplyPreset = (ratios: SplitRatios) => {
    setState((prev) => ({
      ...prev,
      splitRatios: ratios,
    }));
    setChartRevealKey((k) => k + 1);
  };

  const handleAddDebt = (debt: Omit<DebtItem, 'id'>) => {
    const id = `debt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setState((prev) => ({
      ...prev,
      debts: [...prev.debts, { ...debt, id }],
    }));
  };

  const handleUpdateDebt = (id: string, patch: Partial<DebtItem>) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    }));
  };

  const handleDeleteDebt = (id: string) => {
    setState((prev) => ({
      ...prev,
      debts: prev.debts.filter((d) => d.id !== id),
    }));
  };

  return (
    <LazyMotion features={domAnimation}>
      <PrintPaycheckSheet state={state} summary={summary} />
      <div id="top" className="min-h-screen w-full overflow-x-clip pb-28 print:hidden md:pb-16">
        <Header
          currency={state.currency}
          onCurrencyChange={(currency) => setState((prev) => ({ ...prev, currency }))}
          onResetDemo={handleResetDemo}
          onOpenExportModal={() => setModalState({ open: true, mode: 'pdf' })}
          onOpenLicenseModal={() => setModalState({ open: true, mode: 'license' })}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          isProUnlocked={isProUnlocked}
          isGuideUnlocked={isGuideUnlocked}
          onToggleProMode={handleToggleProMode}
          onExportBackup={handleExportBackup}
          onRestoreBackup={handleRestoreBackup}
        />

        <main className="mx-auto mt-4 w-full max-w-6xl space-y-5 px-3.5 sm:mt-6 sm:space-y-6 sm:px-6">
          {/* Editorial Intro Pill + Hero Visual Accent + Smart Split Quiz CTA */}
          <m.section
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="glass-bento flex flex-col justify-between gap-4 overflow-hidden p-5 sm:flex-row sm:items-center sm:p-6"
          >
            <div className="max-w-xl">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-3 py-1 text-[11px] font-semibold text-[#5C5852] dark:bg-white/10 dark:text-[#B9B2A8]">
                <ShieldCheck className="h-3.5 w-3.5 text-[#141312] dark:text-[#D4F268]" />
                <span>Zero-login · Runs 100% locally in your browser</span>
              </div>
              <h1 className="font-display mt-2.5 text-2xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE] sm:text-3xl">
                Split every paycheck before bills or impulses steal it.
              </h1>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5C5852] dark:text-[#B9B2A8] sm:text-sm">
                Answer 3 quick questions so our rule engine tailors your paycheck split, daily safe-to-spend limit, and fastest debt-free date.
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setQuizOpen(true)}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#141312] px-4 text-xs font-bold text-[#D4F268] shadow-sm transition hover:bg-[#2A2826] active:scale-95 dark:bg-[#D4F268] dark:text-[#141312]"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>
                    {activeProfile.hasCustomized
                      ? 'Customize Split Rules'
                      : 'Build Smart Split Rules'}
                  </span>
                </button>
              </div>
            </div>

            <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-[22px] border border-white/80 bg-[#F4EFEA] shadow-sm sm:h-36 sm:w-60">
              <img
                src="/images/hero-glass-prism.jpg"
                alt="Editorial glassmorphic cashflow sculpture"
                className="h-full w-full object-cover"
              />
            </div>
          </m.section>

          {/* Cockpit vs Tools Tab Switcher */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="inline-flex w-full rounded-full border border-white/80 bg-white/75 p-1.5 shadow-sm backdrop-blur-xl dark:border-white/10 dark:bg-[#1C1B19]/80 sm:w-auto">
                <button
                  type="button"
                  onClick={() => setActiveView('cockpit')}
                  className={`flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-xs font-bold transition sm:flex-initial ${
                    activeView === 'cockpit'
                      ? 'bg-[#141312] text-white shadow-sm dark:bg-[#D4F268] dark:text-[#141312]'
                      : 'text-[#5C5852] hover:text-[#141312] dark:text-[#B9B2A8]'
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Paycheck Cockpit</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('tools')}
                  className={`flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-full px-5 text-xs font-bold transition sm:flex-initial ${
                    activeView === 'tools'
                      ? 'bg-[#141312] text-white shadow-sm dark:bg-[#D4F268] dark:text-[#141312]'
                      : 'text-[#5C5852] hover:text-[#141312] dark:text-[#B9B2A8]'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5" />
                  <span>Tools</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      activeView === 'tools'
                        ? 'bg-[#D4F268] text-[#141312] dark:bg-[#141312] dark:text-[#D4F268]'
                        : 'bg-black/8 text-[#141312] dark:bg-white/15 dark:text-white'
                    }`}
                  >
                    6
                  </span>
                </button>
              </div>

              {isGuideUnlocked && (
                <Link
                  href="/playbook"
                  className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full border border-black/10 bg-[#D4F268] px-4 text-xs font-extrabold text-[#141312] shadow-sm transition hover:brightness-95 active:scale-95 sm:w-auto"
                >
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span>Open Income Playbook</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                </Link>
              )}
            </div>

            {/* Single-Row Scrollable Quick Offer & Key Chips */}
            {!(isProUnlocked && isGuideUnlocked) && (
              <div
                aria-label="Quick toolkit offers"
                className="no-scrollbar flex items-center gap-2 overflow-x-auto py-0.5"
              >
                <button
                  type="button"
                  onClick={() => setModalState({ open: true, mode: 'license' })}
                  className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-black/15 bg-white px-3 py-1.5 text-[11px] font-bold text-[#141312] shadow-xs transition hover:bg-[#D4F268]/40 dark:border-white/15 dark:bg-white/12 dark:text-[#F6F3EE]"
                >
                  <KeyRound className="h-3 w-3 shrink-0" />
                  <span>Enter Key</span>
                </button>

                <a
                  href={GUMROAD_LINKS.playbook}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-black/10 bg-white/80 px-3 py-1.5 text-[11px] font-bold text-[#141312] shadow-xs transition hover:bg-white dark:border-white/12 dark:bg-white/10 dark:text-[#F6F3EE]"
                >
                  <span>$24 Reset PDF</span>
                  <ArrowUpRight className="h-3 w-3 opacity-70" />
                </a>

                {!isGuideUnlocked && (
                  <a
                    href={GUMROAD_LINKS.incomeGuide}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-black/10 bg-white/80 px-3 py-1.5 text-[11px] font-bold text-[#141312] shadow-xs transition hover:bg-white dark:border-white/12 dark:bg-white/10 dark:text-[#F6F3EE]"
                  >
                    <span>$39 Wealth Guide</span>
                    <ArrowUpRight className="h-3 w-3 opacity-70" />
                  </a>
                )}

                {!isProUnlocked && !isGuideUnlocked ? (
                  <a
                    href={GUMROAD_LINKS.templateBundle}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#141312] px-3 py-1.5 text-[11px] font-extrabold text-[#D4F268] shadow-xs transition hover:bg-[#2A2826]"
                  >
                    <span>$59 Bundle</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                ) : !isProUnlocked ? (
                  <a
                    href={GUMROAD_LINKS.proExport}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#141312] px-3 py-1.5 text-[11px] font-extrabold text-[#D4F268] shadow-xs transition hover:bg-[#2A2826]"
                  >
                    <span>$29 Pro Unlock</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </a>
                ) : null}
              </div>
            )}
          </div>

          {/* 4 Primary KPIs Always Above the Fold */}
          <m.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
          >
            <KpiSummaryStrip
              currency={state.currency}
              nextPaydayDate={state.nextPaydayDate}
              summary={summary}
            />
          </m.div>

          {activeView === 'tools' ? (
            <ToolsHub
              state={state}
              summary={summary}
              isProUnlocked={isProUnlocked}
              wishlist={wishlist}
              subDecisions={subDecisions}
              onAddWishlist={(item) => setWishlist((prev) => [item, ...prev])}
              onRemoveWishlist={(id) =>
                setWishlist((prev) => prev.filter((w) => w.id !== id))
              }
              onSubDecisionChange={(billId, decision) =>
                setSubDecisions((prev) => ({ ...prev, [billId]: decision }))
              }
              onAddSinkingFundBill={handleAddBill}
              onOpenProGate={() => setModalState({ open: true, mode: 'tools' })}
            />
          ) : (
            <>
              {/* Local Scenario Profiles Switcher */}
              <ScenarioBar
                scenarios={scenarios}
                activeScenarioId={activeScenarioId}
                currentState={state}
                onSelectScenario={handleSelectScenario}
                onSaveToActiveScenario={handleSaveToActiveScenario}
              />

              {/* 1-Line Impulse Purchase Affordability Check */}
              <ImpulseCheckBar
                currency={state.currency}
                safeToSpendTotal={summary.safeToSpendTotal}
                safeToSpendPerDay={summary.safeToSpendPerDay}
                daysUntilPayday={summary.daysUntilPayday}
              />

              {/* Section A: Paycheck & Bills Cockpit (2-Column Desktop, Stacked Mobile) */}
              <section
                id="section-cockpit"
                aria-label="Paycheck and Auto-Split Cockpit"
                className="grid min-w-0 scroll-mt-24 grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start"
              >
                {/* Left Column: Inputs + Bills */}
                <div className="min-w-0 space-y-5 lg:col-span-5">
                  <PaycheckInputs
                    currency={state.currency}
                    paycheckAmount={state.paycheckAmount}
                    payFrequency={state.payFrequency}
                    nextPaydayDate={state.nextPaydayDate}
                    currentBankBalance={state.currentBankBalance}
                    includeCurrentBalance={state.includeCurrentBalance}
                    availableCashPool={summary.availableCashPool}
                    onChange={(patch) => setState((prev) => ({ ...prev, ...patch }))}
                  />

                  <BillsManager
                    currency={state.currency}
                    bills={state.bills}
                    totalBillsDueBeforePayday={summary.totalBillsDueBeforePayday}
                    totalDebtMinimums={summary.totalDebtMinimums}
                    availableCashPool={summary.availableCashPool}
                    subscriptionDrain={summary.subscriptionDrain}
                    hidePlaybookUpsell={isProUnlocked && isGuideUnlocked}
                    onAddBill={handleAddBill}
                    onUpdateBill={handleUpdateBill}
                    onDeleteBill={handleDeleteBill}
                    onToggleAllSubs={handleToggleAllSubs}
                  />
                </div>

                {/* Right Column: Safe-to-Spend Hero + Smart Split Rules + Animated Pie Chart */}
                <div className="min-w-0 lg:col-span-7">
                  <SplitAllocator
                    currency={state.currency}
                    summary={summary}
                    splitRatios={state.splitRatios}
                    recommendation={recommendation}
                    isCalculating={isCalculating}
                    calcStepIndex={calcStepIndex}
                    chartRevealKey={chartRevealKey}
                    hasCustomized={activeProfile.hasCustomized}
                    onUpdateRatio={handleUpdateRatio}
                    onApplyPreset={handleApplyPreset}
                    onOpenQuiz={() => setQuizOpen(true)}
                    onRunSmartOptimize={() => runSmartCalculation(activeProfile)}
                  />
                </div>
              </section>

              {/* Section B: Debt Kill-Switch Simulator */}
              <DebtSimulator
                currency={state.currency}
                debts={state.debts}
                strategy={state.debtStrategy}
                extraDebtPerMonth={state.extraDebtPerMonth}
                simulation={summary.debtSimulation}
                onStrategyChange={(debtStrategy) =>
                  setState((prev) => ({ ...prev, debtStrategy }))
                }
                onExtraDebtChange={(extraDebtPerMonth) =>
                  setState((prev) => ({ ...prev, extraDebtPerMonth }))
                }
                onAddDebt={handleAddDebt}
                onUpdateDebt={handleUpdateDebt}
                onDeleteDebt={handleDeleteDebt}
              />

              {/* Section C & D: Shareable Summary, Calendar/Sheets Bridge, Pro Export & Gumroad Upsells */}
              <UpsellStrip
                state={state}
                summary={summary}
                isProUnlocked={isProUnlocked}
                isGuideUnlocked={isGuideUnlocked}
                onOpenExportModal={(mode) => setModalState({ open: true, mode })}
              />
            </>
          )}

          {/* Minimal Editorial Footer */}
          <footer className="flex flex-col items-center justify-between gap-2 border-t border-black/8 pt-6 text-center text-xs text-[#8A847C] dark:border-white/10 sm:flex-row sm:text-left">
            <p>
              <strong className="font-display text-[#141312] dark:text-[#F6F3EE]">
                {BRAND.name}
              </strong>{' '}
              — {BRAND.tagline}
            </p>
            <p>100% client-side · Data saved locally on your device</p>
          </footer>
        </main>

        <MobileDock activeView={activeView} onSelectView={setActiveView} />

        <PromoSlideUp
          hasPro={isProUnlocked}
          hasGuide={isGuideUnlocked}
          ready={hydrated}
        />

        <SmartSplitWizard
          isOpen={quizOpen}
          initialProfile={activeProfile}
          onClose={() => setQuizOpen(false)}
          onComplete={(profile) => runSmartCalculation(profile)}
        />

        <ExportGateModal
          isOpen={modalState.open}
          mode={modalState.mode}
          currency={state.currency}
          summary={summary}
          isProUnlocked={isProUnlocked}
          isGuideUnlocked={isGuideUnlocked}
          onUnlockWithCode={handleVerifyProLicense}
          onClose={() => setModalState((prev) => ({ ...prev, open: false }))}
        />
      </div>
    </LazyMotion>
  );
}
