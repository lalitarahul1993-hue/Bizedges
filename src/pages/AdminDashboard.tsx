import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Building2,
  ClipboardList,
  Factory,
  LayoutDashboard,
  Package,
  Plus,
  Receipt,
  Users,
} from 'lucide-react';
import type { Invoice } from '../types';
import { useApp } from '../context/AppContext';
import { useFirebaseSync } from '../context/FirebaseSyncContext';
import { PLAN_LABELS } from '../data/demoData';
import { isShopAccessBlocked, todayISODate } from '../utils/formatters';
import { DashboardShell, type NavItem } from '../components/DashboardShell';
import { InvoiceModal } from '../components/InvoiceModal';
import {
  PlanActivationModal,
  TrialNotificationBanner,
  TrialPausedGate,
} from '../components/TrialStatusGate';
import { AdminOverview } from './admin/AdminOverview';
import { AdminInventory } from './admin/AdminInventory';
import { AdminPOS } from './admin/AdminPOS';
import { AdminSalesLog } from './admin/AdminSalesLog';
import { AdminStaff } from './admin/AdminStaff';
import { AdminCompanyProfile } from './admin/AdminCompanyProfile';
import { AdminCRM, type CrmQuickAction } from './admin/AdminCRM';
import { AdminEnterpriseOps } from './admin/AdminEnterpriseOps';

