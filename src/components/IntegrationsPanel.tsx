'use client';

import {
  Calendar,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSpreadsheet,
  Lock,
  Send,
  Webhook,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { PlannerSummary } from '@/lib/calculations';
import {
  downloadFile,
  generateFullScheduleIcs,
  generatePaydayIcs,
  getGoogleCalendarUrl,
} from '@/lib/icsExport';
import {
  APPS_SCRIPT_WEBHOOK_TEMPLATE,
  copySnapshotTsv,
  exportFullCsv,
  SHEETS_WEBHOOK_STORAGE_KEY,
  syncSnapshotToWebhook,
} from '@/lib/sheetsExport';
import type { PlannerState } from '@/types/planner';

interface IntegrationsPanelProps {
  state: PlannerState;
  summary: PlannerSummary;
  isProUnlocked: boolean;
  onOpenProGate: () => void;
}

export function IntegrationsPanel({
  state,
  summary,
  isProUnlocked,
  onOpenProGate,
}: IntegrationsPanelProps) {
  const [tsvCopied, setTsvCopied] = useState(false);
  const [scriptCopied, setScriptCopied] = useState(false);
  const [webhookOpen, setWebhookOpen] = useState(false);
  const [webhookUrl, setWebhookUrl] = useState('');
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'synced' | 'error'>(
    'idle'
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SHEETS_WEBHOOK_STORAGE_KEY);
      if (saved) setWebhookUrl(saved);
    } catch {
      // Ignore
    }
  }, []);

  const handleSaveWebhookUrl = (val: string) => {
    setWebhookUrl(val);
    try {
      window.localStorage.setItem(SHEETS_WEBHOOK_STORAGE_KEY, val);
    } catch {
      // Ignore
    }
  };

  const handleDownloadPaydayIcs = () => {
    const ics = generatePaydayIcs(state, summary);
    downloadFile(ics, 'xeloflow-payday-schedule.ics', 'text/calendar;charset=utf-8');
  };

  const handleDownloadFullIcs = () => {
    if (!isProUnlocked) {
      onOpenProGate();
      return;
    }
    const ics = generateFullScheduleIcs(state, summary);
    downloadFile(ics, 'xeloflow-full-schedule.ics', 'text/calendar;charset=utf-8');
  };

  const handleCopyTsv = async () => {
    await copySnapshotTsv(state, summary);
    setTsvCopied(true);
    window.setTimeout(() => setTsvCopied(false), 2600);
  };

  const handleDownloadFullCsv = () => {
    if (!isProUnlocked) {
      onOpenProGate();
      return;
    }
    const csv = exportFullCsv(state, summary);
    downloadFile(csv, 'xeloflow-cashflow-export.csv', 'text/csv;charset=utf-8');
  };

  const handleToggleWebhookSetup = () => {
    if (!isProUnlocked) {
      onOpenProGate();
      return;
    }
    setWebhookOpen((prev) => !prev);
  };

  const handleCopyScript = async () => {
    try {
      await navigator.clipboard.writeText(APPS_SCRIPT_WEBHOOK_TEMPLATE);
    } catch {
      // Ignore
    }
    setScriptCopied(true);
    window.setTimeout(() => setScriptCopied(false), 2200);
  };

  const handleSyncWebhook = async () => {
    const trimmed = webhookUrl.trim();
    if (!trimmed) return;
    setSyncStatus('syncing');
    try {
      await syncSnapshotToWebhook(trimmed, state, summary);
      setSyncStatus('synced');
      window.setTimeout(() => setSyncStatus('idle'), 2800);
    } catch {
      setSyncStatus('error');
      window.setTimeout(() => setSyncStatus('idle'), 2800);
    }
  };

  const googleCalUrl = getGoogleCalendarUrl(state, summary);

  return (
    <section
      aria-label="Calendar and Spreadsheet Integrations"
      className="grid grid-cols-1 gap-4 md:grid-cols-2"
    >
      {/* Card 1: Calendar Reminders */}
      <div className="glass-bento flex flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D4F268] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141312]">
              <Calendar className="h-3.5 w-3.5" />
              Zero-Login Sync
            </span>
            <span className="text-[11px] font-semibold text-[#8A847C]">
              Apple · Google · Outlook
            </span>
          </div>

          <h3 className="font-display mt-3 text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
            Calendar Reminders
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
            Add your recurring Payday Transfer checklist, bill due alerts (2 days early), and &ldquo;Cancel Before Renewal?&rdquo; subscription prompts directly to your calendar.
          </p>
        </div>

        <div className="mt-5 space-y-2.5">
          {/* Free Actions */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <a
              href={googleCalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 text-xs font-bold text-[#141312] shadow-sm transition hover:bg-black/5 active:scale-[0.98] dark:border-white/15 dark:bg-white/10 dark:text-white"
            >
              <CalendarPlus className="h-3.5 w-3.5 shrink-0" />
              <span>Add to Google Calendar</span>
            </a>

            <button
              type="button"
              onClick={handleDownloadPaydayIcs}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#D4F268] px-3.5 text-xs font-bold text-[#141312] transition hover:brightness-95 active:scale-[0.98]"
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              <span>Download Payday .ics</span>
            </button>
          </div>

          {/* Pro Action */}
          <button
            type="button"
            onClick={handleDownloadFullIcs}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#141312] px-4 text-xs font-bold text-[#D4F268] shadow-sm transition hover:bg-[#2A2826] active:scale-[0.98] dark:bg-white/15 dark:text-[#D4F268]"
          >
            {isProUnlocked ? (
              <Download className="h-3.5 w-3.5 shrink-0" />
            ) : (
              <Lock className="h-3.5 w-3.5 shrink-0" />
            )}
            <span>Export Full Bill &amp; Sub Renewal .ics</span>
          </button>
        </div>
      </div>

      {/* Card 2: Google Sheets & Excel */}
      <div className="glass-bento flex flex-col justify-between p-5 sm:p-6">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/6 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#141312] dark:bg-white/10 dark:text-[#D4F268]">
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Spreadsheet Bridge
            </span>
            <span className="text-[11px] font-semibold text-[#8A847C]">
              Sheets · Excel · Numbers
            </span>
          </div>

          <h3 className="font-display mt-3 text-lg font-bold text-[#141312] dark:text-[#F6F3EE]">
            Google Sheets &amp; Excel
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
            Copy a ready-to-paste snapshot directly into cell A1, download a full multi-section CSV, or connect your own private Apps Script webhook.
          </p>
        </div>

        <div className="mt-5 space-y-2.5">
          {/* Free Action */}
          <button
            type="button"
            onClick={handleCopyTsv}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-black/12 bg-white px-4 text-xs font-bold text-[#141312] shadow-sm transition hover:bg-black/5 active:scale-[0.98] dark:border-white/15 dark:bg-white/10 dark:text-white"
          >
            {tsvCopied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600 dark:text-[#D4F268]" />
                <span>Copied! Paste into cell A1</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy Snapshot for Sheets</span>
              </>
            )}
          </button>

          {/* Pro Actions */}
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleDownloadFullCsv}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#141312] px-3.5 text-xs font-bold text-[#D4F268] shadow-sm transition hover:bg-[#2A2826] active:scale-[0.98] dark:bg-white/15"
            >
              {isProUnlocked ? (
                <Download className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>Download Full .csv</span>
            </button>

            <button
              type="button"
              onClick={handleToggleWebhookSetup}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-full bg-[#D4F268] px-3.5 text-xs font-bold text-[#141312] transition hover:brightness-95 active:scale-[0.98]"
            >
              {isProUnlocked ? (
                <Webhook className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <Lock className="h-3.5 w-3.5 shrink-0" />
              )}
              <span>Live Sheet Webhook</span>
              {isProUnlocked &&
                (webhookOpen ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                ))}
            </button>
          </div>

          {/* Collapsible Pro Live Google Sheet Webhook Drawer */}
          {isProUnlocked && webhookOpen && (
            <div className="mt-3 space-y-3 rounded-2xl border border-black/10 bg-white/90 p-4 text-xs dark:border-white/12 dark:bg-[#141312]">
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-[#141312] dark:text-[#F6F3EE]">
                  Connect Live Google Sheet (No Login)
                </p>
                <button
                  type="button"
                  onClick={handleCopyScript}
                  className="inline-flex items-center gap-1 rounded-full bg-black/8 px-2.5 py-1 text-[11px] font-bold text-[#141312] dark:bg-white/10 dark:text-[#D4F268]"
                >
                  {scriptCopied ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  <span>{scriptCopied ? 'Copied!' : 'Copy Script'}</span>
                </button>
              </div>

              <p className="text-[11px] leading-relaxed text-[#5C5852] dark:text-[#B9B2A8]">
                In Google Sheets go to <strong>Extensions → Apps Script</strong>, paste this snippet, deploy as <strong>Web App (Anyone)</strong>, and paste the URL below:
              </p>

              <pre className="max-h-32 overflow-x-auto rounded-xl bg-[#141312] p-2.5 text-[10px] leading-relaxed text-[#D4F268]">
                <code>{APPS_SCRIPT_WEBHOOK_TEMPLATE}</code>
              </pre>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="url"
                  value={webhookUrl}
                  onChange={(e) => handleSaveWebhookUrl(e.target.value)}
                  placeholder="https://script.google.com/macros/s/.../exec"
                  aria-label="Google Apps Script webhook URL"
                  className="h-10 flex-1 rounded-full border border-black/12 bg-white px-3.5 text-xs font-medium text-[#141312] outline-none dark:border-white/15 dark:bg-white/5 dark:text-white"
                />
                <button
                  type="button"
                  onClick={handleSyncWebhook}
                  disabled={!webhookUrl.trim() || syncStatus === 'syncing'}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#141312] px-4 text-xs font-bold text-[#D4F268] transition hover:bg-[#2A2826] disabled:opacity-45 dark:bg-[#D4F268] dark:text-[#141312]"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>
                    {syncStatus === 'syncing'
                      ? 'Syncing...'
                      : syncStatus === 'synced'
                      ? 'Synced!'
                      : syncStatus === 'error'
                      ? 'Check URL'
                      : 'Sync Snapshot to Sheet'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
