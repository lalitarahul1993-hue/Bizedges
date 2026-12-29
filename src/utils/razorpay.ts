import type { PlanId, Shop, SubscriptionPlan } from '../types';

export type PaidPlanId = Exclude<PlanId, 'free_trial'>;

export const RAZORPAY_STORAGE_KEY = 'royal_bizedge_last_payment';

export interface RazorpayLaunchResult {
  started: boolean;
  error?: string;
}

export interface LaunchRazorpayParams {
  plan: SubscriptionPlan;
  shop?: Pick<Shop, 'id' | 'ownerName' | 'ownerEmail' | 'phone'> | null;
  onSuccess: (paymentId: string) => void;
  onCancel?: (message: string) => void;
  onError?: (message: string) => void;
}

export function launchRazorpayCheckout({
  plan,
  shop,
  onSuccess,
  onCancel,
  onError,
}: LaunchRazorpayParams): RazorpayLaunchResult {
  if (plan.id === 'free_trial') {
    const msg = 'Free trial plans do not require payment.';
    onError?.(msg);
    return { started: false, error: msg };
  }

  const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID?.trim();
  if (!razorpayKey) {
    const msg =
      'Payment gateway key (VITE_RAZORPAY_KEY_ID) is not configured yet. Please add your Razorpay Key ID in environment variables and try again.';
    onError?.(msg);
    return { started: false, error: msg };
  }

  if (typeof window === 'undefined' || !window.Razorpay) {
    const msg =
      'Unable to load Razorpay Checkout right now. Please check your internet connection or disable ad-blockers and try again.';
    onError?.(msg);
    return { started: false, error: msg };
  }

  const amountInPaise = Math.round(plan.priceMonthly * 100);
  let settled = false;

  try {
    const rzp = new window.Razorpay({
      key: razorpayKey,
      amount: amountInPaise,
      currency: 'INR',
      name: 'Royal BizEdge',
      description: `${plan.name} Plan — Monthly Subscription (₹${plan.priceMonthly})`,
      prefill: shop
        ? {
            name: shop.ownerName || undefined,
            email: shop.ownerEmail || undefined,
            contact: shop.phone || undefined,
          }
        : undefined,
      notes: {
        planId: plan.id,
        planName: plan.name,
        amountInr: String(plan.priceMonthly),
        ...(shop?.id ? { shopId: shop.id } : {}),
      },
      theme: {
        color: '#0EA5E9',
      },
      modal: {
        escape: true,
        backdropclose: false,
        ondismiss: () => {
          if (settled) return;
          settled = true;
          const msg =
            'Payment popup was closed before completion. Complete payment to unlock your dashboard.';
          onCancel?.(msg);
        },
      },
      handler: (response) => {
        if (settled) return;
        settled = true;
        const paymentId = response?.razorpay_payment_id;
        if (!paymentId) {
          onError?.('Payment verification ID was missing. Please contact support or try again.');
          return;
        }
        try {
          window.localStorage.setItem(
            RAZORPAY_STORAGE_KEY,
            JSON.stringify({
              planId: plan.id,
              planName: plan.name,
              amountInr: plan.priceMonthly,
              paymentId,
              paidAt: new Date().toISOString(),
              shopId: shop?.id || null,
            })
          );
        } catch {
          // Ignore storage errors in private/restricted browsers
        }
        onSuccess(paymentId);
      },
    });

    rzp.on('payment.failed', (failure) => {
      if (settled) return;
      settled = true;
      const desc =
        failure?.error?.description ||
        'The payment could not be completed. Please try again or use another payment method.';
      onError?.(desc);
    });

    rzp.open();
    return { started: true };
  } catch {
    const msg = 'Something went wrong while opening Razorpay Checkout. Please try again.';
    onError?.(msg);
    return { started: false, error: msg };
  }
}
