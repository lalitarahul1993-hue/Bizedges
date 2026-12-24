import { useState } from 'react';
import { Plus, Trash2, Users, X } from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { ClinicStaffMember } from '../../types/modes';
import { formatINR, todayISODate } from '../../utils/formatters';
import { CLINIC_CARD_CLS, CLINIC_INPUT_CLS } from './clinicUtils';

const CLINIC_ROLES: ClinicStaffMember['role'][] = [
  'Receptionist',
  'Nurse',
  'Compounder',
  'Lab Technician',
  'Clinic Helper',
];

export function ClinicStaffPayroll() {
  const { clinicData, updateClinicData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState({
    name: '',
    role: 'Nurse' as ClinicStaffMember['role'],
    phone: '',
    shiftTiming: '09:00 AM – 06:00 PM',
    monthlySalary: 16000,
    workingDays: 26,
  });

  const markAttendance = (
    staffId: string,
    status: ClinicStaffMember['todayStatus']
  ) => {
    updateClinicData((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => {
        if (st.id !== staffId) return st;
        const val = (s: ClinicStaffMember['todayStatus']) =>
          s === 'Present' ? 1 : s === 'Half-Day' ? 0.5 : 0;
        const nextDays = Math.max(
          0,
          Math.min(st.workingDays, st.presentDays - val(st.todayStatus) + val(status))
        );
        return { ...st, todayStatus: status, presentDays: nextDays };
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
    const member: ClinicStaffMember = {
      id: `cln-stf-${Date.now()}`,
      name: form.name.trim(),
      role: form.role,
      phone: form.phone.trim(),
      shiftTiming: form.shiftTiming.trim() || '09:00 AM – 06:00 PM',
      monthlySalary: Number(form.monthlySalary) || 0,
      presentDays: 1,
      workingDays: Math.max(1, Number(form.workingDays) || 26),
      todayStatus: 'Not Marked',
      joinedDate: todayISODate(),
    };
    updateClinicData((prev) => ({ ...prev, staff: [member, ...prev.staff] }));
    pushToast(`Added ${member.name} (${member.role})`, 'success');
    setModalOpen(false);
    setForm({
      name: '',
      role: 'Nurse',
      phone: '',
      shiftTiming: '09:00 AM – 06:00 PM',
      monthlySalary: 16000,
      workingDays: 26,
    });
  };

  const totalAccrued = clinicData.staff.reduce(
    (s, st) => s + Math.round((st.monthlySalary / Math.max(1, st.workingDays)) * st.presentDays),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Users className="w-6 h-6 text-emerald-400" />
            Clinic Staff Payroll
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track daily attendance and pro-rata salary for Receptionist, Nurse, Compounder, and Lab Staff.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Clinic Staff
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Clinic Staff</div>
          <div className="font-display text-2xl font-bold text-white mt-1 tabular-nums">
            {clinicData.staff.length}
          </div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Present Today</div>
          <div className="font-display text-2xl font-bold text-emerald-300 mt-1 tabular-nums">
            {clinicData.staff.filter((s) => s.todayStatus === 'Present').length}
          </div>
        </div>
        <div className={`${CLINIC_CARD_CLS} p-4`}>
          <div className="text-xs text-slate-400">Accrued Monthly Payroll</div>
          <div className="font-display text-2xl font-bold text-amber-300 mt-1 tabular-nums">
            {formatINR(totalAccrued)}
          </div>
        </div>
      </div>

      <div className={`${CLINIC_CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
              <tr>
                <th className="px-4 py-3.5">Staff Member</th>
                <th className="px-4 py-3.5">Shift &amp; Phone</th>
                <th className="px-4 py-3.5">Today&apos;s Attendance</th>
                <th className="px-4 py-3.5 text-right">Days Worked</th>
                <th className="px-4 py-3.5 text-right">Salary</th>
                <th className="px-4 py-3.5 text-right">Accrued</th>
                <th className="px-4 py-3.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {clinicData.staff.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-slate-400 text-sm">
                    No clinic staff members added yet.
                  </td>
                </tr>
              ) : (
                clinicData.staff.map((st) => {
                  const accrued = Math.round(
                    (st.monthlySalary / Math.max(1, st.workingDays)) * st.presentDays
                  );
                  return (
                    <tr key={st.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white text-sm">{st.name}</div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-400/25 text-[11px]">
                          {st.role}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-300">
                        <div>{st.shiftTiming}</div>
                        <div className="font-mono text-slate-400">+91 {st.phone}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="inline-flex items-center gap-1">
                          {(['Present', 'Half-Day', 'Absent'] as const).map((status) => (
                            <button
                              key={status}
                              type="button"
                              onClick={() => markAttendance(st.id, status)}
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
                        {formatINR(st.monthlySalary)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-emerald-300 tabular-nums">
                        {formatINR(accrued)}
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            updateClinicData((prev) => ({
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
              <h3 className="font-display font-bold text-lg text-white">Add Clinic Staff</h3>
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
                  className={CLINIC_INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Role</label>
                  <select
                    value={form.role}
                    onChange={(e) =>
                      setForm({ ...form, role: e.target.value as ClinicStaffMember['role'] })
                    }
                    className={CLINIC_INPUT_CLS}
                  >
                    {CLINIC_ROLES.map((r) => (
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
                    className={CLINIC_INPUT_CLS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Shift Timing</label>
                <input
                  value={form.shiftTiming}
                  onChange={(e) => setForm({ ...form, shiftTiming: e.target.value })}
                  className={CLINIC_INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.monthlySalary}
                    onChange={(e) =>
                      setForm({ ...form, monthlySalary: Number(e.target.value) || 0 })
                    }
                    className={CLINIC_INPUT_CLS}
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
                    className={CLINIC_INPUT_CLS}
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
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                >
                  Save Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
