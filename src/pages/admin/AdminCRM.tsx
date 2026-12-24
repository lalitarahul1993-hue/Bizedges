import React, { useMemo, useState } from 'react';
import {
  Briefcase,
  CalendarClock,
  CheckCircle2,
  Edit3,
  IndianRupee,
  MessageCircle,
  MessageSquarePlus,
  Plus,
  Receipt,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { CrmLead, CrmPriority, CrmStage, Shop, StaffMember } from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';

interface AdminCRMProps {
  shop: Shop;
  leads: CrmLead[];
  staff: StaffMember[];
  onCreateBillForClient: (client: {
    name: string;
    phone: string;
    email?: string;
    gstin?: string;
    address?: string;
  }) => void;
}

const STAGES: Array<{ id: CrmStage; label: string; tone: string }> = [
  { id: 'lead', label: 'New Lead', tone: 'text-slate-700' },
  { id: 'qualified', label: 'Qualified', tone: 'text-sky-700' },
  { id: 'proposal', label: 'Proposal Sent', tone: 'text-indigo-700' },
  { id: 'negotiation', label: 'Negotiation', tone: 'text-amber-700' },
  { id: 'won', label: 'Deal Won', tone: 'text-emerald-700' },
  { id: 'lost', label: 'Lost', tone: 'text-rose-700' },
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
  assignedStaffId: string;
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
  assignedStaffId: '',
  nextFollowUpDate: todayISODate(),
  notes: '',
};

export function AdminCRM({ shop, leads, staff, onCreateBillForClient }: AdminCRMProps) {
  const { addCrmLead, updateCrmLead, addCrmActivity, deleteCrmLead } = useApp();

  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | CrmStage>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadFormState>(EMPTY_FORM);

  const [activityLeadId, setActivityLeadId] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState('');

  const today = todayISODate();

  const metrics = useMemo(() => {
    const openLeads = leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const wonLeads = leads.filter((l) => l.stage === 'won');
    const pipelineValue = openLeads.reduce((s, l) => s + l.dealValue, 0);
    const wonValue = wonLeads.reduce((s, l) => s + l.dealValue, 0);
    const dueToday = openLeads.filter(
      (l) => l.nextFollowUpDate && l.nextFollowUpDate <= today
    ).length;
    return {
      totalCount: leads.length,
      openCount: openLeads.length,
      wonCount: wonLeads.length,
      pipelineValue,
      wonValue,
      dueToday,
    };
  }, [leads, today]);

  const teamStats = useMemo(() => {
    const buildRow = (id: string, name: string, roleLabel: string, memberLeads: CrmLead[]) => {
      const open = memberLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
      const won = memberLeads.filter((l) => l.stage === 'won');
      const lost = memberLeads.filter((l) => l.stage === 'lost');
      const overdue = open.filter(
        (l) => l.nextFollowUpDate && l.nextFollowUpDate <= today
      ).length;
      const notesLogged = leads.reduce(
        (sum, l) =>
          sum +
          l.activities.filter((a) => a.author.trim().toLowerCase() === name.trim().toLowerCase())
            .length,
        0
      );
      return {
        id,
        name,
        roleLabel,
        assignedCount: memberLeads.length,
        openCount: open.length,
        wonCount: won.length,
        lostCount: lost.length,
        overdueCount: overdue,
        notesLogged,
        pipelineValue: open.reduce((s, l) => s + l.dealValue, 0),
        wonValue: won.reduce((s, l) => s + l.dealValue, 0),
      };
    };

    const rows = [
      buildRow(
        'owner',
        shop.ownerName,
        'Owner / Admin',
        leads.filter((l) => !l.assignedStaffId)
      ),
      ...staff.map((st) =>
        buildRow(
          st.id,
          st.name,
          st.roleTitle,
          leads.filter((l) => l.assignedStaffId === st.id)
        )
      ),
    ];
    return rows;
  }, [leads, staff, shop.ownerName, today]);

  const recentTeamActivities = useMemo(() => {
    return leads
      .flatMap((l) =>
        l.activities.map((a, idx) => ({
          id: a.id,
          leadId: l.id,
          companyName: l.companyName,
          contactName: l.contactName,
          author: a.author,
          date: a.date,
          text: a.text,
          order: idx,
        }))
      )
      .sort((a, b) => b.date.localeCompare(a.date) || b.order - a.order)
      .slice(0, 15);
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter !== 'all' && l.stage !== stageFilter) return false;
      if (staffFilter === 'owner' && l.assignedStaffId) return false;
      if (staffFilter !== 'all' && staffFilter !== 'owner' && l.assignedStaffId !== staffFilter) {
        return false;
      }
      if (!q) return true;
      return (
        l.companyName.toLowerCase().includes(q) ||
        l.contactName.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.city.toLowerCase().includes(q) ||
        l.gstin.toLowerCase().includes(q)
      );
    });
  }, [leads, search, stageFilter, staffFilter]);

  const activityLead = useMemo(
    () => (activityLeadId ? leads.find((l) => l.id === activityLeadId) || null : null),
    [leads, activityLeadId]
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
      assignedStaffId: lead.assignedStaffId || '',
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
      assignedStaffId: form.assignedStaffId || undefined,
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
    addCrmActivity(activityLead.id, newNoteText, shop.ownerName);
    setNewNoteText('');
  };

  const buildWhatsAppLink = (lead: CrmLead) => {
    const digits = lead.phone.replace(/\D/g, '');
    const cleanPhone = digits.length === 10 ? `91${digits}` : digits;
    const msg = encodeURIComponent(
      `Hello ${lead.contactName}, following up from ${shop.name} regarding ${lead.companyName}.`
    );
    return cleanPhone ? `https://wa.me/${cleanPhone}?text=${msg}` : `https://wa.me/?text=${msg}`;
  };

  return (
    <div className="space-y-6">
      {/* CRM KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Pipeline Value</span>
            <IndianRupee className="w-4 h-4 text-sky-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {formatINR(metrics.pipelineValue)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.openCount} open deals in progress
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Won Deals Revenue</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-emerald-700 tabular-nums mt-2">
            {formatINR(metrics.wonValue)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {metrics.wonCount} converted clients
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total CRM Accounts</span>
            <Briefcase className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {metrics.totalCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">B2B buyers, dealers &amp; leads</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Follow-ups Due Today</span>
            <CalendarClock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display font-bold text-2xl text-amber-600 tabular-nums mt-2">
            {metrics.dueToday}
          </div>
          <div className="text-xs text-slate-500 mt-1">Scheduled calls &amp; quotes</div>
        </div>
      </div>

      {/* Main CRM Table & Pipeline Controls */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-base text-slate-900">
              CRM Pipeline &amp; Client Accounts
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track corporate leads, log follow-ups, update deal stages, and bill clients directly
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search company, contact, city..."
                className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg w-52 focus:outline-none focus:border-sky-600"
              />
            </div>

            <select
              aria-label="Filter leads by team member"
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="px-3 py-2 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-indigo-600"
            >
              <option value="all">All Team Members</option>
              <option value="owner">Owner ({shop.ownerName})</option>
              {staff.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={openAdd}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Client / Lead
            </button>
          </div>
        </div>

        {/* Stage Filter Bar */}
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
            All ({leads.length})
          </button>
          {STAGES.map((st) => {
            const count = leads.filter((l) => l.stage === st.id).length;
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
                <th className="py-3 px-3 font-medium">Location / GSTIN</th>
                <th className="py-3 px-3 font-medium text-right">Deal Value</th>
                <th className="py-3 px-3 font-medium">Stage</th>
                <th className="py-3 px-3 font-medium">Follow-up &amp; Owner</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                    {leads.length === 0 ? (
                      <div className="space-y-2">
                        <Users className="w-7 h-7 text-slate-300 mx-auto" />
                        <p>No CRM leads or B2B clients added yet.</p>
                        <button
                          type="button"
                          onClick={openAdd}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Your First CRM Lead
                        </button>
                      </div>
                    ) : (
                      'No CRM accounts match your current search or stage filter.'
                    )}
                  </td>
                </tr>
              ) : (
                filteredLeads.map((lead) => {
                  const assignedStaff = staff.find((s) => s.id === lead.assignedStaffId);
                  const isDue =
                    lead.stage !== 'won' &&
                    lead.stage !== 'lost' &&
                    lead.nextFollowUpDate &&
                    lead.nextFollowUpDate <= today;
                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{lead.companyName}</div>
                        <div className="text-xs text-slate-500">
                          {lead.contactName}
                          {lead.phone ? ` · ${lead.phone}` : ''}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          Priority:{' '}
                          <span
                            className={`font-semibold capitalize ${
                              lead.priority === 'high'
                                ? 'text-rose-600'
                                : lead.priority === 'medium'
                                  ? 'text-amber-600'
                                  : 'text-slate-600'
                            }`}
                          >
                            {lead.priority}
                          </span>
                          {' · '}
                          {lead.source}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-xs text-slate-600 whitespace-nowrap">
                        <div>{lead.city || '—'}</div>
                        <div className="font-mono text-[11px] text-slate-400">
                          {lead.gstin || 'No GSTIN'}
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

                      <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                        <div
                          className={`font-medium tabular-nums ${
                            isDue ? 'text-amber-700 font-semibold' : 'text-slate-700'
                          }`}
                        >
                          {lead.nextFollowUpDate ? formatDateIN(lead.nextFollowUpDate) : 'Not set'}
                          {isDue ? ' (Due)' : ''}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {assignedStaff ? assignedStaff.name : shop.ownerName}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onCreateBillForClient({
                                name: `${lead.companyName} (${lead.contactName})`,
                                phone: lead.phone,
                                email: lead.email,
                                gstin: lead.gstin,
                                address: lead.city,
                              })
                            }
                            title="Create GST/Non-GST Bill for this client"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 border border-indigo-200 rounded-md"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            Bill
                          </button>
                          <button
                            type="button"
                            onClick={() => setActivityLeadId(lead.id)}
                            title="View & add follow-up notes"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md"
                          >
                            <MessageSquarePlus className="w-3.5 h-3.5" />
                            Notes ({lead.activities.length})
                          </button>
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
                          <button
                            type="button"
                            onClick={() => deleteCrmLead(lead.id)}
                            aria-label={`Delete ${lead.companyName}`}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md"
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

      {/* Team CRM Performance & Activity Visibility (Owner View) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Team CRM Performance
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Live breakdown of leads, won deals, overdue follow-ups &amp; notes by team member
              </p>
            </div>
            <Users className="w-4 h-4 text-indigo-700 shrink-0" />
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] text-slate-500">
                  <th className="py-2.5 px-4 font-medium">Team Member</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Leads</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Open</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Won</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Lost</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Due</th>
                  <th className="py-2.5 px-2.5 font-medium text-right">Notes</th>
                  <th className="py-2.5 px-4 font-medium text-right">Pipeline / Won</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs tabular-nums">
                {teamStats.map((row) => (
                  <tr
                    key={row.id}
                    onClick={() => setStaffFilter(staffFilter === row.id ? 'all' : row.id)}
                    className={`cursor-pointer transition-colors hover:bg-slate-50 ${
                      staffFilter === row.id ? 'bg-indigo-50/60' : ''
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{row.name}</div>
                      <div className="text-[11px] text-slate-500">{row.roleLabel}</div>
                    </td>
                    <td className="py-3 px-2.5 text-right font-semibold text-slate-900">
                      {row.assignedCount}
                    </td>
                    <td className="py-3 px-2.5 text-right text-sky-700 font-medium">
                      {row.openCount}
                    </td>
                    <td className="py-3 px-2.5 text-right text-emerald-700 font-semibold">
                      {row.wonCount}
                    </td>
                    <td className="py-3 px-2.5 text-right text-rose-600">{row.lostCount}</td>
                    <td
                      className={`py-3 px-2.5 text-right font-semibold ${
                        row.overdueCount > 0 ? 'text-amber-700' : 'text-slate-400'
                      }`}
                    >
                      {row.overdueCount}
                    </td>
                    <td className="py-3 px-2.5 text-right font-medium text-indigo-700">
                      {row.notesLogged}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">
                        {formatINR(row.pipelineValue)}
                      </div>
                      <div className="font-mono text-[10px] text-emerald-700">
                        Won {formatINR(row.wonValue)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 className="font-display font-bold text-sm text-slate-900">
                Recent Team Activity Feed
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every follow-up note logged by staff &amp; owner
              </p>
            </div>
            <MessageSquarePlus className="w-4 h-4 text-sky-600 shrink-0" />
          </div>
          <div className="p-4 max-h-80 overflow-y-auto space-y-2.5">
            {recentTeamActivities.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">
                No follow-up notes logged by your team yet.
              </p>
            ) : (
              recentTeamActivities.map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setActivityLeadId(act.leadId)}
                  className="w-full text-left p-3 rounded-lg bg-slate-50 hover:bg-indigo-50/50 border border-slate-200 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-indigo-700 truncate">{act.author}</span>
                    <span className="font-mono text-slate-500 shrink-0">
                      {formatDateIN(act.date)}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-900 mt-0.5 truncate">
                    {act.companyName}
                    <span className="font-normal text-slate-500"> · {act.contactName}</span>
                  </div>
                  <p className="text-xs text-slate-700 mt-1 leading-relaxed">{act.text}</p>
                </button>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Add / Edit CRM Lead Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={editingId ? 'Edit CRM client' : 'Add CRM client'}
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingId ? 'Edit CRM Account / Lead' : 'Add New CRM Client / Lead'}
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
                    placeholder="e.g. Apex Steel Traders Pvt Ltd"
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
                    placeholder="e.g. Rajesh Kulkarni"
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
                    placeholder="98XXXXXXXX"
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
                    placeholder="procurement@company.in"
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
                    placeholder="Pune / Indore"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={form.gstin}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value })}
                    placeholder="27AABCA1234F1Z5"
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
                    placeholder="50000"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Pipeline Stage
                  </label>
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

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Lead Source
                  </label>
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
                    Assign Account Manager
                  </label>
                  <select
                    value={form.assignedStaffId}
                    onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="">Owner ({shop.ownerName})</option>
                    {staff.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.name} ({st.roleTitle})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Requirement / Deal Notes
                </label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Products needed, credit terms, delivery schedule..."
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
                  {editingId ? 'Save Changes' : 'Save CRM Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Activity & Follow-up Notes Modal */}
      {activityLead && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="CRM follow-up notes"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[88vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  {activityLead.companyName}
                </h3>
                <p className="text-xs text-slate-500">
                  {activityLead.contactName} · {activityLead.phone}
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
                  Add Call / Meeting / Quotation Log
                </label>
                <textarea
                  rows={2}
                  value={newNoteText}
                  onChange={(e) => setNewNoteText(e.target.value)}
                  placeholder="e.g. Sent revised GST quotation for 500 units, awaiting PO confirmation..."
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
                <div className="text-xs font-semibold text-slate-700">Activity Timeline</div>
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
