import React, { useEffect, useState } from 'react';
import { Bell, CheckCircle2, CheckSquare, FileText, Plus, Trash2 } from 'lucide-react';
import type {
  AnnouncementCategory,
  CompanyAnnouncement,
  CrmPriority,
  Shop,
  StaffEodReport,
  StaffMember,
  StaffTask,
  StaffTaskStatus,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, todayISODate } from '../../utils/formatters';

interface StaffTasksEODProps {
  shop: Shop;
  staff: StaffMember;
  myTasks: StaffTask[];
  myEodReports: StaffEodReport[];
  announcements: CompanyAnnouncement[];
}

export function StaffTasksEOD({
  shop,
  staff,
  myTasks,
  myEodReports,
  announcements,
}: StaffTasksEODProps) {
  const {
    addStaffTask,
    updateStaffTaskStatus,
    deleteStaffTask,
    submitStaffEodReport,
    addAnnouncement,
    markAnnouncementRead,
  } = useApp();

  const today = todayISODate();
  const [subTab, setSubTab] = useState<'tasks' | 'eod' | 'notices'>('tasks');

  // Personal Task Form
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<CrmPriority>('medium');
  const [dueDate, setDueDate] = useState(today);

  // Daily EOD Report Form
  const existingToday = myEodReports.find((r) => r.date === today);
  const [summary, setSummary] = useState(existingToday?.summary || '');
  const [blockers, setBlockers] = useState(existingToday?.blockers || '');

  // Staff Notice / Update Form
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeCategory, setNoticeCategory] = useState<AnnouncementCategory>('Notice');
  const [noticeMessage, setNoticeMessage] = useState('');

  useEffect(() => {
    if (existingToday) {
      setSummary((prev) => prev || existingToday.summary);
      setBlockers((prev) => prev || existingToday.blockers);
    }
  }, [existingToday?.id, existingToday?.summary, existingToday?.blockers]);

  const unreadCount = announcements.filter((a) => !a.readByStaffIds.includes(staff.id)).length;

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addStaffTask({
      shopId: shop.id,
      assignedToStaffId: staff.id,
      assignedToName: staff.name,
      title: title.trim(),
      description: description.trim(),
      priority,
      dueDate,
      status: 'todo',
      createdBy: staff.name,
    });
    setTitle('');
    setDescription('');
  };

  const handleEodSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;
    submitStaffEodReport({
      shopId: shop.id,
      staffId: staff.id,
      staffName: staff.name,
      date: today,
      summary: summary.trim(),
      blockers: blockers.trim(),
    });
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
      postedBy: staff.name,
      postedByRole: 'staff',
    });
    setNoticeTitle('');
    setNoticeMessage('');
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubTab('tasks')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap ${
            subTab === 'tasks' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CheckSquare className="w-3.5 h-3.5" />
          My Tasks ({myTasks.filter((t) => t.status !== 'done').length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('eod')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap ${
            subTab === 'eod' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Daily EOD Report
        </button>
        <button
          type="button"
          onClick={() => setSubTab('notices')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md whitespace-nowrap ${
            subTab === 'notices' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          Notices {unreadCount > 0 && `(${unreadCount})`}
        </button>
      </div>

      {subTab === 'tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleAddTask}
            className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
          >
            <h3 className="font-display font-bold text-sm text-slate-900">Add Personal Task</h3>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Task Title *</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="What needs to be completed?"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as CrmPriority)}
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
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Plus className="w-4 h-4" /> Add Task
            </button>
          </form>

          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Assigned &amp; Personal Checklist
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {myTasks.map((task) => (
                <div key={task.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`text-xs font-bold ${
                          task.status === 'done' ? 'line-through text-slate-400' : 'text-slate-900'
                        }`}
                      >
                        {task.title}
                      </span>
                      <span
                        className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${
                          task.priority === 'high'
                            ? 'bg-rose-50 text-rose-700'
                            : task.priority === 'medium'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {task.priority}
                      </span>
                    </div>
                    {task.description && (
                      <p className="text-xs text-slate-600">{task.description}</p>
                    )}
                    <div className="text-[11px] text-slate-400">
                      Due {formatDateIN(task.dueDate)} · Added by {task.createdBy}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {task.status !== 'done' ? (
                      <button
                        type="button"
                        onClick={() => updateStaffTaskStatus(task.id, 'done')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] rounded-lg transition-all cursor-pointer whitespace-nowrap"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Mark Done
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => updateStaffTaskStatus(task.id, 'in_progress')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                        title="Click to reopen task"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Done · Reopen
                      </button>
                    )}
                    <select
                      value={task.status}
                      onChange={(e) =>
                        updateStaffTaskStatus(task.id, e.target.value as StaffTaskStatus)
                      }
                      aria-label="Update task status"
                      className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border bg-white cursor-pointer ${
                        task.status === 'done'
                          ? 'border-emerald-300 text-emerald-700'
                          : task.status === 'in_progress'
                            ? 'border-sky-300 text-sky-700'
                            : 'border-slate-300 text-slate-700'
                      }`}
                    >
                      <option value="todo">To Do</option>
                      <option value="in_progress">In Progress</option>
                      <option value="done">Done</option>
                    </select>
                    {task.createdBy === staff.name && (
                      <button
                        type="button"
                        onClick={() => deleteStaffTask(task.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 cursor-pointer"
                        aria-label="Delete task"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
              {myTasks.length === 0 && (
                <div className="py-12 text-center text-xs text-slate-400">
                  No tasks assigned yet. Add your daily checklist on the left.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'eod' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleEodSubmit}
            className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-4"
          >
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Submit Daily Work Report ({formatDateIN(today)})
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Share today&apos;s completed work directly with the Admin.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Work Completed Today *
              </label>
              <textarea
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Summarize calls made, bills created, deliveries handled, or key work completed"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Pending / Help Needed (Optional)
              </label>
              <textarea
                rows={2}
                value={blockers}
                onChange={(e) => setBlockers(e.target.value)}
                placeholder="Any pending item or support needed from Admin"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <CheckCircle2 className="w-4 h-4" />
              {existingToday ? 'Update Today’s Report' : 'Submit EOD Report'}
            </button>
          </form>

          <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Past EOD Reports
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {myEodReports.map((r) => (
                <div key={r.id} className="p-4 space-y-1">
                  <div className="text-xs font-bold text-slate-900">{formatDateIN(r.date)}</div>
                  <p className="text-xs text-slate-700 whitespace-pre-line">{r.summary}</p>
                  {r.blockers && (
                    <p className="text-[11px] text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-md mt-1">
                      Note: {r.blockers}
                    </p>
                  )}
                </div>
              ))}
              {myEodReports.length === 0 && (
                <div className="py-12 text-center text-xs text-slate-400">
                  No daily work reports submitted yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {subTab === 'notices' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handlePostNotice}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-3.5"
          >
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Post Notice / Update to Admin
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Share urgent updates, reminders, or notices directly with Admin &amp; team.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
              <select
                value={noticeCategory}
                onChange={(e) => setNoticeCategory(e.target.value as AnnouncementCategory)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="Notice">Notice</option>
                <option value="Urgent">Urgent</option>
                <option value="Policy">Suggestion / Note</option>
                <option value="Holiday">Holiday Info</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Title *</label>
              <input
                type="text"
                value={noticeTitle}
                onChange={(e) => setNoticeTitle(e.target.value)}
                placeholder="Enter notice title"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Message *</label>
              <textarea
                rows={3}
                value={noticeMessage}
                onChange={(e) => setNoticeMessage(e.target.value)}
                placeholder="Write details for Admin and teammates"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg resize-none"
                required
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" /> Post Notice
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200">
              <h3 className="font-display font-bold text-sm text-slate-900">
                Company Notices, Policies &amp; Holidays
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {announcements.map((ann) => {
                const unread = !ann.readByStaffIds.includes(staff.id);
                return (
                  <div key={ann.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md ${
                            ann.category === 'Urgent'
                              ? 'bg-rose-100 text-rose-700'
                              : ann.category === 'Holiday'
                                ? 'bg-emerald-100 text-emerald-700'
                                : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {ann.category}
                        </span>
                        <span className="font-display font-bold text-sm text-slate-900">
                          {ann.title}
                        </span>
                        <span className="text-[11px] text-slate-400">{formatDateIN(ann.date)}</span>
                        {ann.postedBy && (
                          <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            By {ann.postedBy}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">
                        {ann.message}
                      </p>
                    </div>
                    {unread ? (
                      <button
                        type="button"
                        onClick={() => markAnnouncementRead(ann.id, staff.id)}
                        className="px-3 py-1.5 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg whitespace-nowrap shrink-0"
                      >
                        Mark Read
                      </button>
                    ) : (
                      <span className="text-[11px] font-medium text-emerald-700 shrink-0">
                        Read
                      </span>
                    )}
                  </div>
                );
              })}
              {announcements.length === 0 && (
                <div className="py-12 text-center text-xs text-slate-400">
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
