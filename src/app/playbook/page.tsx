'use client';

import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Check,
  KeyRound,
  Loader2,
  Lock,
  Sparkles,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { BRAND, GUMROAD_LINKS } from '@/lib/brand';

const PRO_UNLOCK_STORAGE_KEY = 'xeloflow_pro_v1';
const PRO_LICENSE_STORAGE_KEY = 'xeloflow_pro_license_v1';
const GUIDE_UNLOCKED_STORAGE_KEY = 'xeloflow_guide_unlocked_v1';
const GUIDE_LICENSE_STORAGE_KEY = 'xeloflow_guide_license_v1';
const THEME_STORAGE_KEY = 'xeloflow_theme_v1';

export default function PlaybookPortalPage() {
  const [hydrated, setHydrated] = useState(false);
  const [isGuideUnlocked, setIsGuideUnlocked] = useState(false);
  const [savedGuideKey, setSavedGuideKey] = useState('');
  const [licenseInput, setLicenseInput] = useState('');
  const [licenseError, setLicenseError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }

      const unlocked =
        window.localStorage.getItem(GUIDE_UNLOCKED_STORAGE_KEY) === 'true';
      setIsGuideUnlocked(unlocked);

      const rawLicense = window.localStorage.getItem(GUIDE_LICENSE_STORAGE_KEY);
      if (rawLicense) {
        const parsed = JSON.parse(rawLicense) as { key?: string };
        if (parsed?.key) {
          setSavedGuideKey(parsed.key);
        }
      }
    } catch {
      // Ignore storage errors
    } finally {
      setHydrated(true);
    }
  }, []);

  const portalSrc = useMemo(() => {
    const base = BRAND.guidePortalUrl.replace(/\/+$/, '');
    if (!savedGuideKey) return base;
    return `${base}#xeloflow_key=${encodeURIComponent(savedGuideKey)}`;
  }, [savedGuideKey]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const licenseKey = licenseInput.trim();
    if (!licenseKey || isVerifying) {
      if (!licenseKey) setLicenseError('Please enter your Gumroad license key.');
      return;
    }

    setIsVerifying(true);
    setLicenseError('');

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
        setLicenseError(
          data.error ||
            'License key not recognized. Double-check your Gumroad receipt.'
        );
        setIsVerifying(false);
        return;
      }

      const nowIso = data.verifiedAt || new Date().toISOString();
      if (data.grantsPro) {
        window.localStorage.setItem(PRO_UNLOCK_STORAGE_KEY, 'true');
        window.localStorage.setItem(
          PRO_LICENSE_STORAGE_KEY,
          JSON.stringify({ key: licenseKey, verifiedAt: nowIso })
        );
      }

      if (data.grantsGuide) {
        window.localStorage.setItem(GUIDE_UNLOCKED_STORAGE_KEY, 'true');
        window.localStorage.setItem(
          GUIDE_LICENSE_STORAGE_KEY,
          JSON.stringify({ key: licenseKey, verifiedAt: nowIso })
        );
        setSavedGuideKey(licenseKey);
        setIsGuideUnlocked(true);
        setLicenseInput('');
      } else {
        setLicenseError(
          'That key unlocked XeloFlow Pro ($29), not the $39 Income & Wealth Playbook. Enter your Playbook or $59 Bundle key to open the guide.'
        );
      }
    } catch {
      setLicenseError(
        'Could not reach Gumroad to verify your key. Check your internet connection and try again.'
      );
    } finally {
      setIsVerifying(false);
    }
  };

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4EFEA] text-sm font-semibold text-[#5C5852] dark:bg-[#121110] dark:text-[#B9B2A8]">
        Loading {BRAND.name} Playbook...
      </div>
    );
  }

  if (isGuideUnlocked) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#F4EFEA] dark:bg-[#121110]">
        <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-black/10 bg-white/85 px-3 backdrop-blur-xl dark:border-white/10 dark:bg-[#1C1B19]/90 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link
              href="/"
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-black/12 bg-white px-3 text-xs font-bold text-[#141312] transition hover:bg-black/5 dark:border-white/15 dark:bg-white/10 dark:text-[#F6F3EE]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Cockpit</span>
            </Link>

            <div className="flex min-w-0 items-center gap-2">
              <span className="font-display truncate text-sm font-bold text-[#141312] dark:text-[#F6F3EE]">
                {BRAND.name} Income &amp; Wealth Playbook
              </span>
              <span className="hidden items-center gap-1 rounded-full bg-[#D4F268] px-2.5 py-0.5 text-[10px] font-extrabold text-[#141312] sm:inline-flex">
                <Check className="h-3 w-3" />
                Unlocked
              </span>
            </div>
          </div>

          <a
            href={portalSrc}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-[#141312] px-3.5 text-xs font-bold text-[#D4F268] transition hover:bg-[#2A2826] dark:bg-[#D4F268] dark:text-[#141312]"
          >
            <span>Open Full Tab</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </header>

        <iframe
          src={portalSrc}
          title={`${BRAND.name} Income & Wealth Playbook`}
          className="h-[calc(100dvh-56px)] w-full flex-1 border-0 bg-[#F4EFEA] dark:bg-[#121110]"
        />
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-4 py-10">
      <div className="glass-bento w-full max-w-lg p-6 sm:p-8">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/"
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-black/10 bg-white/80 px-3.5 text-xs font-bold text-[#141312] transition hover:bg-white dark:border-white/15 dark:bg-white/10 dark:text-[#F6F3EE]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Cockpit</span>
          </Link>

          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#141312]">
            <BookOpen className="h-3.5 w-3.5" />
            <span>$39 Playbook</span>
          </span>
        </div>

        <h1 className="font-display mt-5 text-2xl font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE]">
          Open XeloFlow Income &amp; Wealth Playbook
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#5C5852] dark:text-[#B9B2A8] sm:text-sm">
          Enter your Gumroad license key for the <strong>$39 Income &amp; Wealth Playbook</strong> or <strong>$59 Complete Reset Bundle</strong> to unlock and launch the portal right here on {BRAND.name}.
        </p>

        <form onSubmit={handleVerifySubmit} className="mt-5 space-y-3">
          <label
            htmlFor="playbook-license-input"
            className="flex items-center gap-1.5 text-xs font-semibold text-[#5C5852] dark:text-[#B9B2A8]"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span>Gumroad License Key</span>
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="playbook-license-input"
              type="text"
              value={licenseInput}
              disabled={isVerifying}
              onChange={(e) => setLicenseInput(e.target.value)}
              placeholder="Paste your Gumroad key"
              className="h-11 flex-1 rounded-full border border-black/12 bg-white px-4 text-sm font-semibold text-[#141312] outline-none focus:border-[#141312] disabled:opacity-60 dark:border-white/15 dark:bg-white/10 dark:text-white"
            />
            <button
              type="submit"
              disabled={isVerifying}
              className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-full bg-[#141312] px-5 text-xs font-extrabold text-[#D4F268] transition hover:bg-[#2A2826] disabled:opacity-60 dark:bg-[#D4F268] dark:text-[#141312]"
            >
              {isVerifying ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Verifying...</span>
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Unlock Playbook</span>
                </>
              )}
            </button>
          </div>
          {licenseError && (
            <p
              role="alert"
              className="text-xs font-semibold text-red-600 dark:text-red-400"
            >
              {licenseError}
            </p>
          )}
        </form>

        <div className="mt-6 grid grid-cols-1 gap-2.5 border-t border-black/8 pt-5 dark:border-white/10 sm:grid-cols-2">
          <a
            href={GUMROAD_LINKS.incomeGuide}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#D4F268] px-4 text-xs font-extrabold text-[#141312] transition hover:brightness-95"
          >
            <span>Get Playbook ($39)</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
          <a
            href={GUMROAD_LINKS.templateBundle}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#141312] px-4 text-xs font-extrabold text-white transition hover:bg-[#2A2826] dark:bg-white/15"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#D4F268]" />
            <span>Get Bundle ($59)</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