export function AdminDashboard() {
  const navigate = useNavigate();
  const {
    activeShop,
    products,
    invoices,
    staff,
    attendance,
    salarySlips,
    crmLeads,
    crmQuotations,
    crmOrders,
    crmTickets,
    vendors,
    purchaseOrders,
    workOrders,
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffEodReports,
    activatePaidPlan,
  } = useApp();
  const { refreshIfStale } = useFirebaseSync();

  const [activeTab, setActiveTab] = useState<string>('overview');
  const [crmQuickAction, setCrmQuickAction] = useState<CrmQuickAction>(null);
  const [staffInitialSubTab, setStaffInitialSubTab] = useState<'directory' | 'attendance' | 'payroll' | 'ops'>('directory');
  const [tabHistory, setTabHistory] = useState<string[]>([]);
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [prefillCustomer, setPrefillCustomer] = useState<{
    name: string;
    phone: string;
    email?: string;
    gstin?: string;
    address?: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const shop = activeShop;
  const isEnterprise = shop?.category === 'Company, SME & Factory';
  const trialExpired = shop ? isShopAccessBlocked(shop, nowMs) : false;

  const handleSelectTab = (next: string) => {
    void refreshIfStale(90_000);
    if (next === 'staff_ops') {
      setStaffInitialSubTab('ops');
      if (activeTab !== 'staff') {
        setTabHistory((prev) => [...prev, activeTab]);
        setActiveTab('staff');
      }
      return;
    }
    if (next === 'staff') {
      setStaffInitialSubTab('directory');
    }
    if (next === activeTab) return;
    setTabHistory((prev) => [...prev, activeTab]);
    setActiveTab(next);
  };

  const handleBack = () => {
    if (tabHistory.length > 0) {
      const prevTab = tabHistory[tabHistory.length - 1];
      setTabHistory((prev) => prev.slice(0, -1));
      setActiveTab(prevTab);
    } else {
      navigate('/');
    }
  };

  const handleCreateBillForClient = (client: {
    name: string;
    phone: string;
    email?: string;
    gstin?: string;
    address?: string;
  }) => {
    setPrefillCustomer(client);
    handleSelectTab('pos');
  };

  const shopProducts = useMemo(
    () => (shop ? products.filter((p) => p.shopId === shop.id) : []),
    [products, shop]
  );
  const shopInvoices = useMemo(
    () => (shop ? invoices.filter((inv) => inv.shopId === shop.id) : []),
    [invoices, shop]
  );
  const shopStaff = useMemo(
    () => (shop ? staff.filter((st) => st.shopId === shop.id) : []),
    [staff, shop]
  );
  const shopAttendance = useMemo(
    () => (shop ? attendance.filter((a) => a.shopId === shop.id) : []),
    [attendance, shop]
  );
  const shopSalarySlips = useMemo(
    () => (shop ? salarySlips.filter((sl) => sl.shopId === shop.id) : []),
    [salarySlips, shop]
  );
  const shopCrmLeads = useMemo(
    () => (shop ? crmLeads.filter((l) => l.shopId === shop.id) : []),
    [crmLeads, shop]
  );
  const shopCrmQuotations = useMemo(
    () => (shop ? crmQuotations.filter((q) => q.shopId === shop.id) : []),
    [crmQuotations, shop]
  );
  const shopCrmOrders = useMemo(
    () => (shop ? crmOrders.filter((o) => o.shopId === shop.id) : []),
    [crmOrders, shop]
  );
  const shopCrmTickets = useMemo(
    () => (shop ? crmTickets.filter((t) => t.shopId === shop.id) : []),
    [crmTickets, shop]
  );
  const handleCrmQuickAction = (action: 'add_lead' | 'create_quote' | 'open') => {
    setCrmQuickAction(action === 'open' ? null : action);
    handleSelectTab('crm');
  };
  const shopVendors = useMemo(
    () => (shop ? vendors.filter((v) => v.shopId === shop.id) : []),
    [vendors, shop]
  );
  const shopPurchaseOrders = useMemo(
    () => (shop ? purchaseOrders.filter((po) => po.shopId === shop.id) : []),
    [purchaseOrders, shop]
  );
  const shopWorkOrders = useMemo(
    () => (shop ? workOrders.filter((wo) => wo.shopId === shop.id) : []),
    [workOrders, shop]
  );

  if (!shop) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#030712] text-white p-6 text-center">
        <p className="text-sm text-slate-300 mb-4">No active account session found.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2 text-sm font-semibold text-white bg-sky-600 rounded-lg hover:bg-sky-500"
        >
          Back to Home
        </button>
      </div>
    );
  }

  // Retail & Factory navigation (preserved 100% intact)
  const lowStockCount = shopProducts.filter((p) => p.stock <= p.lowStockThreshold).length;
  const openLeadsCount = shopCrmLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost').length;
  const activeOpsCount =
    shopPurchaseOrders.filter((p) => p.status === 'ordered').length +
    shopWorkOrders.filter((w) => w.status !== 'completed').length;
  const pendingStaffOpsCount = shop
    ? leaveRequests.filter((r) => r.shopId === shop.id && r.status === 'pending').length +
      regularizationRequests.filter((r) => r.shopId === shop.id && r.status === 'pending').length +
      staffClaims.filter((c) => c.shopId === shop.id && c.status === 'pending').length
    : 0;
  const todayIso = todayISODate();
  const todayEodCount = shop
    ? staffEodReports.filter((e) => e.shopId === shop.id && e.date === todayIso).length
    : 0;

  const retailNavItems: NavItem[] = [
    { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
    {
      id: 'crm',
      label: isEnterprise ? 'B2B CRM & Deals' : 'CRM & Clients',
      shortLabel: 'CRM',
      icon: Briefcase,
      badgeCount: openLeadsCount,
    },
    {
      id: 'pos',
      label: isEnterprise ? 'Billing & Invoices' : 'POS Billing',
      shortLabel: 'Bill',
      icon: Receipt,
    },
    {
      id: 'inventory',
      label: isEnterprise ? 'Stock & Materials' : 'Inventory & Stock',
      shortLabel: 'Stock',
      icon: Package,
      badgeCount: lowStockCount,
    },
    ...(isEnterprise
      ? [
          {
            id: 'enterprise',
            label: 'Factory & Vendors',
            shortLabel: 'Factory',
            icon: Factory,
            badgeCount: activeOpsCount,
          } as NavItem,
        ]
      : []),
    { id: 'sales', label: 'Daily Sales Log', shortLabel: 'Sales', icon: ClipboardList },
    {
      id: 'staff',
      label: 'Staff & Payroll',
      shortLabel: 'Staff',
      icon: Users,
      badgeCount: pendingStaffOpsCount,
    },
    { id: 'profile', label: 'Company Profile', shortLabel: 'Settings', icon: Building2 },
  ];

  const roleLabel = isEnterprise ? 'Enterprise & Factory Suite' : 'Shop Owner Dashboard';
  const workspaceName = shop.name;
  const workspaceSubtext = `${shop.category} · ${PLAN_LABELS[shop.plan]}`;

  return (
    <>
      <DashboardShell
        roleLabel={roleLabel}
        workspaceName={workspaceName}
        workspaceSubtext={workspaceSubtext}
        navItems={retailNavItems}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onBack={handleBack}
        showBackButton={activeTab !== 'overview' || tabHistory.length > 0}
        theme="light"
        accent="sky"
        headerAction={
          !trialExpired && activeTab !== 'pos' ? (
            <button
              type="button"
              onClick={() => handleSelectTab('pos')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Bill
            </button>
          ) : undefined
        }
      >
        {trialExpired ? (
          <TrialPausedGate
            shop={shop}
            onActivatePlan={(nextPlan, paymentId) => activatePaidPlan(shop.id, nextPlan, paymentId)}
          />
        ) : (
          <>
            <TrialNotificationBanner
              shop={shop}
              nowMs={nowMs}
              onUpgradeClick={() => setUpgradeModalOpen(true)}
            />

            {/* Retail, Company & Factory Suite */}
            {activeTab === 'overview' && (
              <AdminOverview
                products={shopProducts}
                invoices={shopInvoices}
                staff={shopStaff}
                attendance={shopAttendance}
                crmLeads={shopCrmLeads}
                crmQuotations={shopCrmQuotations}
                crmOrders={shopCrmOrders}
                crmTickets={shopCrmTickets}
                pendingOpsCount={pendingStaffOpsCount}
                todayEodCount={todayEodCount}
                onNavigateTab={handleSelectTab}
                onCrmQuickAction={handleCrmQuickAction}
                onViewInvoice={setPreviewInvoice}
              />
            )}
            {activeTab === 'crm' && (
              <AdminCRM
                shop={shop}
                leads={shopCrmLeads}
                staff={shopStaff}
                initialAction={crmQuickAction}
                onClearInitialAction={() => setCrmQuickAction(null)}
                onCreateBillForClient={handleCreateBillForClient}
              />
            )}
            {activeTab === 'pos' && (
              <AdminPOS
                shop={shop}
                products={shopProducts}
                crmLeads={shopCrmLeads}
                prefillCustomer={prefillCustomer}
                onClearPrefill={() => setPrefillCustomer(null)}
                createdByName={shop.ownerName}
                createdByRole="admin"
                onInvoiceCreated={(inv) => setPreviewInvoice(inv)}
              />
            )}
            {activeTab === 'inventory' && (
              <AdminInventory shopId={shop.id} products={shopProducts} />
            )}
            {activeTab === 'enterprise' && (
              <AdminEnterpriseOps
                shop={shop}
                products={shopProducts}
                staff={shopStaff}
                vendors={shopVendors}
                purchaseOrders={shopPurchaseOrders}
                workOrders={shopWorkOrders}
              />
            )}
            {activeTab === 'sales' && (
              <AdminSalesLog
                shop={shop}
                invoices={shopInvoices}
                onViewInvoice={setPreviewInvoice}
              />
            )}
            {activeTab === 'staff' && (
              <AdminStaff
                shop={shop}
                staff={shopStaff}
                attendance={shopAttendance}
                salarySlips={shopSalarySlips}
                initialSubTab={staffInitialSubTab}
              />
            )}
            {activeTab === 'profile' && <AdminCompanyProfile shop={shop} />}
          </>
        )}
      </DashboardShell>

      {upgradeModalOpen && (
        <PlanActivationModal
          shop={shop}
          onActivatePlan={(nextPlan, paymentId) => activatePaidPlan(shop.id, nextPlan, paymentId)}
          onClose={() => setUpgradeModalOpen(false)}
        />
      )}

      {previewInvoice && (
        <InvoiceModal
          invoice={previewInvoice}
          shop={shop}
          onClose={() => setPreviewInvoice(null)}
        />
      )}
    </>
  );
}
