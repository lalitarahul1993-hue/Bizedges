import React, { useMemo, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Factory,
  PackageCheck,
  Plus,
  Trash2,
  Truck,
  X,
} from 'lucide-react';
import type {
  CrmPriority,
  Product,
  ProductUnit,
  PurchaseOrder,
  PurchaseOrderStatus,
  Shop,
  StaffMember,
  Vendor,
  WorkOrder,
  WorkOrderStatus,
} from '../../types';
import { useApp } from '../../context/AppContext';
import { formatDateIN, formatINR, offsetISODate } from '../../utils/formatters';

interface AdminEnterpriseOpsProps {
  shop: Shop;
  products: Product[];
  staff: StaffMember[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  workOrders: WorkOrder[];
}

const UNITS: ProductUnit[] = ['pcs', 'kg', 'litre', 'pack', 'box', 'metre', 'ton', 'set', 'roll'];
const DEPARTMENTS = ['Production Floor', 'Assembly Line', 'Packaging', 'Quality Control', 'Warehouse & Dispatch'];

export function AdminEnterpriseOps({
  shop,
  products,
  staff,
  vendors,
  purchaseOrders,
  workOrders,
}: AdminEnterpriseOpsProps) {
  const {
    addVendor,
    updateVendor,
    deleteVendor,
    addPurchaseOrder,
    updatePurchaseOrderStatus,
    deletePurchaseOrder,
    addWorkOrder,
    updateWorkOrder,
    completeWorkOrderAndStockIn,
    deleteWorkOrder,
  } = useApp();

  const [subTab, setSubTab] = useState<'po' | 'work_orders' | 'vendors'>('po');

  // Vendor Modal State
  const [vendorModal, setVendorModal] = useState(false);
  const [editingVendorId, setEditingVendorId] = useState<string | null>(null);
  const [vName, setVName] = useState('');
  const [vContact, setVContact] = useState('');
  const [vPhone, setVPhone] = useState('');
  const [vEmail, setVEmail] = useState('');
  const [vGstin, setVGstin] = useState('');
  const [vCategory, setVCategory] = useState('Raw Material Supplier');
  const [vTerms, setVTerms] = useState('Net 30 Days');
  const [vAddress, setVAddress] = useState('');

  // Purchase Order Modal State
  const [poModal, setPoModal] = useState(false);
  const [poVendorId, setPoVendorId] = useState('');
  const [poVendorName, setPoVendorName] = useState('');
  const [poProductId, setPoProductId] = useState('');
  const [poItemName, setPoItemName] = useState('');
  const [poQty, setPoQty] = useState('10');
  const [poUnit, setPoUnit] = useState<ProductUnit>('pcs');
  const [poUnitCost, setPoUnitCost] = useState('');
  const [poExpectedDate, setPoExpectedDate] = useState(offsetISODate(5));
  const [poNotes, setPoNotes] = useState('');

  // Factory Work Order Modal State
  const [woModal, setWoModal] = useState(false);
  const [woTitle, setWoTitle] = useState('');
  const [woProductId, setWoProductId] = useState('');
  const [woProductName, setWoProductName] = useState('');
  const [woTargetQty, setWoTargetQty] = useState('100');
  const [woUnit, setWoUnit] = useState<ProductUnit>('pcs');
  const [woDepartment, setWoDepartment] = useState(DEPARTMENTS[0]);
  const [woSupervisor, setWoSupervisor] = useState('');
  const [woPriority, setWoPriority] = useState<CrmPriority>('medium');
  const [woDueDate, setWoDueDate] = useState(offsetISODate(7));
  const [woNotes, setWoNotes] = useState('');

  const stats = useMemo(() => {
    const activePOs = purchaseOrders.filter((p) => p.status === 'draft' || p.status === 'ordered');
    const totalPOValue = purchaseOrders
      .filter((p) => p.status !== 'cancelled')
      .reduce((s, p) => s + p.totalAmount, 0);
    const activeWOs = workOrders.filter((w) => w.status !== 'completed');
    const completedWOs = workOrders.filter((w) => w.status === 'completed');
    return {
      vendorCount: vendors.length,
      activePOCount: activePOs.length,
      totalPOValue,
      activeWOCount: activeWOs.length,
      completedWOCount: completedWOs.length,
    };
  }, [vendors, purchaseOrders, workOrders]);

  const openAddVendor = () => {
    setEditingVendorId(null);
    setVName('');
    setVContact('');
    setVPhone('');
    setVEmail('');
    setVGstin('');
    setVCategory('Raw Material Supplier');
    setVTerms('Net 30 Days');
    setVAddress('');
    setVendorModal(true);
  };

  const openEditVendor = (v: Vendor) => {
    setEditingVendorId(v.id);
    setVName(v.name);
    setVContact(v.contactPerson);
    setVPhone(v.phone);
    setVEmail(v.email);
    setVGstin(v.gstin);
    setVCategory(v.category);
    setVTerms(v.paymentTerms);
    setVAddress(v.address);
    setVendorModal(true);
  };

  const handleVendorSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vName.trim()) return;
    const payload = {
      name: vName.trim(),
      contactPerson: vContact.trim(),
      phone: vPhone.trim(),
      email: vEmail.trim(),
      gstin: vGstin.trim().toUpperCase(),
      category: vCategory.trim() || 'Supplier',
      paymentTerms: vTerms.trim() || 'Net 30 Days',
      address: vAddress.trim(),
    };
    if (editingVendorId) {
      updateVendor(editingVendorId, payload);
    } else {
      addVendor({ shopId: shop.id, ...payload });
    }
    setVendorModal(false);
  };

  const openCreatePO = () => {
    const defaultVendor = vendors[0];
    setPoVendorId(defaultVendor?.id || '');
    setPoVendorName(defaultVendor?.name || '');
    setPoProductId('');
    setPoItemName('');
    setPoQty('10');
    setPoUnit('pcs');
    setPoUnitCost('');
    setPoExpectedDate(offsetISODate(5));
    setPoNotes('');
    setPoModal(true);
  };

  const handlePOProductSelect = (productId: string) => {
    setPoProductId(productId);
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      setPoItemName(prod.name);
      setPoUnit(prod.unit);
      setPoUnitCost(String(prod.purchasePrice));
    }
  };

  const handlePOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedVendor = vendors.find((v) => v.id === poVendorId);
    const finalVendorName = resolvedVendor?.name || poVendorName.trim();
    if (!finalVendorName || !poItemName.trim()) return;

    addPurchaseOrder({
      shopId: shop.id,
      vendorId: resolvedVendor?.id || 'manual',
      vendorName: finalVendorName,
      productId: poProductId || undefined,
      itemName: poItemName.trim(),
      quantity: Math.max(0.1, Number(poQty) || 1),
      unit: poUnit,
      unitCost: Math.max(0, Number(poUnitCost) || 0),
      expectedDate: poExpectedDate,
      status: 'ordered',
      notes: poNotes.trim(),
    });
    setPoModal(false);
  };

  const openCreateWO = () => {
    setWoTitle('');
    setWoProductId('');
    setWoProductName('');
    setWoTargetQty('100');
    setWoUnit('pcs');
    setWoDepartment(DEPARTMENTS[0]);
    setWoSupervisor(staff[0]?.name || shop.ownerName);
    setWoPriority('medium');
    setWoDueDate(offsetISODate(7));
    setWoNotes('');
    setWoModal(true);
  };

  const handleWOProductSelect = (productId: string) => {
    setWoProductId(productId);
    const prod = products.find((p) => p.id === productId);
    if (prod) {
      setWoProductName(prod.name);
      setWoUnit(prod.unit);
      if (!woTitle) setWoTitle(`Production Batch — ${prod.name}`);
    }
  };

  const handleWOSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!woTitle.trim() || !woProductName.trim()) return;
    addWorkOrder({
      shopId: shop.id,
      title: woTitle.trim(),
      productId: woProductId || undefined,
      productName: woProductName.trim(),
      targetQty: Math.max(1, Number(woTargetQty) || 1),
      completedQty: 0,
      unit: woUnit,
      department: woDepartment,
      supervisorName: woSupervisor.trim() || shop.ownerName,
      priority: woPriority,
      dueDate: woDueDate,
      status: 'planned',
      notes: woNotes.trim(),
    });
    setWoModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Purchase Orders</span>
            <Truck className="w-4 h-4 text-sky-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {stats.activePOCount}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            Total PO Spend: {formatINR(stats.totalPOValue)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Factory Batches</span>
            <Factory className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="font-display font-bold text-2xl text-indigo-700 tabular-nums mt-2">
            {stats.activeWOCount}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            {stats.completedWOCount} completed batches
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Approved Suppliers</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {stats.vendorCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Raw material &amp; B2B vendors</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Stock Integration</span>
            <PackageCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-emerald-700 mt-2">Auto Sync</div>
          <div className="text-xs text-slate-500 mt-1">
            PO receipt &amp; WO completion update stock
          </div>
        </div>
      </div>

      {/* Sub-Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('po')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'po' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Purchase Orders ({purchaseOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('work_orders')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'work_orders'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Production / Work Orders ({workOrders.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('vendors')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
              subTab === 'vendors'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Vendors &amp; Suppliers ({vendors.length})
          </button>
        </div>

        <div className="flex items-center gap-2">
          {subTab === 'po' && (
            <button
              type="button"
              onClick={openCreatePO}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              Create Purchase Order
            </button>
          )}
          {subTab === 'work_orders' && (
            <button
              type="button"
              onClick={openCreateWO}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              Schedule Work Order
            </button>
          )}
          {subTab === 'vendors' && (
            <button
              type="button"
              onClick={openAddVendor}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Supplier / Vendor
            </button>
          )}
        </div>
      </div>

      {/* TAB 1: PURCHASE ORDERS */}
      {subTab === 'po' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display font-bold text-base text-slate-900">
              Supplier Purchase Orders
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Mark any linked PO as Received to automatically restock inventory items in real time
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">PO # &amp; Date</th>
                  <th className="py-3 px-3 font-medium">Vendor</th>
                  <th className="py-3 px-3 font-medium">Material / Item</th>
                  <th className="py-3 px-3 font-medium text-right">Qty &amp; Rate</th>
                  <th className="py-3 px-3 font-medium text-right">Total</th>
                  <th className="py-3 px-3 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {purchaseOrders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                      No Purchase Orders created yet. Click &ldquo;Create Purchase Order&rdquo; to
                      order raw materials or stock from a supplier.
                    </td>
                  </tr>
                ) : (
                  purchaseOrders.map((po) => (
                    <tr key={po.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-slate-900">{po.poNumber}</div>
                        <div className="text-[11px] text-slate-400">
                          ETA {formatDateIN(po.expectedDate)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 font-medium text-slate-900">{po.vendorName}</td>
                      <td className="py-3.5 px-3">
                        <div className="font-medium text-slate-900">{po.itemName}</div>
                        <div className="text-[11px] text-slate-400">
                          {po.productId ? 'Linked to Inventory (Auto-Restock)' : 'Non-inventory purchase'}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {po.quantity} {po.unit} × {formatINR(po.unitCost)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatINR(po.totalAmount)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap text-xs font-semibold capitalize">
                        <span
                          className={
                            po.status === 'received'
                              ? 'text-emerald-700'
                              : po.status === 'cancelled'
                                ? 'text-rose-600'
                                : 'text-amber-700'
                          }
                        >
                          {po.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {po.status !== 'received' && po.status !== 'cancelled' && (
                            <button
                              type="button"
                              onClick={() => updatePurchaseOrderStatus(po.id, 'received')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Receive &amp; Restock
                            </button>
                          )}
                          {po.status === 'ordered' && (
                            <button
                              type="button"
                              onClick={() => updatePurchaseOrderStatus(po.id, 'cancelled')}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 border border-slate-200 rounded-md"
                            >
                              Cancel
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deletePurchaseOrder(po.id)}
                            aria-label={`Delete ${po.poNumber}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: FACTORY PRODUCTION / WORK ORDERS */}
      {subTab === 'work_orders' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display font-bold text-base text-slate-900">
              Factory Production &amp; Job Work Orders
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Track manufacturing batches from Planning to QC and auto-add finished units to stock
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Work Order #</th>
                  <th className="py-3 px-3 font-medium">Batch &amp; Output Item</th>
                  <th className="py-3 px-3 font-medium">Department &amp; Lead</th>
                  <th className="py-3 px-3 font-medium text-right">Target Qty</th>
                  <th className="py-3 px-3 font-medium">Stage</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {workOrders.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-sm text-slate-500">
                      No factory Work Orders scheduled yet. Click &ldquo;Schedule Work Order&rdquo;
                      to launch your first production batch.
                    </td>
                  </tr>
                ) : (
                  workOrders.map((wo) => (
                    <tr key={wo.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {wo.orderNumber}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          Due {formatDateIN(wo.dueDate)}
                        </div>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-900">{wo.title}</div>
                        <div className="text-xs text-slate-500">
                          Output: {wo.productName}
                          {wo.stockedIn ? ' · Stocked In' : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-700 whitespace-nowrap">
                        <div className="font-medium">{wo.department}</div>
                        <div className="text-[11px] text-slate-400">
                          Lead: {wo.supervisorName}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right font-mono text-xs font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {wo.targetQty} {wo.unit}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {wo.status === 'completed' ? (
                          <span className="text-xs font-semibold text-emerald-700">Completed</span>
                        ) : (
                          <select
                            aria-label={`Stage for ${wo.orderNumber}`}
                            value={wo.status}
                            onChange={(e) =>
                              updateWorkOrder(wo.id, { status: e.target.value as WorkOrderStatus })
                            }
                            className="text-xs font-medium border border-slate-200 rounded-md px-2 py-1 bg-white"
                          >
                            <option value="planned">Planned</option>
                            <option value="in_progress">In Progress</option>
                            <option value="qc">Quality Check (QC)</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {wo.status !== 'completed' && (
                            <button
                              type="button"
                              onClick={() => completeWorkOrderAndStockIn(wo.id)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md"
                            >
                              <ClipboardCheck className="w-3.5 h-3.5" />
                              Complete &amp; Stock In
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => deleteWorkOrder(wo.id)}
                            aria-label={`Delete ${wo.orderNumber}`}
                            className="p-1.5 text-slate-400 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: VENDORS & SUPPLIERS */}
      {subTab === 'vendors' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display font-bold text-base text-slate-900">
              Vendor &amp; Supplier Directory
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Central registry of raw material suppliers, wholesalers, and logistics partners
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Supplier &amp; Contact</th>
                  <th className="py-3 px-3 font-medium">Category</th>
                  <th className="py-3 px-3 font-medium">GSTIN</th>
                  <th className="py-3 px-3 font-medium">Payment Terms</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {vendors.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-sm text-slate-500">
                      No vendors added yet. Add your suppliers to issue Purchase Orders quickly.
                    </td>
                  </tr>
                ) : (
                  vendors.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50/60">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{v.name}</div>
                        <div className="text-xs text-slate-500">
                          {v.contactPerson}
                          {v.phone ? ` · ${v.phone}` : ''}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-700">{v.category}</td>
                      <td className="py-3.5 px-3 font-mono text-xs text-slate-600">
                        {v.gstin || '—'}
                      </td>
                      <td className="py-3.5 px-3 text-xs text-slate-700">{v.paymentTerms}</td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditVendor(v)}
                            className="p-1.5 text-slate-600 hover:text-indigo-700 hover:bg-indigo-50 rounded-md"
                            aria-label={`Edit ${v.name}`}
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteVendor(v.id)}
                            className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md"
                            aria-label={`Delete ${v.name}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT VENDOR */}
      {vendorModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                {editingVendorId ? 'Edit Supplier' : 'Add New Supplier / Vendor'}
              </h3>
              <button
                type="button"
                onClick={() => setVendorModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <form onSubmit={handleVendorSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Vendor / Company Name *
                  </label>
                  <input
                    type="text"
                    value={vName}
                    onChange={(e) => setVName(e.target.value)}
                    placeholder="e.g. Bharat Industrial Alloys"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    value={vContact}
                    onChange={(e) => setVContact(e.target.value)}
                    placeholder="e.g. Suresh Gupta"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
                  <input
                    type="tel"
                    value={vPhone}
                    onChange={(e) => setVPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={vEmail}
                    onChange={(e) => setVEmail(e.target.value)}
                    placeholder="sales@supplier.in"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">GSTIN</label>
                  <input
                    type="text"
                    value={vGstin}
                    onChange={(e) => setVGstin(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <input
                    type="text"
                    value={vCategory}
                    onChange={(e) => setVCategory(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Payment Terms
                  </label>
                  <select
                    value={vTerms}
                    onChange={(e) => setVTerms(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Advance">Advance</option>
                    <option value="COD / On Delivery">COD / On Delivery</option>
                    <option value="Net 15 Days">Net 15 Days</option>
                    <option value="Net 30 Days">Net 30 Days</option>
                    <option value="Net 45 Days">Net 45 Days</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={vAddress}
                  onChange={(e) => setVAddress(e.target.value)}
                  placeholder="Industrial Area, Phase II, City"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setVendorModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  {editingVendorId ? 'Save Vendor' : 'Add Vendor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE PURCHASE ORDER */}
      {poModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                Create Supplier Purchase Order
              </h3>
              <button
                type="button"
                onClick={() => setPoModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <form onSubmit={handlePOSubmit} className="p-6 space-y-4">
              {vendors.length > 0 ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Select Registered Vendor
                  </label>
                  <select
                    value={poVendorId}
                    onChange={(e) => setPoVendorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} ({v.paymentTerms})
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Supplier / Vendor Name *
                  </label>
                  <input
                    type="text"
                    value={poVendorName}
                    onChange={(e) => setPoVendorName(e.target.value)}
                    placeholder="e.g. Shree Steel & Raw Materials"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Link to Inventory Item (Auto-Restock on Receipt)
                </label>
                <select
                  value={poProductId}
                  onChange={(e) => handlePOProductSelect(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Manual item (not linked to stock)</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} (Current: {p.stock} {p.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Item / Raw Material Description *
                </label>
                <input
                  type="text"
                  value={poItemName}
                  onChange={(e) => setPoItemName(e.target.value)}
                  placeholder="e.g. Grade-A Packaging Rolls"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  required
                />
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={poQty}
                    onChange={(e) => setPoQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
                  <select
                    value={poUnit}
                    onChange={(e) => setPoUnit(e.target.value as ProductUnit)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Unit Cost (₹) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={poUnitCost}
                    onChange={(e) => setPoUnitCost(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Expected Delivery Date
                  </label>
                  <input
                    type="date"
                    value={poExpectedDate}
                    onChange={(e) => setPoExpectedDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                  <input
                    type="text"
                    value={poNotes}
                    onChange={(e) => setPoNotes(e.target.value)}
                    placeholder="Gate delivery instructions"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setPoModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  Issue Purchase Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: CREATE WORK ORDER */}
      {woModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                Schedule Factory Work Order
              </h3>
              <button
                type="button"
                onClick={() => setWoModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <form onSubmit={handleWOSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Link Output to Inventory SKU (Auto Stock-In on Completion)
                </label>
                <select
                  value={woProductId}
                  onChange={(e) => handleWOProductSelect(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Custom job / unlinked batch</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.stock} {p.unit} in stock)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Batch / Job Title *
                  </label>
                  <input
                    type="text"
                    value={woTitle}
                    onChange={(e) => setWoTitle(e.target.value)}
                    placeholder="e.g. Batch #14 Steel Brackets"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Finished Output Item *
                  </label>
                  <input
                    type="text"
                    value={woProductName}
                    onChange={(e) => setWoProductName(e.target.value)}
                    placeholder="e.g. Heavy Duty Bracket"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Target Qty *
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={woTargetQty}
                    onChange={(e) => setWoTargetQty(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
                  <select
                    value={woUnit}
                    onChange={(e) => setWoUnit(e.target.value as ProductUnit)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
                  <select
                    value={woPriority}
                    onChange={(e) => setWoPriority(e.target.value as CrmPriority)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={woDepartment}
                    onChange={(e) => setWoDepartment(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Floor Supervisor
                  </label>
                  <input
                    type="text"
                    value={woSupervisor}
                    onChange={(e) => setWoSupervisor(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Due Date</label>
                  <input
                    type="date"
                    value={woDueDate}
                    onChange={(e) => setWoDueDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Production Specs / Notes
                </label>
                <input
                  type="text"
                  value={woNotes}
                  onChange={(e) => setWoNotes(e.target.value)}
                  placeholder="Machine line, raw material batch, QC instructions..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setWoModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  Schedule Batch
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
