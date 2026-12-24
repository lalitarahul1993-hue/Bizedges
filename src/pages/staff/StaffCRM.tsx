import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Edit3,
  IndianRupee,
  MessageCircle,
  MessageSquarePlus,
  Phone,
  Plus,
  Receipt,
  Search,
  X,
} from 'lucide-react';
import type { CrmLead, CrmPriority, CrmStage, Shop, StaffMember } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';

interface StaffCRMProps {
  shop: Shop;
  staff: StaffMember;
  leads: CrmLead[];
  onCreateBillForClient: (client: { name: string; phone: string }) => void;
}

const STAGES: Array<{ id: CrmStage; label: string }> = [
  { id: 'lead', label: 'New Lead' },
  { id: 'qualified', label: 'Qualified' },
  { id: 'proposal', label: 'Proposal Sent' },
  { id: 'negotiation', label: 'Negotiation' },
  { id: 'won', label: 'Deal Won' },
  { id: 'lost', label: 'Lost' },
];

interface LeadFormState {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  gstin: string;
  city: string;
  source: string;
  dealValue: string;
  stage: CrmStage;
  priority: CrmPriority;
  nextFollowUpDate: string;
  notes: string;
}

const EMPTY_FORM: LeadFormState = {
  companyName: '',
  contactName: '',
  phone: '',
  email: '',
  gstin: '',
  city: '',
  source: 'Direct Inquiry',
  dealValue: '',
  stage: 'lead',
  priority: 'medium',
  nextFollowUpDate: todayISODate(),
  notes: '',
};

