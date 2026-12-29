import { BRAND } from './brand.ts';
import { parseLocalISODate, type PlannerSummary } from './calculations.ts';
import { formatCurrency } from './formatters.ts';
import type { PayFrequency, PlannerState } from '../types/planner.ts';

function toIcsDateCompact(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function toIcsUtcStamp(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  const hh = String(date.getUTCHours()).padStart(2, '0');
  const mm = String(date.getUTCMinutes()).padStart(2, '0');
  const ss = String(date.getUTCSeconds()).padStart(2, '0');
  return `${y}${m}${d}T${hh}${mm}${ss}Z`;
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

function getPaydayRRule(freq: PayFrequency): string {
  switch (freq) {
    case 'weekly':
      return 'FREQ=WEEKLY';
    case 'biweekly':
      return 'FREQ=WEEKLY;INTERVAL=2';
    case 'semimonthly':
    case 'monthly':
      return 'FREQ=MONTHLY';
  }
}

function buildPaydayChecklistText(state: PlannerState, calc: PlannerSummary): string {
  const billsAndMins = calc.totalBillsDueBeforePayday + calc.totalDebtMinimums;
  return [
    `${BRAND.name} Payday Transfer Checklist (${formatCurrency(calc.availableCashPool, state.currency)} cash pool):`,
    `- Leave ${formatCurrency(billsAndMins, state.currency)} in Checking for bills (${formatCurrency(
      calc.totalBillsDueBeforePayday,
      state.currency
    )}) & debt minimums (${formatCurrency(calc.totalDebtMinimums, state.currency)})`,
    `- Move ${formatCurrency(calc.buckets.investing, state.currency)} to Investing (${calc.buckets.ratios.investingPct}%)`,
    `- Move ${formatCurrency(calc.buckets.emergency, state.currency)} to Emergency Buffer (${calc.buckets.ratios.emergencyPct}%)`,
    `- Send ${formatCurrency(calc.buckets.debtExtra, state.currency)} toward Debt (${calc.buckets.ratios.debtExtraPct}%)`,
    `- Keep ${formatCurrency(calc.buckets.fun, state.currency)} for Guilt-Free Fun (${calc.buckets.ratios.funPct}%)`,
    `Safe-to-Spend Daily Limit: ${formatCurrency(calc.safeToSpendPerDay, state.currency)}/day`,
  ].join('\n');
}

function getNextDateForDayOfMonth(
  dueDay: number,
  offsetDays: number,
  referenceDate: Date
): Date {
  const clampedDay = Math.min(28, Math.max(1, Math.round(dueDay) || 1));
  let candidate = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    clampedDay + offsetDays
  );
  const todayStart = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  if (candidate < todayStart) {
    candidate = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth() + 1,
      clampedDay + offsetDays
    );
  }
  return candidate;
}

function buildPaydayVEvent(
  state: PlannerState,
  calc: PlannerSummary,
  referenceDate: Date
): string[] {
  const startDate = parseLocalISODate(state.nextPaydayDate) ?? addDays(referenceDate, 1);
  const endDate = addDays(startDate, 1);
  const stamp = toIcsUtcStamp(referenceDate);
  const description = escapeIcsText(buildPaydayChecklistText(state, calc));

  return [
    'BEGIN:VEVENT',
    `UID:xeloflow-payday-${toIcsDateCompact(startDate)}@xeloflow.com`,
    `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${toIcsDateCompact(startDate)}`,
    `DTEND;VALUE=DATE:${toIcsDateCompact(endDate)}`,
    `RRULE:${getPaydayRRule(state.payFrequency)}`,
    `SUMMARY:${escapeIcsText(`${BRAND.name}: Payday Transfer Day`)}`,
    `DESCRIPTION:${description}`,
    'END:VEVENT',
  ];
}

export function generatePaydayIcs(
  state: PlannerState,
  calc: PlannerSummary,
  referenceDate: Date = new Date()
): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${BRAND.name}//Paycheck Cockpit//EN`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...buildPaydayVEvent(state, calc, referenceDate),
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export function generateFullScheduleIcs(
  state: PlannerState,
  calc: PlannerSummary,
  referenceDate: Date = new Date()
): string {
  const stamp = toIcsUtcStamp(referenceDate);
  const events: string[] = [...buildPaydayVEvent(state, calc, referenceDate)];

  // Monthly due-date reminders 2 days before each active bill's dueDay
  for (const bill of state.bills) {
    if (!bill.isDueBeforePayday && bill.amount <= 0) continue;
    const reminderDate = getNextDateForDayOfMonth(bill.dueDay, -2, referenceDate);
    const reminderEnd = addDays(reminderDate, 1);
    const dueSummary = `${BRAND.name} Bill Due Soon: ${bill.name} (${formatCurrency(
      bill.amount,
      state.currency
    )})`;
    const dueDesc = `Reminder: ${bill.name} (${formatCurrency(
      bill.amount,
      state.currency
    )}) is due on day ${bill.dueDay} of the month. Ensure checking balance is covered.`;

    events.push(
      'BEGIN:VEVENT',
      `UID:xeloflow-bill-${bill.id}@xeloflow.com`,
      `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${toIcsDateCompact(reminderDate)}`,
      `DTEND;VALUE=DATE:${toIcsDateCompact(reminderEnd)}`,
      'RRULE:FREQ=MONTHLY',
      `SUMMARY:${escapeIcsText(dueSummary)}`,
      `DESCRIPTION:${escapeIcsText(dueDesc)}`,
      'END:VEVENT'
    );

    // Cancel Before Renewal? alert 3 days before renewal for recurring subscriptions
    if (bill.isRecurringSub) {
      const cancelDate = getNextDateForDayOfMonth(bill.dueDay, -3, referenceDate);
      const cancelEnd = addDays(cancelDate, 1);
      const annualDrain = bill.amount * 12;
      const cancelSummary = `Cancel Before Renewal? ${bill.name} (${formatCurrency(
        annualDrain,
        state.currency
      )}/yr)`;
      const cancelDesc = `Subscription check 3 days before day ${bill.dueDay} renewal. Keeping ${bill.name} costs ${formatCurrency(
        bill.amount,
        state.currency
      )}/mo (${formatCurrency(annualDrain, state.currency)}/year). Cancel now if unused!`;

      events.push(
        'BEGIN:VEVENT',
        `UID:xeloflow-sub-cancel-${bill.id}@xeloflow.com`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${toIcsDateCompact(cancelDate)}`,
        `DTEND;VALUE=DATE:${toIcsDateCompact(cancelEnd)}`,
        'RRULE:FREQ=MONTHLY',
        `SUMMARY:${escapeIcsText(cancelSummary)}`,
        `DESCRIPTION:${escapeIcsText(cancelDesc)}`,
        'END:VEVENT'
      );
    }
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${BRAND.name}//Paycheck Cockpit//EN`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    ...events,
    'END:VCALENDAR',
  ];
  return lines.join('\r\n');
}

export function getGoogleCalendarUrl(
  state: PlannerState,
  calc: PlannerSummary,
  referenceDate: Date = new Date()
): string {
  const startDate = parseLocalISODate(state.nextPaydayDate) ?? addDays(referenceDate, 1);
  const endDate = addDays(startDate, 1);
  const title = `${BRAND.name}: Payday Transfer (${formatCurrency(
    calc.safeToSpendTotal,
    state.currency
  )} Safe-to-Spend)`;
  const details = buildPaydayChecklistText(state, calc);

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toIcsDateCompact(startDate)}/${toIcsDateCompact(endDate)}`,
    details,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function downloadFile(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
