export type UserRole = 'super_admin' | 'admin' | 'staff';

export type PlanId = 'basic' | 'growth' | 'pro';

export type BusinessCategory =
  | 'Kirana & General Store'
  | 'Clothing & Garments'
  | 'Stationery & Books'
  | 'Electronics & Hardware';

export type ShopStatus = 'active' | 'suspended';

export type ProductUnit = 'pcs' | 'kg' | 'litre' | 'pack' | 'box' | 'metre';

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
  gstin: string;
  address: string;
  logoDataUrl?: string;
  invoiceFooter: string;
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
  | null;

export interface ToastMessage {
  id: string;
  text: string;
  tone: 'success' | 'info' | 'warning' | 'error';
}
