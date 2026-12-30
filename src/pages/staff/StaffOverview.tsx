import React, { useMemo } from 'react';
import {
  ArrowRight,
  Bell,
  Briefcase,
  CalendarDays,
  CheckCircle2,
  CheckSquare,
  Clock,
  IndianRupee,
  LogIn,
  LogOut,
  Receipt,
  Sparkles,
  Wallet,
} from 'lucide-react';
import type {
  AttendanceRecord,
  CompanyAnnouncement,
  CrmLead,
  Shop,
  StaffClaimRequest,
  StaffLeaveRequest,
  StaffMember,
  StaffTask,
} from '../../types';
import {
  formatDateIN,
  formatINR,
  formatTime12h,
  getEffectiveLateInfo,
  parseTimeToMinutes,
  todayISODate,
} from '../../utils/formatters';

interface StaffOverviewProps {
  shop: Shop;
  staff: StaffMember;
  now: Date;
  todayRecord?: AttendanceRecord;
  myAttendance: AttendanceRecord[];
  myLeaves: StaffLeaveRequest[];
  myClaims: StaffClaimRequest[];
  myTasks: StaffTask[];
  myDueFollowUps: CrmLead[];
  announcements: CompanyAnnouncement[];
  onCheckIn: () => void;
  onCheckOut: () => void;
  onNavigate: (tab: string) => void;
  onMarkTaskDone?: (taskId: string) => void;
}

