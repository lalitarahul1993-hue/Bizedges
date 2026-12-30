import React, { useMemo, useState } from 'react';
import {
  FileText,
  MessageCircle,
  Phone,
  Plus,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import type { CrmCustomer, CrmOrder, CrmQuotation, Shop } from '../../../types';
import { formatDateIN, formatINR } from '../../../utils/formatters';
import { buildTelHref, buildWhatsAppGreetingUrl, LEAD_SOURCES, normalizePhoneKey } from './crmUtils';

interface CrmCustomersTabProps {
  shop: Shop;
  customers: CrmCustomer[];
  quotations: CrmQuotation[];
  orders: CrmOrder[];
  onAddCustomer: (customer: Omit<CrmCustomer, 'id' | 'createdAt'>) => void;
  onDeleteCustomer: (customerId: string) => void;
  onPrintQuotation: (q: CrmQuotation) => void;
}

export function CrmCustomersTab({
  shop,
  customers,
  quotations,
  orders,
  onAddCustomer,
  onDeleteCustomer,
  onPrintQuotation,
}: CrmCustomersTabProps) {
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [gstin, setGstin] = useState('');
  const [source, setSource] = useState('Manual');
  const [notes, setNotes] = useState('');

  const enrichedCustomers = useMemo(() => {
    return customers.map((cust) => {
      const key = normalizePhoneKey(cust.phone);
      const custQuotes = quotations.filter(
        (q) => q.customerId === cust.id || (key && normalizePhoneKey(q.clientPhone) === key)
      );
      const custOrders = orders.filter(
        (o) => o.customerId === cust.id || (key && normalizePhoneKey(o.customerPhone) === key)
      );
      const ordersValue = custOrders.reduce((s, o) => s + (o.totalAmount || 0), 0);
      const totalValue = Math.max(cust.totalBusinessValue || 0, ordersValue);
      return { cust, custQuotes, custOrders, totalValue };
    });
  }, [customers, quotations, orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return enrichedCustomers;
    return enrichedCustomers.filter(
      ({ cust }) =>
        cust.name.toLowerCase().includes(q) ||
        cust.companyName.toLowerCase().includes(q) ||
        cust.phone.includes(q) ||
        (cust.city || '').toLowerCase().includes(q)
    );
  }, [enrichedCustomers, search]);

  const selected = useMemo(
    () =>
      selectedCustomerId
        ? enrichedCustomers.find((x) => x.cust.id === selectedCustomerId) || null
        : null,
    [enrichedCustomers, selectedCustomerId]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() && !companyName.trim()) return;
    onAddCustomer({
      shopId: shop.id,
      name: name.trim() || companyName.trim(),
      companyName: companyName.trim() || name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      city: city.trim() || undefined,
      gstin: gstin.trim() || undefined,
      source,
      totalBusinessValue: 0,
      notes: notes.trim() || undefined,
    });
    setName('');
    setCompanyName('');
    setPhone('');
    setEmail('');
    setCity('');
    setGstin('');
    setNotes('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers by name, shop, phone or city..."
            className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg bg-white"
          />
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Customer
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <UserCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">No customers in directory yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Any lead marked as &ldquo;Won&rdquo; is automatically added here along with its business value and history.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(({ cust, custQuotes, custOrders, totalValue }) => (
            <div
              key={cust.id}
              className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm text-slate-900 truncate">
                      {cust.companyName || cust.name}
                    </h4>
                    <p className="text-xs text-slate-500 truncate">
                      {cust.name} {cust.city ? `· ${cust.city}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteCustomer(cust.id)}
                    className="p-1 text-slate-400 hover:text-rose-600 rounded"
                    title="Remove Customer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 mt-3 p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-center">
                  <div>
                    <div className="text-[10px] text-slate-500">Business Value</div>
                    <div className="text-xs font-mono font-bold text-emerald-700 tabular-nums">
                      {formatINR(totalValue)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Quotations</div>
                    <div className="text-xs font-bold text-slate-900 tabular-nums">
                      {custQuotes.length}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-500">Orders</div>
                    <div className="text-xs font-bold text-slate-900 tabular-nums">
                      {custOrders.length}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5">
                  {cust.phone && (
                    <>
                      <a
                        href={buildTelHref(cust.phone)}
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                      >
                        <Phone className="w-3 h-3" />
                        Call
                      </a>
                      <a
                        href={buildWhatsAppGreetingUrl({
                          phone: cust.phone,
                          clientName: cust.name,
                          companyName: cust.companyName,
                          shopName: shop.name,
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                      >
                        <MessageCircle className="w-3 h-3" />
                        WhatsApp
                      </a>
                    </>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCustomerId(cust.id)}
                  className="text-[11px] font-semibold text-indigo-700 hover:underline"
                >
                  View History →
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* History Drawer/Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  {selected.cust.companyName || selected.cust.name}
                </h3>
                <p className="text-xs text-slate-500">
                  {selected.cust.phone} · Total Value: {formatINR(selected.totalValue)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomerId(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              <div>
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-slate-500 mb-2">
                  Past Quotations &amp; Proforma Invoices ({selected.custQuotes.length})
                </h4>
                {selected.custQuotes.length === 0 ? (
                  <p className="text-slate-500">No quotations linked to this customer yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.custQuotes.map((q) => (
                      <div
                        key={q.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-slate-200 bg-slate-50"
                      >
                        <div>
                          <div className="font-mono font-bold text-slate-900">
                            {q.quoteNumber} ({q.kind === 'proforma' ? 'P.I.' : 'Quote'})
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {formatDateIN(q.issueDate)} · Status: {q.status}
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono font-bold text-slate-900">
                            {formatINR(q.grandTotal, true)}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedCustomerId(null);
                              onPrintQuotation(q);
                            }}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-white border border-slate-300 text-indigo-700 font-semibold"
                          >
                            <FileText className="w-3 h-3" />
                            View
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-bold uppercase tracking-wider text-[11px] text-slate-500 mb-2">
                  Order History ({selected.custOrders.length})
                </h4>
                {selected.custOrders.length === 0 ? (
                  <p className="text-slate-500">No orders recorded for this customer yet.</p>
                ) : (
                  <div className="space-y-2">
                    {selected.custOrders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between p-3 rounded-lg border border-slate-200"
                      >
                        <div>
                          <div className="font-mono font-bold text-slate-900">{o.orderNumber}</div>
                          <div className="text-[11px] text-slate-500">
                            Ordered {formatDateIN(o.orderDate)} · Delivery{' '}
                            {formatDateIN(o.expectedDeliveryDate)}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono font-bold text-slate-900">
                            {formatINR(o.totalAmount, true)}
                          </div>
                          <div className="text-[11px] uppercase font-semibold text-indigo-700">
                            {o.status.replace('_', '-')}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Manual Add Customer Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display font-bold text-base text-slate-900">Add Customer</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Client Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Company / Shop</label>
                <input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Mobile</label>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Email</label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">City</label>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Source</label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {LEAD_SOURCES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">GSTIN (Optional)</label>
                <input
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                Save Customer
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
