import type { CurrencyCode } from '@/types/planner';

const CURRENCY_META: Record<
  CurrencyCode,
  { locale: string; symbol: string; decimals: number }
> = {
  USD: { locale: 'en-US', symbol: '$', decimals: 0 },
  EUR: { locale: 'de-DE', symbol: '€', decimals: 0 },
  GBP: { locale: 'en-GB', symbol: '£', decimals: 0 },
  BAM: { locale: 'bs-BA', symbol: 'KM', decimals: 0 },
  RSD: { locale: 'sr-RS', symbol: 'RSD', decimals: 0 },
};

export function formatCurrency(
  amount: number,
  currency: CurrencyCode,
  options?: { decimals?: number; compact?: boolean }
): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const meta = CURRENCY_META[currency] ?? CURRENCY_META.USD;
  const decimals = options?.decimals ?? meta.decimals;

  if (options?.compact && Math.abs(safeAmount) >= 1000) {
    const compactNum = new Intl.NumberFormat('en-US', {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(safeAmount);
    if (currency === 'BAM' || currency === 'RSD') {
      return `${compactNum} ${meta.symbol}`;
    }
    return `${meta.symbol}${compactNum}`;
  }

  if (currency === 'BAM' || currency === 'RSD') {
    const formattedNum = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(safeAmount);
    return `${formattedNum} ${meta.symbol}`;
  }

  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safeAmount);
}

export function getCurrencySymbol(currency: CurrencyCode): string {
  return CURRENCY_META[currency]?.symbol ?? '$';
}

export function formatMonthYear(date: Date): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatFullDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const [y, m, d] = parts;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(y, m - 1, d));
}
