import React, { useMemo, useState } from 'react';
import { CalendarDays, Plus, Trash2, Wallet } from 'lucide-react';
import type {
  ClaimKind,
  LeaveType,
  Shop,
  StaffClaimRequest,
  StaffLeaveRequest,
  StaffMember,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';

interface StaffRequestsProps {
  shop: Shop;
  staff: StaffMember;
  myLeaves: StaffLeaveRequest[];
  myClaims: StaffClaimRequest[];
}

const LEAVE_QUOTAS: Record<Exclude<LeaveType, 'Half-Day'>, number> = {
  Casual: 12,
  Sick: 8,
  Paid: 15,
};

export function StaffRequests({ shop, staff, myLeaves, myClaims }: StaffRequestsProps) {
  const { submitLeaveRequest, deleteLeaveRequest, submitStaffClaim, deleteStaffClaim } = useApp();
  const [section, setSection] = useState<'leave' | 'claims'>('leave');
  const today = todayISODate();

  // Leave Form
  const [leaveType, setLeaveType] = useState<LeaveType>('Casual');
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);
  const [leaveReason, setLeaveReason] = useState('');

  // Advance / Expense Claim Form
  const [claimKind, setClaimKind] = useState<ClaimKind>('expense');
  const [claimCategory, setClaimCategory] = useState('Travel & Fuel');
  const [claimAmount, setClaimAmount] = useState('');
  const [claimDate, setClaimDate] = useState(today);
  const [claimNote, setClaimNote] = useState('');

  const usedLeaveDays = useMemo(() => {
    const used = { Casual: 0, Sick: 0, Paid: 0 };
    myLeaves
      .filter((l) => l.status === 'approved')
      .forEach((l) => {
        if (l.leaveType === 'Half-Day') used.Casual += 0.5;
        else used[l.leaveType] += l.days;
      });
    return used;
  }, [myLeaves]);

  const computedDays = useMemo(() => {
    if (leaveType === 'Half-Day') return 0.5;
    const d1 = new Date(fromDate + 'T00:00:00').getTime();
    const d2 = new Date(toDate + 'T00:00:00').getTime();
    if (Number.isNaN(d1) || Number.isNaN(d2) || d2 < d1) return 1;
    return Math.floor((d2 - d1) / (1000 * 60 * 60 * 24)) + 1;
  }, [fromDate, toDate, leaveType]);

  const handleLeaveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    submitLeaveRequest({
      shopId: shop.id,
      staffId: staff.id,
      staffName: staff.name,
      leaveType,
      fromDate,
      toDate: leaveType === 'Half-Day' ? fromDate : toDate < fromDate ? fromDate : toDate,
      days: computedDays,
      reason: leaveReason.trim(),
    });
    setLeaveReason('');
  };

  const handleClaimSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(claimAmount) || 0);
    if (amt <= 0 || !claimNote.trim()) return;
    submitStaffClaim({
      shopId: shop.id,
      staffId: staff.id,
      staffName: staff.name,
      kind: claimKind,
      category: claimKind === 'advance' ? 'Salary Advance' : claimCategory,
      amount: amt,
      date: claimDate,
      note: claimNote.trim(),
    });
    setClaimAmount('');
    setClaimNote('');
  };

  const approvedAdvanceTotal = myClaims
    .filter((c) => c.kind === 'advance' && c.status === 'approved')
    .reduce((s, c) => s + c.amount, 0);
  const approvedExpenseTotal = myClaims
    .filter((c) => c.kind === 'expense' && c.status === 'approved')
    .reduce((s, c) => s + c.amount, 0);

  return (
    <div className="space-y-5 max-w-5xl">
      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSection('leave')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            section === 'leave'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CalendarDays className="w-3.5 h-3.5" />
          Leave Management ({myLeaves.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('claims')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
            section === 'claims'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wallet className="w-3.5 h-3.5" />
          Advance &amp; Expense Claims ({myClaims.length})
        </button>
      </div>

      {section === 'leave' ? (
        <div className="space-y-5">
          {/* Leave Balance Cards */}
          <div className="grid grid-cols-3 gap-3">
            {(['Casual', 'Sick', 'Paid'] as const).map((type) => {
              const total = LEAVE_QUOTAS[type];
              const used = usedLeaveDays[type];
              const remaining = Math.max(0, total - used);
              return (
                <div key={type} className="bg-white border border-slate-200 rounded-xl p-4">
                  <div className="text-xs font-medium text-slate-500">{type} Leave</div>
                  <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1">
                    {remaining}
                    <span className="text-xs font-normal text-slate-400"> / {total}</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    Used: {used} day(s)
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Apply Form */}
            <form
              onSubmit={handleLeaveSubmit}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <h3 className="font-display font-bold text-sm text-slate-900">Apply for Leave</h3>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Leave Type</label>
                <select
                  value={leaveType}
                  onChange={(e) => setLeaveType(e.target.value as LeaveType)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Casual">Casual Leave</option>
                  <option value="Sick">Sick Leave</option>
                  <option value="Paid">Paid / Earned Leave</option>
                  <option value="Half-Day">Half-Day Leave (0.5 Day)</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">From Date</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => {
                      setFromDate(e.target.value);
                      if (toDate < e.target.value) setToDate(e.target.value);
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                {leaveType !== 'Half-Day' && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">To Date</label>
                    <input
                      type="date"
                      value={toDate}
                      min={fromDate}
                      onChange={(e) => setToDate(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                )}
              </div>
              <div className="text-xs font-semibold text-indigo-700 bg-indigo-50 px-3 py-2 rounded-lg">
                Total Duration: {computedDays} day{computedDays === 1 ? '' : 's'}
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Reason *</label>
                <textarea
                  rows={3}
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Share brief reason for your leave request"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                <Plus className="w-4 h-4" />
                Submit Leave Request
              </button>
            </form>

            {/* Leave History */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h3 className="font-display font-bold text-sm text-slate-900">Leave History</h3>
              </div>
              <div className="divide-y divide-slate-100">
                {myLeaves.map((req) => (
                  <div key={req.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{req.leaveType}</span>
                        <span className="text-[11px] font-mono text-slate-500">
                          {formatDateIN(req.fromDate)}
                          {req.toDate !== req.fromDate ? ` – ${formatDateIN(req.toDate)}` : ''} (
                          {req.days}d)
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{req.reason}</p>
                      {req.adminNote && (
                        <p className="text-[11px] text-indigo-800 font-medium bg-indigo-50 px-2 py-1 rounded-md mt-1 inline-block">
                          Admin Note: {req.adminNote}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : req.status === 'rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {req.status === 'approved'
                          ? 'Accepted'
                          : req.status === 'rejected'
                            ? 'Declined'
                            : 'Pending'}
                      </span>
                      {req.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => deleteLeaveRequest(req.id)}
                          aria-label="Cancel leave request"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {myLeaves.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No leave requests submitted yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Claims KPI Strip */}
          <div className="grid grid-cols-2 gap-3.5">
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Approved Salary Advances</div>
              <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1">
                {formatINR(approvedAdvanceTotal)}
              </div>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl p-4">
              <div className="text-xs font-medium text-slate-500">Approved Expense Claims</div>
              <div className="font-display font-bold text-2xl text-emerald-700 tabular-nums mt-1">
                {formatINR(approvedExpenseTotal)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <form
              onSubmit={handleClaimSubmit}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
            >
              <h3 className="font-display font-bold text-sm text-slate-900">
                New Advance or Expense Claim
              </h3>
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setClaimKind('expense')}
                  className={`py-1.5 text-xs font-semibold rounded-md ${
                    claimKind === 'expense' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Expense Claim
                </button>
                <button
                  type="button"
                  onClick={() => setClaimKind('advance')}
                  className={`py-1.5 text-xs font-semibold rounded-md ${
                    claimKind === 'advance' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  Salary Advance
                </button>
              </div>
              {claimKind === 'expense' && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={claimCategory}
                    onChange={(e) => setClaimCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Travel & Fuel">Travel &amp; Fuel</option>
                    <option value="Client Visit / Food">Client Visit / Food</option>
                    <option value="Delivery / Courier">Delivery / Courier</option>
                    <option value="Office Supplies">Office Supplies</option>
                    <option value="Mobile / Data">Mobile / Data</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Amount (₹) *</label>
                  <input
                    type="number"
                    min="1"
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    value={claimDate}
                    onChange={(e) => setClaimDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Bill / Purpose Note *
                </label>
                <textarea
                  rows={3}
                  value={claimNote}
                  onChange={(e) => setClaimNote(e.target.value)}
                  placeholder="Describe bill details or reason for advance"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                <Plus className="w-4 h-4" />
                Submit {claimKind === 'advance' ? 'Advance Request' : 'Expense Claim'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h3 className="font-display font-bold text-sm text-slate-900">
                  My Advances &amp; Claims
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {myClaims.map((c) => (
                  <div key={c.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{c.category}</span>
                        <span className="font-mono text-xs font-bold text-indigo-700">
                          {formatINR(c.amount)}
                        </span>
                        <span className="text-[11px] text-slate-400">{formatDateIN(c.date)}</span>
                      </div>
                      <p className="text-xs text-slate-600">{c.note}</p>
                      {c.adminNote && (
                        <p className="text-[11px] text-indigo-800 font-medium bg-indigo-50 px-2 py-1 rounded-md mt-1 inline-block">
                          Admin Note: {c.adminNote}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        className={`text-[11px] font-bold px-2.5 py-1 rounded-full ${
                          c.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : c.status === 'rejected'
                              ? 'bg-rose-100 text-rose-800'
                              : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {c.status === 'approved'
                          ? 'Approved'
                          : c.status === 'rejected'
                            ? 'Rejected'
                            : 'Pending'}
                      </span>
                      {c.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => deleteStaffClaim(c.id)}
                          aria-label="Delete claim"
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {myClaims.length === 0 && (
                  <div className="py-12 text-center text-xs text-slate-400">
                    No salary advances or expense claims submitted yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
