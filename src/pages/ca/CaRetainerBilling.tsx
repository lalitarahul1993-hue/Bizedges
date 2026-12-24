import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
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
import type { CaRetainerInvoice } from '../../types/modes';
import { formatDateIN, formatINR, offsetISODate, todayISODate } from '../../utils/formatters';
import { DARK_CARD_CLS, DARK_INPUT_CLS, buildInvoiceWhatsAppUrl } from './caUtils';

export function CaRetainerBilling() {
  const { caData, updateCaData } = useWorkspaceMode();
  const { pushToast, triggerPrintCaInvoice } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Paid' | 'Unpaid'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    clientId: caData.clients[0]?.id || '',
    serviceDescription: 'Monthly GST, TDS & Accounting Retainer',
    sacCode: '998222',
    taxableAmount: caData.clients[0]?.retainerFee || 5000,
    gstRate: 18 as 0 | 18,
    taxMode: 'cgst_sgst' as 'cgst_sgst' | 'igst',
    dueDate: offsetISODate(10),
    upiId: caData.firmProfile.upiId,
  });

  const filtered = caData.invoices.filter((inv) => {
    const matchesStatus = statusFilter === 'all' || inv.paymentStatus === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesQ =
      !q ||
      inv.invoiceNumber.toLowerCase().includes(q) ||
      inv.clientName.toLowerCase().includes(q) ||
      inv.serviceDescription.toLowerCase().includes(q);
    return matchesStatus && matchesQ;
  });

  const totalPaid = caData.invoices
    .filter((i) => i.paymentStatus === 'Paid')
    .reduce((s, i) => s + i.totalAmount, 0);
  const totalUnpaid = caData.invoices
    .filter((i) => i.paymentStatus === 'Unpaid')
    .reduce((s, i) => s + i.totalAmount, 0);

  const handleClientChange = (clientId: string) => {
    const client = caData.clients.find((c) => c.id === clientId);
    setForm((prev) => ({
      ...prev,
      clientId,
      taxableAmount: client?.retainerFee || prev.taxableAmount,
    }));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const client = caData.clients.find((c) => c.id === form.clientId);
    if (!client) {
      pushToast('Please select a client first.', 'error');
      return;
    }

    const taxable = Math.max(0, Number(form.taxableAmount) || 0);
    const totalTax = form.gstRate === 18 ? Math.round(taxable * 0.18 * 100) / 100 : 0;
    const cgst = form.taxMode === 'cgst_sgst' ? Math.round((totalTax / 2) * 100) / 100 : 0;
    const sgst = form.taxMode === 'cgst_sgst' ? Math.round((totalTax - cgst) * 100) / 100 : 0;
    const igst = form.taxMode === 'igst' ? totalTax : 0;
    const totalAmount = Math.round((taxable + totalTax) * 100) / 100;

    const seq = 101 + caData.invoices.length;
    const upi = form.upiId.trim() || caData.firmProfile.upiId;
    const newInv: CaRetainerInvoice = {
      id: `ca-inv-${Date.now()}`,
      invoiceNumber: `CA-${todayISODate().slice(0, 4)}-${seq}`,
      clientId: client.id,
      clientName: client.firmName,
      clientPhone: client.phone,
      clientGstin: client.gstin,
      clientPan: client.pan,
      serviceDescription: form.serviceDescription.trim() || 'Professional Retainer Fees',
      sacCode: form.sacCode.trim() || '998222',
      date: todayISODate(),
      dueDate: form.dueDate,
      taxableAmount: taxable,
      taxMode: form.taxMode,
      gstRate: form.gstRate,
      cgst,
      sgst,
      igst,
      totalAmount,
      paymentStatus: 'Unpaid',
      upiId: upi,
      paymentLink: `upi://pay?pa=${encodeURIComponent(upi)}&pn=${encodeURIComponent(caData.firmProfile.firmName)}&am=${totalAmount}`,
    };
    updateCaData((prev) => ({ ...prev, invoices: [newInv, ...prev.invoices] }));
    pushToast(`Generated retainer invoice ${newInv.invoiceNumber}`, 'success');
    setModalOpen(false);
  };

  const togglePaid = (invId: string) => {
    updateCaData((prev) => ({
      ...prev,
      invoices: prev.invoices.map((i) =>
        i.id === invId
          ? {
              ...i,
              paymentStatus: i.paymentStatus === 'Paid' ? 'Unpaid' : 'Paid',
              paidDate: i.paymentStatus === 'Paid' ? undefined : todayISODate(),
            }
          : i
      ),
    }));
  };

  const previewTaxable = Math.max(0, Number(form.taxableAmount) || 0);
  const previewTotal =
    form.gstRate === 18 ? Math.round(previewTaxable * 1.18 * 100) / 100 : previewTaxable;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <ReceiptIndianRupee className="w-6 h-6 text-amber-400" />
            Retainer Billing &amp; Invoices
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Issue printable GST invoices (SAC 998222) with CGST/SGST or IGST and UPI payment details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setForm((prev) => ({
              ...prev,
              clientId: caData.clients[0]?.id || '',
              taxableAmount: caData.clients[0]?.retainerFee || 5000,
              upiId: caData.firmProfile.upiId,
            }));
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          New GST Invoice
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${DARK_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Collected Fees</div>
          <div className="font-display text-2xl font-bold text-emerald-300 mt-1 tabular-nums">
            {formatINR(totalPaid)}
          </div>
        </div>
        <div className={`${DARK_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Pending Receivables</div>
          <div className="font-display text-2xl font-bold text-amber-300 mt-1 tabular-nums">
            {formatINR(totalUnpaid)}
          </div>
        </div>
        <div className={`${DARK_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Total Invoices</div>
          <div className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
            {caData.invoices.length}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className={`${DARK_CARD_CLS} p-4 flex flex-col sm:flex-row gap-3`}>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice no, client, or service..."
            className={`${DARK_INPUT_CLS} pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | 'Paid' | 'Unpaid')}
          className={`${DARK_INPUT_CLS} sm:w-44`}
        >
          <option value="all">All Statuses</option>
          <option value="Unpaid">Unpaid</option>
          <option value="Paid">Paid</option>
        </select>
      </div>

      {/* Invoices Table */}
      <div className={`${DARK_CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[840px]">
            <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
              <tr>
                <th className="px-4 py-3.5">Invoice &amp; Date</th>
                <th className="px-4 py-3.5">Client</th>
                <th className="px-4 py-3.5">Service</th>
                <th className="px-4 py-3.5 text-right">Total (incl. GST)</th>
                <th className="px-4 py-3.5">Payment</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                    No retainer invoices found.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-white/[0.02]">
                    <td className="px-4 py-3.5">
                      <div className="font-mono font-bold text-amber-300">{inv.invoiceNumber}</div>
                      <div className="text-slate-400 mt-0.5">{formatDateIN(inv.date)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white text-sm">{inv.clientName}</div>
                      <div className="font-mono text-slate-400 mt-0.5">
                        {inv.clientGstin || inv.clientPan}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="text-slate-200 max-w-xs truncate">
                        {inv.serviceDescription}
                      </div>
                      <div className="text-slate-400 font-mono mt-0.5">
                        SAC {inv.sacCode} · GST {inv.gstRate}%
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-white tabular-nums">
                      {formatINR(inv.totalAmount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => togglePaid(inv.id)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                          inv.paymentStatus === 'Paid'
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                            : 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                        }`}
                      >
                        {inv.paymentStatus === 'Paid' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {inv.paymentStatus}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => triggerPrintCaInvoice(inv, caData.firmProfile)}
                          title="Print / Save PDF"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-500/15 text-sky-300 border border-sky-400/30 hover:bg-sky-500/25 font-semibold"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print
                        </button>
                        <a
                          href={buildInvoiceWhatsAppUrl(inv, caData.firmProfile.firmName)}
                          target="_blank"
                          rel="noreferrer"
                          title="Share on WhatsApp"
                          className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => {
                            updateCaData((prev) => ({
                              ...prev,
                              invoices: prev.invoices.filter((x) => x.id !== inv.id),
                            }));
                            pushToast('Invoice deleted', 'info');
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

      {/* Create Invoice Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">
                Generate Retainer GST Invoice
              </h3>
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
                <label className="block text-xs font-medium text-slate-300 mb-1">Client *</label>
                <select
                  required
                  value={form.clientId}
                  onChange={(e) => handleClientChange(e.target.value)}
                  className={DARK_INPUT_CLS}
                >
                  {caData.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firmName} ({formatINR(c.retainerFee)}/mo)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Service Description *
                </label>
                <input
                  required
                  value={form.serviceDescription}
                  onChange={(e) => setForm({ ...form, serviceDescription: e.target.value })}
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Taxable Fee (₹) *
                  </label>
                  <input
                    required
                    type="number"
                    min={0}
                    value={form.taxableAmount}
                    onChange={(e) =>
                      setForm({ ...form, taxableAmount: Number(e.target.value) || 0 })
                    }
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">SAC Code</label>
                  <input
                    value={form.sacCode}
                    onChange={(e) => setForm({ ...form, sacCode: e.target.value })}
                    className={`${DARK_INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">GST Rate</label>
                  <select
                    value={form.gstRate}
                    onChange={(e) =>
                      setForm({ ...form, gstRate: Number(e.target.value) as 0 | 18 })
                    }
                    className={DARK_INPUT_CLS}
                  >
                    <option value={18}>18% GST</option>
                    <option value={0}>0% (Non-GST)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Tax Split</label>
                  <select
                    value={form.taxMode}
                    onChange={(e) =>
                      setForm({ ...form, taxMode: e.target.value as 'cgst_sgst' | 'igst' })
                    }
                    className={DARK_INPUT_CLS}
                  >
                    <option value="cgst_sgst">CGST + SGST (9% + 9%)</option>
                    <option value="igst">IGST (18%)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">UPI ID</label>
                  <input
                    value={form.upiId}
                    onChange={(e) => setForm({ ...form, upiId: e.target.value })}
                    className={`${DARK_INPUT_CLS} font-mono`}
                  />
                </div>
              </div>

              <div className="bg-[#050C1B] border border-amber-400/25 rounded-lg p-3 flex justify-between items-center text-sm">
                <span className="text-slate-300">Invoice Total Payable</span>
                <span className="font-mono font-bold text-amber-300 text-lg tabular-nums">
                  {formatINR(previewTotal, true)}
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
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  Generate Invoice
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
