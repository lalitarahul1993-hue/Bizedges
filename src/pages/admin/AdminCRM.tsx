import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRightCircle,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  CloudUpload,
  Edit3,
  FileSpreadsheet,
  FileText,
  IndianRupee,
  Kanban,
  LifeBuoy,
  List,
  MessageCircle,
  MessageSquarePlus,
  Phone,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type {
  CrmLead,
  CrmPriority,
  CrmQuotation,
  CrmQuotationKind,
  CrmStage,
  Shop,
  StaffMember,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { useFirebaseSync } from '../../context/FirebaseSyncContext';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';
import {
  buildTelHref,
  buildWhatsAppGreetingUrl,
  getStageDef,
  LEAD_SOURCES,
  PIPELINE_STAGES,
  toCanonicalStage,
} from './crm/crmUtils';
import { FacebookCsvImportModal } from './crm/FacebookCsvImportModal';
import { CrmQuotationModal } from './crm/CrmQuotationModal';
import { CrmQuotationPrintModal } from './crm/CrmQuotationPrintModal';
import { CrmOrdersTab } from './crm/CrmOrdersTab';
import { CrmCustomersTab } from './crm/CrmCustomersTab';
import { CrmTicketsTab } from './crm/CrmTicketsTab';

export type CrmPowerTab = 'leads' | 'quotations' | 'orders' | 'customers' | 'tickets';
export type CrmQuickAction = 'add_lead' | 'create_quote' | 'import_csv' | null;

interface AdminCRMProps {
  shop: Shop;
  leads: CrmLead[];
  staff: StaffMember[];
  initialTab?: CrmPowerTab;
  initialAction?: CrmQuickAction;
  onClearInitialAction?: () => void;
  onCreateBillForClient: (client: {
    name: string;
    phone: string;
    email?: string;
    gstin?: string;
    address?: string;
  }) => void;
}

interface LeadFormState {
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  gstin: string;
  city: string;
  source: string;
  campaignName: string;
  dealValue: string;
  stage: CrmStage;
  priority: CrmPriority;
  assignedStaffId: string;
  nextFollowUpDate: string;
  nextFollowUpTime: string;
  notes: string;
}

const EMPTY_FORM: LeadFormState = {
  companyName: '',
  contactName: '',
  phone: '',
  email: '',
  gstin: '',
  city: '',
  source: 'Manual',
  campaignName: '',
  dealValue: '',
  stage: 'lead',
  priority: 'medium',
  assignedStaffId: '',
  nextFollowUpDate: todayISODate(),
  nextFollowUpTime: '11:00',
  notes: '',
};

const QUOTE_STATUS_STYLE: Record<CrmQuotation['status'], string> = {
  draft: 'bg-slate-100 text-slate-700 border-slate-200',
  sent: 'bg-sky-50 text-sky-700 border-sky-200',
  accepted: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  converted: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  rejected: 'bg-rose-50 text-rose-700 border-rose-200',
};

export function AdminCRM({
  shop,
  leads,
  staff,
  initialTab = 'leads',
  initialAction = null,
  onClearInitialAction,
  onCreateBillForClient,
}: AdminCRMProps) {
  const {
    crmQuotations,
    crmOrders,
    crmCustomers,
    crmTickets,
    addCrmLead,
    addCrmLeadsBulk,
    updateCrmLead,
    addCrmActivity,
    deleteCrmLead,
    addCrmQuotation,
    updateCrmQuotation,
    deleteCrmQuotation,
    convertQuotationToProforma,
    addCrmOrder,
    updateCrmOrder,
    deleteCrmOrder,
    addCrmCustomer,
    deleteCrmCustomer,
    addCrmTicket,
    updateCrmTicket,
    deleteCrmTicket,
  } = useApp();

  const { lastBackupAt, syncCloudBackup, refreshFromCloud, refreshingCloud, firebaseUser } =
    useFirebaseSync();
  const [backingUp, setBackingUp] = useState(false);

  const [activeTab, setActiveTab] = useState<CrmPowerTab>(initialTab);
  const [leadsView, setLeadsView] = useState<'list' | 'pipeline'>('list');

  // Leads Filters
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState<'all' | 'due_today' | CrmStage>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [staffFilter, setStaffFilter] = useState<string>('all');

  // Modals
  const [leadModalOpen, setLeadModalOpen] = useState(false);
  const [editingLeadId, setEditingLeadId] = useState<string | null>(null);
  const [form, setForm] = useState<LeadFormState>(EMPTY_FORM);

  const [importModalOpen, setImportModalOpen] = useState(false);

  const [quoteModalOpen, setQuoteModalOpen] = useState(false);
  const [quoteInitialLead, setQuoteInitialLead] = useState<CrmLead | null>(null);
  const [editingQuotation, setEditingQuotation] = useState<CrmQuotation | null>(null);
  const [quoteDefaultKind, setQuoteDefaultKind] = useState<CrmQuotationKind>('quotation');
  const [printQuotation, setPrintQuotation] = useState<CrmQuotation | null>(null);

  const [activityLeadId, setActivityLeadId] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState('');

  const today = todayISODate();

  // Scoped shop collections (computed locally — zero extra Firestore reads)
  const shopQuotations = useMemo(
    () => crmQuotations.filter((q) => q.shopId === shop.id),
    [crmQuotations, shop.id]
  );
  const shopOrders = useMemo(
    () => crmOrders.filter((o) => o.shopId === shop.id),
    [crmOrders, shop.id]
  );
  const shopCustomers = useMemo(
    () => crmCustomers.filter((c) => c.shopId === shop.id),
    [crmCustomers, shop.id]
  );
  const shopTickets = useMemo(
    () => crmTickets.filter((t) => t.shopId === shop.id),
    [crmTickets, shop.id]
  );

  // Sync external quick actions from Admin Overview
  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!initialAction) return;
    if (initialAction === 'add_lead') {
      setActiveTab('leads');
      setEditingLeadId(null);
      setForm({ ...EMPTY_FORM, nextFollowUpDate: todayISODate() });
      setLeadModalOpen(true);
    } else if (initialAction === 'create_quote') {
      setActiveTab('quotations');
      setQuoteInitialLead(null);
      setEditingQuotation(null);
      setQuoteDefaultKind('quotation');
      setQuoteModalOpen(true);
    } else if (initialAction === 'import_csv') {
      setActiveTab('leads');
      setImportModalOpen(true);
    }
    onClearInitialAction?.();
  }, [initialAction, onClearInitialAction]);

  // Live Overview KPIs
  const metrics = useMemo(() => {
    const openLeads = leads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
    const wonLeads = leads.filter((l) => l.stage === 'won');
    const pipelineValue = openLeads.reduce((s, l) => s + (Number(l.dealValue) || 0), 0);
    const dueToday = openLeads.filter(
      (l) => l.nextFollowUpDate && l.nextFollowUpDate <= today
    ).length;
    const activeQuotesValue = shopQuotations
      .filter((q) => q.status !== 'rejected' && q.status !== 'converted')
      .reduce((s, q) => s + (Number(q.grandTotal) || 0), 0);
    const pendingOrdersCount = shopOrders.filter((o) => o.status !== 'delivered').length;
    const openTicketsCount = shopTickets.filter((t) => t.status !== 'resolved').length;
    return {
      totalLeads: leads.length,
      openLeadsCount: openLeads.length,
      wonCount: wonLeads.length,
      pipelineValue,
      dueToday,
      activeQuotesValue,
      pendingOrdersCount,
      openTicketsCount,
    };
  }, [leads, shopQuotations, shopOrders, shopTickets, today]);

  const availableSources = useMemo(() => {
    const set = new Set<string>(LEAD_SOURCES);
    for (const l of leads) {
      if (l.source) set.add(l.source);
    }
    return Array.from(set);
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      const canonical = toCanonicalStage(l.stage);
      if (stageFilter === 'due_today') {
        const isOpen = canonical !== 'won' && canonical !== 'lost';
        if (!isOpen || !l.nextFollowUpDate || l.nextFollowUpDate > today) return false;
      } else if (stageFilter !== 'all' && canonical !== toCanonicalStage(stageFilter)) {
        return false;
      }
      if (sourceFilter !== 'all' && l.source !== sourceFilter) return false;
      if (staffFilter === 'unassigned' && l.assignedStaffId) return false;
      if (staffFilter !== 'all' && staffFilter !== 'unassigned' && l.assignedStaffId !== staffFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (l.contactName || '').toLowerCase().includes(q) ||
        (l.companyName || '').toLowerCase().includes(q) ||
        (l.phone || '').includes(q) ||
        (l.city || '').toLowerCase().includes(q) ||
        (l.campaignName || '').toLowerCase().includes(q) ||
        (l.source || '').toLowerCase().includes(q)
      );
    });
  }, [leads, search, stageFilter, sourceFilter, staffFilter, today]);

  const staffNameById = useMemo(() => {
    const m = new Map<string, string>();
    for (const st of staff) m.set(st.id, st.name);
    return m;
  }, [staff]);

  const teamStats = useMemo(() => {
    const buildRow = (id: string, name: string, roleLabel: string, memberLeads: CrmLead[]) => {
      const open = memberLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost');
      const won = memberLeads.filter((l) => l.stage === 'won');
      const due = open.filter((l) => l.nextFollowUpDate && l.nextFollowUpDate <= today).length;
      return {
        id,
        name,
        roleLabel,
        total: memberLeads.length,
        open: open.length,
        won: won.length,
        due,
        pipeline: open.reduce((s, l) => s + (Number(l.dealValue) || 0), 0),
      };
    };
    const rows = [
      buildRow('unassigned', 'Owner / Unassigned', 'Admin', leads.filter((l) => !l.assignedStaffId)),
      ...staff.map((st) =>
        buildRow(st.id, st.name, st.roleTitle, leads.filter((l) => l.assignedStaffId === st.id))
      ),
    ];
    return rows.filter((r) => r.total > 0);
  }, [leads, staff, today]);

  const activityLead = useMemo(
    () => (activityLeadId ? leads.find((l) => l.id === activityLeadId) || null : null),
    [leads, activityLeadId]
  );

  // Handlers
  const openAddLead = () => {
    setEditingLeadId(null);
    setForm({ ...EMPTY_FORM, nextFollowUpDate: todayISODate() });
    setLeadModalOpen(true);
  };

  const openEditLead = (lead: CrmLead) => {
    setEditingLeadId(lead.id);
    setForm({
      companyName: lead.companyName || '',
      contactName: lead.contactName || '',
      phone: lead.phone || '',
      email: lead.email || '',
      gstin: lead.gstin || '',
      city: lead.city || '',
      source: lead.source || 'Manual',
      campaignName: lead.campaignName || '',
      dealValue: lead.dealValue ? String(lead.dealValue) : '',
      stage: toCanonicalStage(lead.stage),
      priority: lead.priority || 'medium',
      assignedStaffId: lead.assignedStaffId || '',
      nextFollowUpDate: lead.nextFollowUpDate || todayISODate(),
      nextFollowUpTime: lead.nextFollowUpTime || '',
      notes: lead.notes || '',
    });
    setLeadModalOpen(true);
  };

  const handleSaveLead = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.contactName.trim() && !form.companyName.trim()) return;
    const payload = {
      shopId: shop.id,
      companyName: form.companyName.trim() || form.contactName.trim(),
      contactName: form.contactName.trim() || form.companyName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      gstin: form.gstin.trim().toUpperCase(),
      city: form.city.trim(),
      source: form.source || 'Manual',
      campaignName: form.campaignName.trim() || undefined,
      dealValue: Math.max(0, Number(form.dealValue) || 0),
      stage: form.stage,
      priority: form.priority,
      assignedStaffId: form.assignedStaffId || undefined,
      nextFollowUpDate: form.nextFollowUpDate,
      nextFollowUpTime: form.nextFollowUpTime || undefined,
      notes: form.notes.trim(),
    };
    if (editingLeadId) {
      updateCrmLead(editingLeadId, payload);
    } else {
      addCrmLead(payload);
    }
    setLeadModalOpen(false);
  };

  const handleConvertLeadToQuotation = (lead: CrmLead) => {
    setQuoteInitialLead(lead);
    setEditingQuotation(null);
    setQuoteDefaultKind('quotation');
    setQuoteModalOpen(true);
  };

  const handleCloudBackup = async () => {
    setBackingUp(true);
    try {
      await syncCloudBackup();
    } finally {
      setBackingUp(false);
    }
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activityLead || !newNoteText.trim()) return;
    addCrmActivity(activityLead.id, newNoteText, shop.ownerName || 'Admin');
    setNewNoteText('');
  };

  const tabs: Array<{ id: CrmPowerTab; label: string; icon: React.ComponentType<{ className?: string }>; count?: number }> = [
    { id: 'leads', label: 'Leads & Pipeline', icon: Briefcase, count: metrics.openLeadsCount },
    { id: 'quotations', label: 'Quotations & P.I.', icon: FileText, count: shopQuotations.length },
    { id: 'orders', label: 'Orders & Delivery', icon: Truck, count: metrics.pendingOrdersCount },
    { id: 'customers', label: 'Customers Directory', icon: UserCheck, count: shopCustomers.length },
    { id: 'tickets', label: 'Support Tickets', icon: LifeBuoy, count: metrics.openTicketsCount },
  ];

  const renderLeadActions = (lead: CrmLead, compact = false) => (
    <div className={`flex flex-wrap items-center gap-1.5 ${compact ? 'pt-2 border-t border-slate-100' : ''}`}>
      {lead.phone && (
        <>
          <a
            href={buildTelHref(lead.phone)}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            title="Direct Call"
          >
            <Phone className="w-3 h-3" />
            {!compact && 'Call'}
          </a>
          <a
            href={buildWhatsAppGreetingUrl({
              phone: lead.phone,
              clientName: lead.contactName,
              companyName: lead.companyName,
              shopName: shop.name,
            })}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md"
            title="WhatsApp Greeting"
          >
            <MessageCircle className="w-3 h-3" />
            {!compact && 'WhatsApp'}
          </a>
        </>
      )}
      <button
        type="button"
        onClick={() => handleConvertLeadToQuotation(lead)}
        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md"
        title="Convert to Quotation"
      >
        <ArrowRightCircle className="w-3 h-3" />
        {compact ? 'Quote' : 'Convert to Quotation'}
      </button>
      <button
        type="button"
        onClick={() => setActivityLeadId(lead.id)}
        className="p-1 text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 rounded-md"
        title="Follow-up Notes"
      >
        <MessageSquarePlus className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() =>
          onCreateBillForClient({
            name: lead.companyName || lead.contactName,
            phone: lead.phone,
            email: lead.email,
            gstin: lead.gstin,
            address: lead.city,
          })
        }
        className="p-1 text-slate-500 hover:text-emerald-700 hover:bg-emerald-50 rounded-md"
        title="Create GST Bill"
      >
        <Receipt className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() => openEditLead(lead)}
        className="p-1 text-slate-500 hover:text-sky-700 hover:bg-sky-50 rounded-md"
        title="Edit Lead"
      >
        <Edit3 className="w-3.5 h-3.5" />
      </button>
      <button
        type="button"
        onClick={() => deleteCrmLead(lead.id)}
        className="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md"
        title="Delete Lead"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
    </div>
  );

  return (
    <div className="space-y-5">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900">
            CRM &amp; Sales Power Center
          </h2>
          <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
            <span>Cloud-synced across devices via Firebase Firestore.</span>
            {lastBackupAt && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-700 font-semibold text-[11px]">
                <CheckCircle2 className="w-3 h-3" />
                Synced {lastBackupAt}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {firebaseUser && (
            <>
              <button
                type="button"
                onClick={() => void refreshFromCloud(false)}
                disabled={refreshingCloud}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${refreshingCloud ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                type="button"
                onClick={handleCloudBackup}
                disabled={backingUp}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg disabled:opacity-60"
              >
                {backingUp ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <CloudUpload className="w-3.5 h-3.5 text-indigo-700" />
                )}
                Sync Now
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Import Facebook/CSV Leads
          </button>
          <button
            type="button"
            onClick={() => {
              setQuoteInitialLead(null);
              setEditingQuotation(null);
              setQuoteDefaultKind('quotation');
              setQuoteModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
          >
            <FileText className="w-3.5 h-3.5" />
            + Create Quotation
          </button>
          <button
            type="button"
            onClick={openAddLead}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Lead
          </button>
        </div>
      </div>

      {/* Live Overview KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Total Leads</span>
            <Briefcase className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1.5">
            {metrics.totalLeads}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {metrics.openLeadsCount} active · {metrics.wonCount} won
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Pipeline Value</span>
            <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-emerald-700 tabular-nums mt-1.5">
            {formatINR(metrics.pipelineValue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">Potential open deals</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Active Quotations</span>
            <FileText className="w-3.5 h-3.5 text-sky-600" />
          </div>
          <div className="font-display font-bold text-2xl text-sky-700 tabular-nums mt-1.5">
            {formatINR(metrics.activeQuotesValue)}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {shopQuotations.length} quote{shopQuotations.length === 1 ? '' : 's'} / P.I.
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
            <span>Pending Orders</span>
            <Truck className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-1.5">
            {metrics.pendingOrdersCount}
          </div>
          <div className="text-[11px] text-slate-500 mt-0.5">
            {metrics.openTicketsCount} open ticket{metrics.openTicketsCount === 1 ? '' : 's'}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setActiveTab('leads');
            setStageFilter('due_today');
          }}
          className={`col-span-2 lg:col-span-1 text-left rounded-xl p-4 border transition-colors ${
            metrics.dueToday > 0
              ? 'bg-amber-50 border-amber-300 hover:bg-amber-100/70'
              : 'bg-white border-slate-200 hover:bg-slate-50'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-medium text-amber-800">
            <span>Today&apos;s Follow-ups</span>
            <CalendarClock className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="font-display font-bold text-2xl text-amber-700 tabular-nums mt-1.5">
            {metrics.dueToday}
          </div>
          <div className="text-[11px] text-amber-700 mt-0.5">Tap to filter due now →</div>
        </button>
      </div>

      {/* 5-Tab Bar */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 border-b border-slate-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold rounded-t-lg whitespace-nowrap border-b-2 transition-colors ${
                active
                  ? 'border-indigo-700 text-indigo-800 bg-indigo-50/70'
                  : 'border-transparent text-slate-600 hover:text-slate-900 hover:bg-slate-100/70'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
              {typeof tab.count === 'number' && tab.count > 0 && (
                <span
                  className={`ml-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded ${
                    active ? 'bg-indigo-700 text-white' : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LEADS & FOLLOW-UP PIPELINE */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          {/* Search + Filters + View Toggle */}
          <div className="bg-white border border-slate-200 rounded-xl p-3.5 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, company, phone, city or campaign..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50 focus:bg-white"
              />
            </div>

            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as 'all' | 'due_today' | CrmStage)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Stages</option>
              <option value="due_today">Today&apos;s Follow-ups ({metrics.dueToday})</option>
              {PIPELINE_STAGES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Sources</option>
              {availableSources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>

            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              <option value="all">All Staff</option>
              <option value="unassigned">Owner / Unassigned</option>
              {staff.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.name}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setLeadsView('list')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold ${
                  leadsView === 'list' ? 'bg-white text-indigo-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                List
              </button>
              <button
                type="button"
                onClick={() => setLeadsView('pipeline')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-semibold ${
                  leadsView === 'pipeline' ? 'bg-white text-indigo-800 shadow-xs' : 'text-slate-600'
                }`}
              >
                <Kanban className="w-3.5 h-3.5" />
                Pipeline
              </button>
            </div>
          </div>

          {filteredLeads.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <Briefcase className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">No leads match your filters</p>
              <p className="text-xs text-slate-500 mt-1">
                Add a lead manually or import leads directly from Facebook / Meta Lead Ads CSV.
              </p>
            </div>
          ) : leadsView === 'list' ? (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {filteredLeads.map((lead) => {
                const stageDef = getStageDef(lead.stage);
                const isDue =
                  lead.stage !== 'won' &&
                  lead.stage !== 'lost' &&
                  Boolean(lead.nextFollowUpDate && lead.nextFollowUpDate <= today);
                const assignee = lead.assignedStaffId
                  ? staffNameById.get(lead.assignedStaffId) || 'Staff'
                  : 'Owner / Unassigned';
                return (
                  <div
                    key={lead.id}
                    className={`bg-white border rounded-xl p-4 space-y-2.5 ${
                      isDue ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <h4 className="font-semibold text-sm text-slate-900 truncate">
                            {lead.contactName || lead.companyName}
                          </h4>
                          {lead.companyName && lead.companyName !== lead.contactName && (
                            <span className="text-xs text-slate-500 truncate">
                              · {lead.companyName}
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span className="font-mono text-slate-700 font-medium">{lead.phone}</span>
                          {lead.city && <span>· {lead.city}</span>}
                          <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                            {lead.source || 'Manual'}
                          </span>
                          {lead.campaignName && (
                            <span className="text-indigo-700 font-medium truncate max-w-[160px]">
                              {lead.campaignName}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="font-mono font-bold text-sm text-slate-900 tabular-nums">
                          {formatINR(lead.dealValue)}
                        </div>
                        <select
                          value={toCanonicalStage(lead.stage)}
                          onChange={(e) =>
                            updateCrmLead(lead.id, { stage: e.target.value as CrmStage })
                          }
                          className={`mt-1 px-2 py-0.5 text-[10px] font-bold rounded border ${stageDef.badgeBg}`}
                        >
                          {PIPELINE_STAGES.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Users className="w-3 h-3 text-slate-400" />
                        {assignee}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isDue ? 'text-amber-700 font-bold' : 'text-slate-600'
                        }`}
                      >
                        <CalendarClock className="w-3 h-3" />
                        Follow-up: {formatDateIN(lead.nextFollowUpDate)}
                        {lead.nextFollowUpTime ? ` at ${lead.nextFollowUpTime}` : ''}
                      </span>
                    </div>

                    {lead.notes && (
                      <p className="text-xs text-slate-600 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-100 line-clamp-2">
                        {lead.notes}
                      </p>
                    )}

                    {renderLeadActions(lead)}
                  </div>
                );
              })}
            </div>
          ) : (
            /* Stage Pipeline Kanban View */
            <div className="overflow-x-auto pb-2">
              <div className="grid grid-flow-col auto-cols-[270px] gap-3 min-w-max">
                {PIPELINE_STAGES.map((col) => {
                  const colLeads = filteredLeads.filter(
                    (l) => toCanonicalStage(l.stage) === col.id
                  );
                  const colValue = colLeads.reduce((s, l) => s + (Number(l.dealValue) || 0), 0);
                  return (
                    <div
                      key={col.id}
                      className={`bg-slate-50 border border-slate-200 border-t-4 ${col.borderTop} rounded-xl p-3 flex flex-col gap-2.5`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="text-xs font-bold text-slate-900">{col.label}</div>
                          <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                            {formatINR(colValue)}
                          </div>
                        </div>
                        <span className="px-2 py-0.5 text-[11px] font-bold bg-white border border-slate-200 rounded text-slate-700">
                          {colLeads.length}
                        </span>
                      </div>
                      <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-0.5">
                        {colLeads.length === 0 ? (
                          <div className="text-[11px] text-slate-400 text-center py-6 border border-dashed border-slate-200 rounded-lg">
                            No leads
                          </div>
                        ) : (
                          colLeads.map((lead) => (
                            <div
                              key={lead.id}
                              className="bg-white border border-slate-200 rounded-lg p-3 space-y-2 shadow-xs"
                            >
                              <div>
                                <div className="font-semibold text-xs text-slate-900 truncate">
                                  {lead.contactName || lead.companyName}
                                </div>
                                <div className="text-[11px] text-slate-500 truncate">
                                  {lead.companyName} · {lead.phone}
                                </div>
                              </div>
                              <div className="flex items-center justify-between text-[11px]">
                                <span className="font-mono font-bold text-indigo-800">
                                  {formatINR(lead.dealValue)}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                                  {lead.source || 'Manual'}
                                </span>
                              </div>
                              <select
                                value={toCanonicalStage(lead.stage)}
                                onChange={(e) =>
                                  updateCrmLead(lead.id, { stage: e.target.value as CrmStage })
                                }
                                className="w-full px-2 py-1 text-[10px] font-semibold border border-slate-200 rounded bg-slate-50"
                              >
                                {PIPELINE_STAGES.map((s) => (
                                  <option key={s.id} value={s.id}>
                                    Move to: {s.label}
                                  </option>
                                ))}
                              </select>
                              {renderLeadActions(lead, true)}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Team CRM Performance Summary */}
          {teamStats.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3 border-b border-slate-200 bg-slate-50/70">
                <h3 className="font-display font-bold text-sm text-slate-900">
                  Team CRM Ownership &amp; Pipeline
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-5 font-semibold">Team Member</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Assigned</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Open</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Won</th>
                      <th className="py-2.5 px-4 font-semibold text-right">Due Today</th>
                      <th className="py-2.5 px-5 font-semibold text-right">Pipeline Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {teamStats.map((row) => (
                      <tr key={row.id}>
                        <td className="py-2.5 px-5 font-semibold text-slate-900">
                          {row.name}{' '}
                          <span className="font-normal text-slate-400">· {row.roleLabel}</span>
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{row.total}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums">{row.open}</td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-emerald-700 font-semibold">
                          {row.won}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-amber-700 font-semibold">
                          {row.due}
                        </td>
                        <td className="py-2.5 px-5 text-right font-mono font-semibold tabular-nums">
                          {formatINR(row.pipeline)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: QUOTATIONS & PROFORMA INVOICES */}
      {activeTab === 'quotations' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Create professional quotations, convert to Proforma Invoice (P.I.) or final GST Bill in 1 click, and print/save PDF with your company logo.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setQuoteInitialLead(null);
                  setEditingQuotation(null);
                  setQuoteDefaultKind('proforma');
                  setQuoteModalOpen(true);
                }}
                className="px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-lg"
              >
                + New Proforma Invoice
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuoteInitialLead(null);
                  setEditingQuotation(null);
                  setQuoteDefaultKind('quotation');
                  setQuoteModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                <Plus className="w-3.5 h-3.5" />
                Create Quotation
              </button>
            </div>
          </div>

          {shopQuotations.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
              <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-semibold text-slate-800">No quotations or proforma invoices yet</p>
              <p className="text-xs text-slate-500 mt-1">
                Click &ldquo;Create Quotation&rdquo; above or &ldquo;Convert to Quotation&rdquo; on any lead card.
              </p>
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse min-w-[780px]">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                      <th className="py-3 px-4 font-semibold">Number</th>
                      <th className="py-3 px-4 font-semibold">Client / Company</th>
                      <th className="py-3 px-4 font-semibold">Date / Valid</th>
                      <th className="py-3 px-4 font-semibold text-right">Amount</th>
                      <th className="py-3 px-4 font-semibold">Status</th>
                      <th className="py-3 px-4 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {shopQuotations.map((q) => (
                      <tr key={q.id} className="hover:bg-slate-50/70">
                        <td className="py-3 px-4 whitespace-nowrap">
                          <div className="font-mono font-bold text-slate-900">{q.quoteNumber}</div>
                          <span
                            className={`inline-block mt-0.5 px-1.5 py-0.5 text-[10px] font-bold rounded ${
                              q.kind === 'proforma'
                                ? 'bg-indigo-100 text-indigo-800'
                                : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {q.kind === 'proforma' ? 'Proforma (P.I.)' : 'Quotation'}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900">
                            {q.companyName || q.clientName}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {q.clientName} {q.clientPhone ? `· ${q.clientPhone}` : ''}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                          <div>{formatDateIN(q.issueDate)}</div>
                          <div className="text-[11px] text-slate-400">
                            Valid till {formatDateIN(q.validUntil)}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatINR(q.grandTotal, true)}
                          <div className="font-sans text-[10px] font-normal text-slate-500">
                            {q.applyGst ? 'Incl. GST' : 'Non-GST'}
                          </div>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={q.status}
                            onChange={(e) =>
                              updateCrmQuotation(q.id, {
                                status: e.target.value as CrmQuotation['status'],
                              })
                            }
                            className={`px-2 py-1 text-[10px] font-bold rounded border ${QUOTE_STATUS_STYLE[q.status]}`}
                          >
                            <option value="draft">Draft</option>
                            <option value="sent">Sent</option>
                            <option value="accepted">Accepted</option>
                            <option value="converted">Converted</option>
                            <option value="rejected">Rejected</option>
                          </select>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPrintQuotation(q)}
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md"
                              title="Print / Save PDF"
                            >
                              <Printer className="w-3 h-3" />
                              PDF
                            </button>
                            {q.kind === 'quotation' && (
                              <button
                                type="button"
                                onClick={() => convertQuotationToProforma(q.id)}
                                className="px-2 py-1 text-[11px] font-semibold text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-md"
                                title="1-Click Convert to Proforma Invoice"
                              >
                                → P.I.
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                onCreateBillForClient({
                                  name: q.companyName || q.clientName,
                                  phone: q.clientPhone,
                                  email: q.clientEmail,
                                  gstin: q.clientGstin,
                                  address: q.clientAddress,
                                })
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                              title="1-Click Convert to Final GST Bill"
                            >
                              <Receipt className="w-3 h-3" />
                              GST Bill
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingQuotation(q);
                                setQuoteInitialLead(null);
                                setQuoteModalOpen(true);
                              }}
                              className="p-1 text-slate-500 hover:text-sky-700 rounded"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCrmQuotation(q.id)}
                              className="p-1 text-slate-400 hover:text-rose-600 rounded"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: ORDERS & DELIVERY TRACKER */}
      {activeTab === 'orders' && (
        <CrmOrdersTab
          shopId={shop.id}
          orders={shopOrders}
          customers={shopCustomers}
          quotations={shopQuotations}
          onAddOrder={addCrmOrder}
          onUpdateOrder={updateCrmOrder}
          onDeleteOrder={deleteCrmOrder}
        />
      )}

      {/* TAB 4: CUSTOMERS DIRECTORY */}
      {activeTab === 'customers' && (
        <CrmCustomersTab
          shop={shop}
          customers={shopCustomers}
          quotations={shopQuotations}
          orders={shopOrders}
          onAddCustomer={addCrmCustomer}
          onDeleteCustomer={deleteCrmCustomer}
          onPrintQuotation={setPrintQuotation}
        />
      )}

      {/* TAB 5: CUSTOMER SUPPORT TICKETS */}
      {activeTab === 'tickets' && (
        <CrmTicketsTab
          shopId={shop.id}
          tickets={shopTickets}
          customers={shopCustomers}
          onAddTicket={addCrmTicket}
          onUpdateTicket={updateCrmTicket}
          onDeleteTicket={deleteCrmTicket}
        />
      )}

      {/* Add / Edit Lead Modal */}
      {leadModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveLead}
            className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingLeadId ? 'Edit CRM Lead' : 'Add New Lead'}
              </h3>
              <button
                type="button"
                onClick={() => setLeadModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Client Name *</label>
                <input
                  required
                  value={form.contactName}
                  onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Company / Shop Name
                </label>
                <input
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Mobile Number *</label>
                <input
                  required
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Email (Optional)</label>
                <input
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Lead Source</label>
                <select
                  value={form.source}
                  onChange={(e) => setForm({ ...form, source: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {availableSources.map((src) => (
                    <option key={src} value={src}>
                      {src}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">
                  Campaign / Ad Name (Optional)
                </label>
                <input
                  value={form.campaignName}
                  onChange={(e) => setForm({ ...form, campaignName: e.target.value })}
                  placeholder="e.g., Diwali Meta Lead Ad"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Stage</label>
                <select
                  value={form.stage}
                  onChange={(e) => setForm({ ...form, stage: e.target.value as CrmStage })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  {PIPELINE_STAGES.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Deal Value (₹)</label>
                <input
                  type="number"
                  min="0"
                  value={form.dealValue}
                  onChange={(e) => setForm({ ...form, dealValue: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg tabular-nums"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Assign Staff</label>
                <select
                  value={form.assignedStaffId}
                  onChange={(e) => setForm({ ...form, assignedStaffId: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Owner / Unassigned</option>
                  {staff.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">City / Location</label>
                <input
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Next Follow-up Date</label>
                <input
                  type="date"
                  value={form.nextFollowUpDate}
                  onChange={(e) => setForm({ ...form, nextFollowUpDate: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Follow-up Time</label>
                <input
                  type="time"
                  value={form.nextFollowUpTime}
                  onChange={(e) => setForm({ ...form, nextFollowUpTime: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold text-slate-600 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setLeadModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                {editingLeadId ? 'Update Lead' : 'Save Lead'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Activity Notes Modal */}
      {activityLead && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  Follow-up Log · {activityLead.contactName || activityLead.companyName}
                </h3>
                <p className="text-xs text-slate-500">{activityLead.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setActivityLeadId(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAddNote} className="p-4 border-b border-slate-200 flex gap-2">
              <input
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder="Log call summary or next step..."
                className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                Add Note
              </button>
            </form>
            <div className="p-4 overflow-y-auto space-y-2.5 flex-1">
              {activityLead.activities.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-4">No follow-up notes yet.</p>
              ) : (
                activityLead.activities.map((a) => (
                  <div key={a.id} className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs">
                    <div className="text-slate-800">{a.text}</div>
                    <div className="text-[11px] text-slate-400 mt-1">
                      {a.author} · {formatDateIN(a.date)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Smart Facebook / Meta CSV Import Modal */}
      {importModalOpen && (
        <FacebookCsvImportModal
          shopId={shop.id}
          existingLeads={leads}
          staff={staff}
          onImport={addCrmLeadsBulk}
          onClose={() => setImportModalOpen(false)}
        />
      )}

      {/* Create / Edit Quotation Modal */}
      {quoteModalOpen && (
        <CrmQuotationModal
          shopId={shop.id}
          leads={leads}
          customers={shopCustomers}
          initialLead={quoteInitialLead}
          initialQuotation={editingQuotation}
          defaultKind={quoteDefaultKind}
          onSave={(payload, editingId) => {
            if (editingId) {
              updateCrmQuotation(editingId, payload);
            } else {
              addCrmQuotation(payload);
            }
          }}
          onClose={() => setQuoteModalOpen(false)}
        />
      )}

      {/* Print / PDF Quotation Preview Modal */}
      {printQuotation && (
        <CrmQuotationPrintModal
          quotation={printQuotation}
          shop={shop}
          onClose={() => setPrintQuotation(null)}
          onConvertToGstBill={() => {
            const q = printQuotation;
            setPrintQuotation(null);
            onCreateBillForClient({
              name: q.companyName || q.clientName,
              phone: q.clientPhone,
              email: q.clientEmail,
              gstin: q.clientGstin,
              address: q.clientAddress,
            });
          }}
        />
      )}
    </div>
  );
}
