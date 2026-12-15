import React, { useState } from 'react';
import { Building2, Save, Trash2, Upload } from 'lucide-react';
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
  const { updateShopProfile } = useApp();

  const [name, setName] = useState(shop.name);
  const [category, setCategory] = useState<BusinessCategory>(shop.category);
  const [gstin, setGstin] = useState(shop.gstin);
  const [phone, setPhone] = useState(shop.phone);
  const [address, setAddress] = useState(shop.address);
  const [invoiceFooter, setInvoiceFooter] = useState(shop.invoiceFooter);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(shop.logoDataUrl);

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

  return (
    <div className="max-w-3xl">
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
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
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
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-indigo-600"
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
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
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
                className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Shop Address
              </label>
              <textarea
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Invoice Footer Note
              </label>
              <textarea
                rows={2}
                value={invoiceFooter}
                onChange={(e) => setInvoiceFooter(e.target.value)}
                placeholder="e.g. Thank you for shopping with us. Goods once sold can be exchanged within 3 days."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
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
    </div>
  );
}
