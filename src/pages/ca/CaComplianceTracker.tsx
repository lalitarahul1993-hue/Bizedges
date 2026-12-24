import { useState } from 'react';
import { ClipboardCheck, MessageCircle, Plus, Search, Trash2, X } from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { CaComplianceTask, CaTaskStatus, CaTaskType } from '../../types/modes';
import { formatDateIN, todayISODate } from '../../utils/formatters';
import {
  DARK_CARD_CLS,
  DARK_INPUT_CLS,
  buildComplianceWhatsAppUrl,
  daysUntil,
} from './caUtils';

const TASK_TYPES: CaTaskType[] = ['GST-1', 'GST-3B', 'ITR', 'TDS', 'Audit', 'ROC'];
const TASK_STATUSES: CaTaskStatus[] = [
  'Documents Pending',
  'Docs Received',
  'In Progress',
  'Filed',
];

const STATUS_STYLE: Record<CaTaskStatus, string> = {
  'Documents Pending': 'bg-rose-500/15 text-rose-300 border-rose-400/35',
  'Docs Received': 'bg-sky-500/15 text-sky-300 border-sky-400/35',
  'In Progress': 'bg-amber-500/15 text-amber-300 border-amber-400/35',
  Filed: 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35',
};

export function CaComplianceTracker() {
  const { caData, updateCaData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | CaTaskStatus>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | CaTaskType>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [form, setForm] = useState<{
    clientId: string;
    taskType: CaTaskType;
    period: string;
    dueDate: string;
    assignedToId: string;
    status: CaTaskStatus;
    notes: string;
  }>({
    clientId: caData.clients[0]?.id || '',
    taskType: 'GST-3B',
    period: 'FY 2026-27 · Dec 2026',
    dueDate: todayISODate(),
    assignedToId: caData.staff[0]?.id || '',
    status: 'Documents Pending',
    notes: '',
  });

  const clientMap = new Map(caData.clients.map((c) => [c.id, c]));

  const filtered = caData.tasks
    .filter((t) => {
      const client = clientMap.get(t.clientId);
      const q = search.trim().toLowerCase();
      const matchesQ =
        !q ||
        (client?.firmName || '').toLowerCase().includes(q) ||
        t.taskType.toLowerCase().includes(q) ||
        t.period.toLowerCase().includes(q) ||
        t.assignedToName.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || t.status === statusFilter;
      const matchesType = typeFilter === 'all' || t.taskType === typeFilter;
      return matchesQ && matchesStatus && matchesType;
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const openModal = () => {
    setForm({
      clientId: caData.clients[0]?.id || '',
      taskType: 'GST-3B',
      period: 'FY 2026-27 · Dec 2026',
      dueDate: todayISODate(),
      assignedToId: caData.staff[0]?.id || '',
      status: 'Documents Pending',
      notes: '',
    });
    setModalOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.clientId) {
      pushToast('Please select a client (add one in Client Master first).', 'error');
      return;
    }
    const staffObj = caData.staff.find((s) => s.id === form.assignedToId);
    const newTask: CaComplianceTask = {
      id: `ca-tsk-${Date.now()}`,
      clientId: form.clientId,
      taskType: form.taskType,
      period: form.period.trim() || 'FY 2026-27',
      dueDate: form.dueDate,
      assignedToId: form.assignedToId,
      assignedToName: staffObj?.name || 'Unassigned',
      status: form.status,
      notes: form.notes.trim(),
      updatedAt: todayISODate(),
    };
    updateCaData((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
    pushToast(`Created ${newTask.taskType} filing task`, 'success');
    setModalOpen(false);
  };

  const handleStatusChange = (taskId: string, status: CaTaskStatus) => {
    updateCaData((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status, updatedAt: todayISODate() } : t
      ),
    }));
    pushToast(`Filing status updated to "${status}"`, 'success');
  };

  const handleDelete = (taskId: string) => {
    updateCaData((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== taskId),
    }));
    pushToast('Compliance task deleted', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-amber-400" />
            Compliance &amp; Work Tracker
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Assign GST, ITR, TDS, Audit, and ROC filings to staff/articles and send 1-click WhatsApp reminders.
          </p>
        </div>
        <button
          type="button"
          onClick={openModal}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          New Filing Task
        </button>
      </div>

      {/* Filters */}
      <div className={`${DARK_CARD_CLS} p-4 grid grid-cols-1 md:grid-cols-12 gap-3`}>
        <div className="relative md:col-span-6">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, return type, period, or assignee..."
            className={`${DARK_INPUT_CLS} pl-9`}
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value as 'all' | CaTaskType)}
          className={`${DARK_INPUT_CLS} md:col-span-3`}
        >
          <option value="all">All Return Types</option>
          {TASK_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | CaTaskStatus)}
          className={`${DARK_INPUT_CLS} md:col-span-3`}
        >
          <option value="all">All Statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Tasks Table */}
      <div className={`${DARK_CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[880px]">
            <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
              <tr>
                <th className="px-4 py-3.5">Client &amp; Period</th>
                <th className="px-4 py-3.5">Filing</th>
                <th className="px-4 py-3.5">Assigned To</th>
                <th className="px-4 py-3.5">Due Date</th>
                <th className="px-4 py-3.5">Workflow Status</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                    No filing tasks found. Create a task to start tracking deadlines.
                  </td>
                </tr>
              ) : (
                filtered.map((task) => {
                  const client = clientMap.get(task.clientId);
                  const diff = daysUntil(task.dueDate);
                  const isOverdue = task.status !== 'Filed' && diff < 0;
                  return (
                    <tr key={task.id} className="hover:bg-white/[0.02]">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-white text-sm">
                          {client?.firmName || 'Client Deleted'}
                        </div>
                        <div className="text-slate-400 mt-0.5">{task.period}</div>
                        {task.notes && (
                          <div className="text-[11px] text-sky-300/80 mt-0.5">{task.notes}</div>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-400/30">
                          {task.taskType}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-200">{task.assignedToName}</td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono font-semibold text-slate-100">
                          {formatDateIN(task.dueDate)}
                        </div>
                        {isOverdue ? (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/40">
                            OVERDUE ({Math.abs(diff)}d)
                          </span>
                        ) : task.status !== 'Filed' && diff <= 5 ? (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-400/35">
                            DUE IN {diff}d
                          </span>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={task.status}
                          onChange={(e) =>
                            handleStatusChange(task.id, e.target.value as CaTaskStatus)
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold focus:outline-none cursor-pointer ${STATUS_STYLE[task.status]}`}
                        >
                          {TASK_STATUSES.map((st) => (
                            <option key={st} value={st} className="bg-[#09152B] text-white">
                              {st}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {client && (
                            <a
                              href={buildComplianceWhatsAppUrl(
                                client,
                                task,
                                caData.firmProfile.firmName
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-400/30 hover:bg-emerald-500/25 font-semibold whitespace-nowrap"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                              WhatsApp
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete(task.id)}
                            title="Delete Task"
                            className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-400/25"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-lg shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">New Compliance Task</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Client *</label>
                <select
                  required
                  value={form.clientId}
                  onChange={(e) => setForm({ ...form, clientId: e.target.value })}
                  className={DARK_INPUT_CLS}
                >
                  {caData.clients.length === 0 ? (
                    <option value="">No clients available — add one first</option>
                  ) : (
                    caData.clients.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.firmName} ({c.pan})
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Return / Work Type
                  </label>
                  <select
                    value={form.taskType}
                    onChange={(e) => setForm({ ...form, taskType: e.target.value as CaTaskType })}
                    className={DARK_INPUT_CLS}
                  >
                    {TASK_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Due Date *</label>
                  <input
                    required
                    type="date"
                    value={form.dueDate}
                    onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    FY / Month Period
                  </label>
                  <input
                    value={form.period}
                    onChange={(e) => setForm({ ...form, period: e.target.value })}
                    placeholder="FY 2026-27 · Dec 2026"
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Assign Staff / Article
                  </label>
                  <select
                    value={form.assignedToId}
                    onChange={(e) => setForm({ ...form, assignedToId: e.target.value })}
                    className={DARK_INPUT_CLS}
                  >
                    <option value="">Unassigned</option>
                    {caData.staff.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.role})
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Notes</label>
                <input
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional remark or pending doc details"
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-sky-400/15">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-200 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  Create Task
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
