'use client';

import { AnimatePresence, m } from 'framer-motion';
import { ArrowUpRight, Sparkles, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  commitPromoImpression,
  getConfiguredPromoUrls,
  type PromoOffer,
  recordPromoDismissal,
  selectPromoOffer,
} from '@/lib/promoSlideUp';

interface PromoSlideUpProps {
  hasPro: boolean;
  hasGuide: boolean;
  ready?: boolean;
}

const SLIDE_IN_DELAY_MS = 5000;

export function PromoSlideUp({
  hasPro,
  hasGuide,
  ready = true,
}: PromoSlideUpProps) {
  const [activeOffer, setActiveOffer] = useState<PromoOffer | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!ready) return;

    if (hasPro && hasGuide) {
      setIsVisible(false);
      setActiveOffer(null);
      return;
    }

    let selection: ReturnType<typeof selectPromoOffer> = null;
    try {
      selection = selectPromoOffer({
        hasPro,
        hasGuide,
        urls: getConfiguredPromoUrls(),
        sessionStore: window.sessionStorage,
        localStore: window.localStorage,
        now: Date.now(),
      });
    } catch {
      selection = null;
    }

    if (!selection) {
      setIsVisible(false);
      return;
    }

    const chosen = selection;
    const timerId = window.setTimeout(() => {
      try {
        commitPromoImpression({
          offer: chosen.offer,
          rotationIndex: chosen.rotationIndex,
          availableCount: chosen.availableCount,
          sessionStore: window.sessionStorage,
          localStore: window.localStorage,
        });
      } catch {
        // Ignore restricted storage environments
      }
      setActiveOffer(chosen.offer);
      setIsVisible(true);
    }, SLIDE_IN_DELAY_MS);

    return () => {
      window.clearTimeout(timerId);
    };
  }, [ready, hasPro, hasGuide]);

  const handleDismiss = () => {
    if (activeOffer) {
      try {
        recordPromoDismissal({
          mode: activeOffer.mode,
          sessionStore: window.sessionStorage,
          localStore: window.localStorage,
          now: Date.now(),
        });
      } catch {
        // Ignore storage errors
      }
    }
    setIsVisible(false);
  };

  return (
    <AnimatePresence>
      {isVisible && activeOffer && (
        <m.aside
          key={activeOffer.id}
          role="complementary"
          aria-label={activeOffer.headline}
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.96 }}
          transition={{ type: 'spring', stiffness: 320, damping: 28 }}
          className="fixed bottom-20 left-3 right-3 z-40 print:hidden md:bottom-6 md:left-auto md:right-6 md:w-[340px]"
        >
          <div className="relative overflow-hidden rounded-[24px] border border-black/15 bg-[#141312] p-4 text-white shadow-[0_20px_50px_rgba(20,19,18,0.28)] dark:border-white/15 dark:bg-[#191816] dark:shadow-[0_22px_54px_rgba(0,0,0,0.55)]">
            {/* Subtle top hairline lime accent */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#d9f95c] to-transparent opacity-85"
            />

            {/* Header Row: Editorial Badge + Dismiss X */}
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#d9f95c] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-[#141312]">
                <Sparkles className="h-3 w-3 shrink-0" />
                <span>{activeOffer.badge}</span>
              </span>

              <button
                type="button"
                onClick={handleDismiss}
                aria-label="Dismiss offer"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/12 bg-white/8 text-white/75 transition hover:bg-white/16 hover:text-white active:scale-95"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Editorial Headline & 1-2 Line Value Prop */}
            <div className="mt-3">
              <h3 className="font-display text-base font-bold leading-snug tracking-tight text-white">
                {activeOffer.headline}
              </h3>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/72">
                {activeOffer.description}
              </p>
            </div>

            {/* Primary High-Contrast CTA */}
            <a
              href={activeOffer.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleDismiss}
              className="mt-3.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#d9f95c] px-4 text-xs font-extrabold text-[#141312] shadow-sm transition hover:brightness-95 active:scale-[0.98]"
            >
              <span>{activeOffer.ctaLabel}</span>
              <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>
        </m.aside>
      )}
    </AnimatePresence>
  );
}
