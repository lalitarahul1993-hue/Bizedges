import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  IndianRupee,
  MessageCircle,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';
import {
  DARK_CARD_CLS,
  buildComplianceWhatsAppUrl,
  daysUntil,
} from './caUtils';

interface CaDashboardOverviewProps {
  onNavigate: (tab: string) => void;
}

export function CaDashboardOverview({ onNavigate }: CaDashboardOverviewProps) {
  const { caData } = useWorkspaceMode();
  const today = todayISODate();
  const currentMonthPrefix = today.slice(0, 7);

  const totalClients = caData.clients.length;
  const filingsPendingThisMonth = caData.tasks.filter(
    (t) => t.status !== 'Filed' && t.dueDate.startsWith(currentMonthPrefix)
  ).length;
  const allPendingTasks = caData.tasks.filter((t) => t.status !== 'Filed');
  const overdueTasks = allPendingTasks.filter((t) => t.dueDate < today);
  const upcomingDscExpiries = caData.dscRecords.filter((d) => {
    const diff = daysUntil(d.expiryDate);
    return diff <= 30;
  });
  const pendingRetainerFees = caData.invoices
    .filter((i) => i.paymentStatus === 'Unpaid')
    .reduce((sum, i) => sum + i.totalAmount, 0);

  const urgentTasks = [...allPendingTasks]
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
    .slice(0, 5);

  const urgentDscs = [...caData.dscRecords]
    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
    .slice(0, 4);

  const clientMap = new Map(caData.clients.map((c) => [c.id, c]));

  const kpis = [
    {
      label: 'Total Clients',
      value: String(totalClients),
      sub: `${caData.clients.filter((c) => c.gstin).length} GST registered`,
      icon: Users,
      accent: 'text-sky-300 bg-sky-500/15 border-sky-400/30',
      tab: 'clients',
    },
    {
      label: 'Filings Pending (Month)',
      value: String(filingsPendingThisMonth),
      sub: `${allPendingTasks.length} total open tasks`,
      icon: ClipboardCheck,
      accent: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
      tab: 'compliance',
    },
    {
      label: 'Overdue Compliances',
      value: String(overdueTasks.length),
      sub: overdueTasks.length > 0 ? 'Action required immediately' : 'All filings on track',
      icon: AlertTriangle,
      accent:
        overdueTasks.length > 0
          ? 'text-rose-300 bg-rose-500/15 border-rose-400/35'
          : 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
      tab: 'compliance',
    },
    {
      label: 'DSC Expiring (≤30d)',
      value: String(upcomingDscExpiries.length),
      sub: `${caData.dscRecords.length} DSC tokens tracked`,
      icon: ShieldAlert,
      accent:
        upcomingDscExpiries.length > 0
          ? 'text-rose-300 bg-rose-500/15 border-rose-400/35'
          : 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
      tab: 'vault',
    },
    {
      label: 'Pending Retainer Fees',
      value: formatINR(pendingRetainerFees),
      sub: `${caData.invoices.filter((i) => i.paymentStatus === 'Unpaid').length} unpaid invoices`,
      icon: IndianRupee,
      accent: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
      tab: 'billing',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-amber-400">
            CA &amp; Tax Consultant Workspace
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            {caData.firmProfile.firmName}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {caData.firmProfile.partnerName} · FRN {caData.firmProfile.frn}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('clients')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0D1A34] border border-sky-400/25 text-sky-200 hover:bg-[#132548] transition-colors"
          >
            + Add Client
          </button>
          <button
            type="button"
            onClick={() => onNavigate('compliance')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
          >
            + New Filing Task
          </button>
        </div>
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <button
              key={k.label}
              type="button"
              onClick={() => onNavigate(k.tab)}
              className={`${DARK_CARD_CLS} p-4 text-left hover:border-amber-400/45 transition-all group`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs font-medium text-slate-400">{k.label}</div>
                <div className={`p-2 rounded-lg border ${k.accent}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="font-display text-2xl font-bold text-white mt-3 tabular-nums">
                {k.value}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">{k.sub}</div>
            </button>
          );
        })}
      </div>

      {/* Operational Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Urgent Compliance Watchlist */}
        <div className={`lg:col-span-7 ${DARK_CARD_CLS} overflow-hidden`}>
          <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-400" />
              <h2 className="font-display font-bold text-base text-white">
                Upcoming &amp; Overdue Filings
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('compliance')}
              className="text-xs font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1"
            >
              View Tracker <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {urgentTasks.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2" />
              All compliance filings are completed or no tasks added yet.
            </div>
          ) : (
            <div className="divide-y divide-sky-400/10">
              {urgentTasks.map((task) => {
                const client = clientMap.get(task.clientId);
                const diff = daysUntil(task.dueDate);
                const isOverdue = diff < 0;
                return (
                  <div
                    key={task.id}
                    className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.02]"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                          {task.taskType}
                        </span>
                        <span className="text-sm font-semibold text-white truncate">
                          {client?.firmName || 'Unknown Client'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        {task.period} · Assigned to {task.assignedToName}
                      </div>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <div className="text-right">
                        <div
                          className={`text-xs font-mono font-semibold ${
                            isOverdue ? 'text-rose-400' : diff <= 5 ? 'text-amber-300' : 'text-slate-300'
                          }`}
                        >
                          Due {formatDateIN(task.dueDate)}
                        </div>
                        <div className="text-[11px] text-slate-400">{task.status}</div>
                      </div>
                      {client && (
                        <a
                          href={buildComplianceWhatsAppUrl(
                            client,
                            task,
                            caData.firmProfile.firmName
                          )}
                          target="_blank"
                          rel="noreferrer"
                          title="Send WhatsApp Reminder"
                          className="p-2 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25 transition-colors"
                        >
                          <MessageCircle className="w-4 h-4" />
                        </a>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* DSC Expiry Watch */}
        <div className={`lg:col-span-5 ${DARK_CARD_CLS} overflow-hidden`}>
          <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <h2 className="font-display font-bold text-base text-white">DSC Token Expiry Watch</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('vault')}
              className="text-xs font-semibold text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
            >
              Open Vault <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {urgentDscs.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              No DSC records tracked yet.
            </div>
          ) : (
            <div className="divide-y divide-sky-400/10">
              {urgentDscs.map((dsc) => {
                const diff = daysUntil(dsc.expiryDate);
                const client = clientMap.get(dsc.clientId);
                const isUrgent = diff <= 30;
                return (
                  <div key={dsc.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white truncate">
                        {dsc.holderName}
                      </div>
                      <div className="text-xs text-slate-400 truncate mt-0.5">
                        {client?.firmName || 'Client'} · {dsc.provider} ({dsc.dscClass})
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-md text-xs font-mono font-semibold border ${
                        diff < 0
                          ? 'bg-rose-500/20 text-rose-300 border-rose-400/45'
                          : isUrgent
                          ? 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                          : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                      }`}
                    >
                      {diff < 0 ? 'EXPIRED' : `${diff}d left`}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
