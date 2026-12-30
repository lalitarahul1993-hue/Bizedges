import React, { useMemo, useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import type {
  CrmCustomer,
  CrmLead,
  CrmQuotation,
  CrmQuotationItem,
  CrmQuotationKind,
  TaxMode,
} from '../../../types';
import { formatINR, offsetISODate, todayISODate } from '../../../utils/formatters';

interface CrmQuotationModalProps {
  shopId: string;
  leads: CrmLead[];
  customers: CrmCustomer[];
  initialLead?: CrmLead | null;
  initialQuotation?: CrmQuotation | null;
  defaultKind?: CrmQuotationKind;
  onSave: (payload: Omit<CrmQuotation, 'id' | 'quoteNumber' | 'createdAt'>, editingId?: string) => void;
  onClose: () => void;
}

const DEFAULT_TERMS =
  '1. Prices are valid for 15 days from quotation date.\n2. 50% advance with confirmed order, balance before dispatch.\n3. Goods once sold will not be taken back without prior approval.';

function createEmptyItem(): CrmQuotationItem {
  return {
    id: `qi-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: '',
    hsnCode: '',
    qty: 1,
    unit: 'pcs',
    rate: 0,
    gstRate: 18,
    amount: 0,
  };
}

export function CrmQuotationModal({
  shopId,
  leads,
  customers,
  initialLead,
  initialQuotation,
  defaultKind = 'quotation',
  onSave,
  onClose,
}: CrmQuotationModalProps) {
  const [kind, setKind] = useState<CrmQuotationKind>(initialQuotation?.kind || defaultKind);
  const [selectedRef, setSelectedRef] = useState<string>(
    initialQuotation?.leadId
      ? `lead:${initialQuotation.leadId}`
      : initialQuotation?.customerId
      ? `cust:${initialQuotation.customerId}`
      : initialLead
      ? `lead:${initialLead.id}`
      : ''
  );
  const [clientName, setClientName] = useState(
    initialQuotation?.clientName || initialLead?.contactName || ''
  );
  const [companyName, setCompanyName] = useState(
    initialQuotation?.companyName || initialLead?.companyName || ''
  );
  const [clientPhone, setClientPhone] = useState(
    initialQuotation?.clientPhone || initialLead?.phone || ''
  );
  const [clientEmail, setClientEmail] = useState(
    initialQuotation?.clientEmail || initialLead?.email || ''
  );
  const [clientGstin, setClientGstin] = useState(
    initialQuotation?.clientGstin || initialLead?.gstin || ''
  );
  const [clientAddress, setClientAddress] = useState(
    initialQuotation?.clientAddress || initialLead?.city || ''
  );
  const [issueDate, setIssueDate] = useState(initialQuotation?.issueDate || todayISODate());
  const [validUntil, setValidUntil] = useState(initialQuotation?.validUntil || offsetISODate(15));
  const [applyGst, setApplyGst] = useState(initialQuotation ? initialQuotation.applyGst : true);
  const [taxMode, setTaxMode] = useState<TaxMode>(initialQuotation?.taxMode || 'cgst_sgst');
  const [terms, setTerms] = useState(initialQuotation?.terms || DEFAULT_TERMS);
  const [notes, setNotes] = useState(initialQuotation?.notes || '');
  const [items, setItems] = useState<CrmQuotationItem[]>(
    initialQuotation && initialQuotation.items.length > 0
      ? initialQuotation.items
      : [
          initialLead && initialLead.dealValue > 0
            ? {
                ...createEmptyItem(),
                name: `Supply / Service for ${initialLead.companyName || initialLead.contactName}`,
                qty: 1,
                rate: initialLead.dealValue,
                amount: initialLead.dealValue,
              }
            : createEmptyItem(),
        ]
  );

  const handleLinkChange = (val: string) => {
    setSelectedRef(val);
    if (val.startsWith('lead:')) {
      const id = val.slice(5);
      const l = leads.find((x) => x.id === id);
      if (l) {
        setClientName(l.contactName || l.companyName);
        setCompanyName(l.companyName || l.contactName);
        setClientPhone(l.phone);
        setClientEmail(l.email || '');
        setClientGstin(l.gstin || '');
        setClientAddress(l.city || '');
      }
    } else if (val.startsWith('cust:')) {
      const id = val.slice(5);
      const c = customers.find((x) => x.id === id);
      if (c) {
        setClientName(c.name);
        setCompanyName(c.companyName);
        setClientPhone(c.phone);
        setClientEmail(c.email || '');
        setClientGstin(c.gstin || '');
        setClientAddress(c.address || c.city || '');
      }
    }
  };

  const updateItem = (idx: number, patch: Partial<CrmQuotationItem>) => {
    setItems((prev) =>
      prev.map((row, i) => {
        if (i !== idx) return row;
        const merged = { ...row, ...patch };
        const qty = Math.max(0, Number(merged.qty) || 0);
        const rate = Math.max(0, Number(merged.rate) || 0);
        return { ...merged, qty, rate, amount: Math.round(qty * rate * 100) / 100 };
      })
    );
  };

  const totals = useMemo(() => {
    const subtotal = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);
    let taxSum = 0;
    if (applyGst) {
      taxSum = items.reduce((s, it) => {
        const amt = Number(it.amount) || 0;
        const gst = Math.max(0, Number(it.gstRate) || 0);
        return s + (amt * gst) / 100;
      }, 0);
    }
    const cgstTotal = applyGst && taxMode === 'cgst_sgst' ? Math.round((taxSum / 2) * 100) / 100 : 0;
    const sgstTotal = applyGst && taxMode === 'cgst_sgst' ? Math.round((taxSum / 2) * 100) / 100 : 0;
    const igstTotal = applyGst && taxMode === 'igst' ? Math.round(taxSum * 100) / 100 : 0;
    const grandTotal = Math.round((subtotal + cgstTotal + sgstTotal + igstTotal) * 100) / 100;
    return { subtotal: Math.round(subtotal * 100) / 100, cgstTotal, sgstTotal, igstTotal, grandTotal };
  }, [items, applyGst, taxMode]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.name.trim() && it.qty > 0);
    if (!clientName.trim() && !companyName.trim()) return;
    if (validItems.length === 0) return;

    const leadId = selectedRef.startsWith('lead:') ? selectedRef.slice(5) : undefined;
    const customerId = selectedRef.startsWith('cust:') ? selectedRef.slice(5) : undefined;

    onSave(
      {
        shopId,
        kind,
        status: initialQuotation?.status || 'draft',
        leadId,
        customerId,
        clientName: clientName.trim() || companyName.trim(),
        companyName: companyName.trim() || clientName.trim(),
        clientPhone: clientPhone.trim(),
        clientEmail: clientEmail.trim() || undefined,
        clientGstin: clientGstin.trim() || undefined,
        clientAddress: clientAddress.trim() || undefined,
        issueDate,
        validUntil,
        items: validItems,
        applyGst,
        taxMode,
        subtotal: totals.subtotal,
        cgstTotal: totals.cgstTotal,
        sgstTotal: totals.sgstTotal,
        igstTotal: totals.igstTotal,
        grandTotal: totals.grandTotal,
        terms,
        notes: notes.trim() || undefined,
        convertedFromId: initialQuotation?.convertedFromId,
      },
      initialQuotation?.id
    );
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-2xl border border-slate-200 w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div>
            <h3 className="font-display font-bold text-base text-slate-900">
              {initialQuotation
                ? `Edit ${initialQuotation.quoteNumber}`
                : kind === 'proforma'
                ? 'New Proforma Invoice (P.I.)'
                : 'Create New Quotation'}
            </h3>
            <p className="text-xs text-slate-500">
              Link to any Lead or Customer with optional GST &amp; printable PDF layout.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Type & Link Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Document Type
              </label>
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as CrmQuotationKind)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="quotation">Quotation (Estimate)</option>
                <option value="proforma">Proforma Invoice (P.I.)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Link to Existing Lead or Customer (Optional)
              </label>
              <select
                value={selectedRef}
                onChange={(e) => handleLinkChange(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white"
              >
                <option value="">-- Enter Manually / Select --</option>
                {leads.length > 0 && (
                  <optgroup label="CRM Leads">
                    {leads.map((l) => (
                      <option key={l.id} value={`lead:${l.id}`}>
                        {l.companyName || l.contactName} — {l.phone}
                      </option>
                    ))}
                  </optgroup>
                )}
                {customers.length > 0 && (
                  <optgroup label="Customers Directory">
                    {customers.map((c) => (
                      <option key={c.id} value={`cust:${c.id}`}>
                        {c.companyName || c.name} — {c.phone}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          </div>

          {/* Client Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Client Name *
              </label>
              <input
                type="text"
                required
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Contact Person"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Company / Shop Name
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Business Name"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Mobile Number
              </label>
              <input
                type="tel"
                value={clientPhone}
                onChange={(e) => setClientPhone(e.target.value)}
                placeholder="98XXXXXXXX"
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                value={clientGstin}
                onChange={(e) => setClientGstin(e.target.value.toUpperCase())}
                placeholder="23XXXXX..."
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg font-mono"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Issue Date
              </label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Valid Until
              </label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Client Email (Optional)
              </label>
              <input
                type="email"
                value={clientEmail}
                onChange={(e) => setClientEmail(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Address / City (Optional)
              </label>
              <input
                type="text"
                value={clientAddress}
                onChange={(e) => setClientAddress(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* GST Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
              <input
                type="checkbox"
                checked={applyGst}
                onChange={(e) => setApplyGst(e.target.checked)}
                className="rounded border-slate-300 text-indigo-700"
              />
              Apply GST Calculation
            </label>
            {applyGst && (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-600">Tax Mode:</span>
                <select
                  value={taxMode}
                  onChange={(e) => setTaxMode(e.target.value as TaxMode)}
                  className="px-2.5 py-1 rounded-md border border-slate-300 bg-white text-xs"
                >
                  <option value="cgst_sgst">CGST + SGST (Intra-State)</option>
                  <option value="igst">IGST (Inter-State)</option>
                </select>
              </div>
            )}
          </div>

          {/* Items Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Line Items
              </h4>
              <button
                type="button"
                onClick={() => setItems((prev) => [...prev, createEmptyItem()])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:text-indigo-900"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Item
              </button>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left text-xs border-collapse min-w-[600px]">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <th className="py-2 px-3">Item / Description</th>
                    <th className="py-2 px-2 w-20">Qty</th>
                    <th className="py-2 px-2 w-20">Unit</th>
                    <th className="py-2 px-2 w-28">Rate (₹)</th>
                    {applyGst && <th className="py-2 px-2 w-20">GST %</th>}
                    <th className="py-2 px-3 w-28 text-right">Amount</th>
                    <th className="py-2 px-2 w-10" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {items.map((row, idx) => (
                    <tr key={row.id}>
                      <td className="py-2 px-2">
                        <input
                          type="text"
                          required
                          value={row.name}
                          onChange={(e) => updateItem(idx, { name: e.target.value })}
                          placeholder="Product or service name"
                          className="w-full px-2.5 py-1.5 border border-slate-200 rounded-md"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="number"
                          min="0.01"
                          step="any"
                          value={row.qty}
                          onChange={(e) => updateItem(idx, { qty: Number(e.target.value) })}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-md tabular-nums"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="text"
                          value={row.unit || ''}
                          onChange={(e) => updateItem(idx, { unit: e.target.value })}
                          placeholder="pcs"
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-md"
                        />
                      </td>
                      <td className="py-2 px-1.5">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          value={row.rate}
                          onChange={(e) => updateItem(idx, { rate: Number(e.target.value) })}
                          className="w-full px-2 py-1.5 border border-slate-200 rounded-md tabular-nums"
                        />
                      </td>
                      {applyGst && (
                        <td className="py-2 px-1.5">
                          <select
                            value={row.gstRate}
                            onChange={(e) => updateItem(idx, { gstRate: Number(e.target.value) })}
                            className="w-full px-1.5 py-1.5 border border-slate-200 rounded-md bg-white"
                          >
                            {[0, 5, 12, 18, 28].map((r) => (
                              <option key={r} value={r}>
                                {r}%
                              </option>
                            ))}
                          </select>
                        </td>
                      )}
                      <td className="py-2 px-3 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(row.amount, true)}
                      </td>
                      <td className="py-2 px-1.5 text-center">
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Totals + Terms */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-start">
            <div className="sm:col-span-7 space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Terms &amp; Conditions
                </label>
                <textarea
                  rows={3}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Internal Notes (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="sm:col-span-5 rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(totals.subtotal, true)}</span>
              </div>
              {applyGst && taxMode === 'cgst_sgst' && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(totals.cgstTotal, true)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(totals.sgstTotal, true)}
                    </span>
                  </div>
                </>
              )}
              {applyGst && taxMode === 'igst' && (
                <div className="flex justify-between text-slate-600">
                  <span>IGST</span>
                  <span className="font-mono tabular-nums">
                    {formatINR(totals.igstTotal, true)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-300 flex justify-between text-sm font-bold text-slate-900">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums text-indigo-800">
                  {formatINR(totals.grandTotal, true)}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            {initialQuotation ? 'Save Changes' : kind === 'proforma' ? 'Create Proforma Invoice' : 'Save Quotation'}
          </button>
        </div>
      </form>
    </div>
  );
}
