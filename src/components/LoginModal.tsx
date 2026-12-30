import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  X,
} from 'lucide-react';
import type { BusinessCategory, PlanId } from '../types';
import type { WorkspaceMode } from '../types/modes';
import { useApp } from '../context/AppContext';
import { useWorkspaceMode } from '../context/WorkspaceModeContext';
import { useFirebaseSync } from '../context/FirebaseSyncContext';
import { BrandLogo } from './BrandLogo';

import { SUBSCRIPTION_PLANS } from '../data/demoData';
import { formatINR } from '../utils/formatters';
import { launchRazorpayCheckout } from '../utils/razorpay';

interface LoginModalProps {
  initialTab?: 'login' | 'trial';
  initialPlan?: PlanId;
  initialCategory?: BusinessCategory;
  initialGoogleUser?: { email: string; displayName?: string } | null;
  initialPaidPayment?: { planId: Exclude<PlanId, 'free_trial'>; paymentId: string } | null;
  onClose: () => void;
}

const CATEGORIES: BusinessCategory[] = [
  'Kirana & General Store',
  'Clothing & Garments',
  'Stationery & Books',
  'Electronics & Hardware',
  'Company, SME & Factory',
  'CA & Tax Consultant',
  'Doctor & Clinic',
];

function categoryToMode(category: BusinessCategory): WorkspaceMode {
  if (category === 'CA & Tax Consultant') return 'ca_tax';
  if (category === 'Doctor & Clinic') return 'doctor_clinic';
  return 'retail_factory';
}

