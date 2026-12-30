import type {
  CaRetainerInvoice,
  CaWorkspaceData,
  ClinicPrescription,
  ClinicReceipt,
  ClinicWorkspaceData,
} from './modes';

export type UserRole = 'super_admin' | 'admin' | 'staff';

export type PlanId = 'free_trial' | 'basic' | 'growth' | 'pro';

export type BusinessCategory =
  | 'Kirana & General Store'
  | 'Clothing & Garments'
  | 'Stationery & Books'
  | 'Electronics & Hardware'
  | 'Company, SME & Factory'
  | 'CA & Tax Consultant'
  | 'Doctor & Clinic';

export type ShopStatus = 'active' | 'suspended';

export type ProductUnit =
  | 'pcs'
  | 'kg'
  | 'litre'
  | 'pack'
  | 'box'
  | 'metre'
  | 'ton'
  | 'set'
  | 'roll';

export type GstRate = 0 | 5 | 12 | 18 | 28;

export type TaxMode = 'cgst_sgst' | 'igst';

export type PaymentMethod = 'Cash' | 'UPI' | 'Card';

export interface SubscriptionPlan {
  id: PlanId;
  name: string;
  tagline: string;
  priceMonthly: number;
  maxStaff: number | 'Unlimited';
  maxProducts: number | 'Unlimited';
  features: string[];
  highlighted?: boolean;
}

export interface Shop {
  id: string;
  name: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
  phone: string;
  category: BusinessCategory;
  plan: PlanId;
  monthlyFee: number;
  status: ShopStatus;
  createdAt: string; // YYYY-MM-DD
  expiryDate: string; // YYYY-MM-DD
  trialEndsAt?: string; // ISO timestamp for exact 7-day free trial expiry
  gstin: string;
  address: string;
  logoDataUrl?: string;
  invoiceFooter: string;
  lastPaymentId?: string;
  lastPaymentAt?: string;
  paymentStatus?: 'trial' | 'pending' | 'paid';
}

export interface Product {
  id: string;
  shopId: string;
  name: string;
  category: string;
  sku: string;
  purchasePrice: number;
  sellingPrice: number;
  stock: number;
  unit: ProductUnit;
  lowStockThreshold: number;
  hsnCode: string;
  gstRate: GstRate;
}

export interface BillItem {
  productId: string;
  name: string;
  sku: string;
  hsnCode: string;
  unit: ProductUnit;
  quantity: number;
  sellingPrice: number;
  purchasePrice: number;
  gstRate: GstRate;
  subtotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  shopId: string;
  createdAt: string; // ISO string
  date: string; // YYYY-MM-DD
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
  items: BillItem[];
  subtotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  taxTotal: number;
  grandTotal: number;
  totalCost: number;
  netProfit: number;
  paymentMethod: PaymentMethod;
  createdByName: string;
  createdByRole: 'admin' | 'staff';
}

export interface StaffMember {
  id: string;
  shopId: string;
  name: string;
  phone: string;
  roleTitle: string;
  department?: string;
  monthlySalary: number;
  loginId: string;
  password: string;
  photoDataUrl?: string;
  joinedDate: string; // YYYY-MM-DD
  status: 'active' | 'inactive';
  // Shift timing, late penalty & hourly overtime settings
  shiftCheckIn: string; // HH:mm e.g. "09:30"
  shiftCheckOut: string; // HH:mm e.g. "18:30"
  lateGraceMinutes: number; // e.g. 10
  latePenaltyAmount: number; // ₹ deducted per late check-in
  overtimeRatePerHour: number; // ₹ paid per overtime hour
}

export interface GeoLocationStamp {
  lat: number;
  lng: number;
  accuracy?: number;
  address: string;
  capturedAt: string; // ISO timestamp
}

export interface AttendanceRecord {
  id: string;
  shopId: string;
  staffId: string;
  date: string; // YYYY-MM-DD
  checkIn?: string; // HH:mm
  checkOut?: string; // HH:mm
  checkInPhoto?: string; // Live camera JPEG dataUrl
  checkInLocation?: GeoLocationStamp;
  checkOutPhoto?: string; // Live camera JPEG dataUrl
  checkOutLocation?: GeoLocationStamp;
  totalHours: number;
  lateMinutes: number;
  latePenalty: number;
  overtimeHours: number;
  overtimePay: number;
  status: 'present' | 'half_day' | 'absent';
  updatedAtMs?: number;
}

