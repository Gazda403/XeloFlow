import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeDebtMinimumTrap,
  computeImpulseCheck,
  computePlannerSummary,
  detectPaycheckBillCollision,
  getAnnualSubscriptionDrain,
  getDaysUntilPayday,
  normalizeSplitRatios,
  rebalanceSplitRatios,
  simulateDebtPayoff,
} from '../calculations.ts';
import { createDefaultPlannerState } from '../defaultData.ts';
import { generateSmartSplit } from '../smartSplit.ts';
import {
  computeEmergencyRunway,
  computeImpulsePauseMetrics,
  computeRaiseComparison,
  computeSinkingFundPlan,
} from '../toolsMath.ts';
import {
  generateFullScheduleIcs,
  generatePaydayIcs,
  getGoogleCalendarUrl,
} from '../icsExport.ts';
import { buildSnapshotTsv, exportFullCsv } from '../sheetsExport.ts';
import {
  DEFAULT_GUMROAD_PRO_PRODUCT_ID,
  verifyGumroadLicense,
} from '../gumroadVerify.ts';
import { buildBackupPayload, parseAndRestoreBackupJson } from '../backupExport.ts';
import {
  PROMO_COOLDOWN_MS,
  PROMO_COOLDOWN_TS_KEY,
  PROMO_ROTATION_INDEX_KEY,
  PROMO_SESSION_DISMISSED_KEY,
  commitPromoImpression,
  recordPromoDismissal,
  selectPromoOffer,
} from '../promoSlideUp.ts';

test('getDaysUntilPayday enforces minimum of 1 day', () => {
  const ref = new Date(2026, 11, 27); // Dec 27, 2026
  assert.equal(getDaysUntilPayday('2026-12-27', ref), 1);
  assert.equal(getDaysUntilPayday('2026-12-20', ref), 1);
  assert.equal(getDaysUntilPayday('2027-01-07', ref), 11);
});

test('normalizeSplitRatios and rebalanceSplitRatios always sum to 100', () => {
  const normalized = normalizeSplitRatios({
    investingPct: 10,
    emergencyPct: 10,
    debtExtraPct: 10,
    funPct: 10,
  });
  assert.equal(
    normalized.investingPct +
      normalized.emergencyPct +
      normalized.debtExtraPct +
      normalized.funPct,
    100
  );

  const rebalanced = rebalanceSplitRatios(
    { investingPct: 20, emergencyPct: 15, debtExtraPct: 15, funPct: 50 },
    'investingPct',
    40
  );
  assert.equal(rebalanced.investingPct, 40);
  assert.equal(
    rebalanced.investingPct +
      rebalanced.emergencyPct +
      rebalanced.debtExtraPct +
      rebalanced.funPct,
    100
  );
});

test('simulateDebtPayoff compares avalanche vs snowball and saves months & interest with extra payment', () => {
  const debts = [
    { id: '1', name: 'High APR Card', balance: 5000, apr: 24, minPayment: 150 },
    { id: '2', name: 'Low Balance Loan', balance: 2000, apr: 7, minPayment: 100 },
  ];
  const ref = new Date(2026, 11, 27);

  const avalanche = simulateDebtPayoff(debts, 'avalanche', 250, ref);
  const snowball = simulateDebtPayoff(debts, 'snowball', 250, ref);

  assert.equal(avalanche.orderedDebtNames[0], 'High APR Card');
  assert.equal(snowball.orderedDebtNames[0], 'Low Balance Loan');
  assert.ok(avalanche.monthsSaved > 0);
  assert.ok(avalanche.interestSaved > 0);
  assert.ok(avalanche.totalInterestPaid <= snowball.totalInterestPaid);
});

