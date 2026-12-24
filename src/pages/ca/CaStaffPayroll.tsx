import { useState } from 'react';
import { GraduationCap, Plus, Trash2, X } from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { CaStaffMember } from '../../types/modes';
import { formatINR, todayISODate } from '../../utils/formatters';
import { DARK_CARD_CLS, DARK_INPUT_CLS } from './caUtils';

const ROLES: CaStaffMember['role'][] = [
  'CA Partner',
  'Paid Assistant',
  'Article Trainee',
  'Tax Executive',
  'Office Admin',
];

export function CaStaffPayroll() {
  const { caData, updateCaData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    role: 'Article Trainee' as CaStaffMember['role'],
    phone: '',
    email: '',
    monthlyStipend: 10000,
    workingDays: 26,
  });

  const handleMarkAttendance = (
    staffId: string,
    status: CaStaffMember['todayStatus']
  ) => {
    updateCaData((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const delta = (s: CaStaffMember['todayStatus']) =>
          s === 'Present' ? 1 : s === 'Half-Day' ? 0.5 : 0;
        const nextPresent = Math.max(
          0,
          Math.min(st.workingDays, st.presentDays - delta(st.todayStatus) + delta(status))
        );
        return { ...st, todayStatus: status, presentDays: nextPresent };
      }),
    }));
    pushToast(`Marked attendance as ${status}`, 'success');
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      pushToast('Name and phone are required.', 'error');
      return;
    }
    const newMember: CaStaffMember = {
      id: `ca-stf-${Date.now()}`,
      name: form.name.trim(),
      role: form.role,
      phone: form.phone.trim(),
      email: form.email.trim(),
      monthlyStipend: Number(form.monthlyStipend) || 0,
      presentDays: 1,
      workingDays: Math.max(1, Number(form.workingDays) || 26),
      todayStatus: 'Not Marked',
      joinedDate: todayISODate(),
    };
    updateCaData((prev) => ({ ...prev, staff: [newMember, ...prev.staff] }));
    pushToast(`Added ${newMember.name} (${newMember.role})`, 'success');
    setModalOpen(false);
    setForm({
      name: '',
      role: 'Article Trainee',
      phone: '',
      email: '',
      monthlyStipend: 10000,
      workingDays: 26,
    });
  };

  const totalEstimatedPayroll = caData.staff.reduce((sum, s) => {
    return sum + Math.round((s.monthlyStipend / Math.max(1, s.workingDays)) * s.presentDays);
  }, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <GraduationCap className="w-6 h-6 text-amber-400" />
            Staff &amp; Articleship Payroll
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Daily attendance tracking and pro-rata stipend / salary calculation for CA executives and articles.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Team Member
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${DARK_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Team Size</div>
          <div className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
            {caData.staff.length}
          </div>
        </div>
        <div className={`${DARK_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Present Today</div>
          <div className="font-display text-2xl font-bold text-emerald-300 mt-1 tabular-nums">
            {caData.staff.filter((s) => s.todayStatus === 'Present').length}
          </div>
        </div>
        <div className={`${DARK_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Accrued Stipend / Salary</div>
          <div className="font-display text-2xl font-bold text-amber-300 mt-1 tabular-nums">
            {formatINR(totalEstimatedPayroll)}
          </div>
        </div>
      </div>

      <div className={`${DARK_CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
              <tr>
                <th className="px-4 py-3.5">Name &amp; Role</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5">Today&apos;s Attendance</th>
                <th className="px-4 py-3.5 text-right">Days Worked</th>
                <th className="px-4 py-3.5 text-right">Monthly Stipend</th>
                <th className="px-4 py-3.5 text-right">Accrued Payout</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {caData.staff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 text-sm">
                    No staff or article trainees added yet.
                  </td>
                </tr>
              ) : (
                caData.staff.map((st) => {
                  const accrued = Math.round(
                    (st.monthlyStipend / Math.max(1, st.workingDays)) * st.presentDays
                  );
                  return (
                    <tr key={st.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white text-sm">{st.name}</div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/25 text-[11px]">
                          {st.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-300">
                        <div>+91 {st.phone}</div>
                        {st.email && <div className="text-slate-400 font-sans">{st.email}</div>}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1">
                          {(['Present', 'Half-Day', 'Absent'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => handleMarkAttendance(st.id, status)}
                              className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${
                                st.todayStatus === status
                                  ? status === 'Present'
                                    ? 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50'
                                    : status === 'Half-Day'
                                    ? 'bg-amber-500/25 text-amber-200 border-amber-400/50'
                                    : 'bg-rose-500/25 text-rose-200 border-rose-400/50'
                                  : 'bg-[#040B18] text-slate-400 border-slate-700 hover:text-white'
                              }`}
                            >
                              {status}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-200 tabular-nums">
                        {st.presentDays} / {st.workingDays}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-slate-300 tabular-nums">
                        {formatINR(st.monthlyStipend)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-amber-300 tabular-nums">
                        {formatINR(accrued)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateCaData((prev) => ({
                              ...prev,
                              staff: prev.staff.filter((x) => x.id !== st.id),
                            }));
                            pushToast(`Removed ${st.name}`, 'info');
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 border border-rose-400/25 hover:bg-rose-500/25"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">Add Staff / Article</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAdd} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Full Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value as CaStaffMember['role'] })
                    }
                    className={DARK_INPUT_CLS}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Mobile *</label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Monthly Stipend / Salary (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.monthlyStipend}
                    onChange={(e) =>
                      setForm({ ...form, monthlyStipend: Number(e.target.value) || 0 })
                    }
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Working Days
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={form.workingDays}
                    onChange={(e) =>
                      setForm({ ...form, workingDays: Number(e.target.value) || 26 })
                    }
                    className={DARK_INPUT_CLS}
                  />
                </div>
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
                  Save Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
