import { useMemo, useState } from 'react';
import { MessageCircle, Printer, Receipt, Search } from 'lucide-react';
import type { Invoice, Shop } from '../../types';
import { useApp } from '../../context/AppContext';
import {
  buildWhatsAppBillUrl,
  formatDateIN,
  formatINR,
  offsetISODate,
  todayISODate,
} from '../../utils/formatters';

interface AdminSalesLogProps {
  shop: Shop;
  invoices: Invoice[];
  onViewInvoice: (invoice: Invoice) => void;
}

export function AdminSalesLog({ shop, invoices, onViewInvoice }: AdminSalesLogProps) {
  const { triggerPrintInvoice } = useApp();
  const [dateRange, setDateRange] = useState<'today' | '7d' | 'all'>('all');
  const [gstFilter, setGstFilter] = useState<'all' | 'gst' | 'non_gst'>('all');
  const [search, setSearch] = useState('');

  const today = todayISODate();
  const sevenDaysAgo = offsetISODate(-6);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (dateRange === 'today' && inv.date !== today) return false;
      if (dateRange === '7d' && inv.date < sevenDaysAgo) return false;
      if (gstFilter === 'gst' && !inv.applyGst) return false;
      if (gstFilter === 'non_gst' && inv.applyGst) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.customerName.toLowerCase().includes(q) ||
        inv.customerPhone.includes(q) ||
        inv.createdByName.toLowerCase().includes(q)
      );
    });
  }, [invoices, dateRange, gstFilter, search, today, sevenDaysAgo]);

  const totals = useMemo(() => {
    const revenue = filtered.reduce((s, inv) => s + inv.grandTotal, 0);
    const taxCollected = filtered.reduce((s, inv) => s + inv.taxTotal, 0);
    const netProfit = filtered.reduce((s, inv) => s + inv.netProfit, 0);
    const unitsSold = filtered.reduce(
      (s, inv) => s + inv.items.reduce((q, it) => q + it.quantity, 0),
      0
    );
    return { revenue, taxCollected, netProfit, unitsSold };
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Automatic Totals Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Total Revenue</div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1.5">
            {formatINR(totals.revenue, true)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {filtered.length} bills · {totals.unitsSold} units sold
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">GST Tax Collected</div>
          <div className="font-display font-bold text-2xl text-indigo-700 tabular-nums mt-1.5">
            {formatINR(totals.taxCollected, true)}
          </div>
          <div className="text-xs text-slate-500 mt-1">CGST + SGST / IGST combined</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Net Profit (Owner Only)</div>
          <div className="font-display font-bold text-2xl text-emerald-700 tabular-nums mt-1.5">
            {formatINR(totals.netProfit, true)}
          </div>
          <div className="text-xs text-emerald-700 mt-1 tabular-nums">
            {totals.revenue > 0
              ? `${Math.round((totals.netProfit / totals.revenue) * 100)}% avg net margin`
              : '0% margin'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Average Bill Value</div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1.5">
            {filtered.length > 0 ? formatINR(totals.revenue / filtered.length) : '₹0'}
          </div>
          <div className="text-xs text-slate-500 mt-1">Across selected period</div>
        </div>
      </div>

      {/* Sales Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              Daily Sales &amp; Invoice Log
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete billing ledger with GST breakdown and per-bill net profit
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Bill #, customer, staff..."
                className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg w-48 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              {(
                [
                  { id: 'today', label: 'Today' },
                  { id: '7d', label: '7 Days' },
                  { id: 'all', label: 'All' },
                ] as const
              ).map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => setDateRange(r.id)}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md whitespace-nowrap ${
                    dateRange === r.id ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <select
              aria-label="Filter GST bills"
              value={gstFilter}
              onChange={(e) => setGstFilter(e.target.value as 'all' | 'gst' | 'non_gst')}
              className="px-2.5 py-2 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Bill Types</option>
              <option value="gst">GST Invoices Only</option>
              <option value="non_gst">Non-GST Bills Only</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Invoice &amp; Date</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-3 font-medium">Items</th>
                <th className="py-3 px-3 font-medium">Type / Pay</th>
                <th className="py-3 px-3 font-medium text-right">Tax (₹)</th>
                <th className="py-3 px-3 font-medium text-right">Total (₹)</th>
                <th className="py-3 px-3 font-medium text-right">Profit (₹)</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                    No bills found for the selected filter.
                  </td>
                </tr>
              ) : (
                filtered.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60">
                    <td className="py-3 px-4 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {inv.invoiceNumber}
                      </div>
                      <div className="text-[11px] text-slate-500">{formatDateIN(inv.date)}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{inv.customerName}</div>
                      <div className="text-xs text-slate-500">
                        By {inv.createdByName}
                        {inv.customerPhone ? ` · ${inv.customerPhone}` : ''}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 max-w-[200px] truncate">
                      {inv.items.map((it) => `${it.name} (${it.quantity})`).join(', ')}
                    </td>
                    <td className="py-3 px-3 text-xs whitespace-nowrap">
                      <div className="font-medium text-slate-800">
                        {inv.applyGst ? 'GST' : 'Non-GST'}
                      </div>
                      <div className="text-[11px] text-slate-500">{inv.paymentMethod}</div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {formatINR(inv.taxTotal, true)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatINR(inv.grandTotal, true)}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                      +{formatINR(inv.netProfit, true)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => onViewInvoice(inv)}
                          title="Preview invoice"
                          className="p-1.5 text-indigo-700 hover:bg-indigo-50 border border-slate-200 rounded-md"
                        >
                          <Receipt className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => triggerPrintInvoice(inv, shop, 'a4')}
                          title="Print A4 invoice"
                          className="p-1.5 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={buildWhatsAppBillUrl(inv, shop)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Send on WhatsApp"
                          className="p-1.5 text-emerald-700 hover:bg-emerald-50 border border-slate-200 rounded-md"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