export function StaffCRM({ shop, staff, leads, onCreateBillForClient }: StaffCRMProps) {
  const { addCrmLead, updateCrmLead, addCrmActivity } = useApp();

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | 'due' | CrmStage>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadFormState>(EMPTY_FORM);

  const [activityLeadId, setActivityLeadId] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState('');

  const today = todayISODate();

  const myLeads = useMemo(
    () => leads.filter((l) => l.assignedStaffId === staff.id),
    [leads, staff.id]
  );

  const metrics = useMemo(() => {
    const openLeads = myLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const wonLeads = myLeads.filter((l) => l.stage === 'won');
    const dueLeads = openLeads.filter(
      (l) => l.nextFollowUpDate && l.nextFollowUpDate <= today
    );
    const pipelineValue = openLeads.reduce((s, l) => s + l.dealValue, 0);
    const totalNotes = myLeads.reduce((s, l) => s + l.activities.length, 0);
    return {
      totalCount: myLeads.length,
      openCount: openLeads.length,
      wonCount: wonLeads.length,
      dueCount: dueLeads.length,
      pipelineValue,
      totalNotes,
    };
  }, [myLeads, today]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return myLeads.filter((l) => {
      if (stageFilter === 'due') {
        const isOpen = l.stage !== 'won' && l.stage !== 'lost';
        if (!isOpen || !l.nextFollowUpDate || l.nextFollowUpDate > today) return false;
      } else if (stageFilter !== 'all' && l.stage !== stageFilter) {
        return false;
      }
      if (!q) return true;
      return (
        l.companyName.toLowerCase().includes(q) ||
        l.contactName.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.city.toLowerCase().includes(q)
      );
    });
  }, [myLeads, search, stageFilter, today]);

  const activityLead = useMemo(
    () => (activityLeadId ? myLeads.find((l) => l.id === activityLeadId) || null : null),
    [myLeads, activityLeadId]
  );

  const openAdd = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, nextFollowUpDate: todayISODate() });
    setModalOpen(true);
  };

  const openEdit = (lead: CrmLead) => {
    setEditingId(lead.id);
    setForm({
      companyName: lead.companyName,
      contactName: lead.contactName,
      phone: lead.phone,
      email: lead.email,
      gstin: lead.gstin,
      city: lead.city,
      source: lead.source,
      dealValue: String(lead.dealValue || ''),
      stage: lead.stage,
      priority: lead.priority,
      nextFollowUpDate: lead.nextFollowUpDate,
      notes: lead.notes,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim() || !form.contactName.trim()) return;

    const payload = {
      companyName: form.companyName.trim(),
      contactName: form.contactName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      gstin: form.gstin.trim().toUpperCase(),
      city: form.city.trim(),
      source: form.source.trim() || 'Direct Inquiry',
      dealValue: Math.max(0, Number(form.dealValue) || 0),
      stage: form.stage,
      priority: form.priority,
      assignedStaffId: staff.id,
      nextFollowUpDate: form.nextFollowUpDate || todayISODate(),
      notes: form.notes.trim(),
    };

    if (editingId) {
      updateCrmLead(editingId, payload);
    } else {
      addCrmLead({ shopId: shop.id, ...payload });
    }
    setModalOpen(false);
  };

  const handleLogActivity = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityLead || !newNoteText.trim()) return;
    addCrmActivity(activityLead.id, newNoteText, staff.name);
    setNewNoteText('');
  };

  const buildWhatsAppLink = (lead: CrmLead) => {
    const digits = lead.phone.replace(/\D/g, '');
    const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
    const msg = encodeURIComponent(
      `Hello ${lead.contactName}, this is ${staff.name} from ${shop.name} following up regarding ${lead.companyName}.`
    );
    return cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
  };

  return (
    <div className="space-y-6">
      {/* Staff CRM KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>My Assigned Leads</span>
            <Briefcase className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {metrics.totalCount}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.openCount} active · {metrics.totalNotes} notes logged
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>My Open Pipeline</span>
            <IndianRupee className="w-4 h-4 text-sky-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {formatINR(metrics.pipelineValue)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Synced live with Admin</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Follow-Ups Due / Overdue</span>
            <CalendarClock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display font-bold text-2xl text-amber-600 tabular-nums mt-2">
            {metrics.dueCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Scheduled calls &amp; visits</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Deals Won</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-emerald-700 tabular-nums mt-2">
            {metrics.wonCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Closed &amp; converted clients</div>
        </div>
      </div>

      {/* My Leads Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              My Leads &amp; Follow-Ups
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Add new leads, update deal stages, and log call or meeting follow-ups (visible to Admin)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, contact, phone..."
                className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg w-56 focus:outline-none focus:border-indigo-600"
              />
            </div>

            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Lead
            </button>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/60 flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setStageFilter('all')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              stageFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-200/70'
            }`}
          >
            All ({myLeads.length})
          </button>
          <button
            type="button"
            onClick={() => setStageFilter('due')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              stageFilter === 'due'
                ? 'bg-amber-600 text-white'
                : 'text-amber-700 hover:bg-amber-100/70'
            }`}
          >
            Due / Overdue ({metrics.dueCount})
          </button>
          {STAGES.map((st) => {
            const count = myLeads.filter((l) => l.stage === st.id).length;
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => setStageFilter(st.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  stageFilter === st.id
                    ? 'bg-indigo-700 text-white'
                    : 'text-slate-600 hover:bg-slate-200/70'
                }`}
              >
                {st.label} ({count})
              </button>
            );
          })}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                <th className="py-3 px-4 font-medium">Company &amp; Contact</th>
                <th className="py-3 px-3 font-medium text-right">Deal Value</th>
                <th className="py-3 px-3 font-medium">Stage</th>
                <th className="py-3 px-3 font-medium">Next Follow-Up</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-sm text-slate-500">
                    {myLeads.length === 0 ? (
                      <div className="space-y-2">
                        <Briefcase className="w-7 h-7 text-slate-300 mx-auto" />
                        <p>No CRM leads assigned to you yet.</p>
                        <button
                          type="button"
                          onClick={openAdd}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Your First Lead
                        </button>
                      </div>
                    ) : (
                      'No leads match your current filter.'
                    )}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const isDue =
                    lead.stage !== 'won' &&
                    lead.stage !== 'lost' &&
                    lead.nextFollowUpDate &&
                    lead.nextFollowUpDate <= today;
                  const cleanDigits = lead.phone.replace(/\D/g, '');
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{lead.companyName}</div>
                        <div className="text-xs text-slate-500">
                          {lead.contactName}
                          {lead.phone ? ` · ${lead.phone}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          <span
                            className={`font-semibold capitalize ${
                              lead.priority === 'high'
                                ? 'text-rose-600'
                                : lead.priority === 'medium'
                                  ? 'text-amber-600'
                                  : 'text-slate-600'
                            }`}
                          >
                            {lead.priority} priority
                          </span>
                          {lead.city ? ` · ${lead.city}` : ''}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatINR(lead.dealValue)}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <select
                          aria-label={`Stage for ${lead.companyName}`}
                          value={lead.stage}
                          onChange={(e) =>
                            updateCrmLead(lead.id, { stage: e.target.value as CrmStage })
                          }
                          className="text-xs font-semibold border border-slate-200 rounded-md px-2 py-1.5 bg-white text-slate-800 focus:outline-none focus:border-indigo-600"
                        >
                          {STAGES.map((st) => (
                            <option key={st.id} value={st.id}>
                              {st.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <input
                          type="date"
                          aria-label={`Next follow-up for ${lead.companyName}`}
                          value={lead.nextFollowUpDate || ''}
                          onChange={(e) =>
                            updateCrmLead(lead.id, { nextFollowUpDate: e.target.value })
                          }
                          className={`text-xs font-mono border rounded-md px-2 py-1 bg-white ${
                            isDue
                              ? 'border-amber-400 text-amber-800 font-semibold'
                              : 'border-slate-200 text-slate-700'
                          }`}
                        />
                        {isDue && (
                          <div className="text-[10px] font-semibold text-amber-700 mt-0.5">
                            Follow-up due
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setActivityLeadId(lead.id)}
                            title="Log follow-up note"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                            Notes ({lead.activities.length})
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              onCreateBillForClient({
                                name: `${lead.companyName} (${lead.contactName})`,
                                phone: lead.phone,
                              })
                            }
                            title="Create bill for this client"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 border border-indigo-200 rounded-md"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Bill
                          </button>
                          {cleanDigits && (
                            <a
                              href={`tel:${cleanDigits}`}
                              title="Call client"
                              className="p-1.5 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md"
                            >
                              <Phone className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <a
                            href={buildWhatsAppLink(lead)}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Message on WhatsApp"
                            className="p-1.5 text-emerald-700 hover:bg-emerald-50 border border-slate-200 rounded-md"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                          <button
                            type="button"
                            onClick={() => openEdit(lead)}
                            aria-label={`Edit ${lead.companyName}`}
                            className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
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

      {/* Add / Edit Lead Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit CRM lead' : 'Add CRM lead'}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingId ? 'Edit Lead Details' : 'Add New Lead'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Company / Buyer Name *
                  </label>
                  <input
                    type="text"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Person *
                  </label>
                  <input
                    type="text"
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Mobile / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={form.gstin}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Deal Value (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={form.dealValue}
                    onChange={(e) => setForm({ ...form, dealValue: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Stage</label>
                  <select
                    value={form.stage}
                    onChange={(e) => setForm({ ...form, stage: e.target.value as CrmStage })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value as CrmPriority })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Next Follow-Up
                  </label>
                  <input
                    type="date"
                    value={form.nextFollowUpDate}
                    onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Lead Source</label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Direct Inquiry">Direct Inquiry</option>
                  <option value="IndiaMART / Trade Portal">IndiaMART / Trade Portal</option>
                  <option value="Field Sales Visit">Field Sales Visit</option>
                  <option value="Referral">Referral</option>
                  <option value="WhatsApp / Website">WhatsApp / Website</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Requirement / Notes
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  {editingId ? 'Save Changes' : 'Save Lead'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Follow-Up Notes Modal */}
      {activityLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Follow-up notes"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[88vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  {activityLead.companyName}
                </h3>
                <p className="text-xs text-slate-500">
                  {activityLead.contactName}
                  {activityLead.phone ? ` · ${activityLead.phone}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivityLeadId(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <div className="p-6 space-y-5">
              {activityLead.notes && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700">
                  <div className="font-semibold text-slate-900 mb-1">Account Brief</div>
                  {activityLead.notes}
                </div>
              )}

              <form onSubmit={handleLogActivity} className="space-y-2.5">
                <label className="block text-xs font-medium text-slate-700">
                  Add Call / Meeting / Follow-Up Update
                </label>
                <textarea
                  rows={2}
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5" />
                  Log Follow-Up Note
                </button>
              </form>

              <div className="border-t border-slate-200 pt-4 space-y-3">
                <div className="text-xs font-semibold text-slate-700">
                  Follow-Up History ({activityLead.activities.length})
                </div>
                {activityLead.activities.length === 0 ? (
                  <p className="text-xs text-slate-400">No follow-up logs recorded yet.</p>
                ) : (
                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {activityLead.activities.map((act) => (
                      <div
                        key={act.id}
                        className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs"
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500 mb-1">
                          <span className="font-semibold text-slate-700">{act.author}</span>
                          <span className="font-mono">{formatDateIN(act.date)}</span>
                        </div>
                        <p className="text-slate-800 leading-relaxed">{act.text}</p>
                      </div>
                    ))}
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
