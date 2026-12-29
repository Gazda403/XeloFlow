import { BRAND } from './brand.ts';
import type { PlannerSummary } from './calculations.ts';
import type { PlannerState } from '../types/planner.ts';

export const SHEETS_WEBHOOK_STORAGE_KEY = 'xeloflow_sheets_webhook_v1';

export const APPS_SCRIPT_WEBHOOK_TEMPLATE = `function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(["Date", "Frequency", "Cash Pool", "Bills Due", "Debt Mins", "Safe-to-Spend", "Safe/Day", "Investing", "Emergency", "Extra Debt", "Fun", "Total Debt", "Debt-Free Date"]);
  }
  sheet.appendRow([
    data.date, data.frequency, data.cashPool, data.billsDue,
    data.debtMins, data.safeToSpend, data.safePerDay,
    data.investing, data.emergency, data.extraDebt, data.fun,
    data.totalDebt, data.debtFreeDate
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}`;

function getTotalDebtBalance(state: PlannerState): number {
  return state.debts.reduce((sum, d) => sum + Math.max(0, Number(d.balance) || 0), 0);
}

function roundMoney(value: number): string {
  return (Math.round((Number(value) || 0) * 100) / 100).toFixed(2);
}

function csvEscape(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSnapshotPayload(
  state: PlannerState,
  calc: PlannerSummary,
  referenceDate: Date = new Date()
) {
  const isoToday = referenceDate.toISOString().slice(0, 10);
  return {
    brand: BRAND.name,
    date: isoToday,
    currency: state.currency,
    frequency: state.payFrequency,
    cashPool: Number(roundMoney(calc.availableCashPool)),
    billsDue: Number(roundMoney(calc.totalBillsDueBeforePayday)),
    debtMins: Number(roundMoney(calc.totalDebtMinimums)),
    safeToSpend: Number(roundMoney(calc.safeToSpendTotal)),
    safePerDay: Number(roundMoney(calc.safeToSpendPerDay)),
    investing: Number(roundMoney(calc.buckets.investing)),
    emergency: Number(roundMoney(calc.buckets.emergency)),
    extraDebt: Number(roundMoney(calc.buckets.debtExtra)),
    fun: Number(roundMoney(calc.buckets.fun)),
    totalDebt: Number(roundMoney(getTotalDebtBalance(state))),
    debtFreeDate: calc.debtSimulation.payoffLabel,
  };
}

export function buildSnapshotTsv(
  state: PlannerState,
  calc: PlannerSummary,
  referenceDate: Date = new Date()
): string {
  const p = buildSnapshotPayload(state, calc, referenceDate);
  const headers = [
    'Date',
    'Frequency',
    `Cash Pool (${p.currency})`,
    'Bills Due',
    'Debt Mins',
    'Safe-to-Spend',
    'Safe/Day',
    'Investing',
    'Emergency',
    'Extra Debt',
    'Fun',
    'Total Debt Balance',
    'Debt-Free Date',
  ];
  const row = [
    p.date,
    p.frequency,
    p.cashPool,
    p.billsDue,
    p.debtMins,
    p.safeToSpend,
    p.safePerDay,
    p.investing,
    p.emergency,
    p.extraDebt,
    p.fun,
    p.totalDebt,
    p.debtFreeDate,
  ];
  return `${headers.join('\t')}\n${row.join('\t')}`;
}

export async function copySnapshotTsv(
  state: PlannerState,
  calc: PlannerSummary
): Promise<void> {
  const tsv = buildSnapshotTsv(state, calc);
  try {
    await navigator.clipboard.writeText(tsv);
  } catch {
    const textarea = document.createElement('textarea');
    textarea.value = tsv;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand('copy');
    document.body.removeChild(textarea);
  }
}

export function exportFullCsv(
  state: PlannerState,
  calc: PlannerSummary,
  referenceDate: Date = new Date()
): string {
  const p = buildSnapshotPayload(state, calc, referenceDate);
  const lines: string[] = [];

  // 1. Current Paycheck Snapshot
  lines.push('SECTION 1: CURRENT PAYCHECK SNAPSHOT');
  lines.push(
    [
      'Date',
      'Currency',
      'Frequency',
      'Cash Pool',
      'Bills Due',
      'Debt Mins',
      'Safe-to-Spend',
      'Safe/Day',
      'Investing',
      'Emergency',
      'Extra Debt',
      'Fun',
      'Total Debt Balance',
      'Debt-Free Date',
    ]
      .map(csvEscape)
      .join(',')
  );
  lines.push(
    [
      p.date,
      p.currency,
      p.frequency,
      p.cashPool,
      p.billsDue,
      p.debtMins,
      p.safeToSpend,
      p.safePerDay,
      p.investing,
      p.emergency,
      p.extraDebt,
      p.fun,
      p.totalDebt,
      p.debtFreeDate,
    ]
      .map(csvEscape)
      .join(',')
  );

  lines.push('');

  // 2. Active Bills & Subscription Annual Drains
  lines.push('SECTION 2: BILLS & SUBSCRIPTION ANNUAL DRAINS');
  lines.push(
    ['Bill Name', 'Amount', 'Due Day', 'Category', 'Due Before Payday', 'Recurring Sub', 'Annual Drain']
      .map(csvEscape)
      .join(',')
  );
  for (const bill of state.bills) {
    const annualDrain = bill.isRecurringSub ? bill.amount * 12 : 0;
    lines.push(
      [
        bill.name,
        roundMoney(bill.amount),
        bill.dueDay,
        bill.category,
        bill.isDueBeforePayday ? 'Yes' : 'No',
        bill.isRecurringSub ? 'Yes' : 'No',
        roundMoney(annualDrain),
      ]
        .map(csvEscape)
        .join(',')
    );
  }

  lines.push('');

  // 3. Debts
  lines.push('SECTION 3: DEBTS');
  lines.push(['Debt Name', 'Balance', 'APR %', 'Min Payment'].map(csvEscape).join(','));
  for (const debt of state.debts) {
    lines.push(
      [debt.name, roundMoney(debt.balance), debt.apr, roundMoney(debt.minPayment)]
        .map(csvEscape)
        .join(',')
    );
  }

  lines.push('');

  // 4. Sinking Funds
  const sinkingBills = state.bills.filter((b) =>
    b.name.toLowerCase().startsWith('sinking:')
  );
  lines.push('SECTION 4: SINKING FUNDS');
  lines.push(['Fund Name', 'Per-Paycheck Reservation', 'Target Due Day'].map(csvEscape).join(','));
  if (sinkingBills.length === 0) {
    lines.push(['None configured yet', '0.00', '-'].map(csvEscape).join(','));
  } else {
    for (const sf of sinkingBills) {
      lines.push([sf.name, roundMoney(sf.amount), sf.dueDay].map(csvEscape).join(','));
    }
  }

  return lines.join('\r\n');
}

export async function syncSnapshotToWebhook(
  webhookUrl: string,
  state: PlannerState,
  calc: PlannerSummary
): Promise<void> {
  const payload = buildSnapshotPayload(state, calc);
  await fetch(webhookUrl, {
    method: 'POST',
    mode: 'no-cors',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(payload),
  });
}
