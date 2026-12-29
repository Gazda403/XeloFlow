import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, Plus_Jakarta_Sans } from 'next/font/google';
import { BRAND } from '@/lib/brand';
import './globals.css';

const displayFont = Bricolage_Grotesque({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-display',
  display: 'swap',
});

const sansFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(BRAND.domain),
  title: `${BRAND.name} — Paycheck Budget, Safe-to-Spend & Debt Optimizer`,
  description:
    'Free zero-login paycheck budget calculator, safe-to-spend daily allowance cockpit, subscription leak detector, and debt snowball vs avalanche payoff simulator.',
  keywords: [
    'paycheck budget calculator',
    'safe to spend calculator',
    'debt snowball vs avalanche calculator',
    'paycheck auto split optimizer',
    'subscription leak tracker',
    BRAND.name,
  ],
  openGraph: {
    title: `${BRAND.name} — ${BRAND.tagline}`,
    description:
      'Split every paycheck in seconds, protect bills before payday, expose subscription leaks, and crush debt faster with Snowball vs. Avalanche.',
    url: BRAND.domain,
    siteName: BRAND.name,
    type: 'website',
    locale: 'en_US',
    images: ['/images/xeloflow-logo.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${BRAND.name} — Paycheck, Debt & Safe-to-Spend Cockpit`,
    description:
      'Zero-login paycheck auto-split calculator, daily safe-to-spend allowance, and debt payoff simulator.',
    images: ['/images/xeloflow-logo.jpg'],
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#F4EFEA',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${displayFont.variable} ${sansFont.variable}`}>
      <body className="min-h-screen antialiased selection:bg-[#D4F268] selection:text-[#141312]">
        {/* Ambient Light-First Blurred Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div
            className="absolute -top-32 -left-24 h-[460px] w-[460px] rounded-full blur-3xl transition-opacity duration-500"
            style={{ background: 'var(--orb-blush)' }}
          />
          <div
            className="absolute top-[18%] -right-28 h-[520px] w-[520px] rounded-full blur-3xl transition-opacity duration-500"
            style={{ background: 'var(--orb-peach)' }}
          />
          <div
            className="absolute -bottom-32 left-[22%] h-[480px] w-[480px] rounded-full blur-3xl transition-opacity duration-500"
            style={{ background: 'var(--orb-lime)' }}
          />
        </div>
        {children}
      </body>
    </html>
  );
}
