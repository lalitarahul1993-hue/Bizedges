import React, { useMemo, useState } from 'react';
import { LifeBuoy, Plus, Trash2, X } from 'lucide-react';
import type {
  CrmCustomer,
  CrmPriority,
  CrmSupportTicket,
  CrmTicketStatus,
} from '../../../types';
import { formatDateIN } from '../../../utils/formatters';

interface CrmTicketsTabProps {
  shopId: string;
  tickets: CrmSupportTicket[];
  customers: CrmCustomer[];
  onAddTicket: (
    ticket: Omit<CrmSupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'updatedAt'>
  ) => void;
  onUpdateTicket: (
    ticketId: string,
    updates: Partial<Omit<CrmSupportTicket, 'id' | 'shopId'>>
  ) => void;
  onDeleteTicket: (ticketId: string) => void;
}

const PRIORITY_STYLE: Record<CrmPriority, string> = {
  low: 'bg-slate-100 text-slate-700 border-slate-200',
  medium: 'bg-amber-50 text-amber-800 border-amber-200',
  high: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_STYLE: Record<CrmTicketStatus, string> = {
  open: 'bg-rose-50 text-rose-700 border-rose-200',
  in_progress: 'bg-sky-50 text-sky-700 border-sky-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

export function CrmTicketsTab({
  shopId,
  tickets,
  customers,
  onAddTicket,
  onUpdateTicket,
  onDeleteTicket,
}: CrmTicketsTabProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | CrmTicketStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const [customerId, setCustomerId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [issueDescription, setIssueDescription] = useState('');
  const [priority, setPriority] = useState<CrmPriority>('medium');

  const filtered = useMemo(
    () => tickets.filter((t) => (statusFilter === 'all' ? true : t.status === statusFilter)),
    [tickets, statusFilter]
  );

  const handleCustomerPick = (cId: string) => {
    setCustomerId(cId);
    const c = customers.find((x) => x.id === cId);
    if (!c) return;
    setCustomerName(c.companyName || c.name);
    setCustomerPhone(c.phone);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !issueDescription.trim()) return;
    onAddTicket({
      shopId,
      customerId: customerId || undefined,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim() || undefined,
      issueDescription: issueDescription.trim(),
      priority,
      status: 'open',
    });
    setCustomerId('');
    setCustomerName('');
    setCustomerPhone('');
    setIssueDescription('');
    setPriority('medium');
    setModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | CrmTicketStatus)}
          className="px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-medium text-slate-700"
        >
          <option value="all">All Tickets ({tickets.length})</option>
          <option value="open">
            Open ({tickets.filter((t) => t.status === 'open').length})
          </option>
          <option value="in_progress">
            In-Progress ({tickets.filter((t) => t.status === 'in_progress').length})
          </option>
          <option value="resolved">
            Resolved ({tickets.filter((t) => t.status === 'resolved').length})
          </option>
        </select>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
        >
          <Plus className="w-3.5 h-3.5" />
          New Support Ticket
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <LifeBuoy className="w-8 h-8 text-slate-300 mx-auto mb-2" />
          <p className="text-sm font-semibold text-slate-800">No support tickets found</p>
          <p className="text-xs text-slate-500 mt-1">
            Log customer issues, service complaints, or warranty requests and track resolution status.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse min-w-[680px]">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-3 px-4 font-semibold">Ticket ID</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Issue Description</th>
                  <th className="py-3 px-4 font-semibold">Priority</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                      {t.ticketNumber}
                      <div className="font-sans font-normal text-[11px] text-slate-400">
                        {formatDateIN(t.createdAt)}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{t.customerName}</div>
                      {t.customerPhone && (
                        <div className="text-[11px] text-slate-500">{t.customerPhone}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-700 max-w-md">{t.issueDescription}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 text-[10px] font-bold uppercase rounded border ${PRIORITY_STYLE[t.priority]}`}
                      >
                        {t.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={t.status}
                        onChange={(e) =>
                          onUpdateTicket(t.id, { status: e.target.value as CrmTicketStatus })
                        }
                        className={`px-2 py-1 text-[11px] font-semibold rounded-md border ${STATUS_STYLE[t.status]}`}
                      >
                        <option value="open">Open</option>
                        <option value="in_progress">In-Progress</option>
                        <option value="resolved">Resolved</option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteTicket(t.id)}
                        className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-md"
                        title="Delete Ticket"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display font-bold text-base text-slate-900">
                Create Support Ticket
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              {customers.length > 0 && (
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">
                    Pick Existing Customer (Optional)
                  </label>
                  <select
                    value={customerId}
                    onChange={(e) => handleCustomerPick(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">-- Enter Manually --</option>
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.companyName || c.name} — {c.phone}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Customer Name *</label>
                  <input
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-600 mb-1">Mobile (Optional)</label>
                  <input
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as CrmPriority)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Issue Description *
                </label>
                <textarea
                  required
                  rows={3}
                  value={issueDescription}
                  onChange={(e) => setIssueDescription(e.target.value)}
                  placeholder="Describe the issue reported by the customer..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                Create Ticket
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
