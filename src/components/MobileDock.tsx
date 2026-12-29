'use client';

import { Flame, LayoutGrid, Receipt, Wrench } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { AppViewTab } from '@/types/planner';

type DockTab = 'cockpit' | 'bills' | 'debt' | 'tools';

interface MobileDockProps {
  activeView: AppViewTab;
  onSelectView: (tab: AppViewTab) => void;
}

const DOCK_ITEMS: Array<{
  id: DockTab;
  label: string;
  targetId: string;
  viewTab: AppViewTab;
  icon: typeof LayoutGrid;
}> = [
  { id: 'cockpit', label: 'Split', targetId: 'section-cockpit', viewTab: 'cockpit', icon: LayoutGrid },
  { id: 'bills', label: 'Bills', targetId: 'section-bills', viewTab: 'cockpit', icon: Receipt },
  { id: 'debt', label: 'Debt', targetId: 'section-debt', viewTab: 'cockpit', icon: Flame },
  { id: 'tools', label: 'Tools', targetId: 'section-tools', viewTab: 'tools', icon: Wrench },
];

export function MobileDock({ activeView, onSelectView }: MobileDockProps) {
  const [active, setActive] = useState<DockTab>('cockpit');

  useEffect(() => {
    if (activeView === 'tools') {
      setActive('tools');
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const found = DOCK_ITEMS.find((item) => item.targetId === entry.target.id);
            if (found) setActive(found.id);
          }
        }
      },
      { rootMargin: '-25% 0px -55% 0px', threshold: 0.05 }
    );

    DOCK_ITEMS.filter((i) => i.viewTab === 'cockpit').forEach((item) => {
      const el = document.getElementById(item.targetId);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [activeView]);

  const handleJump = (item: (typeof DOCK_ITEMS)[number]) => {
    setActive(item.id);
    if (item.viewTab !== activeView) {
      onSelectView(item.viewTab);
      window.setTimeout(() => {
        const el = document.getElementById(item.targetId);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        else window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 60);
    } else {
      const el = document.getElementById(item.targetId);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed bottom-4 left-1/2 z-50 w-max max-w-[calc(100vw-24px)] -translate-x-1/2 md:hidden"
    >
      <div className="flex items-center gap-1 rounded-full border border-white/90 bg-white/85 p-1.5 shadow-[0_14px_38px_rgba(20,19,18,0.14)] backdrop-blur-2xl saturate-150 dark:border-white/15 dark:bg-[#1E1D1B]/90">
        {DOCK_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeView === 'tools' ? item.id === 'tools' : active === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleJump(item)}
              className={`flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-all active:scale-95 sm:px-3.5 ${
                isActive
                  ? 'bg-[#141312] text-white shadow-sm dark:bg-[#D4F268] dark:text-[#141312]'
                  : 'text-[#5C5852] hover:bg-black/5 dark:text-[#B9B2A8] dark:hover:bg-white/10'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
