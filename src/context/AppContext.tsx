import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  AttendanceRecord,
  AuthSession,
  BillItem,
  BusinessCategory,
  GstRate,
  Invoice,
  PaymentMethod,
  PlanId,
  PrintJob,
  Product,
  ProductUnit,
  SalarySlip,
  Shop,
  ShopStatus,
  StaffMember,
  TaxMode,
  ToastMessage,
} from '../types';
import {
  PLAN_FEES,
  createInitialAttendance,
  createInitialInvoices,
  createInitialProducts,
  createInitialSalarySlips,
  createInitialShops,
  createInitialStaff,
} from '../data/demoData';
import { calcHoursBetween, currentTimeHHMM, offsetISODate, todayISODate } from '../utils/formatters';

const STORAGE_KEY = 'bizedge_saas_state_v2';

interface PersistedState {
  shops: Shop[];
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  salarySlips: SalarySlip[];
  session: AuthSession | null;
}

function buildDefaultState(): PersistedState {
  const shops = createInitialShops();
  const products = createInitialProducts();
  const staff = createInitialStaff();
  const attendance = createInitialAttendance();
  const salarySlips = createInitialSalarySlips();
  const invoices = createInitialInvoices(products);
  return {
    shops,
    products,
    invoices,
    staff,
    attendance,
    salarySlips,
    session: null,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    if (!Array.isArray(parsed.shops) || parsed.shops.length === 0) {
      return buildDefaultState();
    }
    return {
      shops: parsed.shops.map((s) => ({
        ...s,
        monthlyFee: PLAN_FEES[s.plan] ?? s.monthlyFee,
      })),
      products: Array.isArray(parsed.products) ? parsed.products : createInitialProducts(),
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
      salarySlips: Array.isArray(parsed.salarySlips) ? parsed.salarySlips : [],
      session: parsed.session ?? null,
    };
  } catch {
    return buildDefaultState();
  }
}

interface CreateBillInput {
  shopId: string;
  customerName: string;
  customerPhone: string;
  applyGst: boolean;
  taxMode: TaxMode;
  paymentMethod: PaymentMethod;
  lines: Array<{ productId: string; quantity: number }>;
  createdByName: string;
  createdByRole: 'admin' | 'staff';
}

interface AddShopInput {
  name: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  phone: string;
  category: BusinessCategory;
  plan: PlanId;
  gstin?: string;
  address: string;
}

interface AppContextValue {
  shops: Shop[];
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  salarySlips: SalarySlip[];
  session: AuthSession | null;
  activeShop: Shop | null;
  activeStaff: StaffMember | null;
  printJob: PrintJob;
  toasts: ToastMessage[];

  // Auth
  loginWithCredentials: (identifier: string, password: string) => { ok: boolean; error?: string; role?: AuthSession['role'] };
  quickLoginDemo: (role: AuthSession['role'], shopId?: string) => void;
  logout: () => void;
  resetDemoData: () => void;

  // Super Admin actions
  addShop: (input: AddShopInput) => Shop;
  updateShopPlan: (shopId: string, plan: PlanId) => void;
  extendShopExpiry: (shopId: string, extraDays: number) => void;
  toggleShopStatus: (shopId: string) => void;

  // Shop Profile
  updateShopProfile: (shopId: string, updates: Partial<Pick<Shop, 'name' | 'gstin' | 'address' | 'phone' | 'logoDataUrl' | 'invoiceFooter'>>) => void;

  // Inventory
  addProduct: (product: Omit<Product, 'id'>) => Product;
  updateProduct: (productId: string, updates: Partial<Omit<Product, 'id' | 'shopId'>>) => void;
  deleteProduct: (productId: string) => void;

  // Billing & Auto Stock Deduction
  createInvoice: (input: CreateBillInput) => { ok: boolean; invoice?: Invoice; error?: string };

  // Staff Management
  addStaffMember: (member: Omit<StaffMember, 'id' | 'joinedDate' | 'status'>) => StaffMember;
  updateStaffMember: (staffId: string, updates: Partial<StaffMember>) => void;
  deleteStaffMember: (staffId: string) => void;

