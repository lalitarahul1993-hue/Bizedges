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
import { BrandLogo } from './BrandLogo';

interface LoginModalProps {
  initialTab?: 'login' | 'trial';
  initialPlan?: PlanId;
  initialCategory?: BusinessCategory;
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
  onClose,
}: LoginModalProps) {
  const navigate = useNavigate();
  const { loginWithCredentials, registerShopAndLogin, recoverPassword } = useApp();
  const { setMode } = useWorkspaceMode();

  const [tab, setTab] = useState<'login' | 'trial' | 'recover'>(initialTab);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Real Client Onboarding / Signup state
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [showSignupPassword, setShowSignupPassword] = useState(false);
  const [gstin, setGstin] = useState('');
  const [category, setCategory] = useState<BusinessCategory>(initialCategory);
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [address, setAddress] = useState('');

  // Forgot / Recover Password state
  const [recoverId, setRecoverId] = useState('');
  const [recoverPhone, setRecoverPhone] = useState('');
  const [recoverNewPassword, setRecoverNewPassword] = useState('');
  const [showRecoverPassword, setShowRecoverPassword] = useState(false);

  const isEnterprise = category === 'Company, SME & Factory';
  const isCa = category === 'CA & Tax Consultant';
  const isClinic = category === 'Doctor & Clinic';

  const routeByRole = (role: 'super_admin' | 'admin' | 'staff') => {
    onClose();
    if (role === 'super_admin') navigate('/super-admin');
    else if (role === 'admin') navigate('/admin');
    else navigate('/staff');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const res = loginWithCredentials(identifier, password);
    if (!res.ok || !res.role) {
      setError(res.error || 'Could not sign in.');
      return;
    }
    routeByRole(res.role);
  };

  const handleSignupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    const result = registerShopAndLogin({
      name: shopName,
      ownerName,
      ownerEmail,
      ownerPassword,
      phone: ownerPhone,
      category,
      plan,
      gstin,
      address,
    });
    if (!result.ok) {
      setError(result.error || 'Could not complete onboarding.');
      return;
    }
    setMode(categoryToMode(category));
    routeByRole('admin');
  };

  const handleRecoverSubmit = (e: React.FormEvent) => {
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
          {/* Segmented Tab Switch */}
          {tab !== 'recover' && (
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

          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {successMsg && (
                <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}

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
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Sign In to Royal BizEdge
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="pt-2 text-[11px] text-slate-600 space-y-1 bg-slate-50 border border-slate-200 rounded-lg p-3">
                <div className="font-semibold text-slate-800">Platform Super Admin Access</div>
                <div className="font-mono text-slate-900">superadmin@royalbizedge.in / super123</div>
                <div className="text-slate-500 pt-1">
                  New shop owners: switch to <strong>New Client Sign Up</strong> above to onboard your shop and unlock all services immediately.
                </div>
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
                    className="w-full px-3 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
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
                      Basic — ₹1,499/month (10 Staff)
                    </option>
                    <option value="growth" className="text-black bg-white">
                      Growth — ₹1,799/month (20 Staff)
                    </option>
                    <option value="pro" className="text-black bg-white">
                      Pro — ₹1,999/month (Unlimited Staff)
                    </option>
                  </select>
                </div>
              </div>

              {plan === 'free_trial' && (
                <div className="text-xs text-sky-900 bg-sky-50 border border-sky-200 rounded-lg px-3.5 py-2.5">
                  <strong>1-Week Free Trial:</strong> Enjoy full access for 7 days from today with
                  a live expiry reminder in your dashboard. Once the 7 days end, services pause
                  automatically until you activate a Basic, Growth, or Pro plan.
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
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Set Password *</label>
                  <div className="relative">
                    <input
                      type={showSignupPassword ? 'text' : 'password'}
                      value={ownerPassword}
                      onChange={(e) => setOwnerPassword(e.target.value)}
                      placeholder="Min 4 characters"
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
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 bg-indigo-700 hover:bg-indigo-800 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                Complete Onboarding &amp; Open Dashboard
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
