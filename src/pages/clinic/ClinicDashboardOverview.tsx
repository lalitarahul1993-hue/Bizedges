import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Clock,
  FilePlus2,
  IndianRupee,
  Pill,
  Stethoscope,
  Users,
} from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { formatINR, todayISODate } from '../../utils/formatters';
import { CLINIC_CARD_CLS, clinicDaysUntil } from './clinicUtils';

interface ClinicDashboardOverviewProps {
  onNavigate: (tab: string) => void;
  onStartRx: (patientId?: string) => void;
}

export function ClinicDashboardOverview({ onNavigate, onStartRx }: ClinicDashboardOverviewProps) {
  const { clinicData } = useWorkspaceMode();
  const today = todayISODate();

  const todaysQueue = clinicData.queue.filter((q) => q.date === today);
  const waitingQueue = todaysQueue.filter((q) => q.status === 'Waiting');
  const activeConsult = todaysQueue.find((q) => q.status === 'In Consultation');
  const todaysRx = clinicData.prescriptions.filter((p) => p.date === today);
  const alertMeds = clinicData.medicines.filter(
    (m) => m.quantity < 10 || clinicDaysUntil(m.expiryDate) <= 60
  );
  const todaysCollection = clinicData.receipts
    .filter((r) => r.date === today)
    .reduce((sum, r) => sum + r.totalAmount, 0);

  const kpis = [
    {
      label: "Today's Appointments",
      value: String(todaysQueue.length),
      sub: `${todaysQueue.filter((q) => q.status === 'Completed').length} completed`,
      icon: CalendarDays,
      accent: 'text-sky-300 bg-sky-500/15 border-sky-400/30',
      tab: 'queue',
    },
    {
      label: 'Waiting in Queue',
      value: String(waitingQueue.length),
      sub: activeConsult ? `Token #${activeConsult.tokenNumber} inside` : 'Room ready',
      icon: Clock,
      accent: 'text-amber-300 bg-amber-500/15 border-amber-400/30',
      tab: 'queue',
    },
    {
      label: 'Prescriptions Today',
      value: String(todaysRx.length),
      sub: `${clinicData.prescriptions.length} total EMR records`,
      icon: FilePlus2,
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
      tab: 'rx',
    },
    {
      label: 'Low / Expiring Meds',
      value: String(alertMeds.length),
      sub: `${clinicData.medicines.length} SKUs in pharmacy`,
      icon: AlertTriangle,
      accent:
        alertMeds.length > 0
          ? 'text-rose-300 bg-rose-500/15 border-rose-400/35'
          : 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
      tab: 'pharmacy',
    },
    {
      label: "Today's Collection",
      value: formatINR(todaysCollection),
      sub: `${clinicData.receipts.filter((r) => r.date === today).length} receipts issued`,
      icon: IndianRupee,
      accent: 'text-emerald-300 bg-emerald-500/15 border-emerald-400/30',
      tab: 'billing',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-semibold uppercase tracking-widest text-emerald-400">
            Doctor &amp; Clinic Workspace
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
            {clinicData.clinicProfile.clinicName}
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {clinicData.clinicProfile.doctorName} · {clinicData.clinicProfile.qualifications}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('queue')}
            className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#0D1A34] border border-sky-400/25 text-sky-200 hover:bg-[#132548]"
          >
            Open OPD Queue
          </button>
          <button
            type="button"
            onClick={() => onStartRx()}
            className="px-3.5 py-2 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
          >
            + Write E-Rx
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
              className={`${CLINIC_CARD_CLS} p-4 text-left hover:border-emerald-400/45 transition-all`}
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Live OPD Queue Snapshot */}
        <div className={`lg:col-span-7 ${CLINIC_CARD_CLS} overflow-hidden`}>
          <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-emerald-400" />
              <h2 className="font-display font-bold text-base text-white">Live OPD Queue</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('queue')}
              className="text-xs font-semibold text-emerald-300 hover:text-emerald-200 inline-flex items-center gap-1"
            >
              Manage Queue <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {todaysQueue.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">
              <Users className="w-8 h-8 mx-auto mb-2 text-slate-500" />
              No patients checked in for today yet.
            </div>
          ) : (
            <div className="divide-y divide-sky-400/10">
              {todaysQueue.slice(0, 6).map((q) => (
                <div key={q.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl font-mono font-bold text-sm flex items-center justify-center shrink-0 border ${
                        q.status === 'In Consultation'
                          ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                          : q.status === 'Waiting'
                          ? 'bg-amber-500/15 text-amber-200 border-amber-400/35'
                          : 'bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      #{q.tokenNumber}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold text-white text-sm truncate">
                        {q.patientName}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {q.reason} · {q.visitType} · {q.checkedInAt}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        q.status === 'In Consultation'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                          : q.status === 'Waiting'
                          ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                          : 'bg-sky-500/10 text-sky-300 border-sky-400/25'
                      }`}
                    >
                      {q.status}
                    </span>
                    {q.status !== 'Completed' && (
                      <button
                        type="button"
                        onClick={() => onStartRx(q.patientId)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25 text-[11px] font-semibold"
                      >
                        Rx
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pharmacy Alerts */}
        <div className={`lg:col-span-5 ${CLINIC_CARD_CLS} overflow-hidden`}>
          <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Pill className="w-4 h-4 text-rose-400" />
              <h2 className="font-display font-bold text-base text-white">
                Pharmacy Stock &amp; Expiry Alerts
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('pharmacy')}
              className="text-xs font-semibold text-sky-300 hover:text-sky-200 inline-flex items-center gap-1"
            >
              Inventory <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          {alertMeds.length === 0 ? (
            <div className="p-8 text-center text-emerald-300 text-sm">
              All medicines are well-stocked and within safe expiry dates.
            </div>
          ) : (
            <div className="divide-y divide-sky-400/10">
              {alertMeds.slice(0, 5).map((m) => {
                const days = clinicDaysUntil(m.expiryDate);
                const isLow = m.quantity < 10;
                const isExp = days <= 60;
                return (
                  <div key={m.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-semibold text-white text-sm truncate">{m.name}</div>
                      <div className="text-xs text-slate-400 font-mono">
                        Batch {m.batchNo} · Qty: {m.quantity}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1 shrink-0">
                      {isLow && (
                        <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40 text-[10px] font-bold">
                          LOW STOCK
                        </span>
                      )}
                      {isExp && (
                        <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-400/40 text-[10px] font-bold">
                          {days < 0 ? 'EXPIRED' : `EXP ${days}d`}
                        </span>
                      )}
                    </div>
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
