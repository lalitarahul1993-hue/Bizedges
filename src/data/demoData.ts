import type { PlanId, SubscriptionPlan } from '../types';

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: 'basic',
    name: 'Basic',
    tagline: 'For growing kirana & neighborhood counters',
    priceMonthly: 1499,
    maxStaff: 10,
    maxProducts: 1000,
    features: [
      'Unlimited GST & Non-GST bills',
      'Up to 1,000 inventory SKUs',
      'Up to 10 Staff accounts with live check-in',
      'WhatsApp bill sharing & thermal print',
      'Daily sales & low-stock alerts',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    tagline: 'For busy retail & garment showrooms',
    priceMonthly: 1799,
    maxStaff: 20,
    maxProducts: 5000,
    highlighted: true,
    features: [
      'Everything in Basic, plus:',
      'Up to 5,000 inventory SKUs & HSN codes',
      'Up to 20 Staff with shift penalty & overtime payroll',
      'Profit & margin analytics (Owner only)',
      'Custom shop logo on A4 & 80mm bills',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    tagline: 'For high-volume marts & multi-counter stores',
    priceMonthly: 1999,
    maxStaff: 'Unlimited',
    maxProducts: 'Unlimited',
    features: [
      'Everything in Growth, plus:',
      'Unlimited inventory SKUs & Unlimited staff',
      'Priority GST summary & audit logs',
      'Live photo & GPS staff attendance logs',
      'Dedicated WhatsApp onboarding support',
    ],
  },
];

export const PLAN_FEES: Record<PlanId, number> = {
  basic: 1499,
  growth: 1799,
  pro: 1999,
};
