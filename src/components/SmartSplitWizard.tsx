'use client';

import { ArrowLeft, Check, Flame, Shield, Sparkles, TrendingUp, X } from 'lucide-react';
import { m } from 'framer-motion';
import { useEffect, useState } from 'react';
import type {
  CushionLevel,
  LifestyleMode,
  PrimaryGoal,
  SmartSplitProfile,
} from '@/types/planner';

interface SmartSplitWizardProps {
  isOpen: boolean;
  initialProfile: SmartSplitProfile;
  onClose: () => void;
  onComplete: (profile: SmartSplitProfile) => void;
}

const GOAL_OPTIONS: Array<{
  value: PrimaryGoal;
  title: string;
  desc: string;
  icon: typeof Flame;
}> = [
  {
    value: 'crush_debt',
    title: 'Crush Debt Fast',
    desc: 'Throw max extra cash at high-APR balances first',
    icon: Flame,
  },
  {
    value: 'build_safety',
    title: 'Build Safety Net',
    desc: 'Stack an emergency buffer before aggressive investing',
    icon: Shield,
  },
  {
    value: 'grow_wealth',
    title: 'Grow Wealth & Invest',
    desc: 'Front-load index funds and compounding assets',
    icon: TrendingUp,
  },
  {
    value: 'balanced_life',
    title: 'Balanced Flow',
    desc: 'Steady wealth + debt progress with room to enjoy life',
    icon: Sparkles,
  },
];

const CUSHION_OPTIONS: Array<{
  value: CushionLevel;
  title: string;
  desc: string;
}> = [
  {
    value: 'starter',
    title: 'Under 1 month saved',
    desc: 'Priority: prevent overdrafts & build instant cash cushion',
  },
  {
    value: 'growing',
    title: '1 to 3 months saved',
    desc: 'Steady buffer while accelerating debt & wealth',
  },
  {
    value: 'solid',
    title: '3 to 6+ months locked in',
    desc: 'Redirect excess emergency slice into growth & debt',
  },
];

const LIFESTYLE_OPTIONS: Array<{
  value: LifestyleMode;
  title: string;
  desc: string;
}> = [
  {
    value: 'monk',
    title: 'Focused Sprint',
    desc: 'Keep fun tight (~10–15%) to hit targets way faster',
  },
  {
    value: 'steady',
    title: 'Realistic & Sustainable',
    desc: 'Balanced guilt-free spending you can stick with all year',
  },
  {
    value: 'flexible',
    title: 'Lifestyle-First',
    desc: 'Protect dining, travel & hobbies while automating savings',
  },
];

