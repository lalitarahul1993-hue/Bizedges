import { useState } from 'react';
import {
  MessageCircle,
  Plus,
  Printer,
  ReceiptIndianRupee,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { ClinicReceipt } from '../../types/modes';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';
import { CLINIC_CARD_CLS, CLINIC_INPUT_CLS, buildReceiptWhatsAppUrl } from './clinicUtils';

export function ClinicBilling() {
  const { clinicData, updateClinicData } = useWorkspaceMode();
  const { pushToast, triggerPrintClinicReceipt } = useApp();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    patientId: clinicData.patients[0]?.id || '',
    patientName: clinicData.patients[0]?.name || '',
    patientPhone: clinicData.patients[0]?.phone || '',
    consultationFee: clinicData.clinicProfile.consultationFee || 500,
    pharmacyCharges: 0,
    labCharges: 0,
    discount: 0,
    paymentMode: 'UPI' as ClinicReceipt['paymentMode'],
    itemsNote: 'OPD Consultation',
  });

  const filtered = clinicData.receipts.filter((r) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      r.receiptNumber.toLowerCase().includes(q) ||
      r.patientName.toLowerCase().includes(q) ||
      r.patientPhone.includes(q)
    );
  });

  const totalCollected = clinicData.receipts.reduce((s, r) => s + r.totalAmount, 0);
  const upiTotal = clinicData.receipts
    .filter((r) => r.paymentMode === 'UPI')
    .reduce((s, r) => s + r.totalAmount, 0);
  const cashTotal = clinicData.receipts
    .filter((r) => r.paymentMode === 'Cash')
    .reduce((s, r) => s + r.totalAmount, 0);

  const handlePatientSelect = (pid: string) => {
    const p = clinicData.patients.find((x) => x.id === pid);
    setForm((prev) => ({
      ...prev,
      patientId: pid,
      patientName: p ? p.name : prev.patientName,
      patientPhone: p ? p.phone : prev.patientPhone,
    }));
  };

  const previewTotal = Math.max(
    0,
    (Number(form.consultationFee) || 0) +
      (Number(form.pharmacyCharges) || 0) +
      (Number(form.labCharges) || 0) -
      (Number(form.discount) || 0)
  );

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.patientName.trim()) {
      pushToast('Patient name is required.', 'error');
      return;
    }
    const seq = 900 + clinicData.receipts.length + 1;
    const receipt: ClinicReceipt = {
      id: `rcp-${Date.now()}`,
      receiptNumber: `RCP-${seq}`,
      patientId: form.patientId || undefined,
      patientName: form.patientName.trim(),
      patientPhone: form.patientPhone.trim(),
      date: todayISODate(),
      consultationFee: Math.max(0, Number(form.consultationFee) || 0),
      pharmacyCharges: Math.max(0, Number(form.pharmacyCharges) || 0),
      labCharges: Math.max(0, Number(form.labCharges) || 0),
      discount: Math.max(0, Number(form.discount) || 0),
      totalAmount: previewTotal,
      paymentMode: form.paymentMode,
      itemsNote: form.itemsNote.trim(),
    };
    updateClinicData((prev) => ({ ...prev, receipts: [receipt, ...prev.receipts] }));
    pushToast(`Issued receipt ${receipt.receiptNumber} (${formatINR(receipt.totalAmount)})`, 'success');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <ReceiptIndianRupee className="w-6 h-6 text-emerald-400" />
            OPD &amp; Pharmacy Billing
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Issue printable receipts for Consultation Fees, Pharmacy, and Lab charges with Cash/UPI/Card tracking.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const first = clinicData.patients[0];
            setForm({
              patientId: first?.id || '',
              patientName: first?.name || '',
              patientPhone: first?.phone || '',
              consultationFee: clinicData.clinicProfile.consultationFee || 500,
              pharmacyCharges: 0,
              labCharges: 0,
              discount: 0,
              paymentMode: 'UPI',
              itemsNote: 'OPD Consultation',
            });
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Receipt
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Total Collection</div>
          <div className="font-display text-2xl font-bold text-emerald-300 mt-1 tabular-nums">
            {formatINR(totalCollected)}
          </div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">UPI Payments</div>
          <div className="font-display text-2xl font-bold text-sky-300 mt-1 tabular-nums">
            {formatINR(upiTotal)}
          </div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Cash Collection</div>
          <div className="font-display text-2xl font-bold text-amber-300 mt-1 tabular-nums">
            {formatINR(cashTotal)}
          </div>
        </div>
      </div>

      <div className={`${CLINIC_CARD_CLS} p-4`}>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt number, patient name, or mobile..."
            className={`${CLINIC_INPUT_CLS} pl-9`}
          />
        </div>
      </div>

      <div className={`${CLINIC_CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
              <tr>
                <th className="px-4 py-3.5">Receipt &amp; Date</th>
                <th className="px-4 py-3.5">Patient</th>
                <th className="px-4 py-3.5">Breakup</th>
                <th className="px-4 py-3.5">Mode</th>
                <th className="px-4 py-3.5 text-right">Total Paid</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                    No receipts issued yet.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <div className="font-mono font-bold text-emerald-300">{r.receiptNumber}</div>
                      <div className="text-slate-400 mt-0.5">{formatDateIN(r.date)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white text-sm">{r.patientName}</div>
                      <div className="font-mono text-slate-400">+91 {r.patientPhone}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-300">
                      <div>
                        Consult ₹{r.consultationFee} · Rx ₹{r.pharmacyCharges} · Lab ₹{r.labCharges}
                      </div>
                      {r.itemsNote && (
                        <div className="text-slate-400 text-[11px] mt-0.5">{r.itemsNote}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30 font-semibold">
                        {r.paymentMode}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-white tabular-nums">
                      {formatINR(r.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerPrintClinicReceipt(r, clinicData.clinicProfile)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-400/30 hover:bg-sky-500/25 font-semibold"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print
                        </button>
                        <a
                          href={buildReceiptWhatsAppUrl(r, clinicData.clinicProfile.clinicName)}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            updateClinicData((prev) => ({
                              ...prev,
                              receipts: prev.receipts.filter((x) => x.id !== r.id),
                            }));
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-400/25 hover:bg-rose-500/25"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">New OPD / Pharmacy Receipt</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Link Existing Patient
                </label>
                <select
                  value={form.patientId}
                  onChange={(e) => handlePatientSelect(e.target.value)}
                  className={CLINIC_INPUT_CLS}
                >
                  <option value="">Walk-in (Custom Name)</option>
                  {clinicData.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Patient Name *
                  </label>
                  <input
                    required
                    value={form.patientName}
                    onChange={(e) => setForm({ ...form, patientName: e.target.value })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Mobile</label>
                  <input
                    value={form.patientPhone}
                    onChange={(e) => setForm({ ...form, patientPhone: e.target.value })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Consultation Fee (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.consultationFee}
                    onChange={(e) =>
                      setForm({ ...form, consultationFee: Number(e.target.value) || 0 })
                    }
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Pharmacy Charges (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.pharmacyCharges}
                    onChange={(e) =>
                      setForm({ ...form, pharmacyCharges: Number(e.target.value) || 0 })
                    }
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Lab Charges (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.labCharges}
                    onChange={(e) =>
                      setForm({ ...form, labCharges: Number(e.target.value) || 0 })
                    }
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Discount (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.discount}
                    onChange={(e) => setForm({ ...form, discount: Number(e.target.value) || 0 })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Payment Mode
                  </label>
                  <select
                    value={form.paymentMode}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        paymentMode: e.target.value as ClinicReceipt['paymentMode'],
                      })
                    }
                    className={CLINIC_INPUT_CLS}
                  >
                    <option value="UPI">UPI</option>
                    <option value="Cash">Cash</option>
                    <option value="Card">Card</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Notes</label>
                  <input
                    value={form.itemsNote}
                    onChange={(e) => setForm({ ...form, itemsNote: e.target.value })}
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
              </div>
              <div className="bg-[#050C1B] border border-emerald-400/25 rounded-lg p-3 flex justify-between items-center text-sm">
                <span className="text-slate-300">Total Payable</span>
                <span className="font-mono font-bold text-emerald-300 text-lg tabular-nums">
                  {formatINR(previewTotal)}
                </span>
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
                  Issue Receipt
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