export function StaffOverview({
  shop,
  staff,
  now,
  todayRecord,
  myAttendance,
  myLeaves,
  myClaims,
  myTasks,
  myDueFollowUps,
  announcements,
  onCheckIn,
  onCheckOut,
  onNavigate,
  onMarkTaskDone,
}: StaffOverviewProps) {
  const today = todayISODate();
  const monthKey = today.slice(0, 7);

  const greeting = useMemo(() => {
    const h = now.getHours();
    if (h < 12) return 'Good Morning';
    if (h < 17) return 'Good Afternoon';
    return 'Good Evening';
  }, [now]);

  const isCheckedIn = Boolean(todayRecord?.checkIn);
  const isCheckedOut = Boolean(todayRecord?.checkOut);

  // Live ticking duty elapsed timer while checked in
  const dutyElapsed = useMemo(() => {
    if (!todayRecord?.checkIn || isCheckedOut) return null;
    const startMin = parseTimeToMinutes(todayRecord.checkIn);
    if (startMin === null) return null;
    const startMs = new Date(now);
    startMs.setHours(Math.floor(startMin / 60), startMin % 60, 0, 0);
    const diffSec = Math.max(0, Math.floor((now.getTime() - startMs.getTime()) / 1000));
    const hrs = Math.floor(diffSec / 3600);
    const mins = Math.floor((diffSec % 3600) / 60);
    const secs = diffSec % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }, [todayRecord?.checkIn, isCheckedOut, now]);

  const monthStats = useMemo(() => {
    const logs = myAttendance.filter((a) => a.date.startsWith(monthKey));
    const daysPresent = logs.reduce((s, a) => s + (a.status === 'half_day' ? 0.5 : a.status === 'present' ? 1 : 0), 0);
    const totalHours = Math.round(logs.reduce((s, a) => s + (a.totalHours || 0), 0) * 10) / 10;
    const latePenalty = logs.reduce((s, a) => s + getEffectiveLateInfo(a, staff).latePenalty, 0);
    const overtimePay = logs.reduce((s, a) => s + (a.overtimePay || 0), 0);
    const estimatedPay = Math.max(0, Math.round((staff.monthlySalary / 26) * daysPresent + overtimePay - latePenalty));
    const attendancePct = Math.min(100, Math.round((daysPresent / 26) * 100));
    return { daysPresent, totalHours, latePenalty, overtimePay, estimatedPay, attendancePct };
  }, [myAttendance, monthKey, staff]);

  const openTasksCount = myTasks.filter((t) => t.status !== 'done').length;
  const pendingLeavesCount = myLeaves.filter((l) => l.status === 'pending').length;
  const pendingClaimsCount = myClaims.filter((c) => c.status === 'pending').length;
  const unreadNotices = announcements.filter((a) => !a.readByStaffIds.includes(staff.id));

  const liveClockStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const liveDateStr = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  return (
    <div className="space-y-6 max-w-6xl">
      {/* Executive Shift Hero Banner */}
      <div className="rounded-2xl bg-[#0B1325] text-white border border-slate-800 p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-400">
              <Sparkles className="w-3.5 h-3.5" />
              {shop.name} · {staff.department || 'Operations'}
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl tracking-tight">
              {greeting}, {staff.name.split(' ')[0]}
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 tabular-nums">
              {liveDateStr} · Shift:{' '}
              <span className="font-mono text-white font-semibold">
                {formatTime12h(staff.shiftCheckIn)} – {formatTime12h(staff.shiftCheckOut)}
              </span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4">
            <div className="bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-center sm:text-right min-w-[165px]">
              <div className="text-[11px] text-slate-400">
                {isCheckedOut ? 'Today Completed' : isCheckedIn ? 'Active Duty Timer' : 'Current Time'}
              </div>
              <div className="font-mono font-bold text-xl sm:text-2xl text-white tabular-nums mt-0.5">
                {isCheckedOut
                  ? `${todayRecord?.totalHours.toFixed(1)} hrs`
                  : dutyElapsed || liveClockStr}
              </div>
              <div className="text-[11px] font-medium mt-0.5 text-emerald-400">
                {isCheckedOut
                  ? `Out at ${formatTime12h(todayRecord?.checkOut)}`
                  : isCheckedIn
                    ? `In at ${formatTime12h(todayRecord?.checkIn)}`
                    : 'Waiting for Check-In'}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {!isCheckedIn ? (
                <button
                  type="button"
                  onClick={onCheckIn}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-display font-bold bg-emerald-500 hover:bg-emerald-600 text-white transition-colors whitespace-nowrap"
                >
                  <LogIn className="w-4 h-4" />
                  Punch In Now
                </button>
              ) : !isCheckedOut ? (
                <button
                  type="button"
                  onClick={onCheckOut}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-display font-bold bg-sky-500 hover:bg-sky-600 text-white transition-colors whitespace-nowrap"
                >
                  <LogOut className="w-4 h-4" />
                  Punch Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onNavigate('attendance')}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl text-sm font-semibold bg-white/10 hover:bg-white/15 border border-white/15 text-white transition-colors whitespace-nowrap"
                >
                  <Clock className="w-4 h-4" />
                  View Attendance Log
                </button>
              )}
              <div className="text-[10px] text-slate-400 text-center">
                Live Selfie &amp; GPS Verified
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">This Month Attendance</span>
            <CalendarDays className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">
            {monthStats.daysPresent} <span className="text-xs font-normal text-slate-500">/ 26 days</span>
          </div>
          <div className="mt-2 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-600 rounded-full"
              style={{ width: `${monthStats.attendancePct}%` }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Earned So Far (Est.)</span>
            <IndianRupee className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">
            {formatINR(monthStats.estimatedPay)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            OT +{formatINR(monthStats.overtimePay)} · Late -{formatINR(monthStats.latePenalty)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Open Tasks</span>
            <CheckSquare className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">
            {openTasksCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {myDueFollowUps.length} CRM follow-ups due
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-medium">Hours Logged</span>
            <Clock className="w-4 h-4 text-sky-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">
            {monthStats.totalHours.toFixed(1)}h
          </div>
          <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
            {pendingLeavesCount + pendingClaimsCount} pending request(s)
          </div>
        </div>
      </div>

      {/* Quick Actions Grid */}
      <div className="bg-white border border-slate-200 rounded-xl p-5">
        <h3 className="font-display font-bold text-sm text-slate-900 mb-3.5">Quick Self-Service</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => onNavigate('sales_stock')}
            className="flex flex-col items-start gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-indigo-400 hover:bg-indigo-50/40 transition-colors text-left"
          >
            <Receipt className="w-5 h-5 text-indigo-700" />
            <div>
              <div className="text-xs font-bold text-slate-900">Create Bill</div>
              <div className="text-[11px] text-slate-500">Counter POS</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="flex flex-col items-start gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 transition-colors text-left"
          >
            <CalendarDays className="w-5 h-5 text-emerald-700" />
            <div>
              <div className="text-xs font-bold text-slate-900">Apply Leave</div>
              <div className="text-[11px] text-slate-500">Casual / Sick / Paid</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('requests')}
            className="flex flex-col items-start gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-amber-400 hover:bg-amber-50/40 transition-colors text-left"
          >
            <Wallet className="w-5 h-5 text-amber-700" />
            <div>
              <div className="text-xs font-bold text-slate-900">Advance &amp; Claims</div>
              <div className="text-[11px] text-slate-500">Salary or Expenses</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('crm')}
            className="flex flex-col items-start gap-2 p-3.5 rounded-xl border border-slate-200 hover:border-sky-400 hover:bg-sky-50/40 transition-colors text-left"
          >
            <Briefcase className="w-5 h-5 text-sky-700" />
            <div>
              <div className="text-xs font-bold text-slate-900">CRM Follow-Ups</div>
              <div className="text-[11px] text-slate-500">{myDueFollowUps.length} due today</div>
            </div>
          </button>
        </div>
      </div>

      {/* Bottom 2-Column Activity Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Pending Tasks Preview */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-slate-900">My Active Tasks</h3>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              Open All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {myTasks.filter((t) => t.status !== 'done').slice(0, 4).map((task) => (
              <div key={task.id} className="px-5 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-slate-900 truncate">{task.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Due {formatDateIN(task.dueDate)} · {task.status.replace('_', ' ')}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                      task.priority === 'high'
                        ? 'bg-rose-50 text-rose-700'
                        : task.priority === 'medium'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {task.priority}
                  </span>
                  {onMarkTaskDone && (
                    <button
                      type="button"
                      onClick={() => onMarkTaskDone(task.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] rounded-md transition-all cursor-pointer whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      Done
                    </button>
                  )}
                </div>
              </div>
            ))}
            {openTasksCount === 0 && (
              <div className="px-5 py-8 text-center text-xs text-slate-400">
                All caught up! Add a task or submit your daily EOD report in the Tasks tab.
              </div>
            )}
          </div>
        </div>

        {/* Company Notices Preview */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h3 className="font-display font-bold text-sm text-slate-900 inline-flex items-center gap-2">
              <Bell className="w-4 h-4 text-indigo-700" />
              Company Notices
              {unreadNotices.length > 0 && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-600 text-white">
                  {unreadNotices.length} new
                </span>
              )}
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
            >
              Read All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {announcements.slice(0, 3).map((ann) => {
              const unread = !ann.readByStaffIds.includes(staff.id);
              return (
                <div key={ann.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {unread && <span className="inline-block w-2 h-2 rounded-full bg-rose-500 mr-1.5" />}
                      {ann.title}
                    </div>
                    <span className="text-[10px] font-medium text-slate-500 shrink-0">
                      {formatDateIN(ann.date)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5 line-clamp-2">{ann.message}</p>
                </div>
              );
            })}
            {announcements.length === 0 && (
              <div className="px-5 py-8 text-center text-xs text-slate-400">
                No notices published yet. Company holidays and updates will appear here.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