export interface SalarySlip {
  id: string;
  shopId: string;
  staffId: string;
  monthLabel: string; // e.g., "December 2026"
  monthKey: string; // YYYY-MM
  basicSalary: number;
  workingDays: number;
  daysWorked: number;
  lateDays: number;
  latePenaltyTotal: number;
  overtimeHoursTotal: number;
  overtimePayTotal: number;
  deductions: number; // Other deductions / advance
  bonus: number;
  netPayable: number;
  status: 'draft' | 'approved' | 'paid';
  generatedAt: string; // YYYY-MM-DD
  updatedAtMs?: number;
}

// Enterprise CRM Types
export type CrmStage =
  | 'lead'
  | 'contacted'
  | 'followup_scheduled'
  | 'qualified'
  | 'proposal'
  | 'negotiation'
  | 'won'
  | 'lost';
export type CrmPriority = 'high' | 'medium' | 'low';

export interface CrmActivityNote {
  id: string;
  date: string;
  text: string;
  author: string;
}

export interface CrmLead {
  id: string;
  shopId: string;
  companyName: string;
  contactName: string;
  phone: string;
  email: string;
  gstin: string;
  city: string;
  source: string;
  campaignName?: string;
  dealValue: number;
  stage: CrmStage;
  priority: CrmPriority;
  assignedStaffId?: string;
  nextFollowUpDate: string; // YYYY-MM-DD
  nextFollowUpTime?: string; // HH:mm
  notes: string;
  activities: CrmActivityNote[];
  createdAt: string; // YYYY-MM-DD
}

export type CrmQuotationKind = 'quotation' | 'proforma';
export type CrmQuotationStatus = 'draft' | 'sent' | 'accepted' | 'converted' | 'rejected';

export interface CrmQuotationItem {
  id: string;
  name: string;
  hsnCode?: string;
  qty: number;
  unit?: string;
  rate: number;
  gstRate: number;
  amount: number;
}

export interface CrmQuotation {
  id: string;
  shopId: string;
  quoteNumber: string;
  kind: CrmQuotationKind;
  status: CrmQuotationStatus;
  leadId?: string;
  customerId?: string;
  clientName: string;
  companyName: string;
  clientPhone: string;
  clientEmail?: string;
  clientGstin?: string;
  clientAddress?: string;
  issueDate: string; // YYYY-MM-DD
  validUntil: string; // YYYY-MM-DD
  items: CrmQuotationItem[];
  applyGst: boolean;
  taxMode: TaxMode;
  subtotal: number;
  cgstTotal: number;
  sgstTotal: number;
  igstTotal: number;
  grandTotal: number;
  terms: string;
  notes?: string;
  convertedFromId?: string;
  createdAt: string;
}

export type CrmOrderStatus = 'pending' | 'in_progress' | 'delivered';

export interface CrmOrderItem {
  id: string;
  name: string;
  qty: number;
  unit?: string;
  rate: number;
  amount: number;
}

export interface CrmOrder {
  id: string;
  shopId: string;
  orderNumber: string;
  customerId?: string;
  quotationId?: string;
  leadId?: string;
  customerName: string;
  companyName?: string;
  customerPhone: string;
  items: CrmOrderItem[];
  orderDate: string; // YYYY-MM-DD
  expectedDeliveryDate: string; // YYYY-MM-DD
  totalAmount: number;
  advancePaid: number;
  status: CrmOrderStatus;
  notes?: string;
  createdAt: string;
}

export interface CrmCustomer {
  id: string;
  shopId: string;
  name: string;
  companyName: string;
  phone: string;
  email?: string;
  city?: string;
  address?: string;
  gstin?: string;
  source: string;
  leadId?: string;
  totalBusinessValue: number;
  notes?: string;
  createdAt: string;
}

export type CrmTicketStatus = 'open' | 'in_progress' | 'resolved';

export interface CrmSupportTicket {
  id: string;
  shopId: string;
  ticketNumber: string;
  customerId?: string;
  customerName: string;
  customerPhone?: string;
  issueDescription: string;
  priority: CrmPriority;
  status: CrmTicketStatus;
  assignedStaffId?: string;
  resolutionNote?: string;
  createdAt: string;
  updatedAt: string;
}

// Enterprise Vendor, Purchase Order & Factory Work Order Types
export interface Vendor {
  id: string;
  shopId: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  gstin: string;
  category: string;
  paymentTerms: string;
  address: string;
  createdAt: string;
}

