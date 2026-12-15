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
import { PLAN_LABELS } from '../data/demoData';
import { isShopTrialExpired } from '../utils/formatters';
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
import { AdminCRM } from './admin/AdminCRM';
import { AdminEnterpriseOps } from './admin/AdminEnterpriseOps';

type AdminTab =
  | 'overview'
  | 'crm'
  | 'pos'
  | 'inventory'
  | 'enterprise'
  | 'sales'
  | 'staff'
  | 'profile';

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
    vendors,
    purchaseOrders,
    workOrders,
    activatePaidPlan,
  } = useApp();

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [tabHistory, setTabHistory] = useState<AdminTab[]>([]);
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
  const trialExpired = shop ? isShopTrialExpired(shop, nowMs) : false;

  const handleSelectTab = (next: string) => {
    const nextTab = next as AdminTab;
    if (nextTab === activeTab) return;
    setTabHistory((prev) => [...prev, activeTab]);
    setActiveTab(nextTab);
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <p className="text-sm text-slate-600 mb-4">No active account session found.</p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 rounded-lg"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const lowStockCount = shopProducts.filter((p) => p.stock <= p.lowStockThreshold).length;
  const openLeadsCount = shopCrmLeads.filter((l) => l.stage !== 'won' && l.stage !== 'lost').length;
  const activeOpsCount =
    shopPurchaseOrders.filter((p) => p.status === 'ordered').length +
    shopWorkOrders.filter((w) => w.status !== 'completed').length;

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
    {
      id: 'crm',
      label: isEnterprise ? 'B2B CRM & Deals' : 'CRM & Clients',
      shortLabel: 'CRM',
      icon: Briefcase,
      badgeCount: openLeadsCount,
    },
    { id: 'pos', label: isEnterprise ? 'Billing & Invoices' : 'POS Billing', shortLabel: 'Bill', icon: Receipt },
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
    { id: 'staff', label: 'Staff & Payroll', shortLabel: 'Staff', icon: Users },
    { id: 'profile', label: 'Company Profile', shortLabel: 'Profile', icon: Building2 },
  ];

  return (
    <>
      <DashboardShell
        roleLabel={isEnterprise ? 'Enterprise & Factory Suite' : 'Shop Owner Dashboard'}
        workspaceName={shop.name}
        workspaceSubtext={`${shop.category} · ${PLAN_LABELS[shop.plan]}`}
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onBack={handleBack}
        showBackButton={activeTab !== 'overview' || tabHistory.length > 0}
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
            onActivatePlan={(nextPlan) => activatePaidPlan(shop.id, nextPlan)}
          />
        ) : (
          <>
            <TrialNotificationBanner
              shop={shop}
              nowMs={nowMs}
              onUpgradeClick={() => setUpgradeModalOpen(true)}
            />

            {activeTab === 'overview' && (
              <AdminOverview
                products={shopProducts}
                invoices={shopInvoices}
                staff={shopStaff}
                attendance={shopAttendance}
                onNavigateTab={handleSelectTab}
                onViewInvoice={setPreviewInvoice}
              />
            )}

            {activeTab === 'crm' && (
              <AdminCRM
                shop={shop}
                leads={shopCrmLeads}
                staff={shopStaff}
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
              />
            )}

            {activeTab === 'profile' && <AdminCompanyProfile shop={shop} />}
          </>
        )}
      </DashboardShell>

      {upgradeModalOpen && (
        <PlanActivationModal
          shop={shop}
          onActivatePlan={(nextPlan) => activatePaidPlan(shop.id, nextPlan)}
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
