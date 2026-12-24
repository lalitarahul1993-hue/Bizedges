// Multi-Industry Workspace Modes for Royal BizEdge SaaS

export type WorkspaceMode = 'retail_factory' | 'ca_tax' | 'doctor_clinic';

export interface WorkspaceModeMeta {
  id: WorkspaceMode;
  label: string;
  shortLabel: string;
  tagline: string;
  accent: string;
}

export const WORKSPACE_MODES: WorkspaceModeMeta[] = [
  {
    id: 'retail_factory',
    label: 'Retail & Factory',
    shortLabel: 'Retail / Factory',
    tagline: 'Billing, B2B CRM, Stock, Purchase Orders, Work Batches & Payroll',
    accent: 'sky',
  },
  {
    id: 'ca_tax',
    label: 'CA & Tax Consultant',
    shortLabel: 'CA & Tax',
    tagline: 'Client Master, GST/ITR Tracker, DSC Vault, Retainer Billing & Articles',
    accent: 'amber',
  },
  {
    id: 'doctor_clinic',
    label: 'Doctor & Clinic',
    shortLabel: 'Doctor / Clinic',
    tagline: 'Patient EMR, OPD Token Queue, E-Rx Pad, Pharmacy & Clinic Billing',
    accent: 'emerald',
  },
];

// ==========================================
// 1. CA & TAX CONSULTANT MODE TYPES
// ==========================================
export type CaEntityType =
  | 'Proprietorship'
  | 'Pvt Ltd'
  | 'LLP'
  | 'Partnership'
  | 'Individual';

export interface CaClient {
  id: string;
  firmName: string;
  contactName: string;
  phone: string;
  email: string;
  pan: string;
  gstin: string;
  tan: string;
  financialYear: string; // e.g. "FY 2026-27"
  entityType: CaEntityType;
  retainerFee: number;
  address?: string;
  createdAt: string;
}

export type CaTaskType = 'GST-1' | 'GST-3B' | 'ITR' | 'TDS' | 'Audit' | 'ROC';
export type CaTaskStatus = 'Documents Pending' | 'Docs Received' | 'In Progress' | 'Filed';

export interface CaComplianceTask {
  id: string;
  clientId: string;
  taskType: CaTaskType;
  period: string; // e.g. "FY 2026-27 · Nov 2026"
  dueDate: string; // YYYY-MM-DD
  assignedToId: string;
  assignedToName: string;
  status: CaTaskStatus;
  notes?: string;
  updatedAt: string;
}

export interface CaDocumentChecklistItem {
  id: string;
  clientId: string;
  financialYear: string;
  period: string;
  docType: 'Bank Statement' | 'Sales/Purchase Register' | 'Form-16' | 'TDS Challan' | 'Audit Trial Balance';
  received: boolean;
  receivedDate?: string;
  remarks?: string;
}

export interface CaDscRecord {
  id: string;
  clientId: string;
  holderName: string;
  dscClass: 'Class 2' | 'Class 3 (Signing)' | 'Class 3 (Combo)';
  provider: string; // e.g. "eMudhra", "Capricorn", "VSign"
  tokenSerial: string;
  expiryDate: string; // YYYY-MM-DD
  custodian: string; // "Office Vault" | "With Client"
}

export interface CaRetainerInvoice {
  id: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  clientPhone: string;
  clientGstin: string;
  clientPan: string;
  serviceDescription: string;
  sacCode: string; // e.g. "998222"
  date: string; // YYYY-MM-DD
  dueDate: string;
  taxableAmount: number;
  taxMode: 'cgst_sgst' | 'igst';
  gstRate: 0 | 18;
  cgst: number;
  sgst: number;
  igst: number;
  totalAmount: number;
  paymentStatus: 'Paid' | 'Unpaid';
  upiId: string;
  paymentLink: string;
  paidDate?: string;
}

export interface CaStaffMember {
  id: string;
  name: string;
  role: 'CA Partner' | 'Paid Assistant' | 'Article Trainee' | 'Tax Executive' | 'Office Admin';
  phone: string;
  email: string;
  monthlyStipend: number;
  presentDays: number;
  workingDays: number;
  todayStatus: 'Present' | 'Absent' | 'Half-Day' | 'Not Marked';
  joinedDate: string;
}

