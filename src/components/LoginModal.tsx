import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Building2, X } from 'lucide-react';
import type { BusinessCategory, PlanId } from '../types';
import { useApp } from '../context/AppContext';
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
];

export function LoginModal({
  initialTab = 'trial',
  initialPlan = 'growth',
  initialCategory = 'Kirana & General Store',
  onClose,
}: LoginModalProps) {
  const navigate = useNavigate();
  const { loginWithCredentials, registerShopAndLogin } = useApp();

  const [tab, setTab] = useState<'login' | 'trial'>(initialTab);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Real Client Onboarding / Signup state
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [gstin, setGstin] = useState('');
  const [category, setCategory] = useState<BusinessCategory>(initialCategory);
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [address, setAddress] = useState('');
  const isEnterprise = category === 'Company, SME & Factory';

  const routeByRole = (role: 'super_admin' | 'admin' | 'staff') => {
    onClose();
    if (role === 'super_admin') navigate('/super-admin');
    else if (role === 'admin') navigate('/admin');
    else navigate('/staff');
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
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
    routeByRole('admin');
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
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Back
            </button>
            <BrandLogo size="sm" />
          </div>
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
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
            <button
              type="button"
              onClick={() => {
                setTab('trial');
                setError('');
              }}
              className={`py-2 text-sm font-medium rounded-md transition-colors ${
                tab === 'trial' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                tab === 'login' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
          </div>

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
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
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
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
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-4">
              <div
                className={`flex items-center gap-2 text-xs rounded-lg px-3.5 py-2.5 border ${
                  isEnterprise
                    ? 'text-sky-950 bg-sky-50 border-sky-200'
                    : 'text-slate-700 bg-indigo-50/70 border-indigo-100'
                }`}
              >
                <Building2
                  className={`w-4 h-4 shrink-0 ${isEnterprise ? 'text-sky-700' : 'text-indigo-700'}`}
                />
                <span>
                  {isEnterprise
                    ? 'Special Company, SME & Factory Suite: unlocks B2B CRM, Vendor POs, Factory Work Orders, Billing, Stock, and Shift Payroll immediately.'
                    : 'Onboard your business on Royal BizEdge and get immediate access to POS billing, CRM, stock, live attendance & payroll.'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isEnterprise ? 'Company / Factory Name *' : 'Shop / Business Name *'}
                  </label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder={
                      isEnterprise ? 'e.g. Apex Precision Industries Pvt Ltd' : 'e.g. Verma General Store'
                    }
                    className="w-full px-3 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    {isEnterprise ? 'Director / Owner Name *' : 'Owner Name *'}
                  </label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Amit Verma"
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
                    <option value="basic" className="text-black bg-white">Basic — ₹1,499/month (10 Staff)</option>
                    <option value="growth" className="text-black bg-white">Growth — ₹1,799/month (20 Staff)</option>
                    <option value="pro" className="text-black bg-white">Pro — ₹1,999/month (Unlimited Staff)</option>
                  </select>
                </div>
              </div>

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
                  <input
                    type="password"
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    className="w-full px-3 py-2 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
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
