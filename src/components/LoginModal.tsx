import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Building2, ShieldCheck, Store, UserCheck, X } from 'lucide-react';
import type { BusinessCategory, PlanId } from '../types';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

interface LoginModalProps {
  initialTab?: 'login' | 'trial';
  initialPlan?: PlanId;
  onClose: () => void;
}

const CATEGORIES: BusinessCategory[] = [
  'Kirana & General Store',
  'Clothing & Garments',
  'Stationery & Books',
  'Electronics & Hardware',
];

export function LoginModal({ initialTab = 'login', initialPlan = 'growth', onClose }: LoginModalProps) {
  const navigate = useNavigate();
  const { loginWithCredentials, quickLoginDemo, addShop } = useApp();

  const [tab, setTab] = useState<'login' | 'trial'>(initialTab);
  const [identifier, setIdentifier] = useState('rajesh@sharmakirana.in');
  const [password, setPassword] = useState('admin123');
  const [error, setError] = useState('');

  // Trial registration state
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('admin123');
  const [category, setCategory] = useState<BusinessCategory>('Kirana & General Store');
  const [plan, setPlan] = useState<PlanId>(initialPlan);
  const [address, setAddress] = useState('');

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

  const handleQuickRole = (role: 'super_admin' | 'admin' | 'staff') => {
    quickLoginDemo(role);
    routeByRole(role);
  };

  const handleTrialSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!shopName.trim() || !ownerName.trim() || !ownerEmail.trim() || !ownerPhone.trim()) {
      setError('Please fill in shop name, owner name, email, and mobile number.');
      return;
    }
    const created = addShop({
      name: shopName,
      ownerName,
      ownerEmail,
      ownerPassword,
      phone: ownerPhone,
      category,
      plan,
      address: address.trim() || 'Main Market Road, India',
    });
    quickLoginDemo('admin', created.id);
    routeByRole('admin');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to BizEdge"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <BrandLogo size="sm" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {/* Segmented Tab Switch */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6">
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
              Start Free Trial
            </button>
          </div>

          {tab === 'login' ? (
            <>
              {/* 1-Click Demo Role Switcher */}
              <div className="mb-6">
                <p className="text-xs font-medium text-slate-500 mb-2.5">
                  Instant 1-Click Demo Dashboards
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleQuickRole('super_admin')}
                    className="flex flex-col items-start p-3 rounded-lg border border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40 text-left transition-colors"
                  >
                    <ShieldCheck className="w-4 h-4 text-indigo-700 mb-1.5" />
                    <span className="text-xs font-semibold text-slate-900">Super Admin</span>
                    <span className="text-[11px] text-slate-500">Platform owner</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickRole('admin')}
                    className="flex flex-col items-start p-3 rounded-lg border border-indigo-200 bg-indigo-50/50 hover:border-indigo-400 text-left transition-colors"
                  >
                    <Store className="w-4 h-4 text-indigo-700 mb-1.5" />
                    <span className="text-xs font-semibold text-slate-900">Shop Owner</span>
                    <span className="text-[11px] text-slate-500">Sharma Kirana</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleQuickRole('staff')}
                    className="flex flex-col items-start p-3 rounded-lg border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/40 text-left transition-colors"
                  >
                    <UserCheck className="w-4 h-4 text-emerald-700 mb-1.5" />
                    <span className="text-xs font-semibold text-slate-900">Staff Login</span>
                    <span className="text-[11px] text-slate-500">Ramesh Kumar</span>
                  </button>
                </div>
              </div>

              <div className="relative my-5">
                <div className="absolute inset-0 flex items-center">
                  <div className="w-full border-t border-slate-200" />
                </div>
                <div className="relative flex justify-center text-xs">
                  <span className="bg-white px-3 text-slate-500">or sign in with credentials</span>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Email or Staff Login ID
                  </label>
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="rajesh@sharmakirana.in or ramesh@sharma"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">Password</label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-600/20 focus:border-indigo-600"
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
                  Sign In to Dashboard
                  <ArrowRight className="w-4 h-4" />
                </button>

                <div className="pt-2 text-[11px] text-slate-500 space-y-1 bg-slate-50 border border-slate-200 rounded-lg p-3 font-mono">
                  <div>Super Admin: superadmin@bizedge.in / super123</div>
                  <div>Shop Owner: rajesh@sharmakirana.in / admin123</div>
                  <div>Staff Member: ramesh@sharma / staff123</div>
                </div>
              </form>
            </>
          ) : (
            <form onSubmit={handleTrialSubmit} className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-slate-600 bg-indigo-50/60 border border-indigo-100 rounded-lg px-3.5 py-2.5">
                <Building2 className="w-4 h-4 text-indigo-700 shrink-0" />
                <span>Create your live shop workspace with 30 days full access. No credit card needed.</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Shop Name</label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Verma General Store"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Amit Verma"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Business Email</label>
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@shop.in"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mobile / WhatsApp</label>
                  <input
                    type="tel"
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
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
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-indigo-600"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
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
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-indigo-600"
                  >
                    <option value="basic">Basic — ₹1,499/month (10 Staff)</option>
                    <option value="growth">Growth — ₹1,799/month (20 Staff)</option>
                    <option value="pro">Pro — ₹1,999/month (Unlimited Staff)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Shop City / Address</label>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Main Market, Jaipur"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Set Password</label>
                  <input
                    type="password"
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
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
                Create My Shop Workspace
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
