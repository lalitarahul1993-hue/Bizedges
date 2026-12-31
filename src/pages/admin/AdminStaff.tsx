import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  FileSpreadsheet,
  MapPin,
  Plus,
  Printer,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { AttendanceRecord, SalarySlip, Shop, StaffMember } from '../../types';
import { useApp } from '../../context/AppContext';
import { useFirebaseSync } from '../../context/FirebaseSyncContext';
import {
  formatDateIN,
  formatINR,
  formatTime12h,
  getEffectiveLateInfo,
  todayISODate,
} from '../../utils/formatters';
import { AdminStaffOps } from './AdminStaffOps';

interface AdminStaffProps {
  shop: Shop;
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  salarySlips: SalarySlip[];
  initialSubTab?: 'directory' | 'attendance' | 'payroll' | 'ops';
}

export function AdminStaff({
  shop,
  staff,
  attendance,
  salarySlips,
  initialSubTab = 'directory',
}: AdminStaffProps) {
  const {
    addStaffMember,
    updateStaffMember,
    deleteStaffMember,
    generateSalarySlip,
    updateSalarySlipStatus,
    triggerPrintSalarySlip,
    leaveRequests,
    regularizationRequests,
    staffClaims,
  } = useApp();
  const {
    firebaseUser,
    isOnline,
    ownerSyncKeys,
    staffSyncError,
    staffSyncBusy,
    retryStaffSyncChannel,
  } = useFirebaseSync();
  const autoRetriedShopRef = useRef<string | null>(null);

  const [subTab, setSubTab] = useState<'directory' | 'attendance' | 'payroll' | 'ops'>(initialSubTab);

  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Retry staff sync channel once cleanly when Admin opens Staff Directory
  useEffect(() => {
    if (!firebaseUser || !isOnline || ownerSyncKeys[shop.id]) return;
    if (autoRetriedShopRef.current === shop.id) return;
    autoRetriedShopRef.current = shop.id;
    void retryStaffSyncChannel(shop.id);
  }, [firebaseUser, isOnline, ownerSyncKeys, shop.id, retryStaffSyncChannel]);

  const pendingOpsCount = useMemo(
    () =>
      leaveRequests.filter((r) => r.shopId === shop.id && r.status === 'pending').length +
      regularizationRequests.filter((r) => r.shopId === shop.id && r.status === 'pending').length +
      staffClaims.filter((c) => c.shopId === shop.id && c.status === 'pending').length,
    [leaveRequests, regularizationRequests, staffClaims, shop.id]
  );
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [editingStaffId, setEditingStaffId] = useState<string | null>(null);
  const [staffError, setStaffError] = useState('');
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [proofRecordId, setProofRecordId] = useState<string | null>(null);
  const proofRecord = useMemo(
    () => (proofRecordId ? attendance.find((a) => a.id === proofRecordId) || null : null),
    [proofRecordId, attendance]
  );

  // Add / Edit Staff Form (with Shift Check-In/Out, Late Penalty & Hourly Overtime Rate)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [roleTitle, setRoleTitle] = useState('Billing & Sales Executive');
  const [department, setDepartment] = useState('Operations');
  const [monthlySalary, setMonthlySalary] = useState('15000');
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('staff123');
  const [shiftCheckIn, setShiftCheckIn] = useState('09:30');
  const [shiftCheckOut, setShiftCheckOut] = useState('18:30');
  const [lateGraceMinutes, setLateGraceMinutes] = useState('10');
  const [latePenaltyAmount, setLatePenaltyAmount] = useState('100');
  const [overtimeRatePerHour, setOvertimeRatePerHour] = useState('150');

  // Attendance filter
  const [selectedDate, setSelectedDate] = useState<string>('all');

  // Salary Slip Generator state
  const currentMonthKey = todayISODate().slice(0, 7);
  const defaultMonthLabel = new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });
  const [slipStaffId, setSlipStaffId] = useState(staff[0]?.id || '');
  const [slipMonthLabel, setSlipMonthLabel] = useState(defaultMonthLabel);
  const [slipMonthKey, setSlipMonthKey] = useState(currentMonthKey);
  const [workingDays, setWorkingDays] = useState('26');
  const [daysWorked, setDaysWorked] = useState('0');
  const [lateDays, setLateDays] = useState('0');
  const [latePenaltyTotal, setLatePenaltyTotal] = useState('0');
  const [overtimeHoursTotal, setOvertimeHoursTotal] = useState('0');
  const [overtimePayTotal, setOvertimePayTotal] = useState('0');
  const [deductions, setDeductions] = useState('0');
  const [bonus, setBonus] = useState('0');

  const today = todayISODate();

  const staffById = useMemo(() => {
    const map = new Map<string, StaffMember>();
    staff.forEach((s) => map.set(s.id, s));
    return map;
  }, [staff]);

  // Auto-calculate real attendance metrics (days worked, late penalty, overtime pay) when generating salary slip
  useEffect(() => {
    if (!showSlipModal) return;
    const targetId = slipStaffId || staff[0]?.id;
    if (!targetId) return;

    const monthLogs = attendance.filter(
      (a) => a.staffId === targetId && a.date.startsWith(slipMonthKey)
    );
    const worked = monthLogs.reduce((sum, rec) => {
      if (rec.status === 'present') return sum + 1;
      if (rec.status === 'half_day') return sum + 0.5;
      return sum;
    }, 0);
    const targetMember = staffById.get(targetId);
    const lates = monthLogs.filter(
      (r) => getEffectiveLateInfo(r, targetMember).lateMinutes > 0
    ).length;
    const penaltySum = monthLogs.reduce(
      (sum, r) => sum + getEffectiveLateInfo(r, targetMember).latePenalty,
      0
    );
    const otHours =
      Math.round(monthLogs.reduce((sum, r) => sum + (r.overtimeHours || 0), 0) * 100) / 100;
    const otPay = monthLogs.reduce((sum, r) => sum + (r.overtimePay || 0), 0);

    setDaysWorked(String(worked));
    setLateDays(String(lates));
    setLatePenaltyTotal(String(penaltySum));
    setOvertimeHoursTotal(String(otHours));
    setOvertimePayTotal(String(otPay));
  }, [showSlipModal, slipStaffId, slipMonthKey, attendance, staff, staffById]);

  const filteredAttendance = useMemo(() => {
    const sorted = [...attendance].sort((a, b) => b.date.localeCompare(a.date));
    if (selectedDate === 'today') return sorted.filter((a) => a.date === today);
    return sorted;
  }, [attendance, selectedDate, today]);

  const openAddStaff = () => {
    setEditingStaffId(null);
    setStaffError('');
    setName('');
    setPhone('');
    setRoleTitle(
      shop.category === 'Company, SME & Factory' ? 'Production / Sales Executive' : 'Billing & Sales Executive'
    );
    setDepartment(shop.category === 'Company, SME & Factory' ? 'Production Floor' : 'Counter / Operations');
    setMonthlySalary('15000');
    setLoginId('');
    setPassword('staff123');
    setShiftCheckIn('09:30');
    setShiftCheckOut('18:30');
    setLateGraceMinutes('10');
    setLatePenaltyAmount('100');
    setOvertimeRatePerHour('150');
    setShowStaffModal(true);
  };

  const openEditStaff = (m: StaffMember) => {
    setEditingStaffId(m.id);
    setStaffError('');
    setName(m.name);
    setPhone(m.phone);
    setRoleTitle(m.roleTitle);
    setDepartment(m.department || 'Operations');
    setMonthlySalary(String(m.monthlySalary));
    setLoginId(m.loginId);
    setPassword(m.password);
    setShiftCheckIn(m.shiftCheckIn || '09:30');
    setShiftCheckOut(m.shiftCheckOut || '18:30');
    setLateGraceMinutes(String(m.lateGraceMinutes ?? 10));
    setLatePenaltyAmount(String(m.latePenaltyAmount ?? 100));
    setOvertimeRatePerHour(String(m.overtimeRatePerHour ?? 150));
    setShowStaffModal(true);
  };

  const handleSaveStaff = (e: React.FormEvent) => {
    e.preventDefault();
    setStaffError('');
    if (!name.trim() || !phone.trim() || !loginId.trim()) {
      setStaffError('Please enter staff name, mobile number, and login ID.');
      return;
    }

    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      roleTitle: roleTitle.trim() || 'Store Staff',
      department: department.trim() || 'Operations',
      monthlySalary: Math.max(0, Number(monthlySalary) || 0),
      loginId: loginId.trim().toLowerCase(),
      password: password.trim() || 'staff123',
      shiftCheckIn,
      shiftCheckOut,
      lateGraceMinutes: Math.max(0, Number(lateGraceMinutes) || 0),
      latePenaltyAmount: Math.max(0, Number(latePenaltyAmount) || 0),
      overtimeRatePerHour: Math.max(0, Number(overtimeRatePerHour) || 0),
    };

    if (editingStaffId) {
      updateStaffMember(editingStaffId, payload);
      setShowStaffModal(false);
    } else {
      const res = addStaffMember({ shopId: shop.id, ...payload });
      if (!res.ok) {
        setStaffError(res.error || 'Could not add staff member.');
        return;
      }
      setShowStaffModal(false);
    }
  };

  const previewNetPayable = useMemo(() => {
    const member = staffById.get(slipStaffId || staff[0]?.id || '');
    const basic = member?.monthlySalary || 0;
    const wDays = Math.max(1, Number(workingDays) || 26);
    const dWorked = Math.max(0, Number(daysWorked) || 0);
    const proRata = Math.round((basic / wDays) * dWorked);
    return Math.max(
      0,
      proRata +
        (Number(overtimePayTotal) || 0) +
        (Number(bonus) || 0) -
        (Number(latePenaltyTotal) || 0) -
        (Number(deductions) || 0)
    );
  }, [
    staffById,
    slipStaffId,
    staff,
    workingDays,
    daysWorked,
    overtimePayTotal,
    bonus,
    latePenaltyTotal,
    deductions,
  ]);

  const handleCreateSlip = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = slipStaffId || staff[0]?.id;
    if (!targetId) return;
    generateSalarySlip({
      shopId: shop.id,
      staffId: targetId,
      monthLabel: slipMonthLabel.trim() || defaultMonthLabel,
      monthKey: slipMonthKey,
      workingDays: Math.max(1, Number(workingDays) || 26),
      daysWorked: Math.max(0, Number(daysWorked) || 0),
      lateDays: Math.max(0, Number(lateDays) || 0),
      latePenaltyTotal: Math.max(0, Number(latePenaltyTotal) || 0),
      overtimeHoursTotal: Math.max(0, Number(overtimeHoursTotal) || 0),
      overtimePayTotal: Math.max(0, Number(overtimePayTotal) || 0),
      deductions: Math.max(0, Number(deductions) || 0),
      bonus: Math.max(0, Number(bonus) || 0),
    });
    setShowSlipModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Non-blocking Staff Cloud Sync Retry Strip */}
      {firebaseUser && !ownerSyncKeys[shop.id] && staffSyncError && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3">
          <div className="flex items-start gap-2 text-xs text-amber-950 min-w-0">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
            <div className="min-w-0">
              <div className="font-semibold">Staff live sync channel needs initialization</div>
              <div className="text-[11px] text-amber-800 break-words">{staffSyncError}</div>
            </div>
          </div>
          <button
            type="button"
            disabled={staffSyncBusy}
            onClick={() => void retryStaffSyncChannel(shop.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${staffSyncBusy ? 'animate-spin' : ''}`} />
            {staffSyncBusy ? 'Connecting...' : 'Retry Sync'}
          </button>
        </div>
      )}

      {/* Pending Approvals Alert Strip */}
      {pendingOpsCount > 0 && subTab !== 'ops' && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-rose-900">
            <ClipboardCheck className="w-4 h-4 text-rose-600 shrink-0" />
            <span>
              {pendingOpsCount} pending staff request{pendingOpsCount === 1 ? '' : 's'} waiting for your approval
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSubTab('ops')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg whitespace-nowrap"
          >
            Review &amp; Accept / Decline
          </button>
        </div>
      )}

      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-full sm:w-auto">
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
            Live Attendance ({attendance.length})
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
          <button
            type="button"
            onClick={() => setSubTab('ops')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'ops' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            Requests &amp; Ops
            {pendingOpsCount > 0 && (
              <span className="ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-600 text-white">
                {pendingOpsCount}
              </span>
            )}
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
              onClick={openAddStaff}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap"
            >
              <UserPlus className="w-3.5 h-3.5" />
              Add Staff Member
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: Staff Directory with Shift Timing, Late Penalty & Overtime Rate */}
      {subTab === 'directory' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Staff Name &amp; Role</th>
                  <th className="py-3 px-4 font-medium">Login Credentials</th>
                  <th className="py-3 px-4 font-medium">Shift Timing</th>
                  <th className="py-3 px-4 font-medium">Late Penalty / Overtime</th>
                  <th className="py-3 px-4 font-medium text-right">Monthly Salary</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {staff.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                      No staff members added yet. Add staff with their shift Check-In/Check-Out
                      timing, late penalty, and hourly overtime rate.
                    </td>
                  </tr>
                ) : (
                  staff.map((member) => (
                    <tr key={member.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{member.name}</div>
                        <div className="text-xs text-slate-500">
                          {member.roleTitle}
                          {member.department ? ` · ${member.department}` : ''} · +91 {member.phone}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        <div>ID: {member.loginId}</div>
                        <div className="text-[11px] text-slate-400">Pass: {member.password}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-800 whitespace-nowrap tabular-nums">
                        <div>
                          {formatTime12h(member.shiftCheckIn)} – {formatTime12h(member.shiftCheckOut)}
                        </div>
                        <div className="text-[11px] text-slate-500 font-sans">
                          Grace: {member.lateGraceMinutes} min
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs whitespace-nowrap tabular-nums">
                        <div className="text-rose-700 font-medium">
                          Late: -{formatINR(member.latePenaltyAmount)}/day
                        </div>
                        <div className="text-emerald-700 font-medium">
                          Overtime: +{formatINR(member.overtimeRatePerHour)}/hr
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatINR(member.monthlySalary)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditStaff(member)}
                            aria-label={`Edit ${member.name}`}
                            className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteStaffMember(member.id)}
                            aria-label={`Remove ${member.name}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Live Staff-Marked Attendance Logs (Strictly NO Automatic Attendance) */}
      {subTab === 'attendance' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Staff-Verified Attendance Logs (Live Photo &amp; GPS)
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Attendance is recorded strictly when staff check in and check out with live selfie &amp;
                GPS location — never marked automatically.
              </p>
            </div>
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
                  <th className="py-3 px-4 font-medium">Date &amp; Staff</th>
                  <th className="py-3 px-3 font-medium">Check-In / Late</th>
                  <th className="py-3 px-3 font-medium">Check-Out / Overtime</th>
                  <th className="py-3 px-3 font-medium text-right">Hours</th>
                  <th className="py-3 px-3 font-medium">Live Proof</th>
                  <th className="py-3 px-4 font-medium text-right">GPS Location</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm tabular-nums">
                {filteredAttendance.map((rec) => {
                  const member = staffById.get(rec.staffId);
                  const lateInfo = getEffectiveLateInfo(rec, member);
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">
                          {member?.name || 'Staff Member'}
                        </div>
                        <div className="text-xs text-slate-500">{formatDateIN(rec.date)}</div>
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <div className="font-mono font-medium text-slate-800">
                          {formatTime12h(rec.checkIn)}
                        </div>
                        {lateInfo.lateMinutes > 0 ? (
                          <div className="text-[11px] text-rose-700 font-medium">
                            {lateInfo.lateMinutes}m late (-{formatINR(lateInfo.latePenalty)})
                          </div>
                        ) : (
                          <div className="text-[11px] text-emerald-700">On time</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-xs whitespace-nowrap">
                        <div className="font-mono font-medium text-slate-800">
                          {rec.checkOut ? formatTime12h(rec.checkOut) : 'On Duty'}
                        </div>
                        {rec.overtimeHours > 0 ? (
                          <div className="text-[11px] text-emerald-700 font-medium">
                            +{rec.overtimeHours}h OT (+{formatINR(rec.overtimePay)})
                          </div>
                        ) : (
                          <div className="text-[11px] text-slate-400">No overtime</div>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-slate-800 whitespace-nowrap">
                        {rec.totalHours > 0 ? `${rec.totalHours.toFixed(1)}h` : '-'}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <div className="flex items-center -space-x-1.5">
                            {rec.checkInPhoto ? (
                              <img
                                src={rec.checkInPhoto}
                                alt="Check-in selfie"
                                onClick={() => setProofRecordId(rec.id)}
                                className="w-8 h-8 rounded-md object-cover border-2 border-white shadow-xs cursor-pointer"
                              />
                            ) : (
                              <span className="w-8 h-8 rounded-md bg-slate-100 border border-slate-200 flex items-center justify-center text-[10px] text-slate-400">
                                —
                              </span>
                            )}
                            {rec.checkOutPhoto && (
                              <img
                                src={rec.checkOutPhoto}
                                alt="Check-out selfie"
                                onClick={() => setProofRecordId(rec.id)}
                                className="w-8 h-8 rounded-md object-cover border-2 border-white shadow-xs cursor-pointer"
                              />
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setProofRecordId(rec.id)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            View Proof
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right text-xs text-slate-600 max-w-[200px] truncate">
                        {rec.checkInLocation?.address || 'Captured'}
                      </td>
                    </tr>
                  );
                })}
                {filteredAttendance.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                      No staff attendance marked yet. Records appear here automatically once staff
                      mark Check-In from their dashboard with live photo and GPS.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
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
                  <th className="py-3 px-4 font-medium">Staff &amp; Month</th>
                  <th className="py-3 px-3 font-medium text-right">Basic (₹)</th>
                  <th className="py-3 px-3 font-medium text-right">Days</th>
                  <th className="py-3 px-3 font-medium text-right">Overtime (+)</th>
                  <th className="py-3 px-3 font-medium text-right">Late Penalty (-)</th>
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
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">
                          {member?.name || 'Staff Member'}
                        </div>
                        <div className="text-xs text-slate-500">{slip.monthLabel}</div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-700">
                        {formatINR(slip.basicSalary)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-slate-700">
                        {slip.daysWorked}/{slip.workingDays}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-emerald-700">
                        +{formatINR(slip.overtimePayTotal)}
                        <div className="text-[10px] text-slate-400">{slip.overtimeHoursTotal}h</div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs text-rose-700">
                        -{formatINR(slip.latePenaltyTotal)}
                        <div className="text-[10px] text-slate-400">{slip.lateDays} late</div>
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
                    <td colSpan={8} className="py-12 text-center text-sm text-slate-500">
                      No salary slips generated yet. Generate one using real staff attendance,
                      overtime hours, and late penalties.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: Staff Approvals, Tasks, EOD Reports & Notices */}
      {subTab === 'ops' && <AdminStaffOps shop={shop} staff={staff} />}

      {/* Add / Edit Staff Modal with Shift Timing, Late Penalty & Hourly Overtime */}
      {showStaffModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingStaffId ? 'Edit staff member' : 'Add staff member'}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingStaffId ? 'Edit Staff Member & Shift Rules' : 'Add Staff Member & Shift Rules'}
              </h3>
              <button
                type="button"
                onClick={() => setShowStaffModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>
            <form onSubmit={handleSaveStaff} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Prakash Yadav"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role / Designation</label>
                  <input
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    placeholder="Billing / Supervisor"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => setDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Counter / Operations">Counter / Operations</option>
                    <option value="Sales & CRM">Sales &amp; CRM</option>
                    <option value="Production Floor">Production Floor</option>
                    <option value="Warehouse & Dispatch">Warehouse &amp; Dispatch</option>
                    <option value="Quality Control">Quality Control</option>
                    <option value="Accounts & HR">Accounts &amp; HR</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Monthly Salary (₹) *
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

              {/* Shift Check-In & Check-Out Timing */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3.5">
                <div className="text-xs font-semibold text-slate-900">
                  Shift Timing, Late Penalty &amp; Hourly Overtime
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Shift Check-In Time *
                    </label>
                    <input
                      type="time"
                      value={shiftCheckIn}
                      onChange={(e) => setShiftCheckIn(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Shift Check-Out Time *
                    </label>
                    <input
                      type="time"
                      value={shiftCheckOut}
                      onChange={(e) => setShiftCheckOut(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Grace Period (min)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={lateGraceMinutes}
                      onChange={(e) => setLateGraceMinutes(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Late Penalty (₹/late)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={latePenaltyAmount}
                      onChange={(e) => setLatePenaltyAmount(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Overtime Rate (₹/hr)
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={overtimeRatePerHour}
                      onChange={(e) => setOvertimeRatePerHour(e.target.value)}
                      className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Staff Login ID *</label>
                  <input
                    type="text"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="prakash@shop"
                    disabled={Boolean(editingStaffId)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password *</label>
                  <input
                    type="text"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              {staffError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {staffError}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowStaffModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  {editingStaffId ? 'Update Staff' : 'Save Staff'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance Proof Inspection Modal (Live Photo + Live GPS Map Link) */}
      {proofRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Live attendance verification proof"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  {staffById.get(proofRecord.staffId)?.name || 'Staff'} · {formatDateIN(proofRecord.date)}
                </h3>
                <p className="text-xs text-slate-500">Live Photo &amp; GPS Location Proof</p>
              </div>
              <button
                type="button"
                onClick={() => setProofRecordId(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-100"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Check-In Proof */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">Check-In Proof</span>
                  <span className="font-mono text-slate-700">{formatTime12h(proofRecord.checkIn)}</span>
                </div>
                {proofRecord.checkInPhoto ? (
                  <img
                    src={proofRecord.checkInPhoto}
                    alt="Live check-in selfie"
                    className="w-full aspect-[4/3] object-cover"
                  />
                ) : (
                  <div className="aspect-[4/3] flex items-center justify-center text-xs text-slate-400 bg-slate-50">
                    No photo captured
                  </div>
                )}
                {proofRecord.checkInLocation && (
                  <div className="p-3 text-xs space-y-1">
                    <div className="flex items-start gap-1.5 text-slate-800">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700 mt-0.5 shrink-0" />
                      <span>{proofRecord.checkInLocation.address}</span>
                    </div>
                    {proofRecord.checkInLocation.lat !== 0 || proofRecord.checkInLocation.lng !== 0 ? (
                      <a
                        href={`https://www.google.com/maps?q=${proofRecord.checkInLocation.lat},${proofRecord.checkInLocation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-indigo-700 font-semibold hover:underline"
                      >
                        Open Exact GPS Pin →
                      </a>
                    ) : null}
                  </div>
                )}
              </div>

              {/* Check-Out Proof */}
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">Check-Out Proof</span>
                  <span className="font-mono text-slate-700">
                    {proofRecord.checkOut ? formatTime12h(proofRecord.checkOut) : 'Pending'}
                  </span>
                </div>
                {proofRecord.checkOutPhoto ? (
                  <img
                    src={proofRecord.checkOutPhoto}
                    alt="Live check-out selfie"
                    className="w-full aspect-[4/3] object-cover"
                  />
                ) : (
                  <div className="aspect-[4/3] flex items-center justify-center text-xs text-slate-400 bg-slate-50">
                    Staff has not checked out yet
                  </div>
                )}
                {proofRecord.checkOutLocation && (
                  <div className="p-3 text-xs space-y-1">
                    <div className="flex items-start gap-1.5 text-slate-800">
                      <MapPin className="w-3.5 h-3.5 text-indigo-700 mt-0.5 shrink-0" />
                      <span>{proofRecord.checkOutLocation.address}</span>
                    </div>
                    {proofRecord.checkOutLocation.lat !== 0 || proofRecord.checkOutLocation.lng !== 0 ? (
                      <a
                        href={`https://www.google.com/maps?q=${proofRecord.checkOutLocation.lat},${proofRecord.checkOutLocation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block text-indigo-700 font-semibold hover:underline"
                      >
                        Open Exact GPS Pin →
                      </a>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Generate Salary Slip Modal (Auto-filled from Real Attendance, Late Penalty & Overtime) */}
      {showSlipModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Generate salary slip"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                Generate Monthly Salary Slip
              </h3>
              <button
                type="button"
                onClick={() => setShowSlipModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-3.5 h-3.5" />
                Close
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
                      {st.name} (Basic {formatINR(st.monthlySalary)} · OT {formatINR(st.overtimeRatePerHour)}/hr)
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
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Attendance Month</label>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Days Worked (Auto from Attendance)
                  </label>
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

              <div className="grid grid-cols-2 gap-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg">
                <div>
                  <label className="block text-xs font-medium text-rose-700 mb-1">
                    Late Days / Penalty (₹)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="0"
                      value={lateDays}
                      onChange={(e) => setLateDays(e.target.value)}
                      className="w-16 px-2 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      title="Late days"
                    />
                    <input
                      type="number"
                      min="0"
                      value={latePenaltyTotal}
                      onChange={(e) => setLatePenaltyTotal(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      title="Total late penalty ₹"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-emerald-700 mb-1">
                    Overtime Hrs / Pay (₹)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      value={overtimeHoursTotal}
                      onChange={(e) => setOvertimeHoursTotal(e.target.value)}
                      className="w-16 px-2 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      title="Overtime hours"
                    />
                    <input
                      type="number"
                      min="0"
                      value={overtimePayTotal}
                      onChange={(e) => setOvertimePayTotal(e.target.value)}
                      className="flex-1 px-2.5 py-1.5 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                      title="Total overtime pay ₹"
                    />
                  </div>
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
                    Other Deductions / Advance (₹)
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

              <div className="flex items-center justify-between px-4 py-3 bg-indigo-50 border border-indigo-100 rounded-lg tabular-nums">
                <span className="text-xs font-semibold text-indigo-900">Calculated Net Payable</span>
                <span className="font-display font-bold text-lg text-indigo-800">
                  {formatINR(previewNetPayable)}
                </span>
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
                  Approve &amp; Generate Slip
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