export interface CaWorkspaceData {
  firmProfile: {
    firmName: string;
    partnerName: string;
    frn: string;
    gstin: string;
    phone: string;
    email: string;
    address: string;
    upiId: string;
  };
  clients: CaClient[];
  tasks: CaComplianceTask[];
  documents: CaDocumentChecklistItem[];
  dscRecords: CaDscRecord[];
  invoices: CaRetainerInvoice[];
  staff: CaStaffMember[];
}

// ==========================================
// 2. DOCTOR & CLINIC MODE TYPES
// ==========================================
export type Gender = 'Male' | 'Female' | 'Other';
export type BloodGroup = 'A+' | 'A-' | 'B+' | 'B-' | 'AB+' | 'AB-' | 'O+' | 'O-' | 'Unknown';

export interface ClinicPatient {
  id: string;
  uhid: string; // e.g. "CLN-1001"
  name: string;
  phone: string;
  age: number;
  gender: Gender;
  bloodGroup: BloodGroup;
  allergies: string;
  chronicConditions: string; // e.g. "Hypertension (BP), Type 2 Diabetes"
  address?: string;
  createdAt: string;
}

export type QueueStatus = 'Waiting' | 'In Consultation' | 'Completed';

export interface ClinicQueueEntry {
  id: string;
  tokenNumber: number;
  patientId: string;
  patientName: string;
  patientPhone: string;
  visitType: 'Walk-in' | 'Booked';
  reason: string;
  status: QueueStatus;
  checkedInAt: string; // HH:mm
  date: string; // YYYY-MM-DD
}

export interface ClinicMedicine {
  id: string;
  name: string;
  composition?: string;
  category: 'Tablet' | 'Capsule' | 'Syrup' | 'Injection' | 'Ointment' | 'Drops';
  batchNo: string;
  expiryDate: string; // YYYY-MM-DD
  quantity: number;
  mrp: number;
  purchasePrice: number;
}

export interface RxMedicineItem {
  id: string;
  medicineId?: string;
  name: string;
  dosage: string; // "1-0-1", "1-1-1", "0-0-1", etc.
  timing: 'After Food' | 'Before Food' | 'Empty Stomach' | 'With Food';
  duration: string; // "5 Days"
  quantity: number;
  mrp?: number;
  instructions?: string;
}

export interface ClinicPrescription {
  id: string;
  rxNumber: string;
  patientId: string;
  patientName: string;
  patientAge: number;
  patientGender: Gender;
  patientPhone: string;
  date: string; // YYYY-MM-DD
  chiefComplaints: string;
  vitals: {
    bp: string;
    pulse: string;
    temp: string;
    weight: string;
  };
  diagnosis: string;
  medicines: RxMedicineItem[];
  advice: string;
  nextFollowUpDate: string; // YYYY-MM-DD
  billed?: boolean;
}

export interface ClinicReceipt {
  id: string;
  receiptNumber: string;
  patientId?: string;
  patientName: string;
  patientPhone: string;
  date: string; // YYYY-MM-DD
  consultationFee: number;
  pharmacyCharges: number;
  labCharges: number;
  discount: number;
  totalAmount: number;
  paymentMode: 'Cash' | 'UPI' | 'Card';
  itemsNote: string;
  rxNumber?: string;
}

export interface ClinicStaffMember {
  id: string;
  name: string;
  role: 'Receptionist' | 'Nurse' | 'Compounder' | 'Lab Technician' | 'Clinic Helper';
  phone: string;
  shiftTiming: string;
  monthlySalary: number;
  presentDays: number;
  workingDays: number;
  todayStatus: 'Present' | 'Absent' | 'Half-Day' | 'Not Marked';
  joinedDate: string;
}

export interface ClinicWorkspaceData {
  clinicProfile: {
    clinicName: string;
    doctorName: string;
    qualifications: string;
    regNo: string;
    phone: string;
    email: string;
    address: string;
    timings: string;
    consultationFee: number;
    upiId: string;
  };
  patients: ClinicPatient[];
  queue: ClinicQueueEntry[];
  medicines: ClinicMedicine[];
  prescriptions: ClinicPrescription[];
  receipts: ClinicReceipt[];
  staff: ClinicStaffMember[];
}
