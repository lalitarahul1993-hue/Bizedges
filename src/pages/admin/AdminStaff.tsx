import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Plus,
  Printer,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { AttendanceRecord, SalarySlip, Shop, StaffMember } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, formatINR, formatTime12h, todayISODate } from '../../utils/formatters';

interface AdminStaffProps {
  shop: Shop;
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  salarySlips: SalarySlip[];
}

export function AdminStaff({ shop, staff, attendance, salarySlips }: AdminStaffProps) {
  const {
    addStaffMember,
    deleteStaffMember,
    markAttendanceManual,
    generateSalarySlip,
    updateSalarySlipStatus,
    triggerPrintSalarySlip,
  } = useApp();

  const [subTab, setSubTab] = useState<'directory' | 'attendance' | 'payroll'>('directory');
  const [showAddModal, setShowAddModal] = useState(false);
  const [showSlipModal, setShowSlipModal] = useState(false);

  // Add Staff Form
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleTitle, setRoleTitle] = useState('Billing & Sales Executive');
  const [monthlySalary, setMonthlySalary] = useState('15000');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('staff123');

  // Attendance date filter
  const [selectedDate, setSelectedDate] = useState<string>('all');

  // Generate Salary Slip Form
  const [slipStaffId, setSlipStaffId] = useState(staff[0]?.id || '');
  const [slipMonthLabel, setSlipMonthLabel] = useState('December 2026');
  const [slipMonthKey, setSlipMonthKey] = useState('2026-12');
  const [workingDays, setWorkingDays] = useState('26');
  const [daysWorked, setDaysWorked] = useState('25');
  const [deductions, setDeductions] = useState('0');
  const [bonus, setBonus] = useState('500');

  const today = todayISODate();

  const staffById = useMemo(() => {
    const map = new Map<string, StaffMember>();
    staff.forEach((s) => map.set(s.id, s));
    return map;
  }, [staff]);

  const filteredAttendance = useMemo(() => {
    const sorted = [...attendance].sort((a, b) => b.date.localeCompare(a.date));
    if (selectedDate === 'today') return sorted.filter((a) => a.date === today);
    if (selectedDate === 'all') return sorted;
    return sorted.filter((a) => a.date === selectedDate);
  }, [attendance, selectedDate, today]);

  const handleAddStaff = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !loginId.trim()) return;
    addStaffMember({
      shopId: shop.id,
      name: name.trim(),
      phone: phone.trim(),
      roleTitle: roleTitle.trim() || 'Store Staff',
      monthlySalary: Math.max(0, Number(monthlySalary) || 0),
      loginId: loginId.trim().toLowerCase(),
      password: password.trim() || 'staff123',
    });
    setName('');
    setPhone('');
    setLoginId('');
    setMonthlySalary('15000');
    setShowAddModal(false);
  };

  const handleCreateSlip = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = slipStaffId || staff[0]?.id;
    if (!targetId) return;
    generateSalarySlip({
      shopId: shop.id,
      staffId: targetId,
      monthLabel: slipMonthLabel.trim() || 'December 2026',
      monthKey: slipMonthKey,
      workingDays: Math.max(1, Number(workingDays) || 26),
      daysWorked: Math.max(0, Number(daysWorked) || 0),
      deductions: Math.max(0, Number(deductions) || 0),
      bonus: Math.max(0, Number(bonus) || 0),
    });
    setShowSlipModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('directory')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'directory' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Staff Directory ({staff.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('attendance')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'attendance' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            Attendance Logs
          </button>
          <button
            type="button"
            onClick={() => setSubTab('payroll')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'payroll' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Salary Slips ({salarySlips.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'payroll' ? (
            <button
              type="button"
              disabled={staff.length === 0}
              onClick={() => {
                if (!slipStaffId && staff[0]) setSlipStaffId(staff[0].id);
                setShowSlipModal(true);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg disabled:bg-slate-300 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Generate Salary Slip
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Staff Member
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: Staff Directory */}
      {subTab === 'directory' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Staff Name &amp; Role</th>
                  <th className="py-3 px-4 font-medium">Phone</th>
                  <th className="py-3 px-4 font-medium">Staff Login Credentials</th>
                  <th className="py-3 px-4 font-medium text-right">Monthly Salary</th>
                  <th className="py-3 px-4 font-medium">Today&apos;s Status</th>
                  <th className="py-3 px-4 font-medium text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {staff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-sm text-slate-500">
                      No staff members added yet. Add your first counter helper or billing executive.
                    </td>
                  </tr>
                ) : (
                  staff.map((member) => {
                    const todayRec = attendance.find(
                      (a) => a.staffId === member.id && a.date === today
                    );
                    return (
                      <tr key={member.id} className="hover:bg-slate-50/60">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{member.name}</div>
                          <div className="text-xs text-slate-500">{member.roleTitle}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          +91 {member.phone}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          <div>ID: {member.loginId}</div>
                          <div className="text-[11px] text-slate-400">Pass: {member.password}</div>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatINR(member.monthlySalary)}
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          {todayRec ? (
                            <span
                              className={`font-semibold ${
                                todayRec.status === 'absent'
                                  ? 'text-rose-700'
                                  : todayRec.status === 'half_day'
                                    ? 'text-amber-700'
                                    : 'text-emerald-700'
                              }`}
                            >
                              {todayRec.status === 'present'
                                ? `Present (${formatTime12h(todayRec.checkIn)})`
                                : todayRec.status === 'half_day'
                                  ? 'Half Day'
                                  : 'Absent'}
                            </span>
                          ) : (
                            <span className="text-slate-400">Not checked in yet</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => deleteStaffMember(member.id)}
                            aria-label={`Remove ${member.name}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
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
      )}

      {/* TAB 2: Attendance Logs */}
      {subTab === 'attendance' && (
        <div className="space-y-5">
          {/* Quick Today's Roll Call */}
          <div className="bg-white border border-slate-200 rounded-xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Today&apos;s Attendance Roll Call ({formatDateIN(today)})
                </h3>
                <p className="text-xs text-slate-500">
                  Updates live when staff tap Check-In / Check-Out on their phones, or mark manually below
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {staff.map((member) => {
                const rec = attendance.find((a) => a.staffId === member.id && a.date === today);
                return (
                  <div
                    key={member.id}
                    className="border border-slate-200 rounded-lg p-3.5 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="font-semibold text-sm text-slate-900">{member.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {rec?.checkIn
                          ? `In: ${formatTime12h(rec.checkIn)}${rec.checkOut ? ` · Out: ${formatTime12h(rec.checkOut)}` : ' · On Duty'}`
                          : rec?.status === 'absent'
                            ? 'Marked Absent'
                            : 'Awaiting Check-In'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {(['present', 'half_day', 'absent'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => markAttendanceManual(shop.id, member.id, today, st)}
                          className={`flex-1 py-1 text-[11px] font-medium rounded-md border transition-colors ${
                            rec?.status === st
                              ? st === 'present'
                                ? 'bg-emerald-600 text-white border-emerald-600'
                                : st === 'half_day'
                                  ? 'bg-amber-600 text-white border-amber-600'
                                  : 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          {st === 'present' ? 'Present' : st === 'half_day' ? 'Half Day' : 'Absent'}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Complete Attendance History Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Complete Attendance History
              </h3>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setSelectedDate('today')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    selectedDate === 'today' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedDate('all')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md ${
                    selectedDate === 'all' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  All Days
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                    <th className="py-3 px-4 font-medium">Date</th>
                    <th className="py-3 px-4 font-medium">Staff Member</th>
                    <th className="py-3 px-4 font-medium">Check-In</th>
                    <th className="py-3 px-4 font-medium">Check-Out</th>
                    <th className="py-3 px-4 font-medium text-right">Total Hours</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm tabular-nums">
                  {filteredAttendance.map((rec) => {
                    const member = staffById.get(rec.staffId);
                    return (
                      <tr key={rec.id} className="hover:bg-slate-50/60">
                        <td className="py-3 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                          {formatDateIN(rec.date)}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {member?.name || 'Staff Member'}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {formatTime12h(rec.checkIn)}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs text-slate-700">
                          {rec.checkOut ? formatTime12h(rec.checkOut) : rec.checkIn ? 'Active' : '--:--'}
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-xs text-slate-800">
                          {rec.totalHours > 0 ? `${rec.totalHours.toFixed(1)} hrs` : '-'}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              rec.status === 'present'
                                ? 'text-emerald-700'
                                : rec.status === 'half_day'
                                  ? 'text-amber-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {rec.status === 'present'
                              ? 'Present'
                              : rec.status === 'half_day'
                                ? 'Half Day'
                                : 'Absent'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {filteredAttendance.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-sm text-slate-500">
                        No attendance logs found for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Monthly Salary Slips */}
      {subTab === 'payroll' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Staff Member</th>
                  <th className="py-3 px-4 font-medium">Month</th>
                  <th className="py-3 px-3 font-medium text-right">Basic (₹)</th>
                  <th className="py-3 px-3 font-medium text-right">Days Worked</th>
                  <th className="py-3 px-3 font-medium text-right">Deductions</th>
                  <th className="py-3 px-3 font-medium text-right">Net Payable</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm tabular-nums">
                {salarySlips.map((slip) => {
                  const member = staffById.get(slip.staffId);
                  return (
                    <tr key={slip.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 font-semibold text-slate-900">
                        {member?.name || 'Staff Member'}
                        <div className="text-xs font-normal text-slate-500">{member?.roleTitle}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-700 whitespace-nowrap">
                        {slip.monthLabel}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-700">
                        {formatINR(slip.basicSalary)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-700">
                        {slip.daysWorked} / {slip.workingDays}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-rose-700">
                        {slip.deductions > 0 ? `-${formatINR(slip.deductions)}` : '₹0'}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                        {formatINR(slip.netPayable)}
                      </td>
                      <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                        <span
                          className={`font-semibold capitalize ${
                            slip.status === 'paid'
                              ? 'text-emerald-700'
                              : slip.status === 'approved'
                                ? 'text-indigo-700'
                                : 'text-amber-700'
                          }`}
                        >
                          {slip.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {slip.status !== 'paid' && (
                            <button
                              type="button"
                              onClick={() => updateSalarySlipStatus(slip.id, 'paid')}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-50 border border-slate-200 rounded-md"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Mark Paid
                            </button>
                          )}
                          {member && (
                            <button
                              type="button"
                              onClick={() => triggerPrintSalarySlip(slip, shop, member)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Print
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {salarySlips.length === 0 && (
                  <tr>
                    <td colSpan={8} className="py-10 text-center text-sm text-slate-500">
                      No salary slips generated yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add Staff Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add staff member"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">Add Staff Member</h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddStaff} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Prakash Yadav"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Salary (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={monthlySalary}
                    onChange={(e) => setMonthlySalary(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Role / Designation</label>
                <input
                  type="text"
                  value={roleTitle}
                  onChange={(e) => setRoleTitle(e.target.value)}
                  placeholder="Billing Counter / Store Helper"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Staff Login ID</label>
                  <input
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="prakash@sharma"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  Save Staff
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Generate Salary Slip Modal */}
      {showSlipModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Generate salary slip"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                Generate Monthly Salary Slip
              </h3>
              <button
                type="button"
                onClick={() => setShowSlipModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSlip} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Staff Member</label>
                <select
                  value={slipStaffId}
                  onChange={(e) => setSlipStaffId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name} (Basic {formatINR(st.monthlySalary)})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Month Label</label>
                  <input
                    type="text"
                    value={slipMonthLabel}
                    onChange={(e) => setSlipMonthLabel(e.target.value)}
                    placeholder="December 2026"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Month Key</label>
                  <input
                    type="month"
                    value={slipMonthKey}
                    onChange={(e) => setSlipMonthKey(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Working Days</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={workingDays}
                    onChange={(e) => setWorkingDays(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Days Worked</label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="31"
                    value={daysWorked}
                    onChange={(e) => setDaysWorked(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Bonus / Incentive (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={bonus}
                    onChange={(e) => setBonus(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Deductions / Advance (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={deductions}
                    onChange={(e) => setDeductions(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowSlipModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  Approve &amp; Generate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
