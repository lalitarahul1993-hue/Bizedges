import React, { useMemo, useState } from 'react';
import { AlertTriangle, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import type { GstRate, Product, ProductUnit } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatINR } from '../../utils/formatters';

interface AdminInventoryProps {
  shopId: string;
  products: Product[];
}

const UNITS: ProductUnit[] = ['pcs', 'kg', 'litre', 'pack', 'box', 'metre', 'ton', 'set', 'roll'];
const GST_RATES: GstRate[] = [0, 5, 12, 18, 28];

interface FormState {
  name: string;
  category: string;
  sku: string;
  purchasePrice: string;
  sellingPrice: string;
  stock: string;
  unit: ProductUnit;
  lowStockThreshold: string;
  hsnCode: string;
  gstRate: GstRate;
}

const EMPTY_FORM: FormState = {
  name: '',
  category: 'General',
  sku: '',
  purchasePrice: '',
  sellingPrice: '',
  stock: '',
  unit: 'pcs',
  lowStockThreshold: '10',
  hsnCode: '',
  gstRate: 5,
};

export function AdminInventory({ shopId, products }: AdminInventoryProps) {
  const { addProduct, updateProduct, deleteProduct } = useApp();

  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'low'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);

  const valuation = useMemo(() => {
    const costValue = products.reduce((s, p) => s + p.purchasePrice * p.stock, 0);
    const retailValue = products.reduce((s, p) => s + p.sellingPrice * p.stock, 0);
    const lowCount = products.filter((p) => p.stock <= p.lowStockThreshold).length;
    return {
      costValue,
      retailValue,
      projectedProfit: retailValue - costValue,
      lowCount,
    };
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterMode === 'low' && p.stock > p.lowStockThreshold) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.hsnCode.toLowerCase().includes(q)
      );
    });
  }, [products, search, filterMode]);

  const openAdd = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      sku: `SKU-${Math.floor(1000 + Math.random() * 9000)}`,
    });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      sku: p.sku,
      purchasePrice: String(p.purchasePrice),
      sellingPrice: String(p.sellingPrice),
      stock: String(p.stock),
      unit: p.unit,
      lowStockThreshold: String(p.lowStockThreshold),
      hsnCode: p.hsnCode,
      gstRate: p.gstRate,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name: form.name.trim(),
      category: form.category.trim() || 'General',
      sku: form.sku.trim() || `SKU-${Date.now().toString().slice(-4)}`,
      purchasePrice: Math.max(0, Number(form.purchasePrice) || 0),
      sellingPrice: Math.max(0, Number(form.sellingPrice) || 0),
      stock: Math.max(0, Number(form.stock) || 0),
      unit: form.unit,
      lowStockThreshold: Math.max(0, Number(form.lowStockThreshold) || 0),
      hsnCode: form.hsnCode.trim() || '0000',
      gstRate: form.gstRate,
    };

    if (!payload.name) return;

    if (editingId) {
      updateProduct(editingId, payload);
    } else {
      addProduct({ shopId, ...payload });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Owner-Only Stock Valuation Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Total Stock Value (Purchase Cost)</div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1.5">
            {formatINR(valuation.costValue)}
          </div>
          <div className="text-xs text-slate-400 mt-1">Strictly hidden from staff accounts</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Estimated Retail Stock Value</div>
          <div className="font-display font-bold text-2xl text-indigo-700 tabular-nums mt-1.5">
            {formatINR(valuation.retailValue)}
          </div>
          <div className="text-xs text-emerald-700 mt-1 tabular-nums">
            Projected margin: +{formatINR(valuation.projectedProfit)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Items Needing Restock</div>
          <div className="font-display font-bold text-2xl text-amber-600 tabular-nums mt-1.5">
            {valuation.lowCount} / {products.length}
          </div>
          <div className="text-xs text-slate-500 mt-1">At or below low-stock threshold</div>
        </div>
      </div>

      {/* Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Inventory &amp; Product Stock
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Purchase cost, selling price, HSN/GST slabs, and live remaining quantities
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item, SKU, HSN..."
                className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg w-52 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  filterMode === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                }`}
              >
                All ({products.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('low')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                  filterMode === 'low' ? 'bg-white text-amber-700 shadow-xs' : 'text-slate-600'
                }`}
              >
                Low Stock ({valuation.lowCount})
              </button>
            </div>

            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Item
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Item Name &amp; Category</th>
                <th className="py-3 px-3 font-medium">SKU / HSN</th>
                <th className="py-3 px-3 font-medium text-right">Purchase (₹)</th>
                <th className="py-3 px-3 font-medium text-right">Selling (₹)</th>
                <th className="py-3 px-3 font-medium text-right">Margin</th>
                <th className="py-3 px-3 font-medium text-right">GST %</th>
                <th className="py-3 px-3 font-medium text-right">Stock</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    No inventory items match your filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const isLow = item.stock <= item.lowStockThreshold;
                  const margin = item.sellingPrice - item.purchasePrice;
                  const marginPct =
                    item.purchasePrice > 0 ? Math.round((margin / item.purchasePrice) * 100) : 0;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-500">{item.category}</div>
                      </td>
                      <td className="py-3 px-3 text-xs font-mono text-slate-600 whitespace-nowrap">
                        <div>{item.sku}</div>
                        <div className="text-[11px] text-slate-400">HSN {item.hsnCode}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatINR(item.purchasePrice, true)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatINR(item.sellingPrice, true)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-emerald-700 tabular-nums whitespace-nowrap">
                        +{formatINR(margin)} ({marginPct}%)
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {item.gstRate}%
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                        <div
                          className={`inline-flex items-center gap-1 font-semibold text-xs ${
                            isLow ? 'text-amber-700' : 'text-slate-900'
                          }`}
                        >
                          {isLow && <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />}
                          {item.stock} {item.unit}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          Min {item.lowStockThreshold} {item.unit}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(item)}
                            aria-label={`Edit ${item.name}`}
                            className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProduct(item.id)}
                            aria-label={`Delete ${item.name}`}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit inventory item' : 'Add inventory item'}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingId ? 'Edit Product Item' : 'Add New Product Item'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Item Name</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Aashirvaad Chakki Atta (5 kg)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    placeholder="e.g. Staples & Flour"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">SKU / Barcode</label>
                  <input
                    type="text"
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Purchase Price (₹) — Owner Only
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.purchasePrice}
                    onChange={(e) => setForm({ ...form, purchasePrice: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Selling Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={form.sellingPrice}
                    onChange={(e) => setForm({ ...form, sellingPrice: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Current Stock</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    value={form.stock}
                    onChange={(e) => setForm({ ...form, stock: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value as ProductUnit })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Low Alert At</label>
                  <input
                    type="number"
                    min="0"
                    value={form.lowStockThreshold}
                    onChange={(e) => setForm({ ...form, lowStockThreshold: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">HSN Code</label>
                  <input
                    type="text"
                    value={form.hsnCode}
                    onChange={(e) => setForm({ ...form, hsnCode: e.target.value })}
                    placeholder="e.g. 1101"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">GST Rate (%)</label>
                  <select
                    value={form.gstRate}
                    onChange={(e) => setForm({ ...form, gstRate: Number(e.target.value) as GstRate })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {GST_RATES.map((rate) => (
                      <option key={rate} value={rate}>
                        {rate}% GST
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  {editingId ? 'Save Changes' : 'Add to Inventory'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
