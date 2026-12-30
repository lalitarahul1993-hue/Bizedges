import React, { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  Play,
  Square,
  X,
} from 'lucide-react';
import type {
  AttendanceRecord,
  AttendanceRegularization,
  Shop,
  StaffLeaveRequest,
  StaffMember,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, formatTime12h, getEffectiveLateInfo, todayISODate } from '../../utils/formatters';

interface StaffAttendanceCalendarProps {
  shop: Shop;
  staff: StaffMember;
  myAttendance: AttendanceRecord[];
  myLeaves: StaffLeaveRequest[];
  myRegularizations: AttendanceRegularization[];
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function StaffAttendanceCalendar({
  shop,
  staff,
  myAttendance,
  myLeaves,
  myRegularizations,
}: StaffAttendanceCalendarProps) {
  const { submitRegularizationRequest } = useApp();
  const today = todayISODate();

  const [monthOffset, setMonthOffset] = useState(0);
  const [showRegModal, setShowRegModal] = useState(false);
  const [regDate, setRegDate] = useState(today);
  const [regIn, setRegIn] = useState(staff.shiftCheckIn || '09:30');
  const [regOut, setRegOut] = useState(staff.shiftCheckOut || '18:30');
  const [regReason, setRegReason] = useState('');

  // Local Shift Break Timer (lunch/tea tracker)
  const [breakStartedAt, setBreakStartedAt] = useState<number | null>(null);
  const [breakTick, setBreakTick] = useState(0);

  useEffect(() => {
    if (!breakStartedAt) return;
    const id = window.setInterval(() => setBreakTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, [breakStartedAt]);

  const breakDurationLabel = useMemo(() => {
    if (!breakStartedAt) return '00:00';
    const sec = Math.max(0, Math.floor((Date.now() - breakStartedAt) / 1000));
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [breakStartedAt, breakTick]);

  const viewDate = useMemo(() => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + monthOffset);
    return d;
  }, [monthOffset]);

  const monthLabel = viewDate.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  const year = viewDate.getFullYear();
  const monthIdx = viewDate.getMonth();
  const firstDayWeekday = new Date(year, monthIdx, 1).getDay();
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();

  const attMap = useMemo(() => {
    const m = new Map<string, AttendanceRecord>();
    myAttendance.forEach((a) => m.set(a.date, a));
    return m;
  }, [myAttendance]);

  const approvedLeaveDates = useMemo(() => {
    const s = new Set<string>();
    myLeaves
      .filter((l) => l.status === 'approved')
      .forEach((l) => {
        const cur = new Date(l.fromDate + 'T00:00:00');
        const end = new Date(l.toDate + 'T00:00:00');
        let safety = 0;
        while (cur <= end && safety < 60) {
          const y = cur.getFullYear();
          const m = String(cur.getMonth() + 1).padStart(2, '0');
          const d = String(cur.getDate()).padStart(2, '0');
          s.add(`${y}-${m}-${d}`);
          cur.setDate(cur.getDate() + 1);
          safety += 1;
        }
      });
    return s;
  }, [myLeaves]);

  const calendarCells = useMemo(() => {
    const cells: Array<{ day: number | null; iso?: string; code?: string; cls?: string; title?: string }> = [];
    for (let i = 0; i < firstDayWeekday; i += 1) cells.push({ day: null });

    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${year}-${String(monthIdx + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const weekday = new Date(year, monthIdx, d).getDay();
      const att = attMap.get(iso);

      let code = '';
      let cls = 'bg-white border-slate-200 text-slate-700';
      let title = iso;

      if (att) {
        const lateInfo = getEffectiveLateInfo(att, staff);
        if (att.status === 'half_day') {
          code = 'HD';
          cls = 'bg-amber-50 border-amber-300 text-amber-900';
          title = `Half-Day (${att.totalHours.toFixed(1)}h)`;
        } else if (lateInfo.lateMinutes > 0) {
          code = 'L';
          cls = 'bg-orange-50 border-orange-300 text-orange-900';
          title = `Present - Late ${lateInfo.lateMinutes}m`;
        } else {
          code = 'P';
          cls = 'bg-emerald-50 border-emerald-300 text-emerald-900';
          title = `Present (${formatTime12h(att.checkIn)} – ${att.checkOut ? formatTime12h(att.checkOut) : 'On Duty'})`;
        }
      } else if (approvedLeaveDates.has(iso)) {
        code = 'LV';
        cls = 'bg-sky-50 border-sky-300 text-sky-900';
        title = 'Approved Leave';
      } else if (weekday === 0) {
        code = 'OFF';
        cls = 'bg-slate-50 border-slate-200 text-slate-400';
        title = 'Weekly Off (Sunday)';
      } else if (iso < today) {
        code = 'A';
        cls = 'bg-rose-50/70 border-rose-200 text-rose-700';
        title = 'No Check-In Recorded';
      }

      cells.push({ day: d, iso, code, cls, title });
    }
    return cells;
  }, [firstDayWeekday, daysInMonth, year, monthIdx, attMap, approvedLeaveDates, today, staff]);

  const handleSubmitReg = (e: React.FormEvent) => {
    e.preventDefault();
    if (!regDate || !regReason.trim()) return;
    submitRegularizationRequest({
      shopId: shop.id,
      staffId: staff.id,
      staffName: staff.name,
      date: regDate,
      requestedCheckIn: regIn,
      requestedCheckOut: regOut,
      reason: regReason.trim(),
    });
    setRegReason('');
    setShowRegModal(false);
  };

  return (
    <div className="space-y-5">
      {/* Break Timer + Correction Action Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
              <Coffee className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Break / Lunch Timer</div>
              <div className="font-mono text-sm font-semibold text-slate-700 tabular-nums">
                {breakStartedAt ? `On break: ${breakDurationLabel}` : 'Not on break'}
              </div>
            </div>
          </div>
          {breakStartedAt ? (
            <button
              type="button"
              onClick={() => setBreakStartedAt(null)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5" /> End Break
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setBreakStartedAt(Date.now())}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 rounded-lg whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" /> Start Break
            </button>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Missed Punch / Correction</div>
              <div className="text-[11px] text-slate-500">Request regularization from Admin</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowRegModal(true)}
            className="px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap"
          >
            Request Fix
          </button>
        </div>
      </div>

      {/* Monthly Attendance Calendar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h3 className="font-display font-bold text-base text-slate-900">
            Attendance Calendar · {monthLabel}
          </h3>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMonthOffset((m) => m - 1)}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMonthOffset(0)}
              className="px-2.5 py-1 text-xs font-semibold border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setMonthOffset((m) => Math.min(0, m + 1))}
              disabled={monthOffset >= 0}
              className="p-1.5 border border-slate-200 rounded-lg hover:bg-slate-50 disabled:opacity-40"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-500 mb-2">
          {WEEKDAYS.map((wd) => (
            <div key={wd}>{wd}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, idx) =>
            cell.day === null ? (
              <div key={`empty-${idx}`} className="h-12 sm:h-14" />
            ) : (
              <div
                key={cell.iso}
                title={cell.title}
                onClick={() => {
                  if (cell.iso && cell.iso <= today) {
                    setRegDate(cell.iso);
                    setShowRegModal(true);
                  }
                }}
                className={`h-12 sm:h-14 rounded-lg border flex flex-col items-center justify-center cursor-pointer transition-opacity hover:opacity-85 ${cell.cls} ${
                  cell.iso === today ? 'ring-2 ring-indigo-600' : ''
                }`}
              >
                <span className="text-xs font-bold tabular-nums">{cell.day}</span>
                {cell.code && (
                  <span className="text-[9px] font-bold tracking-wide mt-0.5">{cell.code}</span>
                )}
              </div>
            )
          )}
        </div>

        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" /> P = Present
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-orange-400" /> L = Late
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> HD = Half-Day
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" /> LV = Leave
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-300" /> A = Absent
          </span>
        </div>
      </div>

      {/* Regularization Request History */}
      {myRegularizations.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200">
            <h3 className="font-display font-bold text-sm text-slate-900">
              My Correction Requests
            </h3>
          </div>
          <div className="divide-y divide-slate-100">
            {myRegularizations.map((r) => (
              <div key={r.id} className="px-5 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-semibold text-slate-900">{formatDateIN(r.date)}</span>
                  <span className="text-slate-500 ml-2 font-mono">
                    {formatTime12h(r.requestedCheckIn)} – {formatTime12h(r.requestedCheckOut)}
                  </span>
                  <div className="text-[11px] text-slate-600 mt-0.5">{r.reason}</div>
                </div>
                <span
                  className={`px-2.5 py-0.5 rounded-full font-semibold capitalize text-[11px] ${
                    r.status === 'approved'
                      ? 'bg-emerald-50 text-emerald-700'
                      : r.status === 'rejected'
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {r.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Regularization Request Modal */}
      {showRegModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Attendance Correction Request
              </h3>
              <button
                type="button"
                onClick={() => setShowRegModal(false)}
                className="p-1 text-slate-500 hover:text-slate-900 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSubmitReg} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Date *</label>
                <input
                  type="date"
                  value={regDate}
                  max={today}
                  onChange={(e) => setRegDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Check-In *</label>
                  <input
                    type="time"
                    value={regIn}
                    onChange={(e) => setRegIn(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Check-Out *</label>
                  <input
                    type="time"
                    value={regOut}
                    onChange={(e) => setRegOut(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
                <textarea
                  value={regReason}
                  onChange={(e) => setRegReason(e.target.value)}
                  rows={3}
                  placeholder="Briefly explain why you missed punching or need a time correction"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
                  required
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowRegModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