export type PurchaseOrderStatus = 'draft' | 'ordered' | 'received' | 'cancelled';

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  shopId: string;
  vendorId: string;
  vendorName: string;
  productId?: string;
  itemName: string;
  quantity: number;
  unit: ProductUnit;
  unitCost: number;
  totalAmount: number;
  expectedDate: string;
  status: PurchaseOrderStatus;
  notes: string;
  createdAt: string;
  receivedAt?: string;
}

export type WorkOrderStatus = 'planned' | 'in_progress' | 'qc' | 'completed';

export interface WorkOrder {
  id: string;
  orderNumber: string;
  shopId: string;
  title: string;
  productId?: string;
  productName: string;
  targetQty: number;
  completedQty: number;
  unit: ProductUnit;
  department: string;
  supervisorName: string;
  priority: CrmPriority;
  dueDate: string;
  status: WorkOrderStatus;
  notes: string;
  createdAt: string;
  stockedIn?: boolean;
}

export interface AuthSession {
  role: UserRole;
  userId: string;
  shopId?: string;
  name: string;
  emailOrId: string;
}

export type PrintJob =
  | {
      type: 'invoice';
      invoice: Invoice;
      shop: Shop;
      format: 'a4' | 'thermal';
    }
  | {
      type: 'salary_slip';
      slip: SalarySlip;
      shop: Shop;
      staff: StaffMember;
    }
  | {
      type: 'ca_invoice';
      invoice: CaRetainerInvoice;
      firm: CaWorkspaceData['firmProfile'];
    }
  | {
      type: 'clinic_rx';
      prescription: ClinicPrescription;
      clinic: ClinicWorkspaceData['clinicProfile'];
      paperSize: 'a4' | 'a5';
    }
  | {
      type: 'clinic_receipt';
      receipt: ClinicReceipt;
      clinic: ClinicWorkspaceData['clinicProfile'];
    }
  | null;

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}

// Workforce & Staff Self-Service Types (Original Royal BizEdge Suite)
export type RequestStatus = 'pending' | 'approved' | 'rejected';

export type LeaveType = 'Casual' | 'Sick' | 'Paid' | 'Half-Day';

export interface StaffLeaveRequest {
  id: string;
  shopId: string;
  staffId: string;
  staffName: string;
  leaveType: LeaveType;
  fromDate: string; // YYYY-MM-DD
  toDate: string; // YYYY-MM-DD
  days: number;
  reason: string;
  status: RequestStatus;
  adminNote?: string;
  createdAt: string; // YYYY-MM-DD
  updatedAtMs?: number;
}

export interface AttendanceRegularization {
  id: string;
  shopId: string;
  staffId: string;
  staffName: string;
  date: string; // YYYY-MM-DD
  requestedCheckIn: string; // HH:mm
  requestedCheckOut: string; // HH:mm
  reason: string;
  status: RequestStatus;
  adminNote?: string;
  createdAt: string; // YYYY-MM-DD
  updatedAtMs?: number;
}

export type ClaimKind = 'advance' | 'expense';

export interface StaffClaimRequest {
  id: string;
  shopId: string;
  staffId: string;
  staffName: string;
  kind: ClaimKind;
  category: string; // e.g., Salary Advance, Travel, Fuel, Food, Client Visit
  amount: number;
  date: string; // YYYY-MM-DD
  note: string;
  status: RequestStatus;
  adminNote?: string;
  createdAt: string; // YYYY-MM-DD
  updatedAtMs?: number;
}

export type StaffTaskStatus = 'todo' | 'in_progress' | 'done';

export interface StaffTask {
  id: string;
  shopId: string;
  assignedToStaffId: string;
  assignedToName: string;
  title: string;
  description: string;
  priority: CrmPriority;
  dueDate: string; // YYYY-MM-DD
  status: StaffTaskStatus;
  createdBy: string;
  createdAt: string; // YYYY-MM-DD
  updatedAtMs?: number;
}

export interface StaffEodReport {
  id: string;
  shopId: string;
  staffId: string;
  staffName: string;
  date: string; // YYYY-MM-DD
  summary: string;
  blockers: string;
  submittedAt: string; // ISO string
  updatedAtMs?: number;
}

export type AnnouncementCategory = 'Notice' | 'Holiday' | 'Policy' | 'Urgent';

export interface CompanyAnnouncement {
  id: string;
  shopId: string;
  title: string;
  message: string;
  category: AnnouncementCategory;
  date: string; // YYYY-MM-DD
  postedBy?: string;
  postedByRole?: 'admin' | 'staff';
  readByStaffIds: string[];
  createdAt: string; // YYYY-MM-DD
  updatedAtMs?: number;
}

