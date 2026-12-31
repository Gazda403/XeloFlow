'use client';

import {
  ArrowUpRight,
  BookOpen,
  Crown,
  Download,
  FileUp,
  HardDriveDownload,
  KeyRound,
  Moon,
  MoreHorizontal,
  RotateCcw,
  Sun,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { BRAND } from '@/lib/brand';
import type { CurrencyCode } from '@/types/planner';

interface HeaderProps {
  currency: CurrencyCode;
  onCurrencyChange: (currency: CurrencyCode) => void;
  onResetDemo: () => void;
  onOpenExportModal: () => void;
  onOpenLicenseModal: () => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isProUnlocked: boolean;
  isGuideUnlocked: boolean;
  onToggleProMode: () => void;
  onExportBackup: () => void;
  onRestoreBackup: (rawJson: string) => boolean;
}

const CURRENCIES: CurrencyCode[] = ['USD', 'EUR', 'GBP', 'BAM', 'RSD'];

const SHOW_DEMO_PRO_SWITCH =
  process.env.NODE_ENV === 'development' ||
  process.env.NEXT_PUBLIC_ENABLE_DEMO_PRO_SWITCH === 'true';

export function Header({
  currency,
  onCurrencyChange,
  onResetDemo,
  onOpenExportModal,
  onOpenLicenseModal,
  isDark,
  onToggleTheme,
  isProUnlocked,
  isGuideUnlocked,
  onToggleProMode,
  onExportBackup,
  onRestoreBackup,
}: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [backupNotice, setBackupNotice] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [menuOpen]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onRestoreBackup(text);
      setBackupNotice(ok ? 'Backup restored!' : 'Invalid XeloFlow backup JSON.');
      window.setTimeout(() => setBackupNotice(''), 2600);
    } catch {
      setBackupNotice('Could not read backup file.');
      window.setTimeout(() => setBackupNotice(''), 2600);
    }
  };

  return (
    <header className="sticky top-0 z-40 w-full px-3 pt-3 sm:px-6 sm:pt-4">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 rounded-full border border-white/85 bg-white/75 px-3 py-1.5 shadow-[0_10px_28px_rgba(20,19,18,0.06)] backdrop-blur-2xl saturate-150 dark:border-white/10 dark:bg-[#1C1B19]/80 sm:px-3.5 sm:py-2">
        {/* Brand Identity — always readable in full */}
        <a
          href="#top"
          className="flex min-h-[38px] shrink-0 items-center gap-2 pl-0.5 pr-1 focus:outline-none sm:gap-2.5 sm:pl-1.5 sm:pr-2"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-black/10 bg-[#F4EFEA] shadow-sm dark:border-white/15">
            <img
              src="/images/xeloflow-logo.jpg"
              alt={`${BRAND.name} logo`}
              className="h-full w-full scale-125 object-cover object-top"
            />
          </span>
          <div className="flex flex-col leading-none">
            <span className="font-display whitespace-nowrap text-base font-bold tracking-tight text-[#141312] dark:text-[#F6F3EE] sm:text-lg">
              {BRAND.name}
            </span>
            <span className="hidden text-[11px] font-medium text-[#8A847C] sm:block">
              {BRAND.tagline}
            </span>
          </div>
        </a>

        {/* Controls */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Currency Selector */}
          <label className="sr-only" htmlFor="currency-select">
            Select currency
          </label>
          <select
            id="currency-select"
            value={currency}
            onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
            className="h-9 cursor-pointer rounded-full border border-black/10 bg-white/85 px-2.5 text-xs font-semibold text-[#141312] outline-none transition hover:bg-white focus:ring-2 focus:ring-[#141312]/20 dark:border-white/15 dark:bg-white/10 dark:text-[#F6F3EE] dark:hover:bg-white/15 sm:h-10 sm:px-3 sm:text-sm"
            aria-label="Currency"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code} className="bg-white text-[#141312]">
                {code}
              </option>
            ))}
          </select>

          {/* Desktop/Tablet Inline Reset & Theme Controls */}
          <button
            type="button"
            onClick={onResetDemo}
            title="Reset demo data"
            aria-label="Reset demo data"
            className="hidden h-10 items-center gap-1.5 rounded-full border border-black/10 bg-white/70 px-3 text-xs font-semibold text-[#5C5852] transition hover:bg-white hover:text-[#141312] active:scale-95 dark:border-white/10 dark:bg-white/5 dark:text-[#B9B2A8] dark:hover:bg-white/10 dark:hover:text-white md:flex"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>Reset Demo</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-black/10 bg-white/70 text-[#141312] transition hover:bg-white active:scale-95 dark:border-white/10 dark:bg-white/10 dark:text-[#F6F3EE] dark:hover:bg-white/15 sm:flex"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* Navbar Menu (Backup JSON + Mobile Reset/Theme + Dev-only Paid Mode Switch) */}
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Navbar menu"
              aria-expanded={menuOpen}
              className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition hover:bg-white active:scale-95 sm:h-10 sm:w-10 ${
                isProUnlocked || isGuideUnlocked
                  ? 'border-[#141312] bg-[#D4F268] text-[#141312]'
                  : 'border-black/10 bg-white/80 text-[#141312] dark:border-white/15 dark:bg-white/10 dark:text-[#F6F3EE]'
              }`}
            >
              <MoreHorizontal className="h-4 w-4" />
              {(isProUnlocked || isGuideUnlocked) && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border border-white bg-[#141312]"
                />
              )}
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileChange}
              className="hidden"
              aria-label="Restore backup JSON file"
            />

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-60 origin-top-right rounded-2xl border border-black/10 bg-white/95 p-2 shadow-xl backdrop-blur-2xl dark:border-white/15 dark:bg-[#1E1D1B]/95">
                {isGuideUnlocked && (
                  <Link
                    href="/playbook"
                    onClick={() => setMenuOpen(false)}
                    className="mb-1 flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl bg-[#D4F268] px-3 py-2 text-left text-xs font-extrabold text-[#141312] transition hover:brightness-95"
                  >
                    <span className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 shrink-0" />
                      <span>Open Income Playbook</span>
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                  </Link>
                )}

                {!(isProUnlocked && isGuideUnlocked) && (
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenLicenseModal();
                    }}
                    className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#141312] transition hover:bg-black/5 dark:text-[#F6F3EE] dark:hover:bg-white/10"
                  >
                    <KeyRound className="h-4 w-4 shrink-0" />
                    <span>Enter Gumroad License Key</span>
                  </button>
                )}

                {SHOW_DEMO_PRO_SWITCH && (
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isProUnlocked}
                    onClick={onToggleProMode}
                    className="flex min-h-[44px] w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-[#141312] transition hover:bg-black/5 dark:text-[#F6F3EE] dark:hover:bg-white/10"
                  >
                    <span className="flex items-center gap-2">
                      <Crown
                        className={`h-4 w-4 ${
                          isProUnlocked
                            ? 'text-[#141312] dark:text-[#D4F268]'
                            : 'text-[#8A847C]'
                        }`}
                      />
                      <span>
                        Paid Mode (Dev){' '}
                        <span className="block text-[10px] font-medium text-[#8A847C]">
                          {isProUnlocked ? 'Pro features active' : 'Free tier active'}
                        </span>
                      </span>
                    </span>
                    <span
                      className={`relative inline-flex h-6 w-10 shrink-0 items-center rounded-full p-0.5 transition-colors ${
                        isProUnlocked
                          ? 'bg-[#D4F268] ring-1 ring-[#141312]/20'
                          : 'bg-black/15 dark:bg-white/20'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-[#141312] shadow-sm transition-transform ${
                          isProUnlocked ? 'translate-x-4' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onExportBackup();
                    setBackupNotice('Backup JSON downloaded!');
                    window.setTimeout(() => setBackupNotice(''), 2400);
                  }}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#141312] transition hover:bg-black/5 dark:text-[#F6F3EE] dark:hover:bg-white/10"
                >
                  <HardDriveDownload className="h-4 w-4 shrink-0" />
                  <span>Export Backup (.json)</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#141312] transition hover:bg-black/5 dark:text-[#F6F3EE] dark:hover:bg-white/10"
                >
                  <FileUp className="h-4 w-4 shrink-0" />
                  <span>Restore Backup (.json)</span>
                </button>

                {backupNotice && (
                  <p className="px-3 py-1.5 text-[11px] font-bold text-emerald-700 dark:text-[#D4F268]">
                    {backupNotice}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onToggleTheme();
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#141312] transition hover:bg-black/5 dark:text-[#F6F3EE] dark:hover:bg-white/10 sm:hidden"
                >
                  {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                  <span>{isDark ? 'Light Mode' : 'Dark Mode'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onResetDemo();
                    setMenuOpen(false);
                  }}
                  className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-xs font-semibold text-[#141312] transition hover:bg-black/5 dark:text-[#F6F3EE] dark:hover:bg-white/10 md:hidden"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Demo Data</span>
                </button>
              </div>
            )}
          </div>

          {/* Export PDF (Triggers Pro Gate) */}
          <button
            type="button"
            onClick={onOpenExportModal}
            className="flex h-9 items-center gap-1.5 rounded-full bg-[#141312] px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-[#2A2826] active:scale-95 dark:bg-[#D4F268] dark:text-[#141312] dark:hover:bg-[#dff785] sm:h-10 sm:px-4 sm:text-sm"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">Export PDF</span>
            <span className="sm:hidden">PDF</span>
          </button>
        </div>
      </div>
    </header>
  );
}
