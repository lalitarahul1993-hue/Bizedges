import React, { createContext, useContext, useEffect, useState } from 'react';
import type {
  AttendanceRecord,
  AttendanceRegularization,
  AuthSession,
  BillItem,
  BusinessCategory,
  CompanyAnnouncement,
  CrmCustomer,
  CrmLead,
  CrmOrder,
  CrmQuotation,
  CrmSupportTicket,
  GeoLocationStamp,
  Invoice,
  PaymentMethod,
  PlanId,
  PrintJob,
  Product,
  PurchaseOrder,
  PurchaseOrderStatus,
  RequestStatus,
  SalarySlip,
  Shop,
  ShopStatus,
  StaffClaimRequest,
  StaffEodReport,
  StaffLeaveRequest,
  StaffMember,
  StaffTask,
  StaffTaskStatus,
  TaxMode,
  ToastMessage,
  Vendor,
  WorkOrder,
} from '../types';
import type {
  CaRetainerInvoice,
  CaWorkspaceData,
  ClinicPrescription,
  ClinicReceipt,
  ClinicWorkspaceData,
} from '../types/modes';
import { PLAN_FEES } from '../data/demoData';
import type { WorkforceCloudItem } from '../firebase';
import {
  calcHoursBetween,
  calcLateMinutes,
  calcOvertimeHours,
  currentTimeHHMM,
  offsetISODate,
  todayISODate,
} from '../utils/formatters';

const STORAGE_KEY = 'royal_bizedge_saas_state_v3';

interface PersistedState {
  shops: Shop[];
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  salarySlips: SalarySlip[];
  crmLeads: CrmLead[];
  crmQuotations: CrmQuotation[];
  crmOrders: CrmOrder[];
  crmCustomers: CrmCustomer[];
  crmTickets: CrmSupportTicket[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  workOrders: WorkOrder[];
  leaveRequests: StaffLeaveRequest[];
  regularizationRequests: AttendanceRegularization[];
  staffClaims: StaffClaimRequest[];
  staffTasks: StaffTask[];
  staffEodReports: StaffEodReport[];
  announcements: CompanyAnnouncement[];
  activeStaffSync: { syncKey: string; ownerUid: string; shopId: string } | null;
  session: AuthSession | null;
}

function buildEmptyState(): PersistedState {
  return {
    shops: [],
    products: [],
    invoices: [],
    staff: [],
    attendance: [],
    salarySlips: [],
    crmLeads: [],
    crmQuotations: [],
    crmOrders: [],
    crmCustomers: [],
    crmTickets: [],
    vendors: [],
    purchaseOrders: [],
    workOrders: [],
    leaveRequests: [],
    regularizationRequests: [],
    staffClaims: [],
    staffTasks: [],
    staffEodReports: [],
    announcements: [],
    activeStaffSync: null,
    session: null,
  };
}

function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildEmptyState();
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      shops: Array.isArray(parsed.shops)
        ? parsed.shops.map((s) => ({
            ...s,
            monthlyFee: PLAN_FEES[s.plan] ?? s.monthlyFee,
          }))
        : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      invoices: Array.isArray(parsed.invoices) ? parsed.invoices : [],
      staff: Array.isArray(parsed.staff) ? parsed.staff : [],
      attendance: Array.isArray(parsed.attendance) ? parsed.attendance : [],
      salarySlips: Array.isArray(parsed.salarySlips) ? parsed.salarySlips : [],
      crmLeads: Array.isArray(parsed.crmLeads) ? parsed.crmLeads : [],
      crmQuotations: Array.isArray(parsed.crmQuotations) ? parsed.crmQuotations : [],
      crmOrders: Array.isArray(parsed.crmOrders) ? parsed.crmOrders : [],
      crmCustomers: Array.isArray(parsed.crmCustomers) ? parsed.crmCustomers : [],
      crmTickets: Array.isArray(parsed.crmTickets) ? parsed.crmTickets : [],
      vendors: Array.isArray(parsed.vendors) ? parsed.vendors : [],
      purchaseOrders: Array.isArray(parsed.purchaseOrders) ? parsed.purchaseOrders : [],
      workOrders: Array.isArray(parsed.workOrders) ? parsed.workOrders : [],
      leaveRequests: Array.isArray(parsed.leaveRequests) ? parsed.leaveRequests : [],
      regularizationRequests: Array.isArray(parsed.regularizationRequests)
        ? parsed.regularizationRequests
        : [],
      staffClaims: Array.isArray(parsed.staffClaims) ? parsed.staffClaims : [],
      staffTasks: Array.isArray(parsed.staffTasks) ? parsed.staffTasks : [],
      staffEodReports: Array.isArray(parsed.staffEodReports) ? parsed.staffEodReports : [],
      announcements: Array.isArray(parsed.announcements) ? parsed.announcements : [],
      activeStaffSync:
        parsed.activeStaffSync?.syncKey &&
        /^[a-f0-9]{64}$/.test(parsed.activeStaffSync.syncKey) &&
        parsed.activeStaffSync?.ownerUid &&
        parsed.activeStaffSync?.shopId
          ? parsed.activeStaffSync
          : null,
      session: parsed.session ?? null,
    };
  } catch {
    return buildEmptyState();
  }
}

interface CreateBillInput {
  shopId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerGstin?: string;
  customerAddress?: string;
  placeOfSupply?: string;
  poNumber?: string;
  dueDate?: string;
  paymentTerms?: string;
  discountAmount?: number;
  shippingCharges?: number;
  invoiceNotes?: string;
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

interface AttendanceCapturePayload {
  photoDataUrl: string;
  location: GeoLocationStamp;
}

interface AppContextValue {
  shops: Shop[];
  products: Product[];
  invoices: Invoice[];
  staff: StaffMember[];
  attendance: AttendanceRecord[];
  salarySlips: SalarySlip[];
  crmLeads: CrmLead[];
  crmQuotations: CrmQuotation[];
  crmOrders: CrmOrder[];
  crmCustomers: CrmCustomer[];
  crmTickets: CrmSupportTicket[];
  vendors: Vendor[];
  purchaseOrders: PurchaseOrder[];
  workOrders: WorkOrder[];
  leaveRequests: StaffLeaveRequest[];
  regularizationRequests: AttendanceRegularization[];
  staffClaims: StaffClaimRequest[];
  staffTasks: StaffTask[];
  staffEodReports: StaffEodReport[];
  announcements: CompanyAnnouncement[];
  activeStaffSync: { syncKey: string; ownerUid: string; shopId: string } | null;
  session: AuthSession | null;
  activeShop: Shop | null;
  activeStaff: StaffMember | null;
  printJob: PrintJob;
  toasts: ToastMessage[];

  // Auth & Real Client Onboarding
  loginWithCredentials: (
    identifier: string,
    password: string
  ) => { ok: boolean; error?: string; role?: AuthSession['role'] };
  registerShopAndLogin: (
    input: AddShopInput,
    options?: { skipPasswordStorage?: boolean; paymentId?: string }
  ) => { ok: boolean; shop?: Shop; error?: string };
  hydrateCloudState: (
    payload: Partial<Omit<PersistedState, 'session'>>,
    sessionOverride?: AuthSession | null
  ) => void;
  setActiveSession: (session: AuthSession | null) => void;
  setActiveStaffSync: (sync: { syncKey: string; ownerUid: string; shopId: string } | null) => void;
  loginStaffFromCloud: (
    record: {
      ownerUid?: string;
      syncKey?: string;
      shopId: string;
      shopName: string;
      shopCategory: string;
      shopPlan: string;
      shopStatus: string;
      shopExpiryDate: string;
      shopTrialEndsAt: string;
      shopAddress: string;
      shopPhone: string;
      shopGstin: string;
      shopInvoiceFooter: string;
      staffId: string;
      staffName: string;
      staffPhone: string;
      roleTitle: string;
      department: string;
      loginId: string;
      monthlySalary: number;
      joinedDate: string;
      staffStatus: string;
      shiftCheckIn: string;
      shiftCheckOut: string;
      lateGraceMinutes: number;
      latePenaltyAmount: number;
      overtimeRatePerHour: number;
    },
    enteredPassword: string
  ) => { ok: boolean; error?: string };
  mergeWorkforceItems: (items: WorkforceCloudItem[]) => void;
  recoverPassword: (
    identifier: string,
    phone: string,
    newPassword: string
  ) => { ok: boolean; error?: string; accountType?: 'owner' | 'staff' };
  updateOwnerPassword: (shopId: string, newPassword: string) => void;
  openShopAsOwner: (shopId: string) => void;
  logout: () => void;

  // Super Admin & Subscription actions
  addShop: (input: AddShopInput) => { ok: boolean; shop?: Shop; error?: string };
  updateShopPlan: (shopId: string, plan: PlanId) => void;
  activatePaidPlan: (
    shopId: string,
    plan: Exclude<PlanId, 'free_trial'>,
    paymentId?: string
  ) => void;
  extendShopExpiry: (shopId: string, extraDays: number) => void;
  expireShopTrialNow: (shopId: string) => void;
  toggleShopStatus: (shopId: string) => void;

  // Shop Profile
  updateShopProfile: (
    shopId: string,
    updates: Partial<
      Pick<Shop, 'name' | 'category' | 'gstin' | 'address' | 'phone' | 'logoDataUrl' | 'invoiceFooter'>
    >
  ) => void;

  // Inventory
  addProduct: (product: Omit<Product, 'id'>) => Product;
  updateProduct: (productId: string, updates: Partial<Omit<Product, 'id' | 'shopId'>>) => void;
  deleteProduct: (productId: string) => void;

  // Billing & Auto Stock Deduction
  createInvoice: (input: CreateBillInput) => { ok: boolean; invoice?: Invoice; error?: string };

  // Staff Management (with shift check-in/out, late penalty, hourly overtime)
  addStaffMember: (
    member: Omit<StaffMember, 'id' | 'joinedDate' | 'status'>
  ) => { ok: boolean; staff?: StaffMember; error?: string };
  updateStaffMember: (staffId: string, updates: Partial<StaffMember>) => void;
  deleteStaffMember: (staffId: string) => void;

