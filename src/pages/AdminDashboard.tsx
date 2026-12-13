import { useMemo, useState } from 'react';
import {
  Building2,
  ClipboardList,
  LayoutDashboard,
  Package,
  Plus,
  Receipt,
  Users,
} from 'lucide-react';
import type { Invoice } from '../types';
import { useApp } from '../context/AppContext';
import { DashboardShell, type NavItem } from '../components/DashboardShell';
import { InvoiceModal } from '../components/InvoiceModal';
import { AdminOverview } from './admin/AdminOverview';
import { AdminInventory } from './admin/AdminInventory';
import { AdminPOS } from './admin/AdminPOS';
import { AdminSalesLog } from './admin/AdminSalesLog';
import { AdminStaff } from './admin/AdminStaff';
import { AdminCompanyProfile } from './admin/AdminCompanyProfile';

type AdminTab = 'overview' | 'pos' | 'inventory' | 'sales' | 'staff' | 'profile';

export function AdminDashboard() {
  const { activeShop, shops, products, invoices, staff, attendance, salarySlips } = useApp();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  const shop = activeShop || shops[0];

  const shopProducts = useMemo(
    () => products.filter((p) => p.shopId === shop.id),
    [products, shop.id]
  );
  const shopInvoices = useMemo(
    () => invoices.filter((inv) => inv.shopId === shop.id),
    [invoices, shop.id]
  );
  const shopStaff = useMemo(
    () => staff.filter((st) => st.shopId === shop.id),
    [staff, shop.id]
  );
  const shopAttendance = useMemo(
    () => attendance.filter((a) => a.shopId === shop.id),
    [attendance, shop.id]
  );
  const shopSalarySlips = useMemo(
    () => salarySlips.filter((sl) => sl.shopId === shop.id),
    [salarySlips, shop.id]
  );

  const lowStockCount = shopProducts.filter((p) => p.stock <= p.lowStockThreshold).length;

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Overview', shortLabel: 'Home', icon: LayoutDashboard },
    { id: 'pos', label: 'POS Billing', shortLabel: 'Bill', icon: Receipt },
    {
      id: 'inventory',
      label: 'Inventory & Stock',
      shortLabel: 'Stock',
      icon: Package,
      badgeCount: lowStockCount,
    },
    { id: 'sales', label: 'Daily Sales Log', shortLabel: 'Sales', icon: ClipboardList },
    { id: 'staff', label: 'Staff & Payroll', shortLabel: 'Staff', icon: Users },
    { id: 'profile', label: 'Company Profile', shortLabel: 'Shop', icon: Building2 },
  ];

  return (
    <>
      <DashboardShell
        roleLabel="Shop Owner Dashboard"
        workspaceName={shop.name}
        workspaceSubtext={`${shop.category} · ${shop.plan.toUpperCase()} Plan`}
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={(id) => setActiveTab(id as AdminTab)}
        headerAction={
          activeTab !== 'pos' ? (
            <button
              type="button"
              onClick={() => setActiveTab('pos')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              New Bill
            </button>
          ) : undefined
        }
      >
        {activeTab === 'overview' && (
          <AdminOverview
            products={shopProducts}
            invoices={shopInvoices}
            staff={shopStaff}
            attendance={shopAttendance}
            onNavigateTab={(t) => setActiveTab(t as AdminTab)}
            onViewInvoice={setPreviewInvoice}
          />
        )}

        {activeTab === 'pos' && (
          <AdminPOS
            shop={shop}
            products={shopProducts}
            createdByName={shop.ownerName}
            createdByRole="admin"
            onInvoiceCreated={(inv) => setPreviewInvoice(inv)}
          />
        )}

        {activeTab === 'inventory' && (
          <AdminInventory shopId={shop.id} products={shopProducts} />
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
      </DashboardShell>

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