  // Attendance
  staffCheckIn: (shopId: string, staffId: string) => void;
  staffCheckOut: (shopId: string, staffId: string) => void;
  markAttendanceManual: (shopId: string, staffId: string, date: string, status: AttendanceRecord['status']) => void;

  // Salary Slips
  generateSalarySlip: (input: {
    shopId: string;
    staffId: string;
    monthLabel: string;
    monthKey: string;
    workingDays: number;
    daysWorked: number;
    deductions: number;
    bonus: number;
  }) => SalarySlip;
  updateSalarySlipStatus: (slipId: string, status: SalarySlip['status']) => void;

  // Printing & Toasts
  triggerPrintInvoice: (invoice: Invoice, shop: Shop, format: 'a4' | 'thermal') => void;
  triggerPrintSalarySlip: (slip: SalarySlip, shop: Shop, staffMember: StaffMember) => void;
  clearPrintJob: () => void;
  pushToast: (text: string, tone?: ToastMessage['tone']) => void;
  dismissToast: (id: string) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadState());
  const [printJob, setPrintJob] = useState<PrintJob>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors if large logo uploaded
    }
  }, [state]);

  const pushToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const loginWithCredentials = (identifier: string, password: string) => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password.trim();

    if (cleanId === 'superadmin@bizedge.in' && cleanPass === 'super123') {
      const session: AuthSession = {
        role: 'super_admin',
        userId: 'super-admin-1',
        name: 'Vikramaditya Rao',
        emailOrId: 'superadmin@bizedge.in',
      };
      setState((prev) => ({ ...prev, session }));
      pushToast('Signed in to Super Admin Platform Console', 'info');
      return { ok: true, role: 'super_admin' as const };
    }

    const matchedShop = state.shops.find(
      (s) => s.ownerEmail.toLowerCase() === cleanId && s.ownerPassword === cleanPass
    );
    if (matchedShop) {
      if (matchedShop.status === 'suspended') {
        return {
          ok: false,
          error: 'This shop account is suspended. Please contact BizEdge Super Admin to renew access.',
        };
      }
      const session: AuthSession = {
        role: 'admin',
        userId: matchedShop.id,
        shopId: matchedShop.id,
        name: matchedShop.ownerName,
        emailOrId: matchedShop.ownerEmail,
      };
      setState((prev) => ({ ...prev, session }));
      pushToast(`Welcome back, ${matchedShop.ownerName}`, 'success');
      return { ok: true, role: 'admin' as const };
    }

    const matchedStaff = state.staff.find(
      (st) => st.loginId.toLowerCase() === cleanId && st.password === cleanPass
    );
    if (matchedStaff) {
      const parentShop = state.shops.find((s) => s.id === matchedStaff.shopId);
      if (parentShop && parentShop.status === 'suspended') {
        return {
          ok: false,
          error: 'Your shop subscription is currently suspended. Please inform the shop owner.',
        };
      }
      const session: AuthSession = {
        role: 'staff',
        userId: matchedStaff.id,
        shopId: matchedStaff.shopId,
        name: matchedStaff.name,
        emailOrId: matchedStaff.loginId,
      };
      setState((prev) => ({ ...prev, session }));
      pushToast(`Signed in as ${matchedStaff.name}`, 'success');
      return { ok: true, role: 'staff' as const };
    }

    return {
      ok: false,
      error: 'Invalid login ID or password. Use the 1-click Demo Role Switcher or check your credentials.',
    };
  };

  const quickLoginDemo = (role: AuthSession['role'], shopId?: string) => {
    if (role === 'super_admin') {
      setState((prev) => ({
        ...prev,
        session: {
          role: 'super_admin',
          userId: 'super-admin-1',
          name: 'Vikramaditya Rao',
          emailOrId: 'superadmin@bizedge.in',
        },
      }));
      pushToast('Logged in as Super Admin (Platform Owner)', 'info');
      return;
    }

    if (role === 'admin') {
      const targetShop =
        state.shops.find((s) => s.id === shopId) ||
        state.shops.find((s) => s.status === 'active') ||
        state.shops[0];
      if (!targetShop) return;
      setState((prev) => ({
        ...prev,
        session: {
          role: 'admin',
          userId: targetShop.id,
          shopId: targetShop.id,
          name: targetShop.ownerName,
          emailOrId: targetShop.ownerEmail,
        },
      }));
      pushToast(`Entered ${targetShop.name} (Shop Owner)`, 'success');
      return;
    }

    const targetStaff =
      state.staff.find((st) => st.id === 'staff-ramesh') || state.staff[0];
    if (!targetStaff) return;
    setState((prev) => ({
      ...prev,
      session: {
        role: 'staff',
        userId: targetStaff.id,
        shopId: targetStaff.shopId,
        name: targetStaff.name,
        emailOrId: targetStaff.loginId,
      },
    }));
    pushToast(`Entered Staff Workspace as ${targetStaff.name}`, 'success');
  };

  const logout = () => {
    setState((prev) => ({ ...prev, session: null }));
    pushToast('Signed out cleanly', 'info');
  };

  const resetDemoData = () => {
    const fresh = buildDefaultState();
    setState(fresh);
    localStorage.removeItem(STORAGE_KEY);
    pushToast('Demo data reset to initial Indian retail dataset', 'info');
  };

  const addShop = (input: AddShopInput): Shop => {
    const newShop: Shop = {
      id: `shop-${Date.now()}`,
      name: input.name.trim(),
      ownerName: input.ownerName.trim(),
      ownerEmail: input.ownerEmail.trim().toLowerCase(),
      ownerPassword: input.ownerPassword.trim() || 'admin123',
      phone: input.phone.trim(),
      category: input.category,
      plan: input.plan,
      monthlyFee: PLAN_FEES[input.plan],
      status: 'active',
      createdAt: todayISODate(),
      expiryDate: offsetISODate(30),
      gstin: (input.gstin || '').trim().toUpperCase(),
      address: input.address.trim(),
      invoiceFooter: `Thank you for shopping at ${input.name.trim()}. Visit again!`,
    };
    setState((prev) => ({ ...prev, shops: [newShop, ...prev.shops] }));
    pushToast(`Onboarded ${newShop.name} on ${newShop.plan.toUpperCase()} plan`, 'success');
    return newShop;
  };

  const updateShopPlan = (shopId: string, plan: PlanId) => {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) =>
        s.id === shopId ? { ...s, plan, monthlyFee: PLAN_FEES[plan] } : s
      ),
    }));
    pushToast(`Updated subscription plan to ${plan.charAt(0).toUpperCase() + plan.slice(1)}`, 'success');
  };

  const extendShopExpiry = (shopId: string, extraDays: number) => {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) => {
        if (s.id !== shopId) return s;
        const baseDate = new Date(
          Math.max(
            new Date(s.expiryDate + 'T00:00:00').getTime(),
            new Date(todayISODate() + 'T00:00:00').getTime()
          )
        );
        baseDate.setDate(baseDate.getDate() + extraDays);
        const y = baseDate.getFullYear();
        const m = String(baseDate.getMonth() + 1).padStart(2, '0');
        const d = String(baseDate.getDate()).padStart(2, '0');
        return { ...s, expiryDate: `${y}-${m}-${d}`, status: 'active' as ShopStatus };
      }),
    }));
    pushToast(`Extended subscription validity by ${extraDays} days`, 'success');
  };

  const toggleShopStatus = (shopId: string) => {
    let nextLabel = '';
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) => {
        if (s.id !== shopId) return s;
        const nextStatus: ShopStatus = s.status === 'active' ? 'suspended' : 'active';
        nextLabel = `${s.name} is now ${nextStatus === 'active' ? 'Active' : 'Suspended'}`;
        return { ...s, status: nextStatus };
      }),
    }));
    if (nextLabel) pushToast(nextLabel, 'info');
  };

  const updateShopProfile = (
    shopId: string,
    updates: Partial<Pick<Shop, 'name' | 'gstin' | 'address' | 'phone' | 'logoDataUrl' | 'invoiceFooter'>>
  ) => {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) => (s.id === shopId ? { ...s, ...updates } : s)),
    }));
    pushToast('Company profile updated', 'success');
  };

  const addProduct = (productInput: Omit<Product, 'id'>): Product => {
    const newProduct: Product = {
      ...productInput,
      id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    };
    setState((prev) => ({ ...prev, products: [newProduct, ...prev.products] }));
    pushToast(`Added "${newProduct.name}" to inventory`, 'success');
    return newProduct;
  };

  const updateProduct = (productId: string, updates: Partial<Omit<Product, 'id' | 'shopId'>>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === productId ? { ...p, ...updates } : p)),
    }));
    pushToast('Item updated in stock', 'success');
  };

  const deleteProduct = (productId: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== productId),
    }));
    pushToast('Item removed from catalog', 'info');
  };

  const createInvoice = (input: CreateBillInput): { ok: boolean; invoice?: Invoice; error?: string } => {
    if (input.lines.length === 0) {
      return { ok: false, error: 'Add at least one item to generate a bill.' };
    }

    const billItems: BillItem[] = [];
    for (const line of input.lines) {
      const prod = state.products.find((p) => p.id === line.productId && p.shopId === input.shopId);
      if (!prod) {
        return { ok: false, error: 'One of the selected items is no longer available.' };
      }
      if (line.quantity <= 0) {
        return { ok: false, error: `Quantity for ${prod.name} must be greater than zero.` };
      }
      if (line.quantity > prod.stock) {
        return {
          ok: false,
          error: `Insufficient stock for ${prod.name}. Only ${prod.stock} ${prod.unit} available.`,
        };
      }

      const subtotal = Math.round(prod.sellingPrice * line.quantity * 100) / 100;
      const totalTaxForItem = input.applyGst
        ? Math.round(((subtotal * prod.gstRate) / 100) * 100) / 100
        : 0;
      const cgst =
        input.applyGst && input.taxMode === 'cgst_sgst'
          ? Math.round((totalTaxForItem / 2) * 100) / 100
          : 0;
      const sgst =
        input.applyGst && input.taxMode === 'cgst_sgst'
          ? Math.round((totalTaxForItem - cgst) * 100) / 100
          : 0;
      const igst = input.applyGst && input.taxMode === 'igst' ? totalTaxForItem : 0;

      billItems.push({
        productId: prod.id,
        name: prod.name,
        sku: prod.sku,
        hsnCode: prod.hsnCode,
        unit: prod.unit,
        quantity: line.quantity,
        sellingPrice: prod.sellingPrice,
        purchasePrice: prod.purchasePrice,
        gstRate: prod.gstRate,
        subtotal,
        cgst,
        sgst,
        igst,
        total: Math.round((subtotal + cgst + sgst + igst) * 100) / 100,
      });
    }

    const subtotal = Math.round(billItems.reduce((s, it) => s + it.subtotal, 0) * 100) / 100;
    const cgstTotal = Math.round(billItems.reduce((s, it) => s + it.cgst, 0) * 100) / 100;
    const sgstTotal = Math.round(billItems.reduce((s, it) => s + it.sgst, 0) * 100) / 100;
    const igstTotal = Math.round(billItems.reduce((s, it) => s + it.igst, 0) * 100) / 100;
    const taxTotal = Math.round((cgstTotal + sgstTotal + igstTotal) * 100) / 100;
    const grandTotal = Math.round((subtotal + taxTotal) * 100) / 100;
    const totalCost = Math.round(
      billItems.reduce((s, it) => s + it.purchasePrice * it.quantity, 0) * 100
    ) / 100;
    const netProfit = Math.round((subtotal - totalCost) * 100) / 100;

    const shopInvoiceCount = state.invoices.filter((inv) => inv.shopId === input.shopId).length;
    const seq = 1001 + shopInvoiceCount;
    const today = todayISODate();
    const invoiceNumber = `BE-${today.slice(0, 4)}-${seq}`;

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      shopId: input.shopId,
      createdAt: new Date().toISOString(),
      date: today,
      customerName: input.customerName.trim() || 'Walk-in Customer',
      customerPhone: input.customerPhone.trim(),
      applyGst: input.applyGst,
      taxMode: input.taxMode,
      items: billItems,
      subtotal,
      cgstTotal,
      sgstTotal,
      igstTotal,
      taxTotal,
      grandTotal,
      totalCost,
      netProfit,
      paymentMethod: input.paymentMethod,
      createdByName: input.createdByName,
      createdByRole: input.createdByRole,
    };

    const deductionMap = new Map<string, number>();
    billItems.forEach((it) => {
      deductionMap.set(it.productId, (deductionMap.get(it.productId) || 0) + it.quantity);
    });

    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => {
        const deducted = deductionMap.get(p.id);
        if (!deducted) return p;
        return { ...p, stock: Math.max(0, Math.round((p.stock - deducted) * 100) / 100) };
      }),
      invoices: [newInvoice, ...prev.invoices],
    }));

    pushToast(`Bill ${invoiceNumber} saved & stock deducted automatically`, 'success');
    return { ok: true, invoice: newInvoice };
  };

  const addStaffMember = (
    memberInput: Omit<StaffMember, 'id' | 'joinedDate' | 'status'>
  ): StaffMember => {
    const newStaff: StaffMember = {
      ...memberInput,
      id: `staff-${Date.now()}`,
      joinedDate: todayISODate(),
      status: 'active',
    };
    setState((prev) => ({ ...prev, staff: [newStaff, ...prev.staff] }));
    pushToast(`Added staff member ${newStaff.name}`, 'success');
    return newStaff;
  };

  const updateStaffMember = (staffId: string, updates: Partial<StaffMember>) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.map((st) => (st.id === staffId ? { ...st, ...updates } : st)),
      session:
        prev.session && prev.session.role === 'staff' && prev.session.userId === staffId && updates.name
          ? { ...prev.session, name: updates.name }
          : prev.session,
    }));
    pushToast('Staff profile updated', 'success');
  };

  const deleteStaffMember = (staffId: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((st) => st.id !== staffId),
    }));
    pushToast('Staff member removed', 'info');
  };

  const staffCheckIn = (shopId: string, staffId: string) => {
    const today = todayISODate();
    const nowTime = currentTimeHHMM();
    setState((prev) => {
      const exists = prev.attendance.find(
        (a) => a.shopId === shopId && a.staffId === staffId && a.date === today
      );
      if (exists) {
        return {
          ...prev,
          attendance: prev.attendance.map((a) =>
            a.id === exists.id ? { ...a, checkIn: a.checkIn || nowTime, status: 'present' } : a
          ),
        };
      }
      const newRec: AttendanceRecord = {
        id: `att-${staffId}-${today}`,
        shopId,
        staffId,
        date: today,
        checkIn: nowTime,
        totalHours: 0,
        status: 'present',
      };
      return { ...prev, attendance: [newRec, ...prev.attendance] };
    });
    pushToast(`Checked in at ${nowTime}`, 'success');
  };

  const staffCheckOut = (shopId: string, staffId: string) => {
    const today = todayISODate();
    const nowTime = currentTimeHHMM();
    setState((prev) => ({
      ...prev,
      attendance: prev.attendance.map((a) => {
        if (a.shopId === shopId && a.staffId === staffId && a.date === today) {
          const computedHours = Math.max(0.1, calcHoursBetween(a.checkIn, nowTime));
          return {
            ...a,
            checkOut: nowTime,
            totalHours: computedHours,
            status: computedHours < 4.5 ? 'half_day' : 'present',
          };
        }
        return a;
      }),
    }));
    pushToast(`Checked out at ${nowTime}`, 'info');
  };

  const markAttendanceManual = (
    shopId: string,
    staffId: string,
    date: string,
    status: AttendanceRecord['status']
  ) => {
    setState((prev) => {
      const existing = prev.attendance.find(
        (a) => a.shopId === shopId && a.staffId === staffId && a.date === date
      );
      if (existing) {
        return {
          ...prev,
          attendance: prev.attendance.map((a) =>
            a.id === existing.id
              ? {
                  ...a,
                  status,
                  checkIn: status === 'absent' ? undefined : a.checkIn || '09:30',
                  checkOut: status === 'absent' ? undefined : a.checkOut || (status === 'half_day' ? '14:00' : '19:00'),
                  totalHours: status === 'absent' ? 0 : status === 'half_day' ? 4.5 : 9.5,
                }
              : a
          ),
        };
      }
      const rec: AttendanceRecord = {
        id: `att-${staffId}-${date}`,
        shopId,
        staffId,
        date,
        status,
        checkIn: status === 'absent' ? undefined : '09:30',
        checkOut: status === 'absent' ? undefined : status === 'half_day' ? '14:00' : '19:00',
        totalHours: status === 'absent' ? 0 : status === 'half_day' ? 4.5 : 9.5,
      };
      return { ...prev, attendance: [rec, ...prev.attendance] };
    });
    pushToast('Attendance status updated', 'success');
  };

  const generateSalarySlip = (input: {
    shopId: string;
    staffId: string;
    monthLabel: string;
    monthKey: string;
    workingDays: number;
    daysWorked: number;
    deductions: number;
    bonus: number;
  }): SalarySlip => {
    const member = state.staff.find((s) => s.id === input.staffId);
    const basicSalary = member ? member.monthlySalary : 0;
    const proRata =
      input.workingDays > 0 ? Math.round((basicSalary / input.workingDays) * input.daysWorked) : basicSalary;
    const netPayable = Math.max(0, proRata + input.bonus - input.deductions);

    const newSlip: SalarySlip = {
      id: `slip-${input.staffId}-${input.monthKey}-${Date.now()}`,
      shopId: input.shopId,
      staffId: input.staffId,
      monthLabel: input.monthLabel,
      monthKey: input.monthKey,
      basicSalary,
      workingDays: input.workingDays,
      daysWorked: input.daysWorked,
      deductions: input.deductions,
      bonus: input.bonus,
      netPayable,
      status: 'approved',
      generatedAt: todayISODate(),
    };

    setState((prev) => ({
      ...prev,
      salarySlips: [newSlip, ...prev.salarySlips],
    }));
    pushToast(`Salary slip generated for ${member?.name || 'staff'} (${input.monthLabel})`, 'success');
    return newSlip;
  };

  const updateSalarySlipStatus = (slipId: string, status: SalarySlip['status']) => {
    setState((prev) => ({
      ...prev,
      salarySlips: prev.salarySlips.map((sl) => (sl.id === slipId ? { ...sl, status } : sl)),
    }));
    pushToast(`Salary slip marked as ${status}`, 'success');
  };

  const triggerPrintInvoice = (invoice: Invoice, shop: Shop, format: 'a4' | 'thermal') => {
    setPrintJob({ type: 'invoice', invoice, shop, format });
    window.setTimeout(() => {
      window.print();
    }, 100);
  };

  const triggerPrintSalarySlip = (slip: SalarySlip, shop: Shop, staffMember: StaffMember) => {
    setPrintJob({ type: 'salary_slip', slip, shop, staff: staffMember });
    window.setTimeout(() => {
      window.print();
    }, 100);
  };

  const clearPrintJob = () => setPrintJob(null);

  const activeShop = state.session?.shopId
    ? state.shops.find((s) => s.id === state.session?.shopId) || null
    : null;

  const activeStaff =
    state.session?.role === 'staff'
      ? state.staff.find((st) => st.id === state.session?.userId) || null
      : null;

  return (
    <AppContext.Provider
      value={{
        shops: state.shops,
        products: state.products,
        invoices: state.invoices,
        staff: state.staff,
        attendance: state.attendance,
        salarySlips: state.salarySlips,
        session: state.session,
        activeShop,
        activeStaff,
        printJob,
        toasts,
        loginWithCredentials,
        quickLoginDemo,
        logout,
        resetDemoData,
        addShop,
        updateShopPlan,
        extendShopExpiry,
        toggleShopStatus,
        updateShopProfile,
        addProduct,
        updateProduct,
        deleteProduct,
        createInvoice,
        addStaffMember,
        updateStaffMember,
        deleteStaffMember,
        staffCheckIn,
        staffCheckOut,
        markAttendanceManual,
        generateSalarySlip,
        updateSalarySlipStatus,
        triggerPrintInvoice,
        triggerPrintSalarySlip,
        clearPrintJob,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
