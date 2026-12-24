import type { PlanId, SubscriptionPlan } from '../types';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'basic',
    name: 'Basic',
    tagline: 'For growing kirana, retail counters & small offices',
    priceMonthly: 1499,
    maxStaff: 25,
    maxProducts: 1000,
    features: [
      'Unlimited GST & Non-GST bills + WhatsApp share',
      'Up to 1,000 inventory SKUs with auto deduction',
      'Up to 25 Staff with live photo & GPS attendance',
      'Built-in Client CRM & follow-up pipeline',
      'Thermal 80mm & A4 instant printing',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'For scaling showrooms, SMEs & mid-size companies',
    priceMonthly: 1799,
    maxStaff: 40,
    maxProducts: 5000,
    highlighted: true,
    features: [
      'Everything in Basic, plus:',
      'Up to 5,000 SKUs, raw materials & HSN slabs',
      'Up to 40 Staff with shift penalty & overtime payroll',
      'Vendor directory & Purchase Orders (auto-restock)',
      'Owner-only profit, valuation & branded invoices',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For large companies, factories & multi-unit enterprises',
    priceMonthly: 1999,
    maxStaff: 'Unlimited',
    maxProducts: 'Unlimited',
    features: [
      'Everything in Growth, plus:',
      'Unlimited inventory SKUs & Unlimited staff seats',
      'Full Factory Work Orders & batch stock-in',
      'Complete B2B CRM, multi-department payroll & logs',
      'Dedicated WhatsApp priority onboarding support',
    ],
  },
];

export const PLAN_FEES: Record<PlanId, number> = {
  free_trial: 0,
  basic: 1499,
  growth: 1799,
  pro: 1999,
};

export const PLAN_LABELS: Record<PlanId, string> = {
  free_trial: 'Free for 1 Week',
  basic: 'Basic',
  growth: 'Growth',
  pro: 'Pro',
};