  // Staff Live Photo + Location Attendance (Strictly manual by staff)
  staffCheckIn: (shopId: string, staffId: string, capture: AttendanceCapturePayload) => void;
  staffCheckOut: (shopId: string, staffId: string, capture: AttendanceCapturePayload) => void;

  // Salary Slips (includes late penalty & overtime pay)
  generateSalarySlip: (input: {
    shopId: string;
    staffId: string;
    monthLabel: string;
    monthKey: string;
    workingDays: number;
    daysWorked: number;
    lateDays: number;
    latePenaltyTotal: number;
    overtimeHoursTotal: number;
    overtimePayTotal: number;
    deductions: number;
    bonus: number;
  }) => SalarySlip;
  updateSalarySlipStatus: (slipId: string, status: SalarySlip['status']) => void;

  // Enterprise CRM
  addCrmLead: (lead: Omit<CrmLead, 'id' | 'activities' | 'createdAt'>) => CrmLead;
  addCrmLeadsBulk: (leads: Array<Omit<CrmLead, 'id' | 'activities' | 'createdAt'>>) => number;
  updateCrmLead: (leadId: string, updates: Partial<Omit<CrmLead, 'id' | 'shopId'>>) => void;
  addCrmActivity: (leadId: string, text: string, author: string) => void;
  deleteCrmLead: (leadId: string) => void;
  addCrmQuotation: (
    quotation: Omit<CrmQuotation, 'id' | 'quoteNumber' | 'createdAt'>
  ) => CrmQuotation;
  updateCrmQuotation: (
    quotationId: string,
    updates: Partial<Omit<CrmQuotation, 'id' | 'shopId'>>
  ) => void;
  deleteCrmQuotation: (quotationId: string) => void;
  convertQuotationToProforma: (quotationId: string) => CrmQuotation | null;
  addCrmOrder: (order: Omit<CrmOrder, 'id' | 'orderNumber' | 'createdAt'>) => CrmOrder;
  updateCrmOrder: (orderId: string, updates: Partial<Omit<CrmOrder, 'id' | 'shopId'>>) => void;
  deleteCrmOrder: (orderId: string) => void;
  addCrmCustomer: (
    customer: Omit<CrmCustomer, 'id' | 'createdAt'>
  ) => CrmCustomer;
  updateCrmCustomer: (
    customerId: string,
    updates: Partial<Omit<CrmCustomer, 'id' | 'shopId'>>
  ) => void;
  deleteCrmCustomer: (customerId: string) => void;
  addCrmTicket: (
    ticket: Omit<CrmSupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'updatedAt'>
  ) => CrmSupportTicket;
  updateCrmTicket: (
    ticketId: string,
    updates: Partial<Omit<CrmSupportTicket, 'id' | 'shopId'>>
  ) => void;
  deleteCrmTicket: (ticketId: string) => void;

  // Enterprise Vendors, Purchase Orders & Factory Work Orders
  addVendor: (vendor: Omit<Vendor, 'id' | 'createdAt'>) => Vendor;
  updateVendor: (vendorId: string, updates: Partial<Omit<Vendor, 'id' | 'shopId'>>) => void;
  deleteVendor: (vendorId: string) => void;
  addPurchaseOrder: (
    po: Omit<PurchaseOrder, 'id' | 'poNumber' | 'totalAmount' | 'createdAt'>
  ) => PurchaseOrder;
  updatePurchaseOrderStatus: (poId: string, status: PurchaseOrderStatus) => void;
  deletePurchaseOrder: (poId: string) => void;
  addWorkOrder: (
    wo: Omit<WorkOrder, 'id' | 'orderNumber' | 'createdAt' | 'stockedIn'>
  ) => WorkOrder;
  updateWorkOrder: (woId: string, updates: Partial<Omit<WorkOrder, 'id' | 'shopId'>>) => void;
  completeWorkOrderAndStockIn: (woId: string) => void;
  deleteWorkOrder: (woId: string) => void;

  // Staff Workforce & HR Self-Service
  submitLeaveRequest: (
    req: Omit<StaffLeaveRequest, 'id' | 'status' | 'createdAt'>
  ) => StaffLeaveRequest;
  updateLeaveRequestStatus: (id: string, status: RequestStatus, adminNote?: string) => void;
  deleteLeaveRequest: (id: string) => void;

  submitRegularizationRequest: (
    req: Omit<AttendanceRegularization, 'id' | 'status' | 'createdAt'>
  ) => AttendanceRegularization;
  updateRegularizationStatus: (id: string, status: RequestStatus, adminNote?: string) => void;

  submitStaffClaim: (
    claim: Omit<StaffClaimRequest, 'id' | 'status' | 'createdAt'>
  ) => StaffClaimRequest;
  updateStaffClaimStatus: (id: string, status: RequestStatus, adminNote?: string) => void;
  deleteStaffClaim: (id: string) => void;

  addStaffTask: (task: Omit<StaffTask, 'id' | 'createdAt'>) => StaffTask;
  updateStaffTaskStatus: (id: string, status: StaffTaskStatus) => void;
  deleteStaffTask: (id: string) => void;

  submitStaffEodReport: (
    report: Omit<StaffEodReport, 'id' | 'submittedAt'>
  ) => StaffEodReport;

  addAnnouncement: (
    ann: Omit<CompanyAnnouncement, 'id' | 'readByStaffIds' | 'createdAt'>
  ) => CompanyAnnouncement;
  markAnnouncementRead: (announcementId: string, staffId: string) => void;
  deleteAnnouncement: (announcementId: string) => void;