export function SmartSplitWizard({
  isOpen,
  initialProfile,
  onClose,
  onComplete,
}: SmartSplitWizardProps) {
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<SmartSplitProfile>(initialProfile);

  useEffect(() => {
    if (isOpen) {
      setStep(0);
      setDraft(initialProfile);
    }
  }, [isOpen, initialProfile]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const totalSteps = 3;
  const progressPct = ((step + 1) / totalSteps) * 100;

  const handleNext = () => {
    if (step < totalSteps - 1) {
      setStep((s) => s + 1);
    } else {
      onComplete({ ...draft, hasCustomized: true });
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-quiz-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#141312]/50 p-0 backdrop-blur-md sm:items-center sm:p-4"
      onClick={onClose}
    >
      <m.div
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.25 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md overflow-hidden rounded-t-[32px] border border-white/85 bg-[#FAF8F5]/95 p-6 shadow-2xl backdrop-blur-2xl dark:border-white/15 dark:bg-[#1A1917]/95 sm:rounded-[32px] sm:p-7"
      >
        {/* Top Ambient Blush Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 right-0 h-44 w-44 rounded-full bg-[#F2C4CE]/45 blur-3xl dark:bg-[#D4F268]/15"
        />

        {/* Focus-Preference Style Step Header */}
        <div className="relative flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => (step > 0 ? setStep((s) => s - 1) : onClose())}
            aria-label={step > 0 ? 'Previous question' : 'Close quiz'}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/5 text-[#141312] transition hover:bg-black/10 dark:bg-white/10 dark:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex flex-1 items-center gap-2">
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
              <div
                className="h-full rounded-full bg-[#141312] transition-all duration-300 dark:bg-[#D4F268]"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="rounded-full bg-[#141312] px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums dark:bg-[#D4F268] dark:text-[#141312]">
              {step + 1}/{totalSteps}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close quiz"
            className="flex h-10 w-10 items-center justify-center rounded-full bg-black/5 text-[#141312] transition hover:bg-black/10 dark:bg-white/10 dark:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Content */}
        <div className="relative mt-6">
          {step === 0 && (
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A847C]">
                Smart Split Rules
              </span>
              <h2
                id="smart-quiz-title"
                className="font-display mt-1 text-2xl font-bold leading-tight tracking-tight text-[#141312] dark:text-[#F6F3EE]"
              >
                What matters most for your next paycheck?
              </h2>
              <div className="mt-5 space-y-2.5">
                {GOAL_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const selected = draft.primaryGoal === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft({ ...draft, primaryGoal: opt.value })}
                      className={`flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] ${
                        selected
                          ? 'border-[#141312] bg-[#141312] text-white shadow-md dark:border-[#D4F268] dark:bg-[#D4F268] dark:text-[#141312]'
                          : 'border-black/8 bg-white/80 text-[#141312] hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-[#F6F3EE]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                            selected
                              ? 'bg-[#D4F268] text-[#141312] dark:bg-[#141312] dark:text-[#D4F268]'
                              : 'bg-black/5 text-[#141312] dark:bg-white/10 dark:text-[#D4F268]'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </span>
                        <div>
                          <p className="text-sm font-bold">{opt.title}</p>
                          <p
                            className={`text-[11px] ${
                              selected
                                ? 'text-white/75 dark:text-[#141312]/75'
                                : 'text-[#8A847C]'
                            }`}
                          >
                            {opt.desc}
                          </p>
                        </div>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A847C]">
                Safety Cushion Check
              </span>
              <h2
                id="smart-quiz-title"
                className="font-display mt-1 text-2xl font-bold leading-tight tracking-tight text-[#141312] dark:text-[#F6F3EE]"
              >
                How strong is your emergency cash cushion?
              </h2>
              <div className="mt-5 space-y-2.5">
                {CUSHION_OPTIONS.map((opt) => {
                  const selected = draft.cushionLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft({ ...draft, cushionLevel: opt.value })}
                      className={`flex min-h-[62px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] ${
                        selected
                          ? 'border-[#141312] bg-[#141312] text-white shadow-md dark:border-[#D4F268] dark:bg-[#D4F268] dark:text-[#141312]'
                          : 'border-black/8 bg-white/80 text-[#141312] hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-[#F6F3EE]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold">{opt.title}</p>
                        <p
                          className={`text-[11px] ${
                            selected
                              ? 'text-white/75 dark:text-[#141312]/75'
                              : 'text-[#8A847C]'
                          }`}
                        >
                          {opt.desc}
                        </p>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A847C]">
                Spending Discipline
              </span>
              <h2
                id="smart-quiz-title"
                className="font-display mt-1 text-2xl font-bold leading-tight tracking-tight text-[#141312] dark:text-[#F6F3EE]"
              >
                How strict do you want your guilt-free fun cap?
              </h2>
              <div className="mt-5 space-y-2.5">
                {LIFESTYLE_OPTIONS.map((opt) => {
                  const selected = draft.lifestyleMode === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraft({ ...draft, lifestyleMode: opt.value })}
                      className={`flex min-h-[62px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition active:scale-[0.99] ${
                        selected
                          ? 'border-[#141312] bg-[#141312] text-white shadow-md dark:border-[#D4F268] dark:bg-[#D4F268] dark:text-[#141312]'
                          : 'border-black/8 bg-white/80 text-[#141312] hover:bg-white dark:border-white/10 dark:bg-white/[0.05] dark:text-[#F6F3EE]'
                      }`}
                    >
                      <div>
                        <p className="text-sm font-bold">{opt.title}</p>
                        <p
                          className={`text-[11px] ${
                            selected
                              ? 'text-white/75 dark:text-[#141312]/75'
                              : 'text-[#8A847C]'
                          }`}
                        >
                          {opt.desc}
                        </p>
                      </div>
                      {selected && <Check className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Bottom Primary Continue / Calculate CTA */}
        <button
          type="button"
          onClick={handleNext}
          className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#D4F268] text-sm font-bold text-[#141312] shadow-sm transition hover:brightness-95 active:scale-[0.98]"
        >
          {step < totalSteps - 1 ? (
            <span>Continue</span>
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              <span>Calculate Smart Split</span>
            </>
          )}
        </button>
      </m.div>
    </div>
  );
}