test('getAnnualSubscriptionDrain multiplies recurring subscriptions by 12', () => {
  const drain = getAnnualSubscriptionDrain([
    {
      id: 'a',
      name: 'Rent',
      amount: 1200,
      dueDay: 1,
      category: 'housing',
      isDueBeforePayday: true,
      isRecurringSub: false,
    },
    {
      id: 'b',
      name: 'Streaming',
      amount: 50,
      dueDay: 5,
      category: 'subscription',
      isDueBeforePayday: true,
      isRecurringSub: true,
    },
    {
      id: 'c',
      name: 'Gym',
      amount: 70,
      dueDay: 10,
      category: 'subscription',
      isDueBeforePayday: false,
      isRecurringSub: true,
    },
  ]);

  assert.equal(drain.monthlyTotal, 120);
  assert.equal(drain.annualTotal, 1440);
  assert.equal(drain.count, 2);
});

test('computePlannerSummary calculates full default cockpit snapshot', () => {
  const ref = new Date(2026, 11, 27);
  const state = createDefaultPlannerState(ref);
  const summary = computePlannerSummary(state, ref);

  // available = 3150 + 640 = 3790
  // bills due = 1250 + 92 + 34 + 28 = 1404
  // debt mins = 145 + 285 = 430
  // safeToSpend = 3790 - 1404 - 430 = 1956
  assert.equal(summary.daysUntilPayday, 11);
  assert.equal(summary.availableCashPool, 3790);
  assert.equal(summary.totalBillsDueBeforePayday, 1404);
  assert.equal(summary.totalDebtMinimums, 430);
  assert.equal(summary.safeToSpendTotal, 1956);
  assert.equal(Math.round(summary.safeToSpendPerDay * 100) / 100, 177.82);
  assert.equal(summary.subscriptionDrain.annualTotal, (34 + 68 + 28) * 12);
});

test('generateSmartSplit creates distinct custom pie ratios per goal and redirects zero-debt slice', () => {
  const ref = new Date(2026, 11, 27);
  const state = createDefaultPlannerState(ref);

  const debtMode = generateSmartSplit(state, {
    primaryGoal: 'crush_debt',
    cushionLevel: 'solid',
    lifestyleMode: 'monk',
    hasCustomized: true,
  });

  const wealthMode = generateSmartSplit(state, {
    primaryGoal: 'grow_wealth',
    cushionLevel: 'solid',
    lifestyleMode: 'flexible',
    hasCustomized: true,
  });

  assert.ok(debtMode.ratios.debtExtraPct > wealthMode.ratios.debtExtraPct);
  assert.ok(wealthMode.ratios.investingPct > debtMode.ratios.investingPct);
  assert.equal(
    debtMode.ratios.investingPct +
      debtMode.ratios.emergencyPct +
      debtMode.ratios.debtExtraPct +
      debtMode.ratios.funPct,
    100
  );

  const debtFreeState = { ...state, debts: [] };
  const noDebtSplit = generateSmartSplit(debtFreeState, {
    primaryGoal: 'balanced_life',
    cushionLevel: 'solid',
    lifestyleMode: 'steady',
    hasCustomized: true,
  });
  assert.equal(noDebtSplit.ratios.debtExtraPct, 0);
});

test('computeImpulseCheck, detectPaycheckBillCollision, and computeDebtMinimumTrap work accurately', () => {
  const impulseOk = computeImpulseCheck(1100, 10, 180);
  assert.equal(impulseOk.status, 'fits_cycle');
  assert.equal(impulseOk.newDailyAllowance, 92);
  assert.equal(impulseOk.dailyDelta, 18);

  const impulseShortfall = computeImpulseCheck(100, 10, 250);
  assert.equal(impulseShortfall.status, 'overdraft_risk');
  assert.equal(impulseShortfall.shortfall, 150);

  const collision = detectPaycheckBillCollision(1500, 1400, 300, []);
  assert.equal(collision?.severity, 'danger');

  const trap = computeDebtMinimumTrap({
    id: 'cc',
    name: 'Card',
    balance: 4800,
    apr: 22.99,
    minPayment: 145,
  });
  assert.equal(trap.isTrap, true);
  assert.ok(trap.monthlyInterest > 90);
  assert.ok(trap.principalPaid < 55);
});