  // Printing & Toasts
  triggerPrintInvoice: (invoice: Invoice, shop: Shop, format: 'a4' | 'thermal') => void;
  triggerPrintSalarySlip: (slip: SalarySlip, shop: Shop, staffMember: StaffMember) => void;
  triggerPrintCaInvoice: (invoice: CaRetainerInvoice, firm: CaWorkspaceData['firmProfile']) => void;
  triggerPrintClinicRx: (
    prescription: ClinicPrescription,
    clinic: ClinicWorkspaceData['clinicProfile'],
    paperSize?: 'a4' | 'a5'
  ) => void;
  triggerPrintClinicReceipt: (
    receipt: ClinicReceipt,
    clinic: ClinicWorkspaceData['clinicProfile']
  ) => void;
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
      // Ignore storage quota errors if very large photo uploaded
    }
  }, [state]);

  const pushToast = (text: string, tone: ToastMessage['tone'] = 'success') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev.slice(-3), { id, text, tone }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const loginWithCredentials = (identifier: string, password: string) => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPass = password.trim();

    if (cleanId === 'lalitarahul1993@gmail.com' && cleanPass === 'Rahul0909#') {
      const session: AuthSession = {
        role: 'super_admin',
        userId: 'super-admin-1',
        name: 'Platform Super Admin',
        emailOrId: 'lalitarahul1993@gmail.com',
      };
      setState((prev) => ({ ...prev, session }));
      pushToast('Signed in to Royal BizEdge Super Admin Console', 'info');
      return { ok: true, role: 'super_admin' as const };
    }

    const matchedShop = state.shops.find(
      (s) => s.ownerEmail.toLowerCase() === cleanId && s.ownerPassword === cleanPass
    );
    if (matchedShop) {
      if (matchedShop.status === 'suspended') {
        return {
          ok: false,
          error: 'This shop account is suspended. Contact Royal BizEdge Super Admin to reactivate.',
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
      error: 'Invalid login ID or password. Please check your credentials or sign up as a new client.',
    };
  };

  const addShop = (input: AddShopInput): { ok: boolean; shop?: Shop; error?: string } => {
    const cleanEmail = input.ownerEmail.trim().toLowerCase();
    if (!input.name.trim() || !input.ownerName.trim() || !cleanEmail || !input.phone.trim()) {
      return { ok: false, error: 'Please fill in shop name, owner name, email, and mobile number.' };
    }
    if (state.shops.some((s) => s.ownerEmail.toLowerCase() === cleanEmail)) {
      return {
        ok: false,
        error: 'An account with this email already exists. Please sign in instead.',
      };
    }

    const isFreeTrial = input.plan === 'free_trial';
    const newShop: Shop = {
      id: `shop-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: input.name.trim(),
      ownerName: input.ownerName.trim(),
      ownerEmail: cleanEmail,
      ownerPassword: input.ownerPassword.trim() || 'admin123',
      phone: input.phone.trim(),
      category: input.category,
      plan: input.plan,
      monthlyFee: PLAN_FEES[input.plan],
      status: 'active',
      paymentStatus: isFreeTrial ? 'trial' : 'paid',
      createdAt: todayISODate(),
      expiryDate: isFreeTrial ? offsetISODate(7) : offsetISODate(30),
      trialEndsAt: isFreeTrial
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
      gstin: (input.gstin || '').trim().toUpperCase(),
      address: input.address.trim() || 'Main Market Road, India',
      invoiceFooter: `Thank you for shopping at ${input.name.trim()}. Visit again!`,
    };
    setState((prev) => ({ ...prev, shops: [newShop, ...prev.shops] }));
    pushToast(
      isFreeTrial
        ? `Onboarded ${newShop.name} on 1-Week Free Trial (expires ${newShop.expiryDate})`
        : `Onboarded ${newShop.name} on ${newShop.plan.toUpperCase()} plan`,
      'success'
    );
    return { ok: true, shop: newShop };
  };

  const registerShopAndLogin = (
    input: AddShopInput,
    options?: { skipPasswordStorage?: boolean; paymentId?: string }
  ): { ok: boolean; shop?: Shop; error?: string } => {
    const cleanEmail = input.ownerEmail.trim().toLowerCase();
    const skipPasswordStorage = Boolean(options?.skipPasswordStorage);
    const verifiedPaymentId = options?.paymentId?.trim() || undefined;
    if (!input.name.trim() || !input.ownerName.trim() || !cleanEmail || !input.phone.trim()) {
      return { ok: false, error: 'Please fill in all required shop and owner fields.' };
    }
    if (!skipPasswordStorage && (input.ownerPassword || '').trim().length < 4) {
      return { ok: false, error: 'Please set a password with at least 4 characters.' };
    }
    if (state.shops.some((s) => s.ownerEmail.toLowerCase() === cleanEmail)) {
      return {
        ok: false,
        error: 'This business email is already registered. Please sign in with your password.',
      };
    }

    const isFreeTrial = input.plan === 'free_trial';
    const isPaidAlready = !isFreeTrial && Boolean(verifiedPaymentId);
    const isPendingPayment = !isFreeTrial && !isPaidAlready;

    const newShop: Shop = {
      id: `shop-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      name: input.name.trim(),
      ownerName: input.ownerName.trim(),
      ownerEmail: cleanEmail,
      ownerPassword: skipPasswordStorage ? '' : input.ownerPassword.trim(),
      phone: input.phone.trim(),
      category: input.category,
      plan: input.plan,
      monthlyFee: PLAN_FEES[input.plan],
      status: isPendingPayment ? 'suspended' : 'active',
      paymentStatus: isFreeTrial ? 'trial' : isPaidAlready ? 'paid' : 'pending',
      createdAt: todayISODate(),
      expiryDate: isFreeTrial
        ? offsetISODate(7)
        : isPaidAlready
          ? offsetISODate(30)
          : todayISODate(),
      trialEndsAt: isFreeTrial
        ? new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
        : undefined,
      gstin: (input.gstin || '').trim().toUpperCase(),
      address: input.address.trim() || 'Main Market Road, India',
      invoiceFooter: `Thank you for shopping at ${input.name.trim()}. Visit again!`,
      ...(verifiedPaymentId
        ? {
            lastPaymentId: verifiedPaymentId,
            lastPaymentAt: new Date().toISOString(),
          }
        : {}),
    };

    const session: AuthSession = {
      role: 'admin',
      userId: newShop.id,
      shopId: newShop.id,
      name: newShop.ownerName,
      emailOrId: newShop.ownerEmail,
    };

    setState((prev) => ({
      ...prev,
      shops: [newShop, ...prev.shops],
      session,
    }));
    pushToast(
      isFreeTrial
        ? `Welcome to Royal BizEdge, ${newShop.name}! Your 1-Week Free Trial is active until ${newShop.expiryDate}.`
        : isPaidAlready
          ? `Welcome to Royal BizEdge, ${newShop.name}! Payment confirmed (${verifiedPaymentId}).`
          : `Account created for ${newShop.name}. Complete payment to unlock your dashboard.`,
      isPendingPayment ? 'info' : 'success'
    );
    return { ok: true, shop: newShop };
  };

  const hydrateCloudState = (
    payload: Partial<Omit<PersistedState, 'session'>>,
    sessionOverride?: AuthSession | null
  ) => {
    setState((prev) => {
      const localShopsById = new Map(prev.shops.map((s) => [s.id, s]));
      const cloudShopIds = new Set((payload.shops || []).map((s) => s.id));

      const mergeShopScoped = <T extends { id: string; shopId?: string }>(
        remoteList: T[] | undefined,
        localList: T[],
        preserve?: (remote: T, local?: T) => T
      ): T[] => {
        if (!remoteList) return localList;
        const map = new Map<string, T>();
        // Keep local-only offline records belonging to the same owner's cloud shops
        for (const localItem of localList) {
          if (localItem?.id && (!localItem.shopId || cloudShopIds.has(localItem.shopId))) {
            map.set(localItem.id, localItem);
          }
        }
        for (const remoteItem of remoteList) {
          if (!remoteItem?.id) continue;
          const local = map.get(remoteItem.id);
          const base = local ? { ...local, ...remoteItem } : remoteItem;
          map.set(remoteItem.id, preserve ? preserve(base, local) : base);
        }
        return Array.from(map.values());
      };

      const mergeByTimestamp = <T extends { id: string; updatedAtMs?: number }>(
        remoteList: T[] | undefined,
        localList: T[],
        preserve?: (remote: T, local?: T) => T
      ): T[] => {
        if (!remoteList) return localList;
        const map = new Map<string, T>();
        for (const localItem of localList) {
          if (localItem?.id && cloudShopIds.has((localItem as { shopId?: string }).shopId || '')) {
            map.set(localItem.id, localItem);
          }
        }
        for (const remoteItem of remoteList) {
          if (!remoteItem?.id) continue;
          const local = map.get(remoteItem.id);
          const localTs = Number(local?.updatedAtMs) || 0;
          const remoteTs = Number(remoteItem?.updatedAtMs) || 0;
          const winner =
            local && localTs > remoteTs
              ? { ...remoteItem, ...local }
              : local
                ? { ...local, ...remoteItem }
                : remoteItem;
          map.set(remoteItem.id, preserve ? preserve(winner, local) : winner);
        }
        return Array.from(map.values());
      };

      const nextShops = payload.shops
        ? payload.shops.map((s) => {
            const local = localShopsById.get(s.id);
            return {
              ...(local || {}),
              ...s,
              ownerPassword: s.ownerPassword || local?.ownerPassword || '',
              logoDataUrl: s.logoDataUrl || local?.logoDataUrl,
              monthlyFee: PLAN_FEES[s.plan] ?? s.monthlyFee,
            };
          })
        : prev.shops;

      return {
        shops: nextShops,
        products: mergeShopScoped(payload.products, prev.products),
        invoices: mergeShopScoped(payload.invoices, prev.invoices),
        staff: mergeShopScoped(payload.staff, prev.staff, (remote, local) => ({
          ...remote,
          photoDataUrl: remote.photoDataUrl || local?.photoDataUrl,
        })),
        attendance: mergeByTimestamp(payload.attendance, prev.attendance, (remote, local) => ({
          ...remote,
          checkInPhoto: remote.checkInPhoto || local?.checkInPhoto || '',
          checkOutPhoto: remote.checkOutPhoto || local?.checkOutPhoto,
        })),
        salarySlips: mergeByTimestamp(payload.salarySlips, prev.salarySlips),
        crmLeads: mergeShopScoped(payload.crmLeads, prev.crmLeads),
        crmQuotations: mergeShopScoped(payload.crmQuotations, prev.crmQuotations),
        crmOrders: mergeShopScoped(payload.crmOrders, prev.crmOrders),
        crmCustomers: mergeShopScoped(payload.crmCustomers, prev.crmCustomers),
        crmTickets: mergeShopScoped(payload.crmTickets, prev.crmTickets),
        vendors: mergeShopScoped(payload.vendors, prev.vendors),
        purchaseOrders: mergeShopScoped(payload.purchaseOrders, prev.purchaseOrders),
        workOrders: mergeShopScoped(payload.workOrders, prev.workOrders),
        leaveRequests: mergeByTimestamp(payload.leaveRequests, prev.leaveRequests),
        regularizationRequests: mergeByTimestamp(payload.regularizationRequests, prev.regularizationRequests),
        staffClaims: mergeByTimestamp(payload.staffClaims, prev.staffClaims),
        staffTasks: mergeByTimestamp(payload.staffTasks, prev.staffTasks),
        staffEodReports: mergeByTimestamp(payload.staffEodReports, prev.staffEodReports),
        announcements: mergeByTimestamp(payload.announcements, prev.announcements),
        activeStaffSync: prev.activeStaffSync,
        session: sessionOverride !== undefined ? sessionOverride : prev.session,
      };
    });
  };

  const setActiveSession = (session: AuthSession | null) => {
    setState((prev) => ({ ...prev, session }));
  };

  const setActiveStaffSync = (
    sync: { syncKey: string; ownerUid: string; shopId: string } | null
  ) => {
    setState((prev) => ({ ...prev, activeStaffSync: sync }));
  };

  const mergeWorkforceItems = (items: WorkforceCloudItem[]) => {
    if (!items || items.length === 0) return;
    setState((prev) => {
      const mergeList = <T extends { id: string; updatedAtMs?: number }>(
        existing: T[],
        colName: WorkforceCloudItem['collection'],
        preserve?: (remote: T, local?: T) => T
      ): T[] => {
        const relevant = items.filter((it) => it.collection === colName);
        if (relevant.length === 0) return existing;
        const map = new Map<string, T>(existing.map((e) => [e.id, e]));
        let changed = false;
        for (const it of relevant) {
          const id = typeof it.data.id === 'string' && it.data.id ? it.data.id : it.itemId;
          if (it.deleted) {
            if (map.has(id)) {
              map.delete(id);
              changed = true;
            }
            continue;
          }
          const local = map.get(id);
          const remoteTs = Math.max(Number(it.data.updatedAtMs) || 0, Number(it.updatedAtMs) || 0);
          const localTs = Number(local?.updatedAtMs) || 0;
          // CRITICAL: Never let a stale server echo overwrite a fresher local mutation
          // (e.g., Admin Accept/Decline, Claim Approve/Reject, Task Done, or Check-Out).
          if (local && localTs > remoteTs) {
            continue;
          }
          const remoteRaw = { ...it.data, id, updatedAtMs: remoteTs || localTs || undefined } as unknown as T;
          const merged = preserve ? preserve(remoteRaw, local) : remoteRaw;
          if (!local || JSON.stringify(local) !== JSON.stringify(merged)) {
            map.set(id, merged);
            changed = true;
          }
        }
        return changed ? Array.from(map.values()) : existing;
      };

      const nextLeaves = mergeList(prev.leaveRequests, 'leaveRequests');
      const nextRegs = mergeList(prev.regularizationRequests, 'regularizationRequests');
      const nextClaims = mergeList(prev.staffClaims, 'staffClaims');
      const nextTasks = mergeList(prev.staffTasks, 'staffTasks');
      const nextEods = mergeList(prev.staffEodReports, 'staffEodReports');
      const nextAnnouncements = mergeList(prev.announcements, 'announcements');
      const nextSlips = mergeList(prev.salarySlips, 'salarySlips');
      const nextAttendance = mergeList<AttendanceRecord>(
        prev.attendance,
        'attendance',
        (remote, local) => ({
          ...remote,
          checkInPhoto: remote.checkInPhoto || local?.checkInPhoto || '',
          checkOutPhoto: remote.checkOutPhoto || local?.checkOutPhoto,
        })
      );

      if (
        nextLeaves === prev.leaveRequests &&
        nextRegs === prev.regularizationRequests &&
        nextClaims === prev.staffClaims &&
        nextTasks === prev.staffTasks &&
        nextEods === prev.staffEodReports &&
        nextAnnouncements === prev.announcements &&
        nextSlips === prev.salarySlips &&
        nextAttendance === prev.attendance
      ) {
        return prev;
      }

      return {
        ...prev,
        leaveRequests: nextLeaves,
        regularizationRequests: nextRegs,
        staffClaims: nextClaims,
        staffTasks: nextTasks,
        staffEodReports: nextEods,
        announcements: nextAnnouncements,
        salarySlips: nextSlips,
        attendance: nextAttendance,
      };
    });
  };

  const loginStaffFromCloud = (
    record: {
      ownerUid?: string;
      syncKey?: string;
      shopId: string;
      shopName: string;
      shopCategory: string;
      shopPlan: string;
      shopStatus: string;
      shopExpiryDate: string;
      shopTrialEndsAt: string;
      shopAddress: string;
      shopPhone: string;
      shopGstin: string;
      shopInvoiceFooter: string;
      staffId: string;
      staffName: string;
      staffPhone: string;
      roleTitle: string;
      department: string;
      loginId: string;
      monthlySalary: number;
      joinedDate: string;
      staffStatus: string;
      shiftCheckIn: string;
      shiftCheckOut: string;
      lateGraceMinutes: number;
      latePenaltyAmount: number;
      overtimeRatePerHour: number;
    },
    enteredPassword: string
  ): { ok: boolean; error?: string } => {
    if (record.shopStatus === 'suspended') {
      return {
        ok: false,
        error: 'Your shop subscription is currently suspended. Please inform the shop owner.',
      };
    }

    const planId: PlanId =
      record.shopPlan === 'basic' ||
      record.shopPlan === 'growth' ||
      record.shopPlan === 'pro'
        ? record.shopPlan
        : 'free_trial';

    const hydratedShop: Shop = {
      id: record.shopId,
      name: record.shopName,
      ownerName: 'Owner',
      ownerEmail: '',
      ownerPassword: '',
      phone: record.shopPhone,
      category: record.shopCategory as BusinessCategory,
      plan: planId,
      monthlyFee: PLAN_FEES[planId] ?? 0,
      status: record.shopStatus === 'suspended' ? 'suspended' : 'active',
      paymentStatus: planId === 'free_trial' ? 'trial' : 'paid',
      createdAt: todayISODate(),
      expiryDate: record.shopExpiryDate || offsetISODate(30),
      trialEndsAt: record.shopTrialEndsAt || undefined,
      gstin: record.shopGstin,
      address: record.shopAddress,
      invoiceFooter: record.shopInvoiceFooter,
    };

    const hydratedStaff: StaffMember = {
      id: record.staffId,
      shopId: record.shopId,
      name: record.staffName,
      phone: record.staffPhone,
      roleTitle: record.roleTitle,
      department: record.department,
      monthlySalary: record.monthlySalary,
      loginId: record.loginId,
      password: enteredPassword.trim(),
      joinedDate: record.joinedDate || todayISODate(),
      status: record.staffStatus === 'inactive' ? 'inactive' : 'active',
      shiftCheckIn: record.shiftCheckIn || '09:30',
      shiftCheckOut: record.shiftCheckOut || '18:30',
      lateGraceMinutes: record.lateGraceMinutes,
      latePenaltyAmount: record.latePenaltyAmount,
      overtimeRatePerHour: record.overtimeRatePerHour,
    };

    const session: AuthSession = {
      role: 'staff',
      userId: hydratedStaff.id,
      shopId: hydratedShop.id,
      name: hydratedStaff.name,
      emailOrId: hydratedStaff.loginId,
    };

    setState((prev) => ({
      ...prev,
      shops: prev.shops.some((s) => s.id === hydratedShop.id)
        ? prev.shops.map((s) => (s.id === hydratedShop.id ? { ...s, ...hydratedShop, ownerEmail: s.ownerEmail || hydratedShop.ownerEmail, ownerPassword: s.ownerPassword || '' } : s))
        : [hydratedShop, ...prev.shops],
      staff: prev.staff.some((st) => st.id === hydratedStaff.id)
        ? prev.staff.map((st) => (st.id === hydratedStaff.id ? { ...st, ...hydratedStaff } : st))
        : [hydratedStaff, ...prev.staff],
      session,
      activeStaffSync:
        record.syncKey && /^[a-f0-9]{64}$/.test(record.syncKey) && record.ownerUid
          ? { syncKey: record.syncKey, ownerUid: record.ownerUid, shopId: hydratedShop.id }
          : null,
    }));

    pushToast(`Signed in as ${hydratedStaff.name}`, 'success');
    return { ok: true };
  };

  const recoverPassword = (
    identifier: string,
    phone: string,
    newPassword: string
  ): { ok: boolean; error?: string; accountType?: 'owner' | 'staff' } => {
    const cleanId = identifier.trim().toLowerCase();
    const cleanPhoneDigits = phone.replace(/\D/g, '').slice(-10);
    const cleanNewPass = newPassword.trim();

    if (!cleanId || cleanPhoneDigits.length < 10) {
      return {
        ok: false,
        error: 'Enter your registered email / staff login ID and 10-digit mobile number.',
      };
    }
    if (cleanNewPass.length < 4) {
      return { ok: false, error: 'New password must be at least 4 characters long.' };
    }

    const matchedShop = state.shops.find(
      (s) =>
        s.ownerEmail.toLowerCase() === cleanId &&
        s.phone.replace(/\D/g, '').slice(-10) === cleanPhoneDigits
    );
    if (matchedShop) {
      setState((prev) => ({
        ...prev,
        shops: prev.shops.map((s) =>
          s.id === matchedShop.id ? { ...s, ownerPassword: cleanNewPass } : s
        ),
      }));
      pushToast('Owner password reset successfully. You can now sign in.', 'success');
      return { ok: true, accountType: 'owner' };
    }

    const matchedStaff = state.staff.find(
      (st) =>
        st.loginId.toLowerCase() === cleanId &&
        st.phone.replace(/\D/g, '').slice(-10) === cleanPhoneDigits
    );
    if (matchedStaff) {
      setState((prev) => ({
        ...prev,
        staff: prev.staff.map((st) =>
          st.id === matchedStaff.id ? { ...st, password: cleanNewPass } : st
        ),
      }));
      pushToast('Staff password reset successfully. You can now sign in.', 'success');
      return { ok: true, accountType: 'staff' };
    }

    return {
      ok: false,
      error: 'No matching account found for this Email / Staff Login ID and registered mobile number.',
    };
  };

  const updateOwnerPassword = (shopId: string, newPassword: string) => {
    const cleanPass = newPassword.trim();
    if (cleanPass.length < 4) return;
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) =>
        s.id === shopId ? { ...s, ownerPassword: cleanPass } : s
      ),
    }));
    pushToast('Account password updated successfully', 'success');
  };

  const openShopAsOwner = (shopId: string) => {
    const targetShop = state.shops.find((s) => s.id === shopId);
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
    pushToast(`Opened ${targetShop.name} dashboard`, 'info');
  };

  const logout = () => {
    setState((prev) => ({ ...prev, session: null, activeStaffSync: null }));
    pushToast('Signed out cleanly', 'info');
  };

  const updateShopPlan = (shopId: string, plan: PlanId) => {
    const isFreeTrial = plan === 'free_trial';
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) => {
        if (s.id !== shopId) return s;
        if (isFreeTrial) {
          return {
            ...s,
            plan,
            monthlyFee: 0,
            expiryDate: offsetISODate(7),
            trialEndsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
            status: 'active',
            paymentStatus: 'trial',
          };
        }
        return {
          ...s,
          plan,
          monthlyFee: PLAN_FEES[plan],
          expiryDate: s.plan === 'free_trial' ? offsetISODate(30) : s.expiryDate,
          trialEndsAt: undefined,
          status: 'active',
          paymentStatus: 'paid',
        };
      }),
    }));
    pushToast(
      isFreeTrial
        ? 'Updated account to 1-Week Free Trial'
        : `Activated ${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan — services active`,
      'success'
    );
  };

  const activatePaidPlan = (
    shopId: string,
    plan: Exclude<PlanId, 'free_trial'>,
    paymentId?: string
  ) => {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) =>
        s.id === shopId
          ? {
              ...s,
              plan,
              monthlyFee: PLAN_FEES[plan],
              expiryDate: offsetISODate(30),
              trialEndsAt: undefined,
              status: 'active',
              paymentStatus: 'paid',
              ...(paymentId
                ? {
                    lastPaymentId: paymentId,
                    lastPaymentAt: new Date().toISOString(),
                  }
                : {}),
            }
          : s
      ),
    }));
    pushToast(
      paymentId
        ? `${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan activated! Payment ID: ${paymentId}`
        : `${plan.charAt(0).toUpperCase() + plan.slice(1)} Plan activated! All Royal BizEdge services are now live.`,
      'success'
    );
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
        return {
          ...s,
          expiryDate: `${y}-${m}-${d}`,
          trialEndsAt:
            s.plan === 'free_trial'
              ? new Date(baseDate.getTime() + 24 * 60 * 60 * 1000 - 1000).toISOString()
              : undefined,
          status: 'active' as ShopStatus,
        };
      }),
    }));
    pushToast(`Extended subscription validity by ${extraDays} days`, 'success');
  };

  const expireShopTrialNow = (shopId: string) => {
    setState((prev) => ({
      ...prev,
      shops: prev.shops.map((s) =>
        s.id === shopId && s.plan === 'free_trial'
          ? {
              ...s,
              expiryDate: offsetISODate(-1),
              trialEndsAt: new Date(Date.now() - 60_000).toISOString(),
            }
          : s
      ),
    }));
    pushToast('1-Week Free Trial marked expired — client service automatically paused', 'warning');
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
    updates: Partial<
      Pick<Shop, 'name' | 'category' | 'gstin' | 'address' | 'phone' | 'logoDataUrl' | 'invoiceFooter'>
    >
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
    const discountAmount = Math.max(0, Math.round((input.discountAmount || 0) * 100) / 100);
    const shippingCharges = Math.max(0, Math.round((input.shippingCharges || 0) * 100) / 100);
    const grandTotal = Math.max(
      0,
      Math.round((subtotal - discountAmount + taxTotal + shippingCharges) * 100) / 100
    );
    const totalCost =
      Math.round(billItems.reduce((s, it) => s + it.purchasePrice * it.quantity, 0) * 100) / 100;
    const netProfit = Math.round((subtotal - discountAmount - totalCost) * 100) / 100;

    const shopInvoiceCount = state.invoices.filter((inv) => inv.shopId === input.shopId).length;
    const seq = 1001 + shopInvoiceCount;
    const today = todayISODate();
    const invoiceNumber = `RBE-${today.slice(0, 4)}-${seq}`;

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber,
      shopId: input.shopId,
      createdAt: new Date().toISOString(),
      date: today,
      customerName: input.customerName.trim() || 'Walk-in Customer',
      customerPhone: input.customerPhone.trim(),
      customerEmail: (input.customerEmail || '').trim() || undefined,
      customerGstin: (input.customerGstin || '').trim().toUpperCase() || undefined,
      customerAddress: (input.customerAddress || '').trim() || undefined,
      placeOfSupply: (input.placeOfSupply || '').trim() || undefined,
      poNumber: (input.poNumber || '').trim() || undefined,
      dueDate: (input.dueDate || '').trim() || undefined,
      paymentTerms: (input.paymentTerms || '').trim() || undefined,
      discountAmount: discountAmount > 0 ? discountAmount : undefined,
      shippingCharges: shippingCharges > 0 ? shippingCharges : undefined,
      invoiceNotes: (input.invoiceNotes || '').trim() || undefined,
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
  ): { ok: boolean; staff?: StaffMember; error?: string } => {
    const cleanLogin = memberInput.loginId.trim().toLowerCase();
    if (state.staff.some((st) => st.loginId.toLowerCase() === cleanLogin)) {
      return { ok: false, error: 'This Staff Login ID is already in use. Choose a unique ID.' };
    }

    const newStaff: StaffMember = {
      ...memberInput,
      loginId: cleanLogin,
      id: `staff-${Date.now()}`,
      joinedDate: todayISODate(),
      status: 'active',
    };
    setState((prev) => ({ ...prev, staff: [newStaff, ...prev.staff] }));
    pushToast(`Added staff member ${newStaff.name}`, 'success');
    return { ok: true, staff: newStaff };
  };

  const updateStaffMember = (staffId: string, updates: Partial<StaffMember>) => {
    const today = todayISODate();
    const nowMs = Date.now();
    const shiftRuleChanged =
      updates.shiftCheckIn !== undefined ||
      updates.shiftCheckOut !== undefined ||
      updates.lateGraceMinutes !== undefined ||
      updates.latePenaltyAmount !== undefined ||
      updates.overtimeRatePerHour !== undefined;

    setState((prev) => {
      const nextStaff = prev.staff.map((st) => (st.id === staffId ? { ...st, ...updates } : st));
      const updatedMember = nextStaff.find((st) => st.id === staffId);
      const nextAttendance =
        shiftRuleChanged && updatedMember
          ? prev.attendance.map((rec) => {
              if (rec.staffId !== staffId || rec.date !== today) return rec;
              const lateMinutes = calcLateMinutes(
                rec.checkIn,
                updatedMember.shiftCheckIn || '09:30',
                Math.max(0, Number(updatedMember.lateGraceMinutes) || 0)
              );
              const latePenalty =
                lateMinutes > 0 ? Math.max(0, Number(updatedMember.latePenaltyAmount) || 0) : 0;
              const overtimeHours = rec.checkOut
                ? calcOvertimeHours(rec.checkOut, updatedMember.shiftCheckOut || '18:30')
                : rec.overtimeHours;
              const overtimePay = rec.checkOut
                ? Math.round(overtimeHours * Math.max(0, Number(updatedMember.overtimeRatePerHour) || 0))
                : rec.overtimePay;
              return { ...rec, lateMinutes, latePenalty, overtimeHours, overtimePay, updatedAtMs: nowMs };
            })
          : prev.attendance;

      return {
        ...prev,
        staff: nextStaff,
        attendance: nextAttendance,
        session:
          prev.session && prev.session.role === 'staff' && prev.session.userId === staffId && updates.name
            ? { ...prev.session, name: updates.name }
            : prev.session,
      };
    });
    pushToast('Staff details updated', 'success');
  };

  const deleteStaffMember = (staffId: string) => {
    setState((prev) => ({
      ...prev,
      staff: prev.staff.filter((st) => st.id !== staffId),
    }));
    pushToast('Staff member removed', 'info');
  };

  const staffCheckIn = (shopId: string, staffId: string, capture: AttendanceCapturePayload) => {
    const today = todayISODate();
    const nowTime = currentTimeHHMM();
    const nowMs = Date.now();

    const currentMember = state.staff.find((s) => s.id === staffId);
    const alreadyExists = state.attendance.some((a) => a.staffId === staffId && a.date === today);
    if (alreadyExists) {
      pushToast('You have already checked in for today.', 'info');
      return;
    }

    const previewLateMinutes = calcLateMinutes(
      nowTime,
      currentMember?.shiftCheckIn || '09:30',
      Math.max(0, Number(currentMember?.lateGraceMinutes) || 0)
    );
    const previewLatePenalty =
      previewLateMinutes > 0 ? Math.max(0, Number(currentMember?.latePenaltyAmount) || 0) : 0;

    setState((prev) => {
      const exists = prev.attendance.find(
        (a) => a.staffId === staffId && a.date === today
      );
      if (exists) {
        return prev;
      }
      const member = prev.staff.find((s) => s.id === staffId);
      const lateMinutes = calcLateMinutes(
        nowTime,
        member?.shiftCheckIn || '09:30',
        Math.max(0, Number(member?.lateGraceMinutes) || 0)
      );
      const latePenalty =
        lateMinutes > 0 ? Math.max(0, Number(member?.latePenaltyAmount) || 0) : 0;

      const newRec: AttendanceRecord = {
        id: `att-${staffId}-${today}`,
        shopId,
        staffId,
        date: today,
        checkIn: nowTime,
        checkInPhoto: capture.photoDataUrl,
        checkInLocation: capture.location,
        totalHours: 0,
        lateMinutes,
        latePenalty,
        overtimeHours: 0,
        overtimePay: 0,
        status: 'present',
        updatedAtMs: nowMs,
      };
      return { ...prev, attendance: [newRec, ...prev.attendance] };
    });

    if (previewLateMinutes > 0) {
      pushToast(
        `Checked in at ${nowTime} (${previewLateMinutes} min late · Penalty ₹${previewLatePenalty})`,
        'warning'
      );
    } else {
      pushToast(`Checked in on time at ${nowTime} with live photo & GPS`, 'success');
    }
  };

  const staffCheckOut = (shopId: string, staffId: string, capture: AttendanceCapturePayload) => {
    const today = todayISODate();
    const nowTime = currentTimeHHMM();
    const nowMs = Date.now();
    const currentMember = state.staff.find((s) => s.id === staffId);

    const previewOtHours = calcOvertimeHours(nowTime, currentMember?.shiftCheckOut || '18:30');
    const previewOtPay = Math.round(
      previewOtHours * Math.max(0, Number(currentMember?.overtimeRatePerHour) || 0)
    );

    setState((prev) => {
      const member = prev.staff.find((s) => s.id === staffId);
      const overtimeHours = calcOvertimeHours(nowTime, member?.shiftCheckOut || '18:30');
      const overtimePay = Math.round(
        overtimeHours * Math.max(0, Number(member?.overtimeRatePerHour) || 0)
      );
      const todayMatchIdx = prev.attendance.findIndex(
        (a) => a.staffId === staffId && a.date === today
      );
      const fallbackOpenIdx =
        todayMatchIdx >= 0
          ? todayMatchIdx
          : prev.attendance.findIndex((a) => a.staffId === staffId && a.checkIn && !a.checkOut);

      if (fallbackOpenIdx < 0) {
        const lateMinutes = calcLateMinutes(
          nowTime,
          member?.shiftCheckIn || '09:30',
          Math.max(0, Number(member?.lateGraceMinutes) || 0)
        );
        const latePenalty =
          lateMinutes > 0 ? Math.max(0, Number(member?.latePenaltyAmount) || 0) : 0;
        // Safety fallback: never silently ignore a check-out click
        const fallbackRec: AttendanceRecord = {
          id: `att-${staffId}-${today}`,
          shopId,
          staffId,
          date: today,
          checkIn: nowTime,
          checkOut: nowTime,
          checkOutPhoto: capture.photoDataUrl,
          checkOutLocation: capture.location,
          totalHours: 0.1,
          lateMinutes,
          latePenalty,
          overtimeHours,
          overtimePay,
          status: 'half_day',
          updatedAtMs: nowMs,
        };
        return { ...prev, attendance: [fallbackRec, ...prev.attendance] };
      }

      return {
        ...prev,
        attendance: prev.attendance.map((a, idx) => {
          if (idx !== fallbackOpenIdx) return a;
          const computedHours = Math.max(0.1, calcHoursBetween(a.checkIn, nowTime));
          return {
            ...a,
            checkOut: nowTime,
            checkOutPhoto: capture.photoDataUrl,
            checkOutLocation: capture.location,
            totalHours: computedHours,
            overtimeHours,
            overtimePay,
            status: computedHours < 4 ? 'half_day' : 'present',
            updatedAtMs: nowMs,
          };
        }),
      };
    });

    if (previewOtHours > 0) {
      pushToast(
        `Checked out at ${nowTime} (+${previewOtHours}h overtime · +₹${previewOtPay})`,
        'success'
      );
    } else {
      pushToast(`Checked out at ${nowTime} with live photo & GPS`, 'success');
    }
  };

  const generateSalarySlip = (input: {
    shopId: string;
    staffId: string;
    monthLabel: string;
    monthKey: string;
    workingDays: number;
    daysWorked: number;
    lateDays: number;
    latePenaltyTotal: number;
    overtimeHoursTotal: number;
    overtimePayTotal: number;
    deductions: number;
    bonus: number;
  }): SalarySlip => {
    const member = state.staff.find((s) => s.id === input.staffId);
    const basicSalary = member ? member.monthlySalary : 0;
    const proRata =
      input.workingDays > 0 ? Math.round((basicSalary / input.workingDays) * input.daysWorked) : basicSalary;
    const netPayable = Math.max(
      0,
      proRata + input.overtimePayTotal + input.bonus - input.latePenaltyTotal - input.deductions
    );

    const newSlip: SalarySlip = {
      id: `slip-${input.staffId}-${input.monthKey}-${Date.now()}`,
      shopId: input.shopId,
      staffId: input.staffId,
      monthLabel: input.monthLabel,
      monthKey: input.monthKey,
      basicSalary,
      workingDays: input.workingDays,
      daysWorked: input.daysWorked,
      lateDays: input.lateDays,
      latePenaltyTotal: input.latePenaltyTotal,
      overtimeHoursTotal: input.overtimeHoursTotal,
      overtimePayTotal: input.overtimePayTotal,
      deductions: input.deductions,
      bonus: input.bonus,
      netPayable,
      status: 'approved',
      generatedAt: todayISODate(),
      updatedAtMs: Date.now(),
    };

    setState((prev) => ({
      ...prev,
      salarySlips: [newSlip, ...prev.salarySlips],
    }));
    pushToast(`Salary slip generated for ${member?.name || 'staff'} (${input.monthLabel})`, 'success');
    return newSlip;
  };

  const updateSalarySlipStatus = (slipId: string, status: SalarySlip['status']) => {
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      salarySlips: prev.salarySlips.map((sl) =>
        sl.id === slipId ? { ...sl, status, updatedAtMs: nowMs } : sl
      ),
    }));
    pushToast(`Salary slip marked as ${status}`, 'success');
  };

  // --- Enterprise CRM Actions (localStorage-first, auto-adds Won leads to Customers) ---
  const upsertCustomerFromWonLead = (
    existingCustomers: CrmCustomer[],
    lead: CrmLead
  ): CrmCustomer[] => {
    const cleanPhone = (lead.phone || '').replace(/\D/g, '').slice(-10);
    const matchIdx = existingCustomers.findIndex(
      (c) =>
        c.shopId === lead.shopId &&
        ((c.leadId && c.leadId === lead.id) ||
          (cleanPhone && (c.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone))
    );
    if (matchIdx >= 0) {
      const updated = [...existingCustomers];
      const existing = updated[matchIdx];
      updated[matchIdx] = {
        ...existing,
        leadId: existing.leadId || lead.id,
        companyName: existing.companyName || lead.companyName,
        name: existing.name || lead.contactName || lead.companyName,
        email: existing.email || lead.email,
        city: existing.city || lead.city,
        gstin: existing.gstin || lead.gstin,
        totalBusinessValue: Math.max(existing.totalBusinessValue || 0, lead.dealValue || 0),
      };
      return updated;
    }
    const newCustomer: CrmCustomer = {
      id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      shopId: lead.shopId,
      name: lead.contactName || lead.companyName,
      companyName: lead.companyName || lead.contactName,
      phone: lead.phone,
      email: lead.email || undefined,
      city: lead.city || undefined,
      gstin: lead.gstin || undefined,
      source: lead.source || 'Manual',
      leadId: lead.id,
      totalBusinessValue: Number(lead.dealValue) || 0,
      notes: lead.notes || undefined,
      createdAt: todayISODate(),
    };
    return [newCustomer, ...existingCustomers];
  };

  const addCrmLead = (leadInput: Omit<CrmLead, 'id' | 'activities' | 'createdAt'>): CrmLead => {
    const newLead: CrmLead = {
      ...leadInput,
      id: `crm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: todayISODate(),
      activities: [
        {
          id: `act-${Date.now()}`,
          date: todayISODate(),
          text: `Lead created at stage "${leadInput.stage.toUpperCase()}"`,
          author: state.session?.name || 'Admin',
        },
      ],
    };
    setState((prev) => ({
      ...prev,
      crmLeads: [newLead, ...prev.crmLeads],
      crmCustomers:
        newLead.stage === 'won'
          ? upsertCustomerFromWonLead(prev.crmCustomers, newLead)
          : prev.crmCustomers,
    }));
    pushToast(`Added CRM lead "${newLead.companyName || newLead.contactName}"`, 'success');
    return newLead;
  };

  const addCrmLeadsBulk = (
    leadsInput: Array<Omit<CrmLead, 'id' | 'activities' | 'createdAt'>>
  ): number => {
    if (!leadsInput.length) return 0;
    const today = todayISODate();
    const author = state.session?.name || 'Admin';
    const stamp = Date.now();
    const created: CrmLead[] = leadsInput.map((leadInput, idx) => ({
      ...leadInput,
      id: `crm-${stamp}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: today,
      activities: [
        {
          id: `act-${stamp}-${idx}`,
          date: today,
          text: `Imported from ${leadInput.source || 'CSV'}${leadInput.campaignName ? ` (${leadInput.campaignName})` : ''}`,
          author,
        },
      ],
    }));
    setState((prev) => {
      let nextCustomers = prev.crmCustomers;
      for (const l of created) {
        if (l.stage === 'won') {
          nextCustomers = upsertCustomerFromWonLead(nextCustomers, l);
        }
      }
      return {
        ...prev,
        crmLeads: [...created, ...prev.crmLeads],
        crmCustomers: nextCustomers,
      };
    });
    pushToast(`Imported ${created.length} lead${created.length === 1 ? '' : 's'} safely`, 'success');
    return created.length;
  };

  const updateCrmLead = (leadId: string, updates: Partial<Omit<CrmLead, 'id' | 'shopId'>>) => {
    let movedToWon = false;
    setState((prev) => {
      const nextLeads = prev.crmLeads.map((l) => {
        if (l.id !== leadId) return l;
        const merged: CrmLead = { ...l, ...updates };
        if (l.stage !== 'won' && merged.stage === 'won') {
          movedToWon = true;
        }
        return merged;
      });
      const updatedLead = nextLeads.find((l) => l.id === leadId);
      const nextCustomers =
        updatedLead && updatedLead.stage === 'won'
          ? upsertCustomerFromWonLead(prev.crmCustomers, updatedLead)
          : prev.crmCustomers;
      return { ...prev, crmLeads: nextLeads, crmCustomers: nextCustomers };
    });
    pushToast(
      movedToWon
        ? 'Deal marked Won & added to Customers Directory'
        : 'CRM record updated',
      'success'
    );
  };

  const addCrmActivity = (leadId: string, text: string, author: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      crmLeads: prev.crmLeads.map((l) =>
        l.id === leadId
          ? {
              ...l,
              activities: [
                {
                  id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 4)}`,
                  date: todayISODate(),
                  text: trimmed,
                  author,
                },
                ...l.activities,
              ],
            }
          : l
      ),
    }));
    pushToast('Follow-up note logged', 'success');
  };

  const deleteCrmLead = (leadId: string) => {
    setState((prev) => ({
      ...prev,
      crmLeads: prev.crmLeads.filter((l) => l.id !== leadId),
    }));
    pushToast('CRM lead removed', 'info');
  };

  // --- Quotations & Proforma Invoices ---
  const addCrmQuotation = (
    input: Omit<CrmQuotation, 'id' | 'quoteNumber' | 'createdAt'>
  ): CrmQuotation => {
    const prefix = input.kind === 'proforma' ? 'PI' : 'QT';
    const existingCount = state.crmQuotations.filter(
      (q) => q.shopId === input.shopId && q.kind === input.kind
    ).length;
    const quoteNumber = `${prefix}-${1001 + existingCount}`;
    const newQuote: CrmQuotation = {
      ...input,
      id: `qt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      quoteNumber,
      createdAt: todayISODate(),
    };
    setState((prev) => ({
      ...prev,
      crmQuotations: [newQuote, ...prev.crmQuotations],
    }));
    pushToast(
      `${input.kind === 'proforma' ? 'Proforma Invoice' : 'Quotation'} ${quoteNumber} created`,
      'success'
    );
    return newQuote;
  };

  const updateCrmQuotation = (
    quotationId: string,
    updates: Partial<Omit<CrmQuotation, 'id' | 'shopId'>>
  ) => {
    setState((prev) => ({
      ...prev,
      crmQuotations: prev.crmQuotations.map((q) =>
        q.id === quotationId ? { ...q, ...updates } : q
      ),
    }));
    pushToast('Quotation updated', 'success');
  };

  const deleteCrmQuotation = (quotationId: string) => {
    setState((prev) => ({
      ...prev,
      crmQuotations: prev.crmQuotations.filter((q) => q.id !== quotationId),
    }));
    pushToast('Quotation removed', 'info');
  };

  const convertQuotationToProforma = (quotationId: string): CrmQuotation | null => {
    const source = state.crmQuotations.find((q) => q.id === quotationId);
    if (!source) return null;
    const existingPiCount = state.crmQuotations.filter(
      (q) => q.shopId === source.shopId && q.kind === 'proforma'
    ).length;
    const piNumber = `PI-${1001 + existingPiCount}`;
    const newPi: CrmQuotation = {
      ...source,
      id: `qt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      quoteNumber: piNumber,
      kind: 'proforma',
      status: 'sent',
      issueDate: todayISODate(),
      convertedFromId: source.id,
      createdAt: todayISODate(),
    };
    setState((prev) => ({
      ...prev,
      crmQuotations: [
        newPi,
        ...prev.crmQuotations.map((q) =>
          q.id === quotationId ? { ...q, status: 'converted' as const } : q
        ),
      ],
    }));
    pushToast(`Converted ${source.quoteNumber} → Proforma Invoice ${piNumber}`, 'success');
    return newPi;
  };

  // --- Orders & Delivery Tracker ---
  const addCrmOrder = (
    input: Omit<CrmOrder, 'id' | 'orderNumber' | 'createdAt'>
  ): CrmOrder => {
    const existingCount = state.crmOrders.filter((o) => o.shopId === input.shopId).length;
    const orderNumber = `ORD-${1001 + existingCount}`;
    const newOrder: CrmOrder = {
      ...input,
      id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      orderNumber,
      createdAt: todayISODate(),
    };
    setState((prev) => ({ ...prev, crmOrders: [newOrder, ...prev.crmOrders] }));
    pushToast(`Order ${orderNumber} created`, 'success');
    return newOrder;
  };

  const updateCrmOrder = (
    orderId: string,
    updates: Partial<Omit<CrmOrder, 'id' | 'shopId'>>
  ) => {
    setState((prev) => ({
      ...prev,
      crmOrders: prev.crmOrders.map((o) => (o.id === orderId ? { ...o, ...updates } : o)),
    }));
    pushToast('Order updated', 'success');
  };

  const deleteCrmOrder = (orderId: string) => {
    setState((prev) => ({
      ...prev,
      crmOrders: prev.crmOrders.filter((o) => o.id !== orderId),
    }));
    pushToast('Order deleted', 'info');
  };

  // --- Customers Directory ---
  const addCrmCustomer = (input: Omit<CrmCustomer, 'id' | 'createdAt'>): CrmCustomer => {
    const newCustomer: CrmCustomer = {
      ...input,
      id: `cust-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: todayISODate(),
    };
    setState((prev) => ({
      ...prev,
      crmCustomers: [newCustomer, ...prev.crmCustomers],
    }));
    pushToast(`Added customer "${newCustomer.companyName || newCustomer.name}"`, 'success');
    return newCustomer;
  };

  const updateCrmCustomer = (
    customerId: string,
    updates: Partial<Omit<CrmCustomer, 'id' | 'shopId'>>
  ) => {
    setState((prev) => ({
      ...prev,
      crmCustomers: prev.crmCustomers.map((c) =>
        c.id === customerId ? { ...c, ...updates } : c
      ),
    }));
    pushToast('Customer updated', 'success');
  };

  const deleteCrmCustomer = (customerId: string) => {
    setState((prev) => ({
      ...prev,
      crmCustomers: prev.crmCustomers.filter((c) => c.id !== customerId),
    }));
    pushToast('Customer removed', 'info');
  };

  // --- Customer Support Tickets ---
  const addCrmTicket = (
    input: Omit<CrmSupportTicket, 'id' | 'ticketNumber' | 'createdAt' | 'updatedAt'>
  ): CrmSupportTicket => {
    const existingCount = state.crmTickets.filter((t) => t.shopId === input.shopId).length;
    const ticketNumber = `TKT-${1001 + existingCount}`;
    const today = todayISODate();
    const newTicket: CrmSupportTicket = {
      ...input,
      id: `tkt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      ticketNumber,
      createdAt: today,
      updatedAt: today,
    };
    setState((prev) => ({ ...prev, crmTickets: [newTicket, ...prev.crmTickets] }));
    pushToast(`Support ticket ${ticketNumber} created`, 'success');
    return newTicket;
  };

  const updateCrmTicket = (
    ticketId: string,
    updates: Partial<Omit<CrmSupportTicket, 'id' | 'shopId'>>
  ) => {
    setState((prev) => ({
      ...prev,
      crmTickets: prev.crmTickets.map((t) =>
        t.id === ticketId ? { ...t, ...updates, updatedAt: todayISODate() } : t
      ),
    }));
    pushToast('Ticket updated', 'success');
  };

  const deleteCrmTicket = (ticketId: string) => {
    setState((prev) => ({
      ...prev,
      crmTickets: prev.crmTickets.filter((t) => t.id !== ticketId),
    }));
    pushToast('Ticket removed', 'info');
  };

  // --- Enterprise Vendors, Purchase Orders & Factory Work Orders ---
  const addVendor = (vendorInput: Omit<Vendor, 'id' | 'createdAt'>): Vendor => {
    const newVendor: Vendor = {
      ...vendorInput,
      id: `ven-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: todayISODate(),
    };
    setState((prev) => ({ ...prev, vendors: [newVendor, ...prev.vendors] }));
    pushToast(`Added vendor "${newVendor.name}"`, 'success');
    return newVendor;
  };

  const updateVendor = (vendorId: string, updates: Partial<Omit<Vendor, 'id' | 'shopId'>>) => {
    setState((prev) => ({
      ...prev,
      vendors: prev.vendors.map((v) => (v.id === vendorId ? { ...v, ...updates } : v)),
    }));
    pushToast('Vendor details updated', 'success');
  };

  const deleteVendor = (vendorId: string) => {
    setState((prev) => ({
      ...prev,
      vendors: prev.vendors.filter((v) => v.id !== vendorId),
    }));
    pushToast('Vendor removed', 'info');
  };

  const addPurchaseOrder = (
    poInput: Omit<PurchaseOrder, 'id' | 'poNumber' | 'totalAmount' | 'createdAt'>
  ): PurchaseOrder => {
    const count = state.purchaseOrders.filter((p) => p.shopId === poInput.shopId).length;
    const today = todayISODate();
    const newPO: PurchaseOrder = {
      ...poInput,
      id: `po-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      poNumber: `PO-${today.slice(0, 4)}-${101 + count}`,
      totalAmount: Math.round(poInput.quantity * poInput.unitCost * 100) / 100,
      createdAt: today,
    };
    setState((prev) => ({ ...prev, purchaseOrders: [newPO, ...prev.purchaseOrders] }));
    pushToast(`Purchase Order ${newPO.poNumber} created`, 'success');
    return newPO;
  };

  const updatePurchaseOrderStatus = (poId: string, status: PurchaseOrderStatus) => {
    const existing = state.purchaseOrders.find((p) => p.id === poId);
    if (!existing) return;
    const shouldRestock = status === 'received' && existing.status !== 'received' && Boolean(existing.productId);

    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.id === poId
          ? {
              ...p,
              status,
              receivedAt: status === 'received' ? todayISODate() : p.receivedAt,
            }
          : p
      ),
      products: shouldRestock
        ? prev.products.map((prod) =>
            prod.id === existing.productId
              ? { ...prod, stock: Math.round((prod.stock + existing.quantity) * 100) / 100 }
              : prod
          )
        : prev.products,
    }));

    if (shouldRestock) {
      pushToast(
        `${existing.poNumber} received — +${existing.quantity} ${existing.unit} auto-added to stock`,
        'success'
      );
    } else {
      pushToast(`${existing.poNumber} marked as ${status}`, 'info');
    }
  };

  const deletePurchaseOrder = (poId: string) => {
    setState((prev) => ({
      ...prev,
      purchaseOrders: prev.purchaseOrders.filter((p) => p.id !== poId),
    }));
    pushToast('Purchase Order deleted', 'info');
  };

  const addWorkOrder = (
    woInput: Omit<WorkOrder, 'id' | 'orderNumber' | 'createdAt' | 'stockedIn'>
  ): WorkOrder => {
    const count = state.workOrders.filter((w) => w.shopId === woInput.shopId).length;
    const today = todayISODate();
    const newWO: WorkOrder = {
      ...woInput,
      id: `wo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      orderNumber: `WO-${today.slice(0, 4)}-${201 + count}`,
      createdAt: today,
      stockedIn: false,
    };
    setState((prev) => ({ ...prev, workOrders: [newWO, ...prev.workOrders] }));
    pushToast(`Production Work Order ${newWO.orderNumber} scheduled`, 'success');
    return newWO;
  };

  const updateWorkOrder = (woId: string, updates: Partial<Omit<WorkOrder, 'id' | 'shopId'>>) => {
    setState((prev) => ({
      ...prev,
      workOrders: prev.workOrders.map((w) => (w.id === woId ? { ...w, ...updates } : w)),
    }));
    pushToast('Work Order updated', 'success');
  };

  const completeWorkOrderAndStockIn = (woId: string) => {
    const existing = state.workOrders.find((w) => w.id === woId);
    if (!existing) return;
    const qtyToAdd = existing.completedQty > 0 ? existing.completedQty : existing.targetQty;
    const shouldAddStock = Boolean(existing.productId) && !existing.stockedIn;

    setState((prev) => ({
      ...prev,
      workOrders: prev.workOrders.map((w) =>
        w.id === woId
          ? {
              ...w,
              status: 'completed',
              completedQty: qtyToAdd,
              stockedIn: shouldAddStock ? true : w.stockedIn,
            }
          : w
      ),
      products: shouldAddStock
        ? prev.products.map((prod) =>
            prod.id === existing.productId
              ? { ...prod, stock: Math.round((prod.stock + qtyToAdd) * 100) / 100 }
              : prod
          )
        : prev.products,
    }));

    if (shouldAddStock) {
      pushToast(
        `${existing.orderNumber} completed — +${qtyToAdd} ${existing.unit} added to finished stock`,
        'success'
      );
    } else {
      pushToast(`${existing.orderNumber} marked completed`, 'success');
    }
  };

  const deleteWorkOrder = (woId: string) => {
    setState((prev) => ({
      ...prev,
      workOrders: prev.workOrders.filter((w) => w.id !== woId),
    }));
    pushToast('Work Order deleted', 'info');
  };

  // --- Workforce & Staff Self-Service Actions ---
  const submitLeaveRequest = (
    reqInput: Omit<StaffLeaveRequest, 'id' | 'status' | 'createdAt'>
  ): StaffLeaveRequest => {
    const req: StaffLeaveRequest = {
      ...reqInput,
      id: `lvr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      status: 'pending',
      createdAt: todayISODate(),
      updatedAtMs: Date.now(),
    };
    setState((prev) => ({ ...prev, leaveRequests: [req, ...prev.leaveRequests] }));
    pushToast(`${req.leaveType} leave request sent to Admin for approval`, 'success');
    return req;
  };

  const updateLeaveRequestStatus = (id: string, status: RequestStatus, adminNote?: string) => {
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      leaveRequests: prev.leaveRequests.map((r) =>
        r.id === id
          ? { ...r, status, adminNote: adminNote ?? r.adminNote, updatedAtMs: nowMs }
          : r
      ),
    }));
    pushToast(
      `Leave request ${status === 'approved' ? 'Accepted' : status === 'rejected' ? 'Declined' : 'updated'}`,
      status === 'approved' ? 'success' : 'info'
    );
  };

  const deleteLeaveRequest = (id: string) => {
    setState((prev) => ({
      ...prev,
      leaveRequests: prev.leaveRequests.filter((r) => r.id !== id),
    }));
    pushToast('Leave request removed', 'info');
  };

  const submitRegularizationRequest = (
    reqInput: Omit<AttendanceRegularization, 'id' | 'status' | 'createdAt'>
  ): AttendanceRegularization => {
    const req: AttendanceRegularization = {
      ...reqInput,
      id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      status: 'pending',
      createdAt: todayISODate(),
      updatedAtMs: Date.now(),
    };
    setState((prev) => ({
      ...prev,
      regularizationRequests: [req, ...prev.regularizationRequests],
    }));
    pushToast('Attendance correction request submitted to Admin', 'success');
    return req;
  };

  const updateRegularizationStatus = (id: string, status: RequestStatus, adminNote?: string) => {
    const nowMs = Date.now();
    setState((prev) => {
      const target = prev.regularizationRequests.find((r) => r.id === id);
      let nextAttendance = prev.attendance;

      if (target && status === 'approved') {
        const hours = Math.max(0.5, calcHoursBetween(target.requestedCheckIn, target.requestedCheckOut));
        const existingIdx = prev.attendance.findIndex(
          (a) => a.staffId === target.staffId && a.date === target.date
        );
        const member = prev.staff.find((s) => s.id === target.staffId);
        const otHours = calcOvertimeHours(target.requestedCheckOut, member?.shiftCheckOut || '18:30');
        const otPay = Math.round(otHours * Math.max(0, Number(member?.overtimeRatePerHour) || 0));
        const lateMinutes = calcLateMinutes(
          target.requestedCheckIn,
          member?.shiftCheckIn || '09:30',
          Math.max(0, Number(member?.lateGraceMinutes) || 0)
        );
        const latePenalty =
          lateMinutes > 0 ? Math.max(0, Number(member?.latePenaltyAmount) || 0) : 0;

        if (existingIdx >= 0) {
          nextAttendance = prev.attendance.map((a, idx) =>
            idx === existingIdx
              ? {
                  ...a,
                  checkIn: target.requestedCheckIn,
                  checkOut: target.requestedCheckOut,
                  totalHours: hours,
                  lateMinutes,
                  latePenalty,
                  overtimeHours: otHours,
                  overtimePay: otPay,
                  status: hours < 4 ? 'half_day' : 'present',
                  updatedAtMs: nowMs,
                }
              : a
          );
        } else {
          const newRec: AttendanceRecord = {
            id: `att-${target.staffId}-${target.date}`,
            shopId: target.shopId,
            staffId: target.staffId,
            date: target.date,
            checkIn: target.requestedCheckIn,
            checkOut: target.requestedCheckOut,
            totalHours: hours,
            lateMinutes,
            latePenalty,
            overtimeHours: otHours,
            overtimePay: otPay,
            status: hours < 4 ? 'half_day' : 'present',
            updatedAtMs: nowMs,
          };
          nextAttendance = [newRec, ...prev.attendance];
        }
      }

      return {
        ...prev,
        attendance: nextAttendance,
        regularizationRequests: prev.regularizationRequests.map((r) =>
          r.id === id
            ? { ...r, status, adminNote: adminNote ?? r.adminNote, updatedAtMs: nowMs }
            : r
        ),
      };
    });
    pushToast(
      status === 'approved'
        ? 'Regularization approved & attendance log updated'
        : `Regularization request marked ${status}`,
      status === 'approved' ? 'success' : 'info'
    );
  };

  const submitStaffClaim = (
    claimInput: Omit<StaffClaimRequest, 'id' | 'status' | 'createdAt'>
  ): StaffClaimRequest => {
    const claim: StaffClaimRequest = {
      ...claimInput,
      id: `clm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      status: 'pending',
      createdAt: todayISODate(),
      updatedAtMs: Date.now(),
    };
    setState((prev) => ({ ...prev, staffClaims: [claim, ...prev.staffClaims] }));
    pushToast(
      claim.kind === 'advance'
        ? 'Salary advance request sent to Admin'
        : 'Expense reimbursement claim submitted',
      'success'
    );
    return claim;
  };

  const updateStaffClaimStatus = (id: string, status: RequestStatus, adminNote?: string) => {
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      staffClaims: prev.staffClaims.map((c) =>
        c.id === id
          ? { ...c, status, adminNote: adminNote ?? c.adminNote, updatedAtMs: nowMs }
          : c
      ),
    }));
    pushToast(
      `Claim ${status === 'approved' ? 'Approved' : status === 'rejected' ? 'Rejected' : 'updated'}`,
      status === 'approved' ? 'success' : 'info'
    );
  };

  const deleteStaffClaim = (id: string) => {
    setState((prev) => ({
      ...prev,
      staffClaims: prev.staffClaims.filter((c) => c.id !== id),
    }));
    pushToast('Claim removed', 'info');
  };

  const addStaffTask = (taskInput: Omit<StaffTask, 'id' | 'createdAt'>): StaffTask => {
    const task: StaffTask = {
      ...taskInput,
      id: `tsk-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      createdAt: todayISODate(),
      updatedAtMs: Date.now(),
    };
    setState((prev) => ({ ...prev, staffTasks: [task, ...prev.staffTasks] }));
    pushToast(`Task "${task.title}" added`, 'success');
    return task;
  };

  const updateStaffTaskStatus = (id: string, status: StaffTaskStatus) => {
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      staffTasks: prev.staffTasks.map((t) =>
        t.id === id ? { ...t, status, updatedAtMs: nowMs } : t
      ),
    }));
    pushToast(
      status === 'done'
        ? 'Task marked as Done!'
        : status === 'in_progress'
          ? 'Task moved to In Progress'
          : 'Task moved to To Do',
      status === 'done' ? 'success' : 'info'
    );
  };

  const deleteStaffTask = (id: string) => {
    setState((prev) => ({
      ...prev,
      staffTasks: prev.staffTasks.filter((t) => t.id !== id),
    }));
    pushToast('Task removed', 'info');
  };

  const submitStaffEodReport = (
    reportInput: Omit<StaffEodReport, 'id' | 'submittedAt'>
  ): StaffEodReport => {
    const nowMs = Date.now();
    const report: StaffEodReport = {
      ...reportInput,
      id: `eod-${reportInput.staffId}-${reportInput.date}`,
      submittedAt: new Date(nowMs).toISOString(),
      updatedAtMs: nowMs,
    };
    setState((prev) => ({
      ...prev,
      staffEodReports: [
        report,
        ...prev.staffEodReports.filter((e) => e.id !== report.id),
      ],
    }));
    pushToast('Daily work report submitted', 'success');
    return report;
  };

  const addAnnouncement = (
    annInput: Omit<CompanyAnnouncement, 'id' | 'readByStaffIds' | 'createdAt'>
  ): CompanyAnnouncement => {
    const ann: CompanyAnnouncement = {
      ...annInput,
      id: `ann-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      readByStaffIds: [],
      createdAt: todayISODate(),
      updatedAtMs: Date.now(),
    };
    setState((prev) => ({ ...prev, announcements: [ann, ...prev.announcements] }));
    pushToast('Notice published to all staff', 'success');
    return ann;
  };

  const markAnnouncementRead = (announcementId: string, staffId: string) => {
    const nowMs = Date.now();
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.map((a) =>
        a.id === announcementId && !a.readByStaffIds.includes(staffId)
          ? { ...a, readByStaffIds: [...a.readByStaffIds, staffId], updatedAtMs: nowMs }
          : a
      ),
    }));
  };

  const deleteAnnouncement = (announcementId: string) => {
    setState((prev) => ({
      ...prev,
      announcements: prev.announcements.filter((a) => a.id !== announcementId),
    }));
    pushToast('Notice removed', 'info');
  };

  const triggerPrintInvoice = (invoice: Invoice, shop: Shop, format: 'a4' | 'thermal') => {
    setPrintJob({ type: 'invoice', invoice, shop, format });
  };

  const triggerPrintSalarySlip = (slip: SalarySlip, shop: Shop, staffMember: StaffMember) => {
    setPrintJob({ type: 'salary_slip', slip, shop, staff: staffMember });
  };

  const triggerPrintCaInvoice = (
    invoice: CaRetainerInvoice,
    firm: CaWorkspaceData['firmProfile']
  ) => {
    setPrintJob({ type: 'ca_invoice', invoice, firm });
  };

  const triggerPrintClinicRx = (
    prescription: ClinicPrescription,
    clinic: ClinicWorkspaceData['clinicProfile'],
    paperSize: 'a4' | 'a5' = 'a4'
  ) => {
    setPrintJob({ type: 'clinic_rx', prescription, clinic, paperSize });
  };

  const triggerPrintClinicReceipt = (
    receipt: ClinicReceipt,
    clinic: ClinicWorkspaceData['clinicProfile']
  ) => {
    setPrintJob({ type: 'clinic_receipt', receipt, clinic });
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
        crmLeads: state.crmLeads,
        crmQuotations: state.crmQuotations,
        crmOrders: state.crmOrders,
        crmCustomers: state.crmCustomers,
        crmTickets: state.crmTickets,
        vendors: state.vendors,
        purchaseOrders: state.purchaseOrders,
        workOrders: state.workOrders,
        leaveRequests: state.leaveRequests,
        regularizationRequests: state.regularizationRequests,
        staffClaims: state.staffClaims,
        staffTasks: state.staffTasks,
        staffEodReports: state.staffEodReports,
        announcements: state.announcements,
        activeStaffSync: state.activeStaffSync,
        session: state.session,
        activeShop,
        activeStaff,
        printJob,
        toasts,
        loginWithCredentials,
        registerShopAndLogin,
        hydrateCloudState,
        setActiveSession,
        setActiveStaffSync,
        loginStaffFromCloud,
        mergeWorkforceItems,
        recoverPassword,
        updateOwnerPassword,
        openShopAsOwner,
        logout,
        addShop,
        updateShopPlan,
        activatePaidPlan,
        extendShopExpiry,
        expireShopTrialNow,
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
        generateSalarySlip,
        updateSalarySlipStatus,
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
        updateCrmCustomer,
        deleteCrmCustomer,
        addCrmTicket,
        updateCrmTicket,
        deleteCrmTicket,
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
        submitLeaveRequest,
        updateLeaveRequestStatus,
        deleteLeaveRequest,
        submitRegularizationRequest,
        updateRegularizationStatus,
        submitStaffClaim,
        updateStaffClaimStatus,
        deleteStaffClaim,
        addStaffTask,
        updateStaffTaskStatus,
        deleteStaffTask,
        submitStaffEodReport,
        addAnnouncement,
        markAnnouncementRead,
        deleteAnnouncement,
        triggerPrintInvoice,
        triggerPrintSalarySlip,
        triggerPrintCaInvoice,
        triggerPrintClinicRx,
        triggerPrintClinicReceipt,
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
