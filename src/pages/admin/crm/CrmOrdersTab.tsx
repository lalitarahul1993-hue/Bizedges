import React, { useMemo, useState } from 'react';
import {
  CalendarClock,
  CheckCircle2,
  ListChecks,
  Package,
  Plus,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  CrmCustomer,
  CrmOrder,
  CrmOrderItem,
  CrmOrderStatus,
  CrmQuotation,
} from '../../../types';
import { formatDateIN, formatINR, offsetISODate, todayISODate } from '../../../utils/formatters';

interface CrmOrdersTabProps {
  shopId: string;
  orders: CrmOrder[];
  customers: CrmCustomer[];
  quotations: CrmQuotation[];
  onAddOrder: (order: Omit<CrmOrder, 'id' | 'orderNumber' | 'createdAt'>) => void;
  onUpdateOrder: (orderId: string, updates: Partial<Omit<CrmOrder, 'id' | 'shopId'>>) => void;
  onDeleteOrder: (orderId: string) => void;
}

const STATUS_STYLE: Record<CrmOrderStatus, string> = {
  pending: 'bg-amber-50 text-amber-800 border-amber-200',
  in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
  delivered: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const STATUS_LABEL: Record<CrmOrderStatus, string> = {
  pending: 'Pending',
  in_progress: 'In-Progress',
  delivered: 'Delivered',
};

export function CrmOrdersTab({
  shopId,
  orders,
  customers,
  quotations,
  onAddOrder,
  onUpdateOrder,
  onDeleteOrder,
}: CrmOrdersTabProps) {
  const [viewMode, setViewMode] = useState<'items' | 'commitments'>('commitments');
  const [statusFilter, setStatusFilter] = useState<'all' | CrmOrderStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [quotationId, setQuotationId] = useState('');
  const [orderDate, setOrderDate] = useState(todayISODate());
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(offsetISODate(5));
  const [advancePaid, setAdvancePaid] = useState('');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<CrmOrderItem[]>([
    { id: `oi-${Date.now()}`, name: '', qty: 1, unit: 'pcs', rate: 0, amount: 0 },
  ]);

  const today = todayISODate();

  const filtered = useMemo(() => {
    return orders.filter((o) => (statusFilter === 'all' ? true : o.status === statusFilter));
  }, [orders, statusFilter]);

  const summary = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'delivered');
    const overdue = active.filter((o) => o.expectedDeliveryDate && o.expectedDeliveryDate < today).length;
    const balancePending = active.reduce(
      (s, o) => s + Math.max(0, (o.totalAmount || 0) - (o.advancePaid || 0)),
      0
    );
    return { activeCount: active.length, overdue, balancePending };
  }, [orders, today]);

  const handleQuotationPick = (qId: string) => {
    setQuotationId(qId);
    const q = quotations.find((x) => x.id === qId);
    if (!q) return;
    setCustomerName(q.clientName);
    setCompanyName(q.companyName);
    setCustomerPhone(q.clientPhone);
    setCustomerId(q.customerId || '');
    setItems(
      q.items.map((it, idx) => ({
        id: `oi-${Date.now()}-${idx}`,
        name: it.name,
        qty: it.qty,
        unit: it.unit || 'pcs',
        rate: it.rate,
        amount: it.amount,
      }))
    );
  };

  const handleCustomerPick = (cId: string) => {
    setCustomerId(cId);
    const c = customers.find((x) => x.id === cId);
    if (!c) return;
    setCustomerName(c.name);
    setCompanyName(c.companyName);
    setCustomerPhone(c.phone);
  };

  const updateItem = (idx: number, patch: Partial<CrmOrderItem>) => {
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

  const totalOrderAmount = items.reduce((s, it) => s + (Number(it.amount) || 0), 0);

  const resetForm = () => {
    setCustomerName('');
    setCompanyName('');
    setCustomerPhone('');
    setCustomerId('');
    setQuotationId('');
    setOrderDate(todayISODate());
    setExpectedDeliveryDate(offsetISODate(5));
    setAdvancePaid('');
    setNotes('');
    setItems([{ id: `oi-${Date.now()}`, name: '', qty: 1, unit: 'pcs', rate: 0, amount: 0 }]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validItems = items.filter((it) => it.name.trim() && it.qty > 0);
    if (!customerName.trim() || validItems.length === 0) return;

    onAddOrder({
      shopId,
      customerId: customerId || undefined,
      quotationId: quotationId || undefined,
      customerName: customerName.trim(),
      companyName: companyName.trim() || undefined,
      customerPhone: customerPhone.trim(),
      items: validItems,
      orderDate,
      expectedDeliveryDate,
      totalAmount: Math.round(totalOrderAmount * 100) / 100,
      advancePaid: Math.max(0, Number(advancePaid) || 0),
      status: 'pending',
      notes: notes.trim() || undefined,
    });
    resetForm();
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('commitments')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                viewMode === 'commitments'
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <CalendarClock className="w-3.5 h-3.5" />
              Pending Commitments
            </button>
            <button
              type="button"
              onClick={() => setViewMode('items')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-semibold transition-colors ${
                viewMode === 'items'
                  ? 'bg-white text-indigo-800 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ListChecks className="w-3.5 h-3.5" />
              Item View
            </button>
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | CrmOrderStatus)}
            className="px-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700 font-medium"
          >
            <option value="all">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="in_progress">In-Progress</option>
            <option value="delivered">Delivered</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-600 tabular-nums hidden sm:block">
            Active: <strong className="text-slate-900">{summary.activeCount}</strong>
            {summary.overdue > 0 && (
              <span className="ml-2 text-rose-700 font-semibold">· {summary.overdue} overdue</span>
            )}
            <span className="ml-2">
              · Balance Due: <strong className="text-amber-700">{formatINR(summary.balancePending)}</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              resetForm();
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Confirmed Order
          </button>
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <Truck className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">No orders tracked yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Add confirmed customer orders to track expected delivery dates, advances &amp; balance due.
          </p>
        </div>
      ) : viewMode === 'commitments' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[760px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Order #</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Order Date</th>
                  <th className="py-3 px-4 font-semibold">Expected Delivery</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Advance</th>
                  <th className="py-3 px-4 font-semibold text-right">Balance Due</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((ord) => {
                  const balance = Math.max(0, (ord.totalAmount || 0) - (ord.advancePaid || 0));
                  const isOverdue =
                    ord.status !== 'delivered' &&
                    ord.expectedDeliveryDate &&
                    ord.expectedDeliveryDate < today;
                  return (
                    <tr key={ord.id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-4 font-mono font-bold text-slate-900">
                        {ord.orderNumber}
                        <div className="text-[11px] font-sans font-normal text-slate-500">
                          {ord.items.length} item{ord.items.length === 1 ? '' : 's'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {ord.companyName || ord.customerName}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {ord.customerName} · {ord.customerPhone}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-700 whitespace-nowrap">
                        {formatDateIN(ord.orderDate)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className={isOverdue ? 'font-bold text-rose-700' : 'text-slate-700'}>
                          {formatDateIN(ord.expectedDeliveryDate)}
                        </span>
                        {isOverdue && (
                          <div className="text-[10px] font-bold text-rose-600 uppercase">Overdue</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums">
                        {formatINR(ord.totalAmount, true)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-emerald-700 tabular-nums">
                        {formatINR(ord.advancePaid, true)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-amber-700 tabular-nums">
                        {formatINR(balance, true)}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.status}
                          onChange={(e) =>
                            onUpdateOrder(ord.id, { status: e.target.value as CrmOrderStatus })
                          }
                          className={`px-2 py-1 text-[11px] font-semibold rounded-md border ${STATUS_STYLE[ord.status]}`}
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In-Progress</option>
                          <option value="delivered">Delivered</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => onDeleteOrder(ord.id)}
                          className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md"
                          title="Delete Order"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((ord) => {
            const balance = Math.max(0, (ord.totalAmount || 0) - (ord.advancePaid || 0));
            return (
              <div
                key={ord.id}
                className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-indigo-800">
                        {ord.orderNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-bold rounded border ${STATUS_STYLE[ord.status]}`}
                      >
                        {STATUS_LABEL[ord.status]}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-slate-900 mt-1">
                      {ord.companyName || ord.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Delivery due: {formatDateIN(ord.expectedDeliveryDate)}
                    </div>
                  </div>
                  <div className="text-right text-xs tabular-nums">
                    <div className="font-mono font-bold text-slate-900">
                      {formatINR(ord.totalAmount, true)}
                    </div>
                    <div className="text-[11px] text-amber-700 font-semibold">
                      Due {formatINR(balance, true)}
                    </div>
                  </div>
                </div>
                <div className="border-t border-slate-100 pt-2 space-y-1.5">
                  {ord.items.map((it) => (
                    <div key={it.id} className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 text-slate-800">
                        <Package className="w-3.5 h-3.5 text-slate-400" />
                        {it.name}
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {it.qty} {it.unit || 'pcs'} × {formatINR(it.rate)}
                      </span>
                    </div>
                  ))}
                </div>
                {ord.status !== 'delivered' && (
                  <button
                    type="button"
                    onClick={() => onUpdateOrder(ord.id, { status: 'delivered' })}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Mark Delivered
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create Order Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display font-bold text-base text-slate-900">
                Add Confirmed Order
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-4 flex-1 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Import from Quotation (Optional)
                  </label>
                  <select
                    value={quotationId}
                    onChange={(e) => handleQuotationPick(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Manual Entry --</option>
                    {quotations.map((q) => (
                      <option key={q.id} value={q.id}>
                        {q.quoteNumber} · {q.companyName || q.clientName} ({formatINR(q.grandTotal)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Select Customer (Optional)
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => handleCustomerPick(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Select Customer --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName || c.name} — {c.phone}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Customer Name *</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Company / Shop</label>
                  <input
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Mobile</label>
                  <input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Order Date</label>
                  <input
                    type="date"
                    value={orderDate}
                    onChange={(e) => setOrderDate(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    value={expectedDeliveryDate}
                    onChange={(e) => setExpectedDeliveryDate(e.target.value)}
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Advance Paid (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-2 border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold uppercase tracking-wider text-[11px] text-slate-500">
                    Order Items
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setItems((prev) => [
                        ...prev,
                        { id: `oi-${Date.now()}`, name: '', qty: 1, unit: 'pcs', rate: 0, amount: 0 },
                      ])
                    }
                    className="text-indigo-700 font-semibold hover:underline"
                  >
                    + Add Item
                  </button>
                </div>
                <div className="space-y-2">
                  {items.map((it, idx) => (
                    <div key={it.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        required
                        placeholder="Item name"
                        value={it.name}
                        onChange={(e) => updateItem(idx, { name: e.target.value })}
                        className="col-span-5 px-2.5 py-1.5 border border-slate-300 rounded-md"
                      />
                      <input
                        type="number"
                        min="0.01"
                        step="any"
                        placeholder="Qty"
                        value={it.qty}
                        onChange={(e) => updateItem(idx, { qty: Number(e.target.value) })}
                        className="col-span-2 px-2 py-1.5 border border-slate-300 rounded-md tabular-nums"
                      />
                      <input
                        type="number"
                        min="0"
                        step="any"
                        placeholder="Rate"
                        value={it.rate}
                        onChange={(e) => updateItem(idx, { rate: Number(e.target.value) })}
                        className="col-span-3 px-2 py-1.5 border border-slate-300 rounded-md tabular-nums"
                      />
                      <div className="col-span-2 flex items-center justify-end gap-1 font-mono font-semibold text-slate-800">
                        <span>{formatINR(it.amount)}</span>
                        {items.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setItems((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-rose-500 p-0.5"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between px-4 py-2.5 rounded-lg bg-slate-50 border border-slate-200 font-semibold">
                <span>
                  Order Total: <strong className="font-mono">{formatINR(totalOrderAmount, true)}</strong>
                </span>
                <span className="text-amber-700">
                  Balance Due:{' '}
                  <strong className="font-mono">
                    {formatINR(Math.max(0, totalOrderAmount - (Number(advancePaid) || 0)), true)}
                  </strong>
                </span>
              </div>
              <input
                placeholder="Order / delivery notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg"
              />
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
                Save Order
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
