export const BRAND = {
  name: 'XeloFlow',
  tagline: 'Paycheck, Debt & Cashflow Cockpit',
  storageKey: 'xeloflow_planner_v1',
  domain: 'https://www.xeloflow.com',
  guidePortalUrl:
    process.env.NEXT_PUBLIC_GUIDE_PORTAL_URL?.trim() || 'https://tfp-blue.vercel.app',
} as const;

export const GUMROAD_LINKS = {
  proExport: process.env.NEXT_PUBLIC_GUMROAD_PRO_URL || 'https://gumroad.com/l/xeloflow-pro',
  playbook: process.env.NEXT_PUBLIC_GUMROAD_PLAYBOOK_URL || 'https://gumroad.com/l/no-spend-debt-reset-playbook',
  incomeGuide: process.env.NEXT_PUBLIC_GUMROAD_GUIDE_URL || 'https://gumroad.com/l/xeloflow-income-playbook',
  templateBundle: process.env.NEXT_PUBLIC_GUMROAD_TEMPLATE_URL || 'https://gumroad.com/l/complete-reset-bundle',
  partnerUrl: process.env.NEXT_PUBLIC_PARTNER_URL || '',
  partnerTitle: process.env.NEXT_PUBLIC_PARTNER_TITLE || 'High-Yield Cash Vault',
  partnerSubtitle:
    process.env.NEXT_PUBLIC_PARTNER_SUBTITLE ||
    'Earn competitive APY on your Emergency Buffer with zero monthly account fees.',
} as const;
