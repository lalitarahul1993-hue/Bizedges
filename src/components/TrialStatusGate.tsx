import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  CreditCard,
  Lock,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import type { PlanId, Shop } from '../types';
import { SUBSCRIPTION_PLANS } from '../data/demoData';
import { formatDateIN, formatINR, getTrialCountdown } from '../utils/formatters';

type PaidPlanId = Exclude<PlanId, 'free_trial'>;

interface TrialNotificationBannerProps {
  shop: Shop;
  nowMs: number;
  onUpgradeClick: () => void;
}

export function TrialNotificationBanner({
  shop,
  nowMs,
  onUpgradeClick,
}: TrialNotificationBannerProps) {
  const countdown = getTrialCountdown(shop, nowMs);
  if (!countdown.isTrial || countdown.isExpired) return null;

  const isUrgent = countdown.daysLeft <= 2;

  return (
    <div
      className={`mb-5 rounded-xl border px-4 py-3.5 sm:px-5 flex flex-col md:flex-row md:items-center justify-between gap-3 ${
        isUrgent
          ? 'bg-amber-50 border-amber-300 text-amber-950'
          : 'bg-sky-50 border-sky-200 text-slate-900'
      }`}
      role="status"
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
            isUrgent ? 'bg-amber-100 text-amber-700' : 'bg-sky-100 text-sky-700'
          }`}
        >
          <Clock className="w-5 h-5" />
        </div>
        <div className="text-xs sm:text-sm">
          <div className="font-display font-bold text-slate-900 flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <span>1-Week Free Trial Active</span>
            <span className="text-slate-400">·</span>
            <span className={isUrgent ? 'text-amber-800' : 'text-sky-700'}>
              {countdown.daysLeft > 0
                ? `${countdown.daysLeft} ${countdown.daysLeft === 1 ? 'day' : 'days'}, ${countdown.hoursLeft} hrs remaining`
                : `${countdown.hoursLeft} hrs remaining`}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
            Started on <strong className="text-slate-800">{formatDateIN(shop.createdAt)}</strong>.
            Your free trial ends on{' '}
            <strong className="text-slate-900">{countdown.expiresDateLabel}</strong> — after which
            services will automatically pause until you activate a paid plan.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onUpgradeClick}
        className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
      >
        <Sparkles className="w-3.5 h-3.5" />
        Activate Paid Plan
      </button>
    </div>
  );
}

interface PlanPickerBodyProps {
  shop: Shop;
  selectedPlan: PaidPlanId;
  onSelectPlan: (plan: PaidPlanId) => void;
  paymentMode: 'UPI' | 'Card' | 'NetBanking';
  onSelectPaymentMode: (m: 'UPI' | 'Card' | 'NetBanking') => void;
  onConfirm: () => void;
  ctaLabel: string;
}

function PlanPickerBody({
  shop,
  selectedPlan,
  onSelectPlan,
  paymentMode,
  onSelectPaymentMode,
  onConfirm,
  ctaLabel,
}: PlanPickerBodyProps) {
  const chosenPlan = SUBSCRIPTION_PLANS.find((p) => p.id === selectedPlan) || SUBSCRIPTION_PLANS[1];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isSelected = selectedPlan === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => onSelectPlan(plan.id as PaidPlanId)}
              className={`text-left rounded-xl p-5 border-2 transition-all flex flex-col justify-between ${
                isSelected
                  ? 'border-indigo-700 bg-indigo-50/40 shadow-sm'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-bold text-base text-slate-900">
                    {plan.name}
                  </span>
                  {plan.highlighted && (
                    <span className="text-[11px] font-semibold text-indigo-700">Popular</span>
                  )}
                </div>
                <div className="mt-2 flex items-baseline gap-1 tabular-nums">
                  <span className="font-display font-extrabold text-2xl text-slate-900">
                    {formatINR(plan.priceMonthly)}
                  </span>
                  <span className="text-xs text-slate-500">/month</span>
                </div>
                <div className="mt-2 text-xs font-semibold text-sky-700">
                  {plan.maxStaff === 'Unlimited' ? 'Unlimited Staff' : `Up to ${plan.maxStaff} Staff`}
                </div>
                <ul className="mt-3 pt-3 border-t border-slate-200 space-y-1.5 text-xs text-slate-600">
                  {plan.features.slice(0, 3).map((feat) => (
                    <li key={feat} className="flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div
                className={`mt-4 pt-2.5 border-t border-slate-200 text-xs font-semibold ${
                  isSelected ? 'text-indigo-700' : 'text-slate-400'
                }`}
              >
                {isSelected ? 'Selected Plan' : 'Click to Select'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Payment Mode & Confirmation Strip */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-800 flex items-center gap-1.5">
            <CreditCard className="w-4 h-4 text-indigo-700" />
            Select Billing Payment Mode for {shop.name}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'UPI', label: 'UPI / QR' },
                { id: 'Card', label: 'Credit / Debit Card' },
                { id: 'NetBanking', label: 'Net Banking' },
              ] as const
            ).map((mode) => (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectPaymentMode(mode.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  paymentMode === mode.id
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        <div className="sm:text-right shrink-0">
          <div className="text-xs text-slate-500">
            {chosenPlan.name} Plan · 30 Days Validity
          </div>
          <div className="font-display font-bold text-xl text-slate-900 tabular-nums">
            {formatINR(chosenPlan.priceMonthly)}
          </div>
          <button
            type="button"
            onClick={onConfirm}
            className="mt-2 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors w-full sm:w-auto"
          >
            <ShieldCheck className="w-4 h-4" />
            {ctaLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

interface TrialPausedGateProps {
  shop: Shop;
  onActivatePlan: (plan: PaidPlanId) => void;
}

export function TrialPausedGate({ shop, onActivatePlan }: TrialPausedGateProps) {
  const [selectedPlan, setSelectedPlan] = useState<PaidPlanId>(
    shop.category === 'Company, SME & Factory' ? 'pro' : 'growth'
  );
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'Card' | 'NetBanking'>('UPI');

  return (
    <div className="max-w-4xl mx-auto py-4">
      <div className="bg-white border border-rose-200 rounded-2xl overflow-hidden shadow-lg">
        <div className="bg-[#0B1325] text-white px-6 py-6 border-b-4 border-rose-500 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-rose-500/20 border border-rose-400/30 text-rose-300 flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-rose-300">
                Service Automatically Paused
              </div>
              <h2 className="font-display font-bold text-xl text-white mt-0.5">
                Your 1-Week Free Trial Has Ended
              </h2>
              <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
                Your 7-day free trial for <strong className="text-white">{shop.name}</strong> ended
                on <strong className="text-amber-300">{formatDateIN(shop.expiryDate)}</strong>. All
                billing, stock, CRM, factory, and staff services are paused until you activate a
                subscription plan. All your saved business data is 100% safe and resumes instantly.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6">
          <div className="mb-5 flex items-center gap-2 text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              Choose a Royal BizEdge plan below to restore full access for your account and staff
              immediately.
            </span>
          </div>

          <PlanPickerBody
            shop={shop}
            selectedPlan={selectedPlan}
            onSelectPlan={setSelectedPlan}
            paymentMode={paymentMode}
            onSelectPaymentMode={setPaymentMode}
            onConfirm={() => onActivatePlan(selectedPlan)}
            ctaLabel="Activate Plan & Resume Service"
          />
        </div>
      </div>
    </div>
  );
}

interface PlanActivationModalProps {
  shop: Shop;
  onActivatePlan: (plan: PaidPlanId) => void;
  onClose: () => void;
}

export function PlanActivationModal({
  shop,
  onActivatePlan,
  onClose,
}: PlanActivationModalProps) {
  const [selectedPlan, setSelectedPlan] = useState<PaidPlanId>(
    shop.category === 'Company, SME & Factory' ? 'pro' : 'growth'
  );
  const [paymentMode, setPaymentMode] = useState<'UPI' | 'Card' | 'NetBanking'>('UPI');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Upgrade Subscription Plan"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              Upgrade Your Royal BizEdge Subscription
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Upgrade before your 1-week free trial ends to keep uninterrupted access
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>

        <div className="p-6">
          <PlanPickerBody
            shop={shop}
            selectedPlan={selectedPlan}
            onSelectPlan={setSelectedPlan}
            paymentMode={paymentMode}
            onSelectPaymentMode={setPaymentMode}
            onConfirm={() => {
              onActivatePlan(selectedPlan);
              onClose();
            }}
            ctaLabel="Activate Selected Plan"
          />
        </div>
      </div>
    </div>
  );
}