test('toolsMath computes impulse pause, sinking fund, raise comparison, and emergency runway', () => {
  const ref = new Date(2026, 11, 27);
  const state = createDefaultPlannerState(ref);
  const summary = computePlannerSummary(state, ref);

  const impulse = computeImpulsePauseMetrics(
    state,
    summary.safeToSpendTotal,
    summary.daysUntilPayday,
    180,
    80,
    ref
  );
  assert.ok(impulse.hoursWorked > 4);
  assert.ok(impulse.debtDelayDays >= 1);

  const sinking = computeSinkingFundPlan(600, '2027-03-27', 'biweekly', ref);
  assert.ok(sinking.remainingPaychecks >= 6);
  assert.ok(sinking.perPaycheckAmount > 0);

  const raise = computeRaiseComparison(state, 3750, 100, 0, ref);
  assert.ok(raise.netMonthlyGain > 1000);
  assert.ok(raise.monthsFasterWithRaise > 0);

  const runway = computeEmergencyRunway(640, state.bills, state.debts, 'biweekly', 300);
  assert.ok(runway.runwayWeeks > 0);
  assert.ok(runway.paychecksTo3Months > 0);
});

test('icsExport and sheetsExport produce valid RFC 5545 calendar, Google URL, TSV, and multi-section CSV', () => {
  const ref = new Date(2026, 11, 27);
  const state = createDefaultPlannerState(ref);
  const summary = computePlannerSummary(state, ref);

  const paydayIcs = generatePaydayIcs(state, summary, ref);
  assert.ok(paydayIcs.includes('BEGIN:VCALENDAR'));
  assert.ok(paydayIcs.includes('RRULE:FREQ=WEEKLY;INTERVAL=2'));
  assert.ok(paydayIcs.includes('SUMMARY:XeloFlow: Payday Transfer Day'));

  const fullIcs = generateFullScheduleIcs(state, summary, ref);
  assert.ok(fullIcs.includes('Cancel Before Renewal?'));
  assert.ok(fullIcs.includes('Bill Due Soon:'));

  const gcalUrl = getGoogleCalendarUrl(state, summary, ref);
  assert.ok(gcalUrl.startsWith('https://calendar.google.com/calendar/render?'));
  assert.ok(gcalUrl.includes('action=TEMPLATE'));

  const tsv = buildSnapshotTsv(state, summary, ref);
  const tsvLines = tsv.split('\n');
  assert.equal(tsvLines.length, 2);
  assert.equal(tsvLines[0].split('\t').length, 13);
  assert.equal(tsvLines[1].split('\t').length, 13);

  const csv = exportFullCsv(state, summary, ref);
  assert.ok(csv.includes('SECTION 1: CURRENT PAYCHECK SNAPSHOT'));
  assert.ok(csv.includes('SECTION 2: BILLS & SUBSCRIPTION ANNUAL DRAINS'));
  assert.ok(csv.includes('SECTION 3: DEBTS'));
  assert.ok(csv.includes('SECTION 4: SINKING FUNDS'));
});

