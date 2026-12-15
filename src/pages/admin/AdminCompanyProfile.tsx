import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import type { BusinessCategory, Shop } from '../../types';
import { useApp } from '../../context/AppContext';

const CATEGORIES: BusinessCategory[] = [
  'Kirana & General Store',
  'Clothing & Garments',
  'Stationery & Books',
  'Electronics & Hardware',
  'Company, SME & Factory',
];

interface AdminCompanyProfileProps {
  shop: Shop;
}

export function AdminCompanyProfile({ shop }: AdminCompanyProfileProps) {
  const { updateShopProfile, updateOwnerPassword } = useApp();

  const [name, setName] = useState(shop.name);
  const [category, setCategory] = useState<BusinessCategory>(shop.category);
  const [gstin, setGstin] = useState(shop.gstin);
  const [phone, setPhone] = useState(shop.phone);
  const [address, setAddress] = useState(shop.address);
  const [invoiceFooter, setInvoiceFooter] = useState(shop.invoiceFooter);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(shop.logoDataUrl);

  // Account Security & Password Recovery state
  const [verifyPhone, setVerifyPhone] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [pwdError, setPwdError] = useState('');
  const [pwdSuccess, setPwdSuccess] = useState('');

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    updateShopProfile(shop.id, {
      name: name.trim(),
      category,
      gstin: gstin.trim().toUpperCase(),
      phone: phone.trim(),
      address: address.trim(),
      invoiceFooter: invoiceFooter.trim(),
      logoDataUrl,
    });
  };

  const handlePasswordRecoverySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPwdError('');
    setPwdSuccess('');

    const inputDigits = verifyPhone.replace(/\D/g, '').slice(-10);
    const shopDigits = shop.phone.replace(/\D/g, '').slice(-10);

    if (inputDigits.length < 10 || inputDigits !== shopDigits) {
      setPwdError(
        'Mobile number does not match your registered business phone number. Please verify and try again.'
      );
      return;
    }
    if (newPassword.trim().length < 4) {
      setPwdError('New password must be at least 4 characters long.');
      return;
    }
    if (newPassword.trim() !== confirmPassword.trim()) {
      setPwdError('New password and confirm password do not match.');
      return;
    }

    updateOwnerPassword(shop.id, newPassword.trim());
    setVerifyPhone('');
    setNewPassword('');
    setConfirmPassword('');
    setPwdSuccess('Your login password has been recovered & updated successfully.');
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200">
          <h2 className="font-display font-bold text-lg text-slate-900">
            Company Profile &amp; Invoice Settings
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            These business details appear on your printed A4 invoices, 80mm thermal receipts,
            WhatsApp bill summaries, and staff salary slips.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Shop Logo Upload */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-200">
            <div className="w-20 h-20 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden shrink-0">
              {logoDataUrl ? (
                <img
                  src={logoDataUrl}
                  alt={name}
                  className="w-full h-full object-contain p-1.5"
                />
              ) : (
                <Building2 className="w-8 h-8 text-slate-400" />
              )}
            </div>
            <div className="space-y-2">
              <div className="text-sm font-semibold text-slate-900">Shop / Company Logo</div>
              <p className="text-xs text-slate-500">
                Upload a square PNG or JPG logo to brand your customer invoices.
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Logo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
                {logoDataUrl && (
                  <button
                    type="button"
                    onClick={() => setLogoDataUrl(undefined)}
                    className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Shop / Company / Factory Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Business Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                className="w-full px-3.5 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="e.g. 23AABCS1429B1Z5"
                className="w-full px-3.5 py-2.5 text-sm font-mono text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Business Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full px-3.5 py-2.5 text-sm font-mono text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Business / Factory Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Invoice Footer &amp; Terms Note
              </label>
              <textarea
                rows={2}
                value={invoiceFooter}
                onChange={(e) => setInvoiceFooter(e.target.value)}
                placeholder="e.g. Thank you for your business. Subject to local jurisdiction."
                className="w-full px-3.5 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
            >
              <Save className="w-4 h-4" />
              Save Company Profile
            </button>
          </div>
        </form>
      </div>

      {/* Account Security & In-App Password Recovery / Reset */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-200 flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-indigo-700" />
              Account Security &amp; Password Recovery
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Forgot your current password? Verify your registered mobile number to reset your
              Royal BizEdge owner login password anytime.
            </p>
          </div>
          <div className="text-right shrink-0 hidden sm:block">
            <div className="text-[11px] text-slate-500">Login Email</div>
            <div className="font-mono text-xs font-semibold text-slate-900">{shop.ownerEmail}</div>
          </div>
        </div>

        <form onSubmit={handlePasswordRecoverySubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Verify Registered Mobile *
              </label>
              <input
                type="tel"
                value={verifyPhone}
                onChange={(e) => setVerifyPhone(e.target.value)}
                placeholder="10-digit registered phone"
                className="w-full px-3.5 py-2.5 text-sm font-mono text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                New Password *
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 4 characters"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword((prev) => !prev)}
                  aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Confirm New Password *
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full pl-3.5 pr-10 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {pwdError && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {pwdError}
            </p>
          )}
          {pwdSuccess && (
            <div className="flex items-center gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{pwdSuccess}</span>
            </div>
          )}

          <div className="flex justify-end pt-1">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
            >
              <KeyRound className="w-4 h-4" />
              Recover &amp; Update Password
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
