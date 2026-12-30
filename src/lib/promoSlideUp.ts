export const PROMO_SESSION_DISMISSED_KEY = 'xeloflow_promo_session_dismissed_v1';
export const PROMO_SESSION_OFFER_ID_KEY = 'xeloflow_promo_session_offer_v1';
export const PROMO_ROTATION_INDEX_KEY = 'xeloflow_promo_rotation_v1';
export const PROMO_COOLDOWN_TS_KEY = 'xeloflow_promo_cooldown_ts_v1';
export const PROMO_COOLDOWN_MS = 3 * 24 * 60 * 60 * 1000; // 3 days

export type PromoOfferId = 'bundle' | 'pro' | 'playbook' | 'guide';
export type PromoFrequencyMode = 'session' | 'cooldown';

export interface PromoOffer {
  id: PromoOfferId;
  badge: string;
  headline: string;
  description: string;
  ctaLabel: string;
  url: string;
  mode: PromoFrequencyMode;
}

export interface PromoUrlConfig {
  templateUrl: string;
  proUrl: string;
  playbookUrl: string;
  guideUrl: string;
}

export interface StorageLike {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export function getConfiguredPromoUrls(): PromoUrlConfig {
  return {
    templateUrl: process.env.NEXT_PUBLIC_GUMROAD_TEMPLATE_URL?.trim() || '',
    proUrl: process.env.NEXT_PUBLIC_GUMROAD_PRO_URL?.trim() || '',
    playbookUrl: process.env.NEXT_PUBLIC_GUMROAD_PLAYBOOK_URL?.trim() || '',
    guideUrl: process.env.NEXT_PUBLIC_GUMROAD_GUIDE_URL?.trim() || '',
  };
}

function buildFreeOffers(urls: PromoUrlConfig): PromoOffer[] {
  const candidates: PromoOffer[] = [
    {
      id: 'bundle',
      badge: 'Reset Bundle · $59',
      headline: 'The Complete Reset Bundle',
      description:
        'Get XeloFlow Pro, the 20-page Debt-Reset PDF, and the 4-Track Income Guide together.',
      ctaLabel: 'Unlock Bundle ($59)',
      url: urls.templateUrl.trim(),
      mode: 'session',
    },
    {
      id: 'pro',
      badge: 'Pro Unlock · $29',
      headline: 'Automate every payday in 1 click',
      description:
        'Unlock Sinking Funds, Sub Kill-Switch scripts, Emergency Runway & full .ics/.csv exports.',
      ctaLabel: 'Get XeloFlow Pro ($29)',
      url: urls.proUrl.trim(),
      mode: 'session',
    },
    {
      id: 'playbook',
      badge: 'PDF Playbook · $24',
      headline: 'Plug silent leaks in 30 days',
      description:
        '20-page visual manual with bill negotiation scripts, audit tables & impulse reset checklists.',
      ctaLabel: 'Get the Playbook ($24)',
      url: urls.playbookUrl.trim(),
      mode: 'session',
    },
  ];

  return candidates.filter((offer) => Boolean(offer.url));
}

function isWithinCooldown(
  localStore: Pick<StorageLike, 'getItem'> | null | undefined,
  now: number
): boolean {
  if (!localStore) return false;
  const rawTs = localStore.getItem(PROMO_COOLDOWN_TS_KEY);
  if (!rawTs) return false;
  const parsed = Number(rawTs);
  if (!Number.isFinite(parsed) || parsed <= 0) return false;
  return now - parsed < PROMO_COOLDOWN_MS;
}

export function selectPromoOffer(params: {
  hasPro: boolean;
  hasGuide: boolean;
  urls: PromoUrlConfig;
  sessionStore?: Pick<StorageLike, 'getItem'> | null;
  localStore?: Pick<StorageLike, 'getItem'> | null;
  now?: number;
}): { offer: PromoOffer; rotationIndex: number; availableCount: number } | null {
  const { hasPro, hasGuide, urls, sessionStore, localStore, now = Date.now() } = params;

  // Full owners never see promotional slide-ups.
  if (hasPro && hasGuide) {
    return null;
  }

  // Never show again in the same session once dismissed or clicked.
  if (sessionStore?.getItem(PROMO_SESSION_DISMISSED_KEY) === 'true') {
    return null;
  }

  // Partial owner: has Pro, missing Income & Wealth Playbook ($39).
  if (hasPro && !hasGuide) {
    if (isWithinCooldown(localStore, now)) return null;
    const guideUrl = urls.guideUrl.trim();
    if (!guideUrl) return null;
    return {
      offer: {
        id: 'guide',
        badge: 'Interactive Guide · $39',
        headline: 'Add your next $500–$1,000/mo',
        description:
          '4-track execution guide with script vault & calculators that route surplus into XeloFlow.',
        ctaLabel: 'Get Income Playbook ($39)',
        url: guideUrl,
        mode: 'cooldown',
      },
      rotationIndex: 0,
      availableCount: 1,
    };
  }

  // Partial owner: has Guide, missing XeloFlow Pro ($29).
  if (!hasPro && hasGuide) {
    if (isWithinCooldown(localStore, now)) return null;
    const proUrl = urls.proUrl.trim();
    if (!proUrl) return null;
    return {
      offer: {
        id: 'pro',
        badge: 'Pro Unlock · $29',
        headline: 'Pair your Guide with XeloFlow Pro',
        description:
          'Unlock Sinking Funds, Sub Kill-Switch scripts, Emergency Runway & full .ics/.csv exports.',
        ctaLabel: 'Unlock Pro ($29)',
        url: proUrl,
        mode: 'cooldown',
      },
      rotationIndex: 0,
      availableCount: 1,
    };
  }

  // Free user (!hasPro && !hasGuide): once per session, rotating across 3 offers.
  const freeOffers = buildFreeOffers(urls);
  if (freeOffers.length === 0) return null;

  const sessionOfferId = sessionStore?.getItem(PROMO_SESSION_OFFER_ID_KEY);
  if (sessionOfferId) {
    const matchedIdx = freeOffers.findIndex((o) => o.id === sessionOfferId);
    if (matchedIdx !== -1) {
      return {
        offer: freeOffers[matchedIdx],
        rotationIndex: matchedIdx,
        availableCount: freeOffers.length,
      };
    }
  }

  const rawRotation = localStore?.getItem(PROMO_ROTATION_INDEX_KEY);
  const parsedRotation = Number(rawRotation);
  const safeRotation =
    Number.isFinite(parsedRotation) && parsedRotation >= 0
      ? Math.floor(parsedRotation)
      : 0;
  const idx = safeRotation % freeOffers.length;

  return {
    offer: freeOffers[idx],
    rotationIndex: idx,
    availableCount: freeOffers.length,
  };
}

export function commitPromoImpression(params: {
  offer: PromoOffer;
  rotationIndex: number;
  availableCount: number;
  sessionStore?: StorageLike | null;
  localStore?: StorageLike | null;
}): void {
  const { offer, rotationIndex, availableCount, sessionStore, localStore } = params;
  if (offer.mode !== 'session' || !sessionStore || availableCount <= 0) return;

  const alreadyRecorded = sessionStore.getItem(PROMO_SESSION_OFFER_ID_KEY);
  if (!alreadyRecorded) {
    sessionStore.setItem(PROMO_SESSION_OFFER_ID_KEY, offer.id);
    localStore?.setItem(
      PROMO_ROTATION_INDEX_KEY,
      String((rotationIndex + 1) % availableCount)
    );
  }
}

export function recordPromoDismissal(params: {
  mode: PromoFrequencyMode;
  sessionStore?: StorageLike | null;
  localStore?: StorageLike | null;
  now?: number;
}): void {
  const { mode, sessionStore, localStore, now = Date.now() } = params;
  sessionStore?.setItem(PROMO_SESSION_DISMISSED_KEY, 'true');
  if (mode === 'cooldown') {
    localStore?.setItem(PROMO_COOLDOWN_TS_KEY, String(now));
  }
}