test('verifyGumroadLicense sends form-urlencoded payload and rejects refunded, chargebacked, invalid, or failed requests', async () => {
  let capturedUrl = '';
  let capturedContentType = '';
  let capturedBody = '';

  const okRes = await verifyGumroadLicense('LICENSE-1234', {
    fetchImpl: (async (url, init) => {
      capturedUrl = String(url);
      capturedContentType =
        (init?.headers as Record<string, string>)['Content-Type'] ?? '';
      capturedBody = String(init?.body ?? '');
      return new Response(
        JSON.stringify({
          success: true,
          uses: 1,
          purchase: { refunded: false, chargebacked: false },
        }),
        { status: 200 }
      );
    }) as typeof fetch,
  });

  assert.equal(okRes.ok, true);
  assert.equal(capturedUrl, 'https://api.gumroad.com/v2/licenses/verify');
  assert.equal(capturedContentType, 'application/x-www-form-urlencoded');
  const params = new URLSearchParams(capturedBody);
  assert.equal(params.get('product_id'), DEFAULT_GUMROAD_PRO_PRODUCT_ID);
  assert.equal(params.get('license_key'), 'LICENSE-1234');
  assert.equal(params.get('increment_uses_count'), 'true');

  const refundedRes = await verifyGumroadLicense('REFUNDED-KEY', {
    fetchImpl: (async () =>
      new Response(
        JSON.stringify({ success: true, purchase: { refunded: true } }),
        { status: 200 }
      )) as typeof fetch,
  });
  assert.equal(refundedRes.ok, false);
  assert.equal(refundedRes.status, 403);
  assert.ok(refundedRes.error?.toLowerCase().includes('refunded'));

  const chargebackRes = await verifyGumroadLicense('CB-KEY', {
    fetchImpl: (async () =>
      new Response(
        JSON.stringify({ success: true, purchase: { chargebacked: true } }),
        { status: 200 }
      )) as typeof fetch,
  });
  assert.equal(chargebackRes.ok, false);
  assert.equal(chargebackRes.status, 403);

  const invalidRes = await verifyGumroadLicense('BAD-KEY', {
    fetchImpl: (async () =>
      new Response(JSON.stringify({ success: false }), { status: 404 })) as typeof fetch,
  });
  assert.equal(invalidRes.ok, false);
  assert.equal(invalidRes.status, 400);

  const networkErrRes = await verifyGumroadLicense('NET-KEY', {
    fetchImpl: (async () => {
      throw new Error('Network down');
    }) as typeof fetch,
  });
  assert.equal(networkErrRes.ok, false);
  assert.equal(networkErrRes.status, 502);

  const triedProductIds: string[] = [];
  const bundleFallbackRes = await verifyGumroadLicense('BUNDLE-KEY', {
    productId: DEFAULT_GUMROAD_PRO_PRODUCT_ID,
    extraProductIds: ['BUNDLE-PROD-ID-123'],
    fetchImpl: (async (_url, init) => {
      const p = new URLSearchParams(String(init?.body ?? ''));
      const pid = p.get('product_id') ?? '';
      triedProductIds.push(pid);
      if (pid === 'BUNDLE-PROD-ID-123') {
        return new Response(
          JSON.stringify({ success: true, purchase: { refunded: false } }),
          { status: 200 }
        );
      }
      return new Response(JSON.stringify({ success: false }), { status: 404 });
    }) as typeof fetch,
  });
  assert.equal(bundleFallbackRes.ok, true);
  assert.deepEqual(triedProductIds, [
    DEFAULT_GUMROAD_PRO_PRODUCT_ID,
    'BUNDLE-PROD-ID-123',
  ]);
});

test('backupExport builds and restores XeloFlow JSON snapshot safely', () => {
  const store = new Map<string, string>([
    ['xeloflow_planner_v1', '{"paycheckAmount":3150}'],
    ['xeloflow_pro_v1', 'true'],
  ]);
  const payload = buildBackupPayload((k) => store.get(k) ?? null);
  const raw = JSON.stringify(payload);

  const restored = new Map<string, string>();
  const ok = parseAndRestoreBackupJson(raw, (k, v) => restored.set(k, v));
  assert.equal(ok, true);
  assert.equal(restored.get('xeloflow_planner_v1'), '{"paycheckAmount":3150}');
  assert.equal(restored.get('xeloflow_pro_v1'), 'true');
  assert.equal(parseAndRestoreBackupJson('{"invalid":true}', () => {}), false);
});

function createMemoryStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
  };
}