export function LoginModal({
  initialTab = 'trial',
  initialPlan = 'growth',
  initialCategory = 'Kirana & General Store',
  initialGoogleUser = null,
  initialPaidPayment = null,
  onClose,
}: LoginModalProps) {
  const navigate = useNavigate();
  const {
    loginWithCredentials,
    registerShopAndLogin,
    activatePaidPlan,
    recoverPassword,
    pushToast,
  } = useApp();
  const { setMode } = useWorkspaceMode();
  const {
    firebaseUser,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    loginStaffCloud,
    sendPasswordReset,
    signOutAll,
  } = useFirebaseSync();

  const [tab, setTab] = useState<'login' | 'trial' | 'recover'>(
    initialGoogleUser ? 'trial' : initialTab
  );
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState(
    initialGoogleUser
      ? `Connected as ${initialGoogleUser.email}. Complete your business details below to open your dashboard.`
      : ''
  );
  const [busy, setBusy] = useState(false);
  const [googlePendingEmail, setGooglePendingEmail] = useState<string | null>(
    initialGoogleUser ? initialGoogleUser.email.toLowerCase() : null
  );

  // Real Client Onboarding / Signup state
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState(initialGoogleUser?.displayName || '');
  const [ownerEmail, setOwnerEmail] = useState(initialGoogleUser?.email || '');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [gstin, setGstin] = useState('');
  const [category, setCategory] = useState<BusinessCategory>(initialCategory);
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [address, setAddress] = useState('');
  const [pendingShopForPayment, setPendingShopForPayment] = useState<{
    id: string;
    ownerName: string;
    ownerEmail: string;
    phone: string;
  } | null>(null);

  // Forgot / Recover Password state
  const [recoverId, setRecoverId] = useState('');
  const [recoverPhone, setRecoverPhone] = useState('');
  const [recoverNewPassword, setRecoverNewPassword] = useState('');
  const [showRecoverPassword, setShowRecoverPassword] = useState(false);

  const isEnterprise = category === 'Company, SME & Factory';
  const isCa = category === 'CA & Tax Consultant';
  const isClinic = category === 'Doctor & Clinic';
  const selectedPlanDetails = SUBSCRIPTION_PLANS.find((p) => p.id === plan);
  const hasPrepaidMatch =
    Boolean(initialPaidPayment) && initialPaidPayment?.planId === plan;

  const routeByRole = (role: 'super_admin' | 'admin' | 'staff') => {
    onClose();
    if (role === 'super_admin') navigate('/super-admin');
    else if (role === 'admin') navigate('/admin');
    else navigate('/staff');
  };

  const handleGoogleAuth = async () => {
    setError('');
    setSuccessMsg('');
    setBusy(true);
    try {
      const res = await signInWithGoogle();
      if (res.redirecting) {
        setSuccessMsg('Redirecting to Google Sign-In...');
        return;
      }
      if (!res.ok) {
        setError(res.error || 'Google Sign-In failed.');
        return;
      }
      if (!res.needsOnboarding) {
        pushToast('Signed in with Google & synced from Firestore', 'success');
        routeByRole('admin');
        return;
      }
      // First-time Google user: guide through business category & shop setup
      setGooglePendingEmail((res.user?.email || '').toLowerCase());
      if (res.user?.email) setOwnerEmail(res.user.email);
      if (res.user?.displayName) setOwnerName(res.user.displayName);
      setTab('trial');
      setSuccessMsg(
        `Google account connected (${res.user?.email}). Complete your business details below to open your dashboard.`
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSwitchGoogleAccount = async () => {
    setGooglePendingEmail(null);
    setOwnerEmail('');
    setOwnerName('');
    setSuccessMsg('');
    setError('');
    await signOutAll();
    setTab('login');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    setBusy(true);
    try {
      const cleanId = identifier.trim().toLowerCase();
      const cleanPass = password.trim();

      // 1. Platform Super Admin check
      if (cleanId === 'lalitarahul1993@gmail.com' && cleanPass === 'Rahul0909#') {
        const superRes = loginWithCredentials(identifier, password);
        if (superRes.ok && superRes.role) {
          routeByRole(superRes.role);
          return;
        }
      }

      // 2. Always check Cloud Staff Login FIRST (even if Login ID contains '@', like prakash@shop)
      // so staff always receives activeStaffSync { syncKey, ownerUid, shopId } instead of falling
      // into a disconnected localStorage-only session.
      const staffCloudRes = await loginStaffCloud(identifier, password);
      if (staffCloudRes.ok) {
        routeByRole('staff');
        return;
      }
      if (staffCloudRes.error) {
        setError(staffCloudRes.error);
        return;
      }

      // 3. If it's a Staff Login ID (no '@' symbol), allow local fallback ONLY when Admin Firebase session is active
      if (!cleanId.includes('@')) {
        if (firebaseUser) {
          const localStaffRes = loginWithCredentials(identifier, password);
          if (localStaffRes.ok && localStaffRes.role === 'staff') {
            routeByRole('staff');
            return;
          }
          if (localStaffRes.error && localStaffRes.error.includes('suspended')) {
            setError(localStaffRes.error);
            return;
          }
        }
        setError(
          'Invalid Staff Login ID or password. Please check the exact ID and password created in Admin → Staff Directory.'
        );
        return;
      }

      // 4. Authenticate Business Owner with Firebase Auth FIRST so Firestore sync works cleanly
      const fbRes = await signInWithEmail(identifier, password);
      if (fbRes.ok) {
        if (fbRes.needsOnboarding) {
          setGooglePendingEmail((fbRes.user?.email || '').toLowerCase());
          if (fbRes.user?.email) setOwnerEmail(fbRes.user.email);
          if (fbRes.user?.displayName) setOwnerName(fbRes.user.displayName);
          setTab('trial');
          setSuccessMsg('Signed in! Please complete your business profile below.');
          return;
        }
        routeByRole('admin');
        return;
      }

      // 5. Fallback for legacy local-only owner/staff credentials (only if Firebase rejected)
      const localRes = loginWithCredentials(identifier, password);
      if (localRes.ok && localRes.role) {
        if (localRes.role === 'staff' && !firebaseUser) {
          setError(
            'Could not connect this Staff account to cloud sync. Ask Admin to open Staff Directory once and try again.'
          );
          return;
        }
        routeByRole(localRes.role);
        return;
      }

      setError(fbRes.error || localRes.error || 'Could not sign in.');
    } finally {
      setBusy(false);
    }
  };

  const startPaidPlanCheckout = (
    targetShop: { id: string; ownerName: string; ownerEmail: string; phone: string },
    paidPlanId: Exclude<PlanId, 'free_trial'>
  ) => {
    const planObj = SUBSCRIPTION_PLANS.find((p) => p.id === paidPlanId);
    if (!planObj) return;

    setBusy(true);
    setError('');
    setSuccessMsg('');

    const res = launchRazorpayCheckout({
      plan: planObj,
      shop: targetShop,
      onSuccess: (paymentId) => {
        setBusy(false);
        setPendingShopForPayment(null);
        activatePaidPlan(targetShop.id, paidPlanId, paymentId);
        setMode(categoryToMode(category));
        routeByRole('admin');
      },
      onCancel: (msg) => {
        setBusy(false);
        setError(msg);
      },
      onError: (msg) => {
        setBusy(false);
        setError(msg);
      },
    });

    if (!res.started) {
      setBusy(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    // Retry payment directly if this shop account was already created in pending state
    if (pendingShopForPayment && plan !== 'free_trial' && !hasPrepaidMatch) {
      startPaidPlanCheckout(pendingShopForPayment, plan);
      return;
    }

    const cleanEmail = ownerEmail.trim().toLowerCase();
    const isAlreadyAuthedGoogle =
      Boolean(googlePendingEmail && googlePendingEmail === cleanEmail) ||
      Boolean(firebaseUser && (firebaseUser.email || '').toLowerCase() === cleanEmail);

    setBusy(true);
    try {
      if (!isAlreadyAuthedGoogle) {
        if (ownerPassword.trim().length < 6) {
          setError('Please set a password with at least 6 characters.');
          return;
        }
        const fbSignup = await signUpWithEmail(ownerEmail, ownerPassword, ownerName);
        if (!fbSignup.ok) {
          setError(fbSignup.error || 'Could not create your Firebase account.');
          return;
        }
      }

      const verifiedPaymentId = hasPrepaidMatch ? initialPaidPayment?.paymentId : undefined;
      const result = registerShopAndLogin(
        {
          name: shopName,
          ownerName,
          ownerEmail,
          ownerPassword: isAlreadyAuthedGoogle ? '' : ownerPassword,
          phone: ownerPhone,
          category,
          plan,
          gstin,
          address,
        },
        {
          skipPasswordStorage: true,
          paymentId: verifiedPaymentId,
        }
      );
      if (!result.ok || !result.shop) {
        setError(result.error || 'Could not complete onboarding.');
        return;
      }

      setMode(categoryToMode(category));

      // Free 1-week trial OR already verified fresh Razorpay payment opens dashboard right away
      if (plan === 'free_trial' || verifiedPaymentId) {
        routeByRole('admin');
        return;
      }

      // Paid plan selected without payment yet: keep shop locked (pending) & launch Razorpay immediately
      const createdTarget = {
        id: result.shop.id,
        ownerName: result.shop.ownerName,
        ownerEmail: result.shop.ownerEmail,
        phone: result.shop.phone,
      };
      setPendingShopForPayment(createdTarget);
      startPaidPlanCheckout(createdTarget, plan);
    } finally {
      setBusy(false);
    }
  };

  const handleRecoverSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const result = recoverPassword(recoverId, recoverPhone, recoverNewPassword);
    if (!result.ok) {
      setError(result.error || 'Could not recover password.');
      return;
    }
    setIdentifier(recoverId.trim());
    setPassword('');
    setRecoverPhone('');
    setRecoverNewPassword('');
    setTab('login');
    setSuccessMsg('Password reset successfully. Sign in with your new password below.');
  };

  const handleSendResetEmail = async () => {
    setError('');
    setSuccessMsg('');
    if (!recoverId.trim() || !recoverId.includes('@')) {
      setError('Enter your registered email address first to send a Firebase reset link.');
      return;
    }
    setBusy(true);
    try {
      const res = await sendPasswordReset(recoverId);
      if (!res.ok) {
        setError(res.error || 'Could not send reset email.');
        return;
      }
      setSuccessMsg(`Password reset email sent to ${recoverId.trim()}.`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Royal BizEdge Account Access"
    >
      <div className="bg-white text-slate-900 border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-lg transition-colors"
          >
            <X className="w-3.5 h-3.5" />
            Close
          </button>
        </div>

        <div className="p-6">
          {/* Segmented Tab Switch (hidden once Google account is connected for onboarding) */}
          {tab !== 'recover' && !googlePendingEmail && (
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => {
                  setTab('trial');
                  setError('');
                  setSuccessMsg('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors ${
                  tab === 'trial'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                New Client Sign Up
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setError('');
                }}
                className={`py-2 text-sm font-medium rounded-md transition-colors ${
                  tab === 'login'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
            </div>
          )}

          {googlePendingEmail && tab === 'trial' && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start justify-between gap-3">
              <div className="flex items-start gap-2.5 min-w-0">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-emerald-950">
                    Finish Business Setup
                  </div>
                  <div className="text-xs text-emerald-800 truncate">
                    Connected with Google: <strong>{googlePendingEmail}</strong>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSwitchGoogleAccount}
                className="text-[11px] font-semibold text-emerald-800 hover:text-emerald-950 underline underline-offset-2 shrink-0"
              >
                Switch
              </button>
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {successMsg && (
                <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              <button
                type="button"
                disabled={busy}
                onClick={handleGoogleAuth}
                className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
              >
                <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 text-xs font-bold text-indigo-700">
                  G
                </span>
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-[11px] text-slate-400">
                <div className="h-px bg-slate-200 flex-1" />
                <span>OR</span>
                <div className="h-px bg-slate-200 flex-1" />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Owner Email, Staff Login ID, or Super Admin Email
                </label>
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter your email or staff login ID"
                  className="w-full px-3.5 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setRecoverId(identifier);
                      setError('');
                      setSuccessMsg('');
                      setTab('recover');
                    }}
                    className="text-xs font-semibold text-indigo-700 hover:text-indigo-800"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showLoginPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900 rounded-md"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {busy ? 'Signing In...' : 'Sign In to Royal BizEdge'}
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-1 text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-3">
                New business owners: switch to <strong>New Client Sign Up</strong> above to onboard
                your business and unlock all services immediately.
              </div>
            </form>
          )}

          {tab === 'recover' && (
            <form onSubmit={handleRecoverSubmit} className="space-y-4">
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-sky-50 border border-sky-200 text-xs text-sky-950">
                <KeyRound className="w-4 h-4 text-sky-700 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-slate-900">Recover Account Password</div>
                  <p className="text-slate-600 mt-0.5">
                    Verify your registered Business Email (or Staff Login ID) along with your
                    registered 10-digit mobile number to set a new password immediately.
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Registered Business Email or Staff Login ID *
                </label>
                <input
                  type="text"
                  value={recoverId}
                  onChange={(e) => setRecoverId(e.target.value)}
                  placeholder="e.g. owner@company.in or staff.login"
                  className="w-full px-3.5 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                  required
                />
                {recoverId.includes('@') && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleSendResetEmail}
                    className="mt-2 text-xs font-semibold text-indigo-700 hover:text-indigo-800 underline underline-offset-2 disabled:opacity-60"
                  >
                    Send Firebase Password Reset Email to {recoverId.trim()}
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Registered Mobile / WhatsApp Number *
                </label>
                <input
                  type="tel"
                  value={recoverPhone}
                  onChange={(e) => setRecoverPhone(e.target.value)}
                  placeholder="10-digit registered mobile number"
                  className="w-full px-3.5 py-2.5 text-sm font-mono text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  New Password *
                </label>
                <div className="relative">
                  <input
                    type={showRecoverPassword ? 'text' : 'password'}
                    value={recoverNewPassword}
                    onChange={(e) => setRecoverNewPassword(e.target.value)}
                    placeholder="Enter new password (min 4 characters)"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowRecoverPassword((prev) => !prev)}
                    aria-label={showRecoverPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900 rounded-md"
                  >
                    {showRecoverPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setTab('login');
                  }}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold rounded-lg transition-colors"
                >
                  Reset Password
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          )}

          {tab === 'trial' && (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              {successMsg && (
                <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

              {!googlePendingEmail && (
                <>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={handleGoogleAuth}
                    className="w-full inline-flex items-center justify-center gap-2.5 py-2.5 px-4 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold rounded-lg transition-colors disabled:opacity-60"
                  >
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-slate-100 text-xs font-bold text-indigo-700">
                      G
                    </span>
                    Sign up with Google
                  </button>
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <div className="h-px bg-slate-200 flex-1" />
                    <span>OR FILL BUSINESS DETAILS</span>
                    <div className="h-px bg-slate-200 flex-1" />
                  </div>
                </>
              )}
              <div
                className={`flex items-center gap-2 text-xs rounded-lg px-3.5 py-2.5 border ${
                  isCa
                    ? 'text-amber-950 bg-amber-50 border-amber-200'
                    : isClinic
                    ? 'text-emerald-950 bg-emerald-50 border-emerald-200'
                    : isEnterprise
                    ? 'text-sky-950 bg-sky-50 border-sky-200'
                    : 'text-slate-700 bg-indigo-50/70 border-indigo-100'
                }`}
              >
                <Building2
                  className={`w-4 h-4 shrink-0 ${
                    isCa
                      ? 'text-amber-700'
                      : isClinic
                      ? 'text-emerald-700'
                      : isEnterprise
                      ? 'text-sky-700'
                      : 'text-indigo-700'
                  }`}
                />
                <span>
                  {isCa
                    ? 'Dedicated CA & Tax Consultant workspace: Client Master, GST/ITR/TDS Tracker, DSC Vault, Retainer Billing & Articleship Payroll.'
                    : isClinic
                    ? 'Dedicated Doctor & Clinic workspace: Patient EMR, OPD Token Queue, E-Rx Pad, Pharmacy Stock & OPD Billing.'
                    : isEnterprise
                    ? 'Special Company, SME & Factory Suite: unlocks B2B CRM, Vendor POs, Factory Work Orders, Billing, Stock, and Shift Payroll immediately.'
                    : 'Onboard your business on Royal BizEdge and get immediate access to POS billing, CRM, stock, live attendance & payroll.'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isCa
                      ? 'CA Firm / Practice Name *'
                      : isClinic
                      ? 'Clinic / Hospital Name *'
                      : isEnterprise
                      ? 'Company / Factory Name *'
                      : 'Shop / Business Name *'}
                  </label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder={
                      isCa
                        ? 'e.g. Deshmukh & Associates CA'
                        : isClinic
                        ? 'e.g. Aarogya Care Clinic'
                        : isEnterprise
                        ? 'e.g. Apex Precision Industries Pvt Ltd'
                        : 'e.g. Verma General Store'
                    }
                    className="w-full px-3 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isCa
                      ? 'Partner / Consultant Name *'
                      : isClinic
                      ? 'Doctor / Owner Name *'
                      : isEnterprise
                      ? 'Director / Owner Name *'
                      : 'Owner Name *'}
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder={isClinic ? 'e.g. Dr. Ananya Kulkarni' : 'e.g. Amit Verma'}
                    className="w-full px-3 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Business Email *</label>
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@company.in"
                    readOnly={Boolean(googlePendingEmail)}
                    className={`w-full px-3 py-2 text-sm text-black placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600 ${
                      googlePendingEmail ? 'bg-slate-100 text-slate-700 cursor-not-allowed' : 'bg-white'
                    }`}
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mobile / WhatsApp *</label>
                  <input
                    type="tel"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="10-digit number"
                    className="w-full px-3 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Business Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                    className="w-full px-3 py-2 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c} className="text-black bg-white">
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Select Plan</label>
                  <select
                    value={plan}
                    onChange={(e) => setPlan(e.target.value as PlanId)}
                    className="w-full px-3 py-2 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  >
                    <option value="free_trial" className="text-black bg-white">
                      Free for 1 Week — ₹0 (7-Day Free Trial)
                    </option>
                    <option value="basic" className="text-black bg-white">
                      Basic — ₹1,499/month (25 Staff)
                    </option>
                    <option value="growth" className="text-black bg-white">
                      Growth — ₹1,799/month (40 Staff)
                    </option>
                    <option value="pro" className="text-black bg-white">
                      Pro — ₹1,999/month (Unlimited Staff)
                    </option>
                  </select>
                </div>
              </div>

              {plan === 'free_trial' ? (
                <div className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3.5 py-2.5">
                  <strong>1-Week Free Trial:</strong> Enjoy full access for 7 days from today with
                  a live expiry reminder in your dashboard. Once the 7 days end, dashboard access
                  locks automatically until you complete payment for a paid plan.
                </div>
              ) : hasPrepaidMatch ? (
                <div className="text-xs text-emerald-900 bg-emerald-50 border border-emerald-200 rounded-lg px-3.5 py-2.5">
                  <strong>Payment Verified:</strong> Razorpay Payment ID{' '}
                  <span className="font-mono font-semibold">{initialPaidPayment?.paymentId}</span>{' '}
                  will activate your <strong>{selectedPlanDetails?.name} Plan</strong> immediately.
                </div>
              ) : (
                <div className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-lg px-3.5 py-2.5">
                  <strong>Payment Required:</strong> You selected the{' '}
                  <strong>{selectedPlanDetails?.name} Plan</strong> (
                  {formatINR(selectedPlanDetails?.priceMonthly || 0)}/month). Your dashboard stays
                  locked until you complete payment via Razorpay Checkout.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    placeholder="23AABCS1429B1Z5"
                    className="w-full px-3 py-2 text-sm font-mono text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                {!googlePendingEmail && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Set Password *</label>
                    <div className="relative">
                      <input
                        type={showSignupPassword ? 'text' : 'password'}
                        value={ownerPassword}
                        onChange={(e) => setOwnerPassword(e.target.value)}
                        placeholder="Min 6 characters"
                        className="w-full pl-3 pr-10 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowSignupPassword((prev) => !prev)}
                        aria-label={showSignupPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900 rounded-md"
                      >
                        {showSignupPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  {isEnterprise ? 'Company / Factory Address *' : 'Shop Address *'}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder={
                    isEnterprise
                      ? 'Plot No., Industrial Area / Corporate Park, City, State'
                      : 'Shop No., Market Road, City, State'
                  }
                  className="w-full px-3 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
              </div>

              {error && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-700 hover:bg-indigo-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {busy
                  ? plan === 'free_trial' || hasPrepaidMatch
                    ? 'Creating Account...'
                    : 'Opening Payment...'
                  : plan === 'free_trial'
                    ? 'Start 1-Week Free Trial & Open Dashboard'
                    : hasPrepaidMatch
                      ? 'Complete Onboarding & Open Dashboard'
                      : `Pay ${formatINR(selectedPlanDetails?.priceMonthly || 0)} & Open Dashboard`}
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
