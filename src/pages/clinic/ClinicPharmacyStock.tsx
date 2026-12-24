import { useState } from 'react';
import { Pill, Plus, Search, Trash2, X } from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { ClinicMedicine } from '../../types/modes';
import { formatDateIN, formatINR, offsetISODate } from '../../utils/formatters';
import { CLINIC_CARD_CLS, CLINIC_INPUT_CLS, clinicDaysUntil } from './clinicUtils';

const CATEGORIES: ClinicMedicine['category'][] = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Ointment',
  'Drops',
];

export function ClinicPharmacyStock() {
  const { clinicData, updateClinicData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [alertOnly, setAlertOnly] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    composition: '',
    category: 'Tablet' as ClinicMedicine['category'],
    batchNo: '',
    expiryDate: offsetISODate(180),
    quantity: 30,
    mrp: 50,
    purchasePrice: 30,
  });

  const filtered = clinicData.medicines.filter((m) => {
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.batchNo.toLowerCase().includes(q) ||
      (m.composition || '').toLowerCase().includes(q);
    const isAlert = m.quantity < 10 || clinicDaysUntil(m.expiryDate) <= 60;
    return matchesQ && (!alertOnly || isAlert);
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.batchNo.trim()) {
      pushToast('Medicine name and batch number are required.', 'error');
      return;
    }
    const med: ClinicMedicine = {
      id: `med-${Date.now()}`,
      name: form.name.trim(),
      composition: form.composition.trim(),
      category: form.category,
      batchNo: form.batchNo.trim().toUpperCase(),
      expiryDate: form.expiryDate,
      quantity: Math.max(0, Number(form.quantity) || 0),
      mrp: Math.max(0, Number(form.mrp) || 0),
      purchasePrice: Math.max(0, Number(form.purchasePrice) || 0),
    };
    updateClinicData((prev) => ({ ...prev, medicines: [med, ...prev.medicines] }));
    pushToast(`Added "${med.name}" to Pharmacy Stock`, 'success');
    setModalOpen(false);
    setForm({
      name: '',
      composition: '',
      category: 'Tablet',
      batchNo: '',
      expiryDate: offsetISODate(180),
      quantity: 30,
      mrp: 50,
      purchasePrice: 30,
    });
  };

  const adjustQty = (id: string, delta: number) => {
    updateClinicData((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m) =>
        m.id === id ? { ...m, quantity: Math.max(0, m.quantity + delta) } : m
      ),
    }));
  };

  const lowCount = clinicData.medicines.filter((m) => m.quantity < 10).length;
  const expCount = clinicData.medicines.filter((m) => clinicDaysUntil(m.expiryDate) <= 60).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Pill className="w-6 h-6 text-emerald-400" />
            In-House Pharmacy &amp; Expiry Stock
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Auto-alerts medicines expiring within 60 days or running below 10 units.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Medicine
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Total SKUs</div>
          <div className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
            {clinicData.medicines.length}
          </div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Low Stock (&lt; 10 units)</div>
          <div className="font-display text-2xl font-bold text-amber-300 mt-1 tabular-nums">
            {lowCount}
          </div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Expiring Within 60 Days</div>
          <div className="font-display text-2xl font-bold text-rose-300 mt-1 tabular-nums">
            {expCount}
          </div>
        </div>
      </div>

      <div className={`${CLINIC_CARD_CLS} p-4 flex flex-col sm:flex-row gap-3 items-center`}>
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search medicine name, salt composition, or batch number..."
            className={`${CLINIC_INPUT_CLS} pl-9`}
          />
        </div>
        <label className="inline-flex items-center gap-2 text-xs text-slate-200 cursor-pointer shrink-0 select-none">
          <input
            type="checkbox"
            checked={alertOnly}
            onChange={(e) => setAlertOnly(e.target.checked)}
            className="rounded accent-rose-500"
          />
          Alerts only (Low / Expiring)
        </label>
      </div>

      <div className={`${CLINIC_CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
              <tr>
                <th className="px-4 py-3.5">Medicine</th>
                <th className="px-4 py-3.5">Batch &amp; Expiry</th>
                <th className="px-4 py-3.5 text-center">Quantity</th>
                <th className="px-4 py-3.5 text-right">Purchase / MRP</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                    No medicines found.
                  </td>
                </tr>
              ) : (
                filtered.map((m) => {
                  const days = clinicDaysUntil(m.expiryDate);
                  const isExp = days <= 60;
                  const isLow = m.quantity < 10;
                  return (
                    <tr
                      key={m.id}
                      className={
                        isExp || isLow ? 'bg-rose-500/[0.04]' : 'hover:bg-white/[0.02]'
                      }
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white text-sm">{m.name}</div>
                        <div className="text-slate-400 mt-0.5">
                          {m.category}
                          {m.composition ? ` · ${m.composition}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 font-mono">
                        <div className="text-slate-200">{m.batchNo}</div>
                        <div className={isExp ? 'text-rose-300 font-semibold' : 'text-slate-400'}>
                          Exp: {formatDateIN(m.expiryDate)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-center">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustQty(m.id, -1)}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold"
                          >
                            -
                          </button>
                          <span
                            className={`font-mono font-bold w-9 text-center tabular-nums ${
                              isLow ? 'text-amber-300' : 'text-white'
                            }`}
                          >
                            {m.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => adjustQty(m.id, 1)}
                            className="w-6 h-6 rounded bg-slate-800 hover:bg-slate-700 text-white font-bold"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        <div className="text-slate-400">Buy: {formatINR(m.purchasePrice, true)}</div>
                        <div className="text-emerald-300 font-semibold">
                          MRP: {formatINR(m.mrp, true)}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-1 items-start">
                          {isExp && (
                            <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/40 text-[10px] font-bold">
                              {days < 0 ? 'EXPIRED' : `EXPIRING (${days}d)`}
                            </span>
                          )}
                          {isLow && (
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold">
                              LOW STOCK
                            </span>
                          )}
                          {!isExp && !isLow && (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 text-[10px] font-semibold">
                              Healthy
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateClinicData((prev) => ({
                              ...prev,
                              medicines: prev.medicines.filter((x) => x.id !== m.id),
                            }));
                            pushToast(`Removed ${m.name}`, 'info');
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-400/25 hover:bg-rose-500/25"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">Add Pharmacy Medicine</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Medicine Name *
                  </label>
                  <input
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Dolo 650mg Strip"
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value as ClinicMedicine['category'] })
                    }
                    className={CLINIC_INPUT_CLS}
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Batch No. *
                  </label>
                  <input
                    required
                    value={form.batchNo}
                    onChange={(e) => setForm({ ...form, batchNo: e.target.value })}
                    placeholder="DL26A12"
                    className={`${CLINIC_INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Expiry Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={form.expiryDate}
                    onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Quantity</label>
                  <input
                    type="number"
                    min={0}
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) || 0 })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Purchase Price (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.purchasePrice}
                    onChange={(e) =>
                      setForm({ ...form, purchasePrice: Number(e.target.value) || 0 })
                    }
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">MRP (₹)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    value={form.mrp}
                    onChange={(e) => setForm({ ...form, mrp: Number(e.target.value) || 0 })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                >
                  Save Medicine
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