test('promoSlideUp respects ownership tiers, session rotation, dismissal, and 3-day cooldown', () => {
  const urls = {
    templateUrl: 'https://gumroad.com/l/bundle',
    proUrl: 'https://gumroad.com/l/pro',
    playbookUrl: 'https://gumroad.com/l/playbook',
    guideUrl: 'https://gumroad.com/l/guide',
  };

  // Full owner: never show
  assert.equal(
    selectPromoOffer({
      hasPro: true,
      hasGuide: true,
      urls,
      sessionStore: createMemoryStorage(),
      localStore: createMemoryStorage(),
    }),
    null
  );

  // Free user rotates across bundle ($59) -> pro ($29) -> playbook ($24) across fresh sessions
  const localStore = createMemoryStorage();
  const s1 = createMemoryStorage();
  const pick1 = selectPromoOffer({
    hasPro: false,
    hasGuide: false,
    urls,
    sessionStore: s1,
    localStore,
  });
  assert.equal(pick1?.offer.id, 'bundle');
  assert.equal(pick1?.offer.url, urls.templateUrl);
  commitPromoImpression({ ...pick1!, sessionStore: s1, localStore });
  assert.equal(localStore.getItem(PROMO_ROTATION_INDEX_KEY), '1');

  // Dismissing in session 1 blocks showing again in the same session
  recordPromoDismissal({ mode: pick1!.offer.mode, sessionStore: s1, localStore });
  assert.equal(s1.getItem(PROMO_SESSION_DISMISSED_KEY), 'true');
  assert.equal(
    selectPromoOffer({
      hasPro: false,
      hasGuide: false,
      urls,
      sessionStore: s1,
      localStore,
    }),
    null
  );

  // Fresh session 2 shows pro ($29), session 3 shows playbook ($24)
  const s2 = createMemoryStorage();
  const pick2 = selectPromoOffer({
    hasPro: false,
    hasGuide: false,
    urls,
    sessionStore: s2,
    localStore,
  });
  assert.equal(pick2?.offer.id, 'pro');
  commitPromoImpression({ ...pick2!, sessionStore: s2, localStore });

  const s3 = createMemoryStorage();
  const pick3 = selectPromoOffer({
    hasPro: false,
    hasGuide: false,
    urls,
    sessionStore: s3,
    localStore,
  });
  assert.equal(pick3?.offer.id, 'playbook');

  // Partial owner (hasPro && !hasGuide): ONLY pitches $39 guide with 3-day cooldown
  const partialLocal = createMemoryStorage();
  const pSession1 = createMemoryStorage();
  const t0 = 1_700_000_000_000;
  const guidePick = selectPromoOffer({
    hasPro: true,
    hasGuide: false,
    urls,
    sessionStore: pSession1,
    localStore: partialLocal,
    now: t0,
  });
  assert.equal(guidePick?.offer.id, 'guide');
  assert.equal(guidePick?.offer.url, urls.guideUrl);

  recordPromoDismissal({
    mode: guidePick!.offer.mode,
    sessionStore: pSession1,
    localStore: partialLocal,
    now: t0,
  });
  assert.equal(partialLocal.getItem(PROMO_COOLDOWN_TS_KEY), String(t0));

  // New session within 3 days is suppressed by cooldown
  assert.equal(
    selectPromoOffer({
      hasPro: true,
      hasGuide: false,
      urls,
      sessionStore: createMemoryStorage(),
      localStore: partialLocal,
      now: t0 + PROMO_COOLDOWN_MS - 1000,
    }),
    null
  );

  // After 3 days cooldown expires, pitch returns
  const afterCooldown = selectPromoOffer({
    hasPro: true,
    hasGuide: false,
    urls,
    sessionStore: createMemoryStorage(),
    localStore: partialLocal,
    now: t0 + PROMO_COOLDOWN_MS + 1,
  });
  assert.equal(afterCooldown?.offer.id, 'guide');

  // Partial owner (!hasPro && hasGuide): ONLY pitches $29 pro
  const onlyProPick = selectPromoOffer({
    hasPro: false,
    hasGuide: true,
    urls,
    sessionStore: createMemoryStorage(),
    localStore: createMemoryStorage(),
    now: t0,
  });
  assert.equal(onlyProPick?.offer.id, 'pro');
  assert.equal(onlyProPick?.offer.url, urls.proUrl);
});
