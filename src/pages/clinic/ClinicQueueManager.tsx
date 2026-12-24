import { useState } from 'react';
import {
  CheckCircle2,
  FilePlus2,
  Monitor,
  Plus,
  Stethoscope,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { ClinicQueueEntry, QueueStatus } from '../../types/modes';
import { currentTimeHHMM, todayISODate } from '../../utils/formatters';
import { CLINIC_CARD_CLS, CLINIC_INPUT_CLS } from './clinicUtils';

interface ClinicQueueManagerProps {
  onStartRx: (patientId: string) => void;
}

export function ClinicQueueManager({ onStartRx }: ClinicQueueManagerProps) {
  const { clinicData, updateClinicData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const today = todayISODate();
  const [tvOpen, setTvOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    patientId: clinicData.patients[0]?.id || '',
    visitType: 'Walk-in' as 'Walk-in' | 'Booked',
    reason: 'General Consultation',
  });

  const todaysQueue = clinicData.queue
    .filter((q) => q.date === today)
    .sort((a, b) => a.tokenNumber - b.tokenNumber);

  const currentCalling = todaysQueue.find((q) => q.status === 'In Consultation');
  const waitingList = todaysQueue.filter((q) => q.status === 'Waiting');

  const handleAddToken = (e: React.FormEvent) => {
    e.preventDefault();
    const patient = clinicData.patients.find((p) => p.id === form.patientId);
    if (!patient) {
      pushToast('Please select a patient (register in Patient EMR first).', 'error');
      return;
    }
    const nextToken =
      todaysQueue.length > 0 ? Math.max(...todaysQueue.map((t) => t.tokenNumber)) + 1 : 1;
    const entry: ClinicQueueEntry = {
      id: `q-${Date.now()}`,
      tokenNumber: nextToken,
      patientId: patient.id,
      patientName: patient.name,
      patientPhone: patient.phone,
      visitType: form.visitType,
      reason: form.reason.trim() || 'OPD Consultation',
      status: 'Waiting',
      checkedInAt: currentTimeHHMM(),
      date: today,
    };
    updateClinicData((prev) => ({ ...prev, queue: [...prev.queue, entry] }));
    pushToast(`Token #${nextToken} issued for ${patient.name}`, 'success');
    setModalOpen(false);
  };

  const setStatus = (entryId: string, status: QueueStatus) => {
    updateClinicData((prev) => ({
      ...prev,
      queue: prev.queue.map((q) => {
        if (q.id === entryId) return { ...q, status };
        // Ensure only one patient is actively "In Consultation" at a time
        if (status === 'In Consultation' && q.date === today && q.status === 'In Consultation') {
          return { ...q, status: 'Completed' };
        }
        return q;
      }),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Stethoscope className="w-6 h-6 text-emerald-400" />
            Live OPD Token &amp; Queue Manager
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Issue auto-numbered walk-in/booked tokens and project the waiting room TV display.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setTvOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-[#0D1A34] border border-sky-400/35 text-sky-200 hover:bg-[#132548]"
          >
            <Monitor className="w-4 h-4" />
            TV Queue Display
          </button>
          <button
            type="button"
            onClick={() => {
              setForm((prev) => ({ ...prev, patientId: clinicData.patients[0]?.id || '' }));
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
          >
            <Plus className="w-4 h-4" />
            Issue Token
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${CLINIC_CARD_CLS} p-4 border-emerald-400/30`}>
          <div className="text-xs text-slate-400">Now Calling</div>
          <div className="font-display text-3xl font-bold text-emerald-300 mt-1 font-mono">
            {currentCalling ? `#${currentCalling.tokenNumber}` : '—'}
          </div>
          <div className="text-xs text-slate-300 mt-0.5 truncate">
            {currentCalling ? currentCalling.patientName : 'No active consultation'}
          </div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Waiting Queue</div>
          <div className="font-display text-3xl font-bold text-amber-300 mt-1 tabular-nums">
            {waitingList.length}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Patients awaiting call</div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Completed Today</div>
          <div className="font-display text-3xl font-bold text-sky-300 mt-1 tabular-nums">
            {todaysQueue.filter((q) => q.status === 'Completed').length}
          </div>
          <div className="text-xs text-slate-400 mt-0.5">Total issued: {todaysQueue.length}</div>
        </div>
      </div>

      {/* Queue List */}
      <div className={`${CLINIC_CARD_CLS} overflow-hidden`}>
        {todaysQueue.length === 0 ? (
          <div className="p-10 text-center text-slate-400 text-sm">
            No tokens issued today. Click &ldquo;Issue Token&rdquo; to add a walk-in or booked patient.
          </div>
        ) : (
          <div className="divide-y divide-sky-400/10">
            {todaysQueue.map((q) => (
              <div
                key={q.id}
                className={`p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 ${
                  q.status === 'In Consultation' ? 'bg-emerald-500/[0.06]' : ''
                }`}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div
                    className={`w-14 h-14 rounded-2xl font-mono text-xl font-bold flex items-center justify-center shrink-0 border ${
                      q.status === 'In Consultation'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-300'
                        : q.status === 'Waiting'
                        ? 'bg-amber-500/15 text-amber-200 border-amber-400/40'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}
                  >
                    #{q.tokenNumber}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-display font-bold text-lg text-white">
                        {q.patientName}
                      </span>
                      <span className="text-xs px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/25">
                        {q.visitType}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      {q.reason} · Checked in {q.checkedInAt} · +91 {q.patientPhone}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {q.status === 'Waiting' && (
                    <button
                      type="button"
                      onClick={() => setStatus(q.id, 'In Consultation')}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 text-xs font-bold"
                    >
                      Call Patient
                    </button>
                  )}
                  {q.status === 'In Consultation' && (
                    <button
                      type="button"
                      onClick={() => setStatus(q.id, 'Completed')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-sky-500 text-slate-950 hover:bg-sky-400 text-xs font-bold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Mark Completed
                    </button>
                  )}
                  {q.status === 'Completed' && (
                    <button
                      type="button"
                      onClick={() => setStatus(q.id, 'Waiting')}
                      className="px-3 py-1.5 rounded-lg border border-slate-600 text-slate-300 hover:bg-white/5 text-xs font-semibold"
                    >
                      Re-Queue
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onStartRx(q.patientId)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-200 border border-emerald-400/35 hover:bg-emerald-500/25 text-xs font-semibold"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    Write E-Rx
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateClinicData((prev) => ({
                        ...prev,
                        queue: prev.queue.filter((x) => x.id !== q.id),
                      }));
                    }}
                    className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-400/25 hover:bg-rose-500/25"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add Token Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">Issue OPD Token</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddToken} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Patient *</label>
                <select
                  required
                  value={form.patientId}
                  onChange={(e) => setForm({ ...form, patientId: e.target.value })}
                  className={CLINIC_INPUT_CLS}
                >
                  {clinicData.patients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.uhid} · {p.phone})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Visit Type</label>
                <select
                  value={form.visitType}
                  onChange={(e) =>
                    setForm({ ...form, visitType: e.target.value as 'Walk-in' | 'Booked' })
                  }
                  className={CLINIC_INPUT_CLS}
                >
                  <option value="Walk-in">Walk-in</option>
                  <option value="Booked">Booked Appointment</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Visit Reason / Complaint
                </label>
                <input
                  value={form.reason}
                  onChange={(e) => setForm({ ...form, reason: e.target.value })}
                  className={CLINIC_INPUT_CLS}
                />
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
                  Issue Token
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen TV Queue Display */}
      {tvOpen && (
        <div className="fixed inset-0 z-50 bg-[#020612] text-white flex flex-col p-6 sm:p-10 overflow-y-auto">
          <div className="flex items-center justify-between border-b border-sky-400/20 pb-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-400">
                Live Waiting Room Display
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-bold mt-1">
                {clinicData.clinicProfile.clinicName}
              </h2>
              <p className="text-slate-300 text-sm mt-1">
                {clinicData.clinicProfile.doctorName} · {clinicData.clinicProfile.timings}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTvOpen(false)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold"
            >
              <X className="w-5 h-5" />
              Close TV View
            </button>
          </div>

          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 py-8 items-stretch">
            <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-emerald-500/20 via-[#07152B] to-[#040B18] border-2 border-emerald-400/50 p-10 flex flex-col items-center justify-center text-center shadow-[0_0_80px_-20px_rgba(16,185,129,0.45)]">
              <div className="text-sm uppercase tracking-[0.25em] text-emerald-300 font-bold">
                Now Serving Token
              </div>
              <div className="font-mono font-black text-7xl sm:text-9xl text-white my-4 tabular-nums">
                {currentCalling ? `#${currentCalling.tokenNumber}` : '—'}
              </div>
              <div className="font-display text-2xl sm:text-4xl font-bold text-emerald-200">
                {currentCalling ? currentCalling.patientName : 'Please Wait'}
              </div>
              <div className="text-slate-300 mt-2 text-base">
                {currentCalling ? 'Please proceed to Consultation Room' : 'Doctor is preparing'}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-3xl bg-[#071124] border border-sky-400/20 p-6 flex flex-col">
              <div className="text-sm uppercase tracking-[0.2em] text-amber-300 font-bold pb-4 border-b border-sky-400/15">
                Next Waiting ({waitingList.length})
              </div>
              {waitingList.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-slate-400 text-lg">
                  Queue is clear
                </div>
              ) : (
                <div className="divide-y divide-sky-400/10 mt-2">
                  {waitingList.slice(0, 6).map((w) => (
                    <div key={w.id} className="py-4 flex items-center justify-between gap-4">
                      <span className="font-mono text-3xl font-bold text-amber-300">
                        #{w.tokenNumber}
                      </span>
                      <span className="font-display text-xl font-semibold text-white truncate">
                        {w.patientName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
