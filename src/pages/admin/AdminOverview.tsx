import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Briefcase,
  CalendarClock,
  ClipboardCheck,
  FileText,
  IndianRupee,
  LifeBuoy,
  Package,
  Plus,
  Receipt,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import type {
  AttendanceRecord,
  CrmLead,
  CrmOrder,
  CrmQuotation,
  CrmSupportTicket,
  Invoice,
  Product,
  StaffMember,
} from '../../types';
import { formatDateIN, formatINR, offsetISODate, todayISODate } from '../../utils/formatters';

interface AdminOverviewProps {
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  crmLeads?: CrmLead[];
  crmQuotations?: CrmQuotation[];
  crmOrders?: CrmOrder[];
  crmTickets?: CrmSupportTicket[];
  pendingOpsCount?: number;
  todayEodCount?: number;
  onNavigateTab: (tab: string) => void;
  onCrmQuickAction?: (action: 'add_lead' | 'create_quote' | 'open') => void;
  onViewInvoice: (invoice: Invoice) => void;
}

export function AdminOverview({
  products,
  invoices,
  staff,
  attendance,
  crmLeads = [],
  crmQuotations = [],
  crmOrders = [],
  crmTickets = [],
  pendingOpsCount = 0,
  todayEodCount = 0,
  onNavigateTab,
  onCrmQuickAction,
  onViewInvoice,
}: AdminOverviewProps) {
  const today = todayISODate();

  const stats = useMemo(() => {
    const todayInvoices = invoices.filter((inv) => inv.date === today);
    const todaySales = todayInvoices.reduce((s, inv) => s + inv.grandTotal, 0);
    const todayProfit = todayInvoices.reduce((s, inv) => s + inv.netProfit, 0);
    const totalStockCostValue = products.reduce((s, p) => s + p.purchasePrice * p.stock, 0);
    const totalStockRetailValue = products.reduce((s, p) => s + p.sellingPrice * p.stock, 0);
    const lowStockItems = products.filter((p) => p.stock <= p.lowStockThreshold);

    const todayAttendance = attendance.filter((a) => a.date === today);
    const presentToday = todayAttendance.filter(
      (a) => a.status === 'present' || a.status === 'half_day'
    ).length;

    return {
      todaySales,
      todayProfit,
      todayBillsCount: todayInvoices.length,
      totalStockCostValue,
      totalStockRetailValue,
      lowStockItems,
      presentToday,
      totalStaff: staff.length,
    };
  }, [products, invoices, staff, attendance, today]);

  // CRM & Sales Overview KPIs (computed directly from already-loaded local state)
  const crmStats = useMemo(() => {
    const activeLeads = crmLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const pipelineValue = activeLeads.reduce((s, l) => s + (Number(l.dealValue) || 0), 0);
    const followUpsDueToday = activeLeads.filter(
      (l) => l.nextFollowUpDate && l.nextFollowUpDate <= today
    ).length;
    const activeQuotesValue = crmQuotations
      .filter((q) => q.status !== 'rejected' && q.status !== 'converted')
      .reduce((s, q) => s + (Number(q.grandTotal) || 0), 0);
    const pendingOrdersCount = crmOrders.filter((o) => o.status !== 'delivered').length;
    const openTicketsCount = crmTickets.filter((t) => t.status !== 'resolved').length;
    return {
      activeLeadsCount: activeLeads.length,
      pipelineValue,
      followUpsDueToday,
      activeQuotesValue,
      pendingOrdersCount,
      openTicketsCount,
    };
  }, [crmLeads, crmQuotations, crmOrders, crmTickets, today]);

  // 6-day Daily Sales vs Profit chart series
  const dailySeries = useMemo(() => {
    const days: Array<{ date: string; label: string; sales: number; profit: number }> = [];
    for (let i = 5; i >= 0; i--) {
      const d = offsetISODate(-i);
      const dayBills = invoices.filter((inv) => inv.date === d);
      const sales = Math.round(dayBills.reduce((s, b) => s + b.grandTotal, 0));
      const profit = Math.round(dayBills.reduce((s, b) => s + b.netProfit, 0));
      const label = i === 0 ? 'Today' : formatDateIN(d).slice(0, 6);
      days.push({ date: d, label, sales, profit });
    }
    return days;
  }, [invoices]);

  const maxSales = Math.max(...dailySeries.map((d) => d.sales), 500);

  return (
    <div className="space-y-6">
      {(pendingOpsCount > 0 || todayEodCount > 0) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-950">
            <ClipboardCheck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>
              {pendingOpsCount > 0 && (
                <strong>
                  {pendingOpsCount} pending staff request{pendingOpsCount === 1 ? '' : 's'} (leave / attendance / advance)
                </strong>
              )}
              {pendingOpsCount > 0 && todayEodCount > 0 && ' · '}
              {todayEodCount > 0 && (
                <span>
                  {todayEodCount} EOD report{todayEodCount === 1 ? '' : 's'} submitted today
                </span>
              )}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('staff_ops')}
            className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap"
          >
            Review &amp; Approve
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Today&apos;s Total Sales</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-emerald-700 tabular-nums mt-2">
            {formatINR(stats.todaySales)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.todayBillsCount} {stats.todayBillsCount === 1 ? 'bill' : 'bills'} · Net Profit{' '}
            <span className="font-semibold text-slate-800">{formatINR(stats.todayProfit)}</span>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Stock Value (Owner Only)</span>
            <Package className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {formatINR(stats.totalStockCostValue)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Retail worth {formatINR(stats.totalStockRetailValue)} · {products.length} SKUs
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Low Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display font-bold text-2xl text-amber-600 tabular-nums mt-2">
            {stats.lowStockItems.length}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('inventory')}
            className="text-xs font-medium text-indigo-700 hover:underline mt-1 inline-flex items-center gap-0.5"
          >
            Review items to reorder
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Today&apos;s Staff Attendance</span>
            <Users className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {stats.presentToday} / {stats.totalStaff}
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('staff')}
            className="text-xs font-medium text-indigo-700 hover:underline mt-1 inline-flex items-center gap-0.5"
          >
            View check-in logs
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* CRM & Sales Overview */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900 flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-indigo-700" />
              CRM &amp; Sales Overview
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Leads, follow-ups, quotations, pending orders &amp; support tickets in one view
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onCrmQuickAction ? onCrmQuickAction('add_lead') : onNavigateTab('crm')
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Lead
            </button>
            <button
              type="button"
              onClick={() =>
                onCrmQuickAction ? onCrmQuickAction('create_quote') : onNavigateTab('crm')
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
            >
              <FileText className="w-3.5 h-3.5" />
              + Create Quote
            </button>
            <button
              type="button"
              onClick={() =>
                onCrmQuickAction ? onCrmQuickAction('open') : onNavigateTab('crm')
              }
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Open Full CRM
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] text-slate-500 font-medium">Active Leads &amp; Pipeline</div>
            <div className="font-display font-bold text-lg text-slate-900 tabular-nums mt-1">
              {crmStats.activeLeadsCount}
              <span className="text-xs font-mono font-semibold text-emerald-700 ml-2">
                {formatINR(crmStats.pipelineValue)}
              </span>
            </div>
          </div>

          <div
            className={`rounded-lg border p-3.5 ${
              crmStats.followUpsDueToday > 0
                ? 'border-amber-300 bg-amber-50'
                : 'border-slate-200 bg-slate-50/70'
            }`}
          >
            <div className="flex items-center justify-between text-[11px] font-medium text-amber-800">
              <span>Today&apos;s Follow-ups Due</span>
              <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
            </div>
            <div className="font-display font-bold text-lg text-amber-700 tabular-nums mt-1">
              {crmStats.followUpsDueToday}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>Quotations &amp; Orders</span>
              <Truck className="w-3.5 h-3.5 text-sky-600" />
            </div>
            <div className="font-display font-bold text-lg text-sky-700 tabular-nums mt-1">
              {formatINR(crmStats.activeQuotesValue)}
              <span className="text-xs font-sans font-semibold text-slate-600 ml-2">
                · {crmStats.pendingOrdersCount} pending
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
              <span>Open Support Tickets</span>
              <LifeBuoy className="w-3.5 h-3.5 text-rose-500" />
            </div>
            <div className="font-display font-bold text-lg text-slate-900 tabular-nums mt-1">
              {crmStats.openTicketsCount}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split: Daily Sales vs Profit + Low Stock List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Daily Sales vs. Net Profit
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Last 6 days counter performance (visible only to shop owner)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-700" />
                Sales
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600" />
                Net Profit
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-52 pt-4">
            {dailySeries.map((day) => {
              const salesH = Math.max(6, Math.round((day.sales / maxSales) * 100));
              const profitH = Math.max(4, Math.round((Math.max(0, day.profit) / maxSales) * 100));
              return (
                <div key={day.date} className="flex flex-col items-center h-full justify-end">
                  <div className="text-[10px] font-mono text-slate-500 tabular-nums mb-1.5 text-center">
                    {day.sales > 0 ? formatINR(day.sales) : '₹0'}
                  </div>
                  <div className="w-full flex items-end justify-center gap-1 h-32">
                    <div
                      title={`Sales: ${formatINR(day.sales)}`}
                      className="w-4 sm:w-5 bg-indigo-700 rounded-t-sm transition-all"
                      style={{ height: `${salesH}%` }}
                    />
                    <div
                      title={`Profit: ${formatINR(day.profit)}`}
                      className="w-4 sm:w-5 bg-emerald-600 rounded-t-sm transition-all"
                      style={{ height: `${profitH}%` }}
                    />
                  </div>
                  <div className="text-[11px] font-medium text-slate-700 mt-2 whitespace-nowrap">
                    {day.label}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Low Stock Alert Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Low Stock Watchlist
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Items at or below reorder threshold</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
            >
              Manage Stock
            </button>
          </div>

          {stats.lowStockItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 text-center">
              <TrendingUp className="w-6 h-6 text-emerald-600 mb-2" />
              <p className="text-sm font-medium text-slate-800">All items well stocked</p>
              <p className="text-xs text-slate-500 mt-0.5">No products are below their alert limit.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 flex-1">
              {stats.lowStockItems.slice(0, 6).map((item) => (
                <div key={item.id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium text-slate-900 truncate">{item.name}</div>
                    <div className="text-xs text-slate-500 tabular-nums">
                      SKU {item.sku} · Alert below {item.lowStockThreshold} {item.unit}
                    </div>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <div className="text-sm font-bold text-amber-700">
                      {item.stock} {item.unit}
                    </div>
                    <div className="text-[11px] text-slate-400">remaining</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Bills Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">Recent Counter Bills</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Includes both Owner POS bills and Staff daily recorded sales
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('sales')}
            className="text-xs font-semibold text-indigo-700 hover:text-indigo-900 whitespace-nowrap"
          >
            View All Sales →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-5 font-medium">Invoice #</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Billed By</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium text-right">Profit</th>
                <th className="py-3 px-5 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {invoices.slice(0, 6).map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/60">
                  <td className="py-3 px-5 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                    {inv.invoiceNumber}
                    <div className="font-sans font-normal text-[11px] text-slate-400">
                      {formatDateIN(inv.date)}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-slate-900">{inv.customerName}</div>
                    <div className="text-xs text-slate-500">{inv.paymentMethod}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                    {inv.applyGst ? 'GST Invoice' : 'Non-GST Memo'}
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {inv.createdByName}
                  </td>
                  <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {formatINR(inv.grandTotal, true)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                    +{formatINR(inv.netProfit, true)}
                  </td>
                  <td className="py-3 px-5 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onViewInvoice(inv)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 border border-slate-200 rounded-md"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      View / Print
                    </button>
                  </td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                    No bills recorded yet. Create your first bill in POS Billing.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
