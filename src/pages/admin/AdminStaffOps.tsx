import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  Check,
  CheckSquare,
  Clock,
  FileText,
  Plus,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AnnouncementCategory,
  CrmPriority,
  Shop,
  StaffMember,
  StaffTaskStatus,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, formatINR, formatTime12h, todayISODate } from '../../utils/formatters';

interface AdminStaffOpsProps {
  shop: Shop;
  staff: StaffMember[];
}

export function AdminStaffOps({ shop, staff }: AdminStaffOpsProps) {
  const {
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
    updateLeaveRequestStatus,
    updateRegularizationStatus,
    updateStaffClaimStatus,
    addStaffTask,
    updateStaffTaskStatus,
    deleteStaffTask,
    addAnnouncement,
    deleteAnnouncement,
  } = useApp();

  const [section, setSection] = useState<'approvals' | 'tasks' | 'notices'>('approvals');
  const today = todayISODate();

  // Assign Task Form
  const [taskStaffId, setTaskStaffId] = useState(staff[0]?.id || '');
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDesc, setTaskDesc] = useState('');
  const [taskPriority, setTaskPriority] = useState<CrmPriority>('medium');
  const [taskDue, setTaskDue] = useState(today);

  // Notice Form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<AnnouncementCategory>('Notice');
  const [noticeMessage, setNoticeMessage] = useState('');

  // Optional Admin decision notes keyed by request ID
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({});
  const [taskError, setTaskError] = useState('');

  useEffect(() => {
    if (staff.length === 0) {
      if (taskStaffId) setTaskStaffId('');
      return;
    }
    if (!taskStaffId || !staff.some((s) => s.id === taskStaffId)) {
      setTaskStaffId(staff[0].id);
    }
  }, [staff, taskStaffId]);

  const shopLeaves = useMemo(
    () =>
      leaveRequests
        .filter((r) => r.shopId === shop.id)
        .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0) || b.createdAt.localeCompare(a.createdAt)),
    [leaveRequests, shop.id]
  );
  const shopRegs = useMemo(
    () =>
      regularizationRequests
        .filter((r) => r.shopId === shop.id)
        .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0) || b.createdAt.localeCompare(a.createdAt)),
    [regularizationRequests, shop.id]
  );
  const shopClaims = useMemo(
    () =>
      staffClaims
        .filter((c) => c.shopId === shop.id)
        .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0) || b.createdAt.localeCompare(a.createdAt)),
    [staffClaims, shop.id]
  );
  const shopTasks = useMemo(
    () =>
      staffTasks
        .filter((t) => t.shopId === shop.id)
        .sort((a, b) => (b.updatedAtMs || 0) - (a.updatedAtMs || 0) || b.createdAt.localeCompare(a.createdAt)),
    [staffTasks, shop.id]
  );
  const shopEods = useMemo(
    () =>
      staffEodReports
        .filter((e) => e.shopId === shop.id)
        .sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAtMs || 0) - (a.updatedAtMs || 0)),
    [staffEodReports, shop.id]
  );
  const shopNotices = useMemo(
    () =>
      announcements
        .filter((a) => a.shopId === shop.id)
        .sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAtMs || 0) - (a.updatedAtMs || 0)),
    [announcements, shop.id]
  );

  const pendingApprovals =
    shopLeaves.filter((l) => l.status === 'pending').length +
    shopRegs.filter((r) => r.status === 'pending').length +
    shopClaims.filter((c) => c.status === 'pending').length;

  const handleAssignTask = (e: React.FormEvent) => {
    e.preventDefault();
    setTaskError('');
    const targetId = staff.some((s) => s.id === taskStaffId) ? taskStaffId : staff[0]?.id;
    const member = staff.find((s) => s.id === targetId);
    if (!member) {
      setTaskError('Add a staff member first before assigning a task.');
      return;
    }
    if (!taskTitle.trim()) {
      setTaskError('Please enter a task title.');
      return;
    }
    addStaffTask({
      shopId: shop.id,
      assignedToStaffId: member.id,
      assignedToName: member.name,
      title: taskTitle.trim(),
      description: taskDesc.trim(),
      priority: taskPriority,
      dueDate: taskDue,
      status: 'todo',
      createdBy: shop.ownerName || 'Admin',
    });
    setTaskTitle('');
    setTaskDesc('');
  };

  const handlePostNotice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeMessage.trim()) return;
    addAnnouncement({
      shopId: shop.id,
      title: noticeTitle.trim(),
      message: noticeMessage.trim(),
      category: noticeCategory,
      date: today,
      postedBy: shop.ownerName || 'Admin',
      postedByRole: 'admin',
    });
    setNoticeTitle('');
    setNoticeMessage('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSection('approvals')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap ${
            section === 'approvals' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <CalendarDays className="w-3.5 h-3.5" />
          Approvals {pendingApprovals > 0 && `(${pendingApprovals})`}
        </button>
        <button
          type="button"
          onClick={() => setSection('tasks')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap ${
            section === 'tasks' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" />
          Tasks &amp; EOD Reports ({shopEods.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('notices')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap ${
            section === 'notices' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          Staff Notices ({shopNotices.length})
        </button>
      </div>

      {section === 'approvals' && (
        <div className="space-y-5">
          {/* Leave Requests */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-indigo-700" />
              <h3 className="font-display font-bold text-sm text-slate-900">
                Leave Requests ({shopLeaves.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {shopLeaves.map((r) => (
                <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900">
                      {r.staffName} · <span className="text-indigo-700">{r.leaveType}</span> ({r.days}d)
                    </div>
                    <div className="text-slate-500 font-mono text-[11px]">
                      {formatDateIN(r.fromDate)}
                      {r.toDate !== r.fromDate ? ` – ${formatDateIN(r.toDate)}` : ''}
                    </div>
                    <div className="text-slate-600">{r.reason}</div>
                  </div>
                  <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto">
                    {r.status === 'pending' ? (
                      <>
                        <input
                          type="text"
                          value={decisionNotes[r.id] || ''}
                          onChange={(e) =>
                            setDecisionNotes((prev) => ({ ...prev, [r.id]: e.target.value }))
                          }
                          placeholder="Optional note for staff..."
                          className="w-full sm:w-52 px-2.5 py-1.5 text-[11px] border border-slate-300 rounded-lg"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateLeaveRequestStatus(
                                r.id,
                                'approved',
                                decisionNotes[r.id]?.trim() || undefined
                              )
                            }
                            className="inline-flex items-center gap-1 px-3.5 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] rounded-lg cursor-pointer transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Accept
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateLeaveRequestStatus(
                                r.id,
                                'rejected',
                                decisionNotes[r.id]?.trim() || undefined
                              )
                            }
                            className="inline-flex items-center gap-1 px-3.5 py-2 font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 active:scale-[0.98] rounded-lg cursor-pointer transition"
                          >
                            <X className="w-3.5 h-3.5" /> Decline
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-right space-y-0.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                            r.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {r.status === 'approved' ? 'Accepted' : 'Declined'}
                        </span>
                        {r.adminNote && (
                          <div className="text-[11px] text-slate-500">Note: {r.adminNote}</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {shopLeaves.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">No leave requests yet.</div>
              )}
            </div>
          </div>

          {/* Attendance Regularizations */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-600" />
              <h3 className="font-display font-bold text-sm text-slate-900">
                Attendance Corrections ({shopRegs.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {shopRegs.map((r) => (
                <div key={r.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900">
                      {r.staffName} · {formatDateIN(r.date)}
                    </div>
                    <div className="font-mono text-indigo-700 text-[11px]">
                      Requested: {formatTime12h(r.requestedCheckIn)} – {formatTime12h(r.requestedCheckOut)}
                    </div>
                    <div className="text-slate-600">{r.reason}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.status === 'pending' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => updateRegularizationStatus(r.id, 'approved')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve &amp; Sync
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRegularizationStatus(r.id, 'rejected')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg"
                        >
                          <X className="w-3.5 h-3.5" /> Reject
                        </button>
                      </>
                    ) : (
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                          r.status === 'approved'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {r.status}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {shopRegs.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  No attendance correction requests yet.
                </div>
              )}
            </div>
          </div>

          {/* Salary Advance & Expense Claims */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-700" />
              <h3 className="font-display font-bold text-sm text-slate-900">
                Salary Advances &amp; Expense Claims ({shopClaims.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {shopClaims.map((c) => (
                <div key={c.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-slate-900">
                      {c.staffName} · {c.category}{' '}
                      <span className="font-mono text-indigo-700 ml-1">{formatINR(c.amount)}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">{formatDateIN(c.date)}</div>
                    <div className="text-slate-600">{c.note}</div>
                  </div>
                  <div className="flex flex-col sm:items-end gap-2 w-full sm:w-auto">
                    {c.status === 'pending' ? (
                      <>
                        <input
                          type="text"
                          value={decisionNotes[c.id] || ''}
                          onChange={(e) =>
                            setDecisionNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                          }
                          placeholder="Optional note for staff..."
                          className="w-full sm:w-52 px-2.5 py-1.5 text-[11px] border border-slate-300 rounded-lg"
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateStaffClaimStatus(
                                c.id,
                                'approved',
                                decisionNotes[c.id]?.trim() || undefined
                              )
                            }
                            className="inline-flex items-center gap-1 px-3.5 py-2 font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] rounded-lg cursor-pointer transition"
                          >
                            <Check className="w-3.5 h-3.5" /> Approve
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateStaffClaimStatus(
                                c.id,
                                'rejected',
                                decisionNotes[c.id]?.trim() || undefined
                              )
                            }
                            className="inline-flex items-center gap-1 px-3.5 py-2 font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 active:scale-[0.98] rounded-lg cursor-pointer transition"
                          >
                            <X className="w-3.5 h-3.5" /> Reject
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-right space-y-0.5">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full font-semibold capitalize ${
                            c.status === 'approved'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {c.status === 'approved' ? 'Approved' : 'Rejected'}
                        </span>
                        {c.adminNote && (
                          <div className="text-[11px] text-slate-500">Note: {c.adminNote}</div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {shopClaims.length === 0 && (
                <div className="py-8 text-center text-xs text-slate-400">
                  No advance or expense claims submitted yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {section === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleAssignTask}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
          >
            <h3 className="font-display font-bold text-sm text-slate-900">Assign Task to Staff</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Staff Member</label>
              <select
                value={taskStaffId}
                onChange={(e) => setTaskStaffId(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {staff.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.roleTitle})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Task Title *</label>
              <input
                type="text"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Details</label>
              <textarea
                rows={2}
                value={taskDesc}
                onChange={(e) => setTaskDesc(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                <select
                  value={taskPriority}
                  onChange={(e) => setTaskPriority(e.target.value as CrmPriority)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="high">High</option>
                  <option value="medium">Medium</option>
                  <option value="low">Low</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                <input
                  type="date"
                  value={taskDue}
                  onChange={(e) => setTaskDue(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            {taskError && (
              <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                {taskError}
              </p>
            )}
            <button
              type="submit"
              disabled={staff.length === 0}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg disabled:bg-slate-300"
            >
              <Plus className="w-3.5 h-3.5" /> Assign Task
            </button>
          </form>

          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200">
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Team Tasks ({shopTasks.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {shopTasks.map((t) => (
                  <div key={t.id} className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-bold ${
                            t.status === 'done' ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {t.title}
                        </span>
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            t.status === 'done'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : t.status === 'in_progress'
                                ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}
                        >
                          {t.status === 'done'
                            ? 'Done'
                            : t.status === 'in_progress'
                              ? 'In Progress'
                              : 'To Do'}
                        </span>
                      </div>
                      {t.description && (
                        <div className="text-[11px] text-slate-600 mt-0.5">{t.description}</div>
                      )}
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {t.assignedToName} · Due {formatDateIN(t.dueDate)} · Added by{' '}
                        <span className="font-semibold text-slate-700">{t.createdBy}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {t.status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => updateStaffTaskStatus(t.id, 'done')}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md cursor-pointer"
                        >
                          <Check className="w-3 h-3" /> Done
                        </button>
                      )}
                      <select
                        value={t.status}
                        onChange={(e) =>
                          updateStaffTaskStatus(t.id, e.target.value as StaffTaskStatus)
                        }
                        className="px-2 py-1 text-[11px] font-semibold border border-slate-300 rounded-md bg-white"
                      >
                        <option value="todo">To Do</option>
                        <option value="in_progress">In Progress</option>
                        <option value="done">Done</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => deleteStaffTask(t.id)}
                        className="p-1 text-slate-400 hover:text-rose-600"
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
                {shopTasks.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400">No team tasks yet.</div>
                )}
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-700" />
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Staff Daily EOD Reports ({shopEods.length})
                </h3>
              </div>
              <div className="divide-y divide-slate-100">
                {shopEods.map((e) => (
                  <div key={e.id} className="p-4 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-slate-900">{e.staffName}</span>
                      <span className="text-[11px] text-slate-500">{formatDateIN(e.date)}</span>
                    </div>
                    <p className="text-slate-700 whitespace-pre-line">{e.summary}</p>
                    {e.blockers && (
                      <p className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1 rounded">
                        Help Needed: {e.blockers}
                      </p>
                    )}
                  </div>
                ))}
                {shopEods.length === 0 && (
                  <div className="py-8 text-center text-xs text-slate-400">
                    No EOD reports submitted by staff yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {section === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handlePostNotice}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
          >
            <h3 className="font-display font-bold text-sm text-slate-900">
              Publish Staff Notice / Holiday
            </h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={noticeCategory}
                onChange={(e) => setNoticeCategory(e.target.value as AnnouncementCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Notice">Notice</option>
                <option value="Holiday">Holiday</option>
                <option value="Policy">Policy</option>
                <option value="Urgent">Urgent</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
              <input
                type="text"
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message *</label>
              <textarea
                rows={4}
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Publish to All Staff
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Published Notices ({shopNotices.length})
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {shopNotices.map((n) => (
                <div key={n.id} className="p-4 flex items-start justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-sky-100 text-sky-700">
                        {n.category}
                      </span>
                      <span className="font-bold text-slate-900">{n.title}</span>
                      <span className="text-[11px] text-slate-400">{formatDateIN(n.date)}</span>
                      {n.postedBy && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                          By {n.postedBy}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-600 whitespace-pre-line">{n.message}</p>
                    <div className="text-[11px] text-emerald-700">
                      Read by {n.readByStaffIds.length} / {staff.length} staff
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteAnnouncement(n.id)}
                    className="p-1 text-slate-400 hover:text-rose-600"
                    aria-label="Delete notice"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              {shopNotices.length === 0 && (
                <div className="py-10 text-center text-xs text-slate-400">
                  No notices published yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
