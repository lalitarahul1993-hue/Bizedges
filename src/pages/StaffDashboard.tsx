import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Briefcase,
  CalendarDays,
  Camera,
  CheckSquare,
  Clock,
  ExternalLink,
  Eye,
  EyeOff,
  FileSpreadsheet,
  LayoutDashboard,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  Minus,
  PackagePlus,
  Plus,
  Printer,
  Receipt,
  Save,
  Search,
  ShoppingBag,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import type { Invoice, PaymentMethod, Product, ProductUnit } from '../types';
import { useApp } from '../context/AppContext';
import { useFirebaseSync } from '../context/FirebaseSyncContext';
import { DashboardShell, type NavItem } from '../components/DashboardShell';
import { InvoiceModal } from '../components/InvoiceModal';
import { LiveAttendanceCaptureModal } from '../components/LiveAttendanceCaptureModal';
import { StaffCRM } from './staff/StaffCRM';
import { StaffOverview } from './staff/StaffOverview';
import { StaffAttendanceCalendar } from './staff/StaffAttendanceCalendar';
import { StaffRequests } from './staff/StaffRequests';
import { StaffTasksEOD } from './staff/StaffTasksEOD';
import { StaffIdCard } from './staff/StaffIdCard';
import {
  formatDateIN,
  formatINR,
  formatTime12h,
  getEffectiveLateInfo,
  isShopAccessBlocked,
  isShopPaidExpired,
  isShopPaymentPending,
  todayISODate,
} from '../utils/formatters';

type StaffTab =
  | 'overview'
  | 'attendance'
  | 'requests'
  | 'tasks'
  | 'sales_stock'
  | 'crm'
  | 'salary'
  | 'profile';

const UNITS: ProductUnit[] = ['pcs', 'kg', 'litre', 'pack', 'box', 'metre'];

export function StaffDashboard() {
  const navigate = useNavigate();
  const {
    shops,
    products,
    attendance,
    salarySlips,
    crmLeads,
    leaveRequests,
    regularizationRequests,
    staffClaims,
    staffTasks,
    staffEodReports,
    announcements,
    activeShop,
    activeStaff,
    staffCheckIn,
    staffCheckOut,
    addProduct,
    createInvoice,
    updateStaffMember,
    updateStaffTaskStatus,
    triggerPrintSalarySlip,
  } = useApp();
  const { refreshIfStale } = useFirebaseSync();

  const currentStaff = activeStaff;
  const currentShop =
    activeShop || (currentStaff ? shops.find((s) => s.id === currentStaff.shopId) || null : null);

  const [activeTab, setActiveTab] = useState<StaffTab>('overview');
  const [tabHistory, setTabHistory] = useState<StaffTab[]>([]);
  const [now, setNow] = useState(() => new Date());
  const [captureMode, setCaptureMode] = useState<'check_in' | 'check_out' | null>(null);
  const [proofRecordId, setProofRecordId] = useState<string | null>(null);

  // Sales & Add Item sub-mode
  const [salesSubTab, setSalesSubTab] = useState<'record_sale' | 'add_item'>('record_sale');
  const [searchItem, setSearchItem] = useState('');
  const [cart, setCart] = useState<Array<{ productId: string; quantity: number }>>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [applyGst, setApplyGst] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash');
  const [saleError, setSaleError] = useState('');
  const [previewInvoice, setPreviewInvoice] = useState<Invoice | null>(null);

  // Add New Stock Item Form (Strictly no purchase price or valuation)
  const [itemName, setItemName] = useState('');
  const [itemCategory, setItemCategory] = useState('');
  const [itemQty, setItemQty] = useState('');
  const [itemUnit, setItemUnit] = useState<ProductUnit>('pcs');
  const [itemPrice, setItemPrice] = useState('');

  // Profile Settings Form
  const [profName, setProfName] = useState(currentStaff?.name || '');
  const [profPhone, setProfPhone] = useState(currentStaff?.phone || '');
  const [profPassword, setProfPassword] = useState(currentStaff?.password || '');
  const [showProfPassword, setShowProfPassword] = useState(false);
  const [profPhoto, setProfPhoto] = useState<string | undefined>(currentStaff?.photoDataUrl);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (currentStaff) {
      setProfName(currentStaff.name);
      setProfPhone(currentStaff.phone);
      setProfPassword(currentStaff.password);
      setProfPhoto(currentStaff.photoDataUrl);
    }
  }, [currentStaff?.id]);

  const handleSelectTab = (next: string) => {
    void refreshIfStale(90_000);
    const nextTab = next as StaffTab;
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

  const today = todayISODate();

  // Strictly personal attendance only
  const myAttendance = useMemo(
    () =>
      currentStaff
        ? attendance
            .filter((a) => a.staffId === currentStaff.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [attendance, currentStaff]
  );

  const todayRecord = useMemo(
    () => myAttendance.find((a) => a.date === today),
    [myAttendance, today]
  );

  const proofRecord = useMemo(
    () => (proofRecordId ? myAttendance.find((a) => a.id === proofRecordId) || null : null),
    [myAttendance, proofRecordId]
  );

  // Strictly personal salary slips only
  const mySalarySlips = useMemo(
    () => (currentStaff ? salarySlips.filter((sl) => sl.staffId === currentStaff.id) : []),
    [salarySlips, currentStaff]
  );

  // Shop items (selling price & stock qty ONLY — never expose purchasePrice or total valuation)
  const shopProducts = useMemo(
    () => (currentShop ? products.filter((p) => p.shopId === currentShop.id) : []),
    [products, currentShop]
  );

  const filteredProducts = useMemo(() => {
    const q = searchItem.trim().toLowerCase();
    if (!q) return shopProducts;
    return shopProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [shopProducts, searchItem]);

  const shopCrmLeads = useMemo(
    () => (currentShop ? crmLeads.filter((l) => l.shopId === currentShop.id) : []),
    [crmLeads, currentShop]
  );

  const myDueFollowUps = useMemo(() => {
    if (!currentStaff) return [];
    return shopCrmLeads.filter(
      (l) =>
        l.assignedStaffId === currentStaff.id &&
        l.stage !== 'won' &&
        l.stage !== 'lost' &&
        l.nextFollowUpDate &&
        l.nextFollowUpDate <= today
    );
  }, [shopCrmLeads, currentStaff, today]);
  const myDueFollowUpsCount = myDueFollowUps.length;

  const myLeaves = useMemo(
    () =>
      currentStaff
        ? leaveRequests
            .filter((r) => r.staffId === currentStaff.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [leaveRequests, currentStaff]
  );

  const myRegularizations = useMemo(
    () =>
      currentStaff
        ? regularizationRequests
            .filter((r) => r.staffId === currentStaff.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [regularizationRequests, currentStaff]
  );

  const myClaims = useMemo(
    () =>
      currentStaff
        ? staffClaims
            .filter((c) => c.staffId === currentStaff.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [staffClaims, currentStaff]
  );

  const myTasks = useMemo(
    () =>
      currentStaff
        ? staffTasks
            .filter((t) => t.assignedToStaffId === currentStaff.id)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        : [],
    [staffTasks, currentStaff]
  );

  const myEodReports = useMemo(
    () =>
      currentStaff
        ? staffEodReports
            .filter((r) => r.staffId === currentStaff.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [staffEodReports, currentStaff]
  );

  const shopAnnouncements = useMemo(
    () =>
      currentShop
        ? announcements
            .filter((a) => a.shopId === currentShop.id)
            .sort((a, b) => b.date.localeCompare(a.date))
        : [],
    [announcements, currentShop]
  );

  const unreadNoticesCount = useMemo(
    () =>
      currentStaff
        ? shopAnnouncements.filter((a) => !a.readByStaffIds.includes(currentStaff.id)).length
        : 0,
    [shopAnnouncements, currentStaff]
  );

  if (!currentStaff || !currentShop) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F8FAFC] p-6 text-center">
        <p className="text-sm text-slate-600 mb-4">Please sign in with your Staff Login ID.</p>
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

  const addToCart = (prod: Product) => {
    setSaleError('');
    if (prod.stock <= 0) {
      setSaleError(`${prod.name} is out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === prod.id);
      if (existing) {
        if (existing.quantity + 1 > prod.stock) {
          setSaleError(`Only ${prod.stock} ${prod.unit} available.`);
          return prev;
        }
        return prev.map((l) =>
          l.productId === prod.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { productId: prod.id, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, nextQty: number) => {
    setSaleError('');
    const prod = shopProducts.find((p) => p.id === productId);
    if (!prod) return;
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((l) => l.productId !== productId));
      return;
    }
    if (nextQty > prod.stock) {
      setSaleError(`Only ${prod.stock} ${prod.unit} available.`);
      return;
    }
    setCart((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, quantity: nextQty } : l))
    );
  };

  const cartSummary = (() => {
    const lines = cart
      .map((l) => {
        const prod = shopProducts.find((p) => p.id === l.productId);
        if (!prod) return null;
        const sub = Math.round(prod.sellingPrice * l.quantity * 100) / 100;
        const tax = applyGst ? Math.round(((sub * prod.gstRate) / 100) * 100) / 100 : 0;
        return { prod, quantity: l.quantity, sub, tax, total: Math.round((sub + tax) * 100) / 100 };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const subtotal = lines.reduce((s, l) => s + l.sub, 0);
    const taxTotal = lines.reduce((s, l) => s + l.tax, 0);
    const grandTotal = Math.round((subtotal + taxTotal) * 100) / 100;
    return { lines, subtotal, taxTotal, grandTotal };
  })();

  const handleRecordSale = () => {
    setSaleError('');
    const res = createInvoice({
      shopId: currentShop.id,
      customerName,
      customerPhone,
      applyGst,
      taxMode: 'cgst_sgst',
      paymentMethod,
      lines: cart,
      createdByName: currentStaff.name,
      createdByRole: 'staff',
    });
    if (!res.ok || !res.invoice) {
      setSaleError(res.error || 'Could not record sale.');
      return;
    }
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setPreviewInvoice(res.invoice);
  };

  const handleStaffAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    const sellPrice = Math.max(0, Number(itemPrice) || 0);
    const qty = Math.max(0, Number(itemQty) || 0);
    if (!itemName.trim() || sellPrice <= 0) return;

    addProduct({
      shopId: currentShop.id,
      name: itemName.trim(),
      category: itemCategory.trim() || 'General',
      sku: `STF-${Math.floor(1000 + Math.random() * 9000)}`,
      purchasePrice: Math.round(sellPrice * 0.8),
      sellingPrice: sellPrice,
      stock: qty,
      unit: itemUnit,
      lowStockThreshold: 5,
      hsnCode: '0000',
      gstRate: 5,
    });
    setItemName('');
    setItemCategory('');
    setItemQty('');
    setItemPrice('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') setProfPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profName.trim()) return;
    updateStaffMember(currentStaff.id, {
      name: profName.trim(),
      phone: profPhone.trim(),
      password: profPassword.trim() || currentStaff.password,
      photoDataUrl: profPhoto,
    });
  };

  const openTasksCount = myTasks.filter((t) => t.status !== 'done').length;

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Home Overview', shortLabel: 'Home', icon: LayoutDashboard },
    { id: 'attendance', label: 'Attendance & Calendar', shortLabel: 'Attend', icon: Clock },
    {
      id: 'requests',
      label: 'Leave, Advance & Claims',
      shortLabel: 'Leave',
      icon: CalendarDays,
      badgeCount:
        myLeaves.filter((l) => l.status === 'pending').length +
        myClaims.filter((c) => c.status === 'pending').length,
    },
    {
      id: 'tasks',
      label: 'Tasks, EOD & Notices',
      shortLabel: 'Tasks',
      icon: CheckSquare,
      badgeCount: openTasksCount + unreadNoticesCount,
    },
    { id: 'sales_stock', label: 'Sales & Add Items', shortLabel: 'Sales', icon: ShoppingBag },
    {
      id: 'crm',
      label: 'CRM & Follow-Ups',
      shortLabel: 'CRM',
      icon: Briefcase,
      badgeCount: myDueFollowUpsCount,
    },
    { id: 'salary', label: 'My Salary Slips', shortLabel: 'Salary', icon: FileSpreadsheet },
    { id: 'profile', label: 'Profile & ID Card', shortLabel: 'Profile', icon: User },
  ];

  const liveClockStr = now.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });
  const liveDateStr = now.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  const isCheckedIn = Boolean(todayRecord?.checkIn);
  const isCheckedOut = Boolean(todayRecord?.checkOut);
  const parentPendingPayment = isShopPaymentPending(currentShop);
  const parentPaidExpired = isShopPaidExpired(currentShop);
  const parentTrialPaused = isShopAccessBlocked(currentShop, now.getTime());

  return (
    <>
      <DashboardShell
        roleLabel="Staff Workspace"
        workspaceName={currentShop.name}
        workspaceSubtext={`${currentStaff.name} · ${currentStaff.roleTitle}`}
        navItems={navItems}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onBack={handleBack}
        showBackButton={activeTab !== 'overview' || tabHistory.length > 0}
      >
        {parentTrialPaused ? (
          <div className="max-w-xl mx-auto mt-8 bg-white border border-rose-200 rounded-2xl p-8 text-center shadow-sm">
            <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-6 h-6" />
            </div>
            <h2 className="font-display font-bold text-xl text-slate-900">
              {parentPendingPayment ? 'Payment Pending' : 'Organization Service Paused'}
            </h2>
            <p className="text-sm text-slate-600 mt-2 leading-relaxed">
              {parentPendingPayment ? (
                <>
                  Subscription payment for <strong>{currentShop.name}</strong> has not been
                  completed yet. Staff attendance, billing, and stock services stay locked until the
                  owner completes Razorpay payment.
                </>
              ) : parentPaidExpired ? (
                <>
                  The subscription for <strong>{currentShop.name}</strong> expired on{' '}
                  <strong>{formatDateIN(currentShop.expiryDate)}</strong>. Services remain paused
                  until the owner renews the plan.
                </>
              ) : (
                <>
                  The 1-week free trial for <strong>{currentShop.name}</strong> ended on{' '}
                  <strong>{formatDateIN(currentShop.expiryDate)}</strong>. Staff attendance,
                  billing, and stock services are temporarily paused until the shop/company owner
                  completes payment for a Royal BizEdge plan.
                </>
              )}
            </p>
          </div>
        ) : (
        <>
        {/* 0. HOME OVERVIEW */}
        {activeTab === 'overview' && (
          <StaffOverview
            shop={currentShop}
            staff={currentStaff}
            now={now}
            todayRecord={todayRecord}
            myAttendance={myAttendance}
            myLeaves={myLeaves}
            myClaims={myClaims}
            myTasks={myTasks}
            myDueFollowUps={myDueFollowUps}
            announcements={shopAnnouncements}
            onCheckIn={() => setCaptureMode('check_in')}
            onCheckOut={() => setCaptureMode('check_out')}
            onNavigate={handleSelectTab}
            onMarkTaskDone={(taskId) => updateStaffTaskStatus(taskId, 'done')}
          />
        )}

        {/* 1. ATTENDANCE (LIVE PHOTO & GPS LOCATION — STRICTLY MANUAL) */}
        {activeTab === 'attendance' && (
          <div className="space-y-6 max-w-4xl">
            <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
                <div>
                  <div className="text-xs font-medium text-slate-500">{liveDateStr}</div>
                  <div className="font-mono font-bold text-3xl sm:text-4xl text-slate-900 tabular-nums mt-1">
                    {liveClockStr}
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs text-slate-500">Today&apos;s Status</div>
                  <div
                    className={`font-display font-bold text-base mt-0.5 ${
                      isCheckedOut
                        ? 'text-indigo-700'
                        : isCheckedIn
                          ? 'text-emerald-700'
                          : 'text-amber-600'
                    }`}
                  >
                    {isCheckedOut
                      ? `Shift Completed (${todayRecord?.totalHours.toFixed(1)} hrs)`
                      : isCheckedIn
                        ? `On Duty since ${formatTime12h(todayRecord?.checkIn)}`
                        : 'Not Marked Yet'}
                  </div>
                </div>
              </div>

              {/* Assigned Shift Rules Strip */}
              <div className="py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 tabular-nums">
                <span>
                  Shift:{' '}
                  <strong className="text-slate-900 font-mono">
                    {formatTime12h(currentStaff.shiftCheckIn)} – {formatTime12h(currentStaff.shiftCheckOut)}
                  </strong>
                </span>
                <span>
                  Late Penalty:{' '}
                  <strong className="text-rose-700">
                    -{formatINR(currentStaff.latePenaltyAmount)}
                  </strong>{' '}
                  (after {currentStaff.lateGraceMinutes}m grace)
                </span>
                <span>
                  Overtime:{' '}
                  <strong className="text-emerald-700">
                    +{formatINR(currentStaff.overtimeRatePerHour)}/hr
                  </strong>
                </span>
              </div>

              {/* Large One-Tap Live Photo + GPS Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-6">
                <button
                  type="button"
                  disabled={isCheckedIn}
                  onClick={() => setCaptureMode('check_in')}
                  className={`py-5 px-6 rounded-xl flex items-center justify-center gap-3 text-base font-display font-bold transition-colors ${
                    isCheckedIn
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  <LogIn className="w-5 h-5" />
                  {isCheckedIn
                    ? `Checked In (${formatTime12h(todayRecord?.checkIn)})`
                    : 'Check In (Live Photo & GPS)'}
                </button>

                <button
                  type="button"
                  disabled={!isCheckedIn || isCheckedOut}
                  onClick={() => setCaptureMode('check_out')}
                  className={`py-5 px-6 rounded-xl flex items-center justify-center gap-3 text-base font-display font-bold transition-colors ${
                    !isCheckedIn || isCheckedOut
                      ? 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                      : 'bg-indigo-700 hover:bg-indigo-800 text-white'
                  }`}
                >
                  <LogOut className="w-5 h-5" />
                  {isCheckedOut
                    ? `Checked Out (${formatTime12h(todayRecord?.checkOut)})`
                    : 'Check Out (Live Photo & GPS)'}
                </button>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <Camera className="w-3.5 h-3.5 text-indigo-700 shrink-0" />
                <span>
                  Attendance is never marked automatically. Both Check-In and Check-Out require a
                  live camera selfie and live GPS location.
                </span>
              </div>
            </div>

            {/* Personal Attendance History */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
                <div>
                  <h2 className="font-display font-bold text-base text-slate-900">
                    My Attendance History
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Your personal verified check-in &amp; check-out logs
                  </p>
                </div>
                <div className="text-xs font-medium text-slate-700 tabular-nums">
                  {myAttendance.length} {myAttendance.length === 1 ? 'day' : 'days'} marked
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                      <th className="py-3 px-4 font-medium">Date</th>
                      <th className="py-3 px-3 font-medium">Check-In</th>
                      <th className="py-3 px-3 font-medium">Check-Out</th>
                      <th className="py-3 px-3 font-medium">Photo &amp; GPS</th>
                      <th className="py-3 px-4 font-medium text-right">Late / OT</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm tabular-nums">
                    {myAttendance.map((rec) => (
                      <tr key={rec.id}>
                        <td className="py-3 px-4 text-xs font-medium text-slate-800 whitespace-nowrap">
                          {formatDateIN(rec.date)}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {formatTime12h(rec.checkIn)}
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-700 whitespace-nowrap">
                          {rec.checkOut ? formatTime12h(rec.checkOut) : 'On Duty'}
                        </td>
                        <td className="py-3 px-3 text-xs">
                          <div className="flex items-center gap-2">
                            {rec.checkInPhoto && (
                              <button
                                type="button"
                                onClick={() => setProofRecordId(rec.id)}
                                className="relative group shrink-0 cursor-pointer"
                                title="View Check-In photo"
                              >
                                <img
                                  src={rec.checkInPhoto}
                                  alt="Check-in selfie"
                                  className="w-9 h-9 rounded-md object-cover border border-emerald-300"
                                />
                                <span className="absolute -bottom-1 -right-1 text-[8px] font-bold bg-emerald-600 text-white px-1 rounded">
                                  IN
                                </span>
                              </button>
                            )}
                            {rec.checkOutPhoto && (
                              <button
                                type="button"
                                onClick={() => setProofRecordId(rec.id)}
                                className="relative group shrink-0 cursor-pointer"
                                title="View Check-Out photo"
                              >
                                <img
                                  src={rec.checkOutPhoto}
                                  alt="Check-out selfie"
                                  className="w-9 h-9 rounded-md object-cover border border-indigo-300"
                                />
                                <span className="absolute -bottom-1 -right-1 text-[8px] font-bold bg-indigo-700 text-white px-1 rounded">
                                  OUT
                                </span>
                              </button>
                            )}
                            {(rec.checkInPhoto || rec.checkOutPhoto || rec.checkInLocation) ? (
                              <button
                                type="button"
                                onClick={() => setProofRecordId(rec.id)}
                                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-md whitespace-nowrap cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                View
                              </button>
                            ) : (
                              <span className="text-[11px] text-slate-400">No proof</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right text-xs whitespace-nowrap">
                          {(() => {
                            const lateInfo = getEffectiveLateInfo(rec, currentStaff);
                            return (
                              <>
                                {lateInfo.latePenalty > 0 && (
                                  <div className="text-rose-700 font-medium">
                                    Late -{formatINR(lateInfo.latePenalty)} ({lateInfo.lateMinutes}m)
                                  </div>
                                )}
                                {rec.overtimePay > 0 && (
                                  <div className="text-emerald-700 font-medium">
                                    OT +{formatINR(rec.overtimePay)} ({rec.overtimeHours}h)
                                  </div>
                                )}
                                {lateInfo.latePenalty === 0 && rec.overtimePay === 0 && (
                                  <span className="text-slate-400">Regular</span>
                                )}
                              </>
                            );
                          })()}
                        </td>
                      </tr>
                    ))}
                    {myAttendance.length === 0 && (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-xs text-slate-500">
                          No attendance marked yet. Tap Check In above to log today&apos;s shift.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <StaffAttendanceCalendar
              shop={currentShop}
              staff={currentStaff}
              myAttendance={myAttendance}
              myLeaves={myLeaves}
              myRegularizations={myRegularizations}
            />
          </div>
        )}

        {/* 1B. LEAVE, ADVANCE SALARY & EXPENSE CLAIMS */}
        {activeTab === 'requests' && (
          <StaffRequests
            shop={currentShop}
            staff={currentStaff}
            myLeaves={myLeaves}
            myClaims={myClaims}
          />
        )}

        {/* 1C. TASKS, DAILY EOD WORK REPORT & COMPANY NOTICES */}
        {activeTab === 'tasks' && (
          <StaffTasksEOD
            shop={currentShop}
            staff={currentStaff}
            myTasks={myTasks}
            myEodReports={myEodReports}
            announcements={shopAnnouncements}
          />
        )}

        {/* 2. RECORD DAILY SALES & ADD ITEMS (STRICTLY NO STOCK VALUATION OR PROFIT MARGINS) */}
        {activeTab === 'sales_stock' && (
          <div className="space-y-5">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setSalesSubTab('record_sale')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  salesSubTab === 'record_sale'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Receipt className="w-3.5 h-3.5" />
                Record Sold Item / Create Bill
              </button>
              <button
                type="button"
                onClick={() => setSalesSubTab('add_item')}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  salesSubTab === 'add_item'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <PackagePlus className="w-3.5 h-3.5" />
                Add New Stock Item
              </button>
            </div>

            {salesSubTab === 'record_sale' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
                  <div className="relative mb-4">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchItem}
                      onChange={(e) => setSearchItem(e.target.value)}
                      placeholder="Search items to bill..."
                      className="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[500px] overflow-y-auto pr-1">
                    {filteredProducts.map((prod) => {
                      const inCart = cart.find((l) => l.productId === prod.id);
                      const out = prod.stock <= 0;
                      return (
                        <button
                          key={prod.id}
                          type="button"
                          disabled={out}
                          onClick={() => addToCart(prod)}
                          className={`text-left p-3.5 rounded-lg border transition-colors ${
                            out
                              ? 'border-slate-200 bg-slate-50 opacity-50 cursor-not-allowed'
                              : inCart
                                ? 'border-indigo-600 bg-indigo-50/40'
                                : 'border-slate-200 hover:border-indigo-300 bg-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-sm font-medium text-slate-900 leading-snug">
                              {prod.name}
                            </span>
                            {inCart && (
                              <span className="font-mono text-xs font-bold text-indigo-700 shrink-0">
                                x{inCart.quantity}
                              </span>
                            )}
                          </div>
                          <div className="mt-2.5 flex items-baseline justify-between text-xs tabular-nums">
                            <span className="font-bold text-slate-900">
                              {formatINR(prod.sellingPrice, true)}/{prod.unit}
                            </span>
                            <span className="text-slate-500">
                              {out ? 'Out of stock' : `${prod.stock} ${prod.unit} in stock`}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                    {filteredProducts.length === 0 && (
                      <div className="col-span-full py-10 text-center text-xs text-slate-500">
                        No items available yet. Add stock items in the &ldquo;Add New Stock Item&rdquo;
                        tab first.
                      </div>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <h3 className="font-display font-bold text-base text-slate-900 pb-3 border-b border-slate-200">
                    Record Counter Sale
                  </h3>

                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Customer Name"
                      className="px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="WhatsApp / Phone"
                      className="px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg">
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={applyGst}
                        onChange={(e) => setApplyGst(e.target.checked)}
                        className="rounded border-slate-300 text-indigo-700"
                      />
                      Apply GST
                    </label>
                    <div className="flex items-center gap-1">
                      {(['Cash', 'UPI', 'Card'] as PaymentMethod[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setPaymentMethod(m)}
                          className={`px-2 py-1 text-[11px] font-medium rounded-md ${
                            paymentMethod === m
                              ? 'bg-indigo-700 text-white'
                              : 'bg-white text-slate-600 border border-slate-200'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100 border-y border-slate-200 max-h-56 overflow-y-auto">
                    {cartSummary.lines.length === 0 ? (
                      <div className="py-8 text-center text-xs text-slate-400">
                        Select items to record a sale. Stock updates automatically for the owner.
                      </div>
                    ) : (
                      cartSummary.lines.map(({ prod, quantity, total }) => (
                        <div key={prod.id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-medium text-slate-900 truncate">
                              {prod.name}
                            </div>
                            <div className="text-[11px] text-slate-500 tabular-nums">
                              {formatINR(prod.sellingPrice, true)} / {prod.unit}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => updateCartQty(prod.id, quantity - 1)}
                              className="w-6 h-6 inline-flex items-center justify-center border border-slate-200 rounded-md"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <span className="w-7 text-center font-mono text-xs tabular-nums">
                              {quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(prod.id, quantity + 1)}
                              className="w-6 h-6 inline-flex items-center justify-center border border-slate-200 rounded-md"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                            <span className="w-20 text-right font-mono text-xs font-semibold tabular-nums">
                              {formatINR(total, true)}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateCartQty(prod.id, 0)}
                              className="p-1 text-slate-400 hover:text-rose-600"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span>{formatINR(cartSummary.subtotal, true)}</span>
                    </div>
                    {applyGst && (
                      <div className="flex justify-between text-slate-600">
                        <span>GST</span>
                        <span>{formatINR(cartSummary.taxTotal, true)}</span>
                      </div>
                    )}
                    <div className="flex justify-between items-baseline pt-2 border-t border-slate-200">
                      <span className="font-semibold text-sm text-slate-900">Bill Total</span>
                      <span className="font-display font-bold text-lg text-indigo-700">
                        {formatINR(cartSummary.grandTotal, true)}
                      </span>
                    </div>
                  </div>

                  {saleError && (
                    <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                      {saleError}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={cart.length === 0}
                    onClick={handleRecordSale}
                    className="w-full py-3 px-4 rounded-lg text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 transition-colors"
                  >
                    Record Sale &amp; Create Bill
                  </button>
                </div>
              </div>
            ) : (
              <div className="max-w-xl bg-white border border-slate-200 rounded-xl p-6">
                <h3 className="font-display font-bold text-base text-slate-900">
                  Add New Stock Item to Catalog
                </h3>
                <p className="text-xs text-slate-500 mt-1 mb-5">
                  New items are added immediately to the shop&apos;s billing catalog.
                </p>

                <form onSubmit={handleStaffAddItem} className="space-y-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Item Name</label>
                    <input
                      type="text"
                      value={itemName}
                      onChange={(e) => setItemName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      required
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                      <input
                        type="text"
                        value={itemCategory}
                        onChange={(e) => setItemCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Selling Price (₹)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        min="1"
                        value={itemPrice}
                        onChange={(e) => setItemPrice(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">
                        Stock Quantity
                      </label>
                      <input
                        type="number"
                        step="0.5"
                        min="1"
                        value={itemQty}
                        onChange={(e) => setItemQty(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
                      <select
                        value={itemUnit}
                        onChange={(e) => setItemUnit(e.target.value as ProductUnit)}
                        className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {UNITS.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                  >
                    <PackagePlus className="w-4 h-4" />
                    Add Item to Catalog
                  </button>
                </form>
              </div>
            )}
          </div>
        )}

        {/* CRM & FOLLOW-UPS FOR STAFF */}
        {activeTab === 'crm' && (
          <StaffCRM
            shop={currentShop}
            staff={currentStaff}
            leads={shopCrmLeads}
            onCreateBillForClient={(client) => {
              setCustomerName(client.name);
              setCustomerPhone(client.phone);
              setSalesSubTab('record_sale');
              handleSelectTab('sales_stock');
            }}
          />
        )}

        {/* 3. MY SALARY SLIPS */}
        {activeTab === 'salary' && (
          <div className="max-w-4xl space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display font-bold text-base text-slate-900">
                  My Monthly Salary Slips
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Includes your attendance days, overtime pay, and late penalties in ₹
                </p>
              </div>

              {mySalarySlips.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No salary slips generated yet. They will appear here once approved by the shop owner.
                </div>
              ) : (
                <div className="divide-y divide-slate-200">
                  {mySalarySlips.map((slip) => (
                    <div
                      key={slip.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-3">
                          <span className="font-display font-bold text-base text-slate-900">
                            {slip.monthLabel}
                          </span>
                          <span
                            className={`text-xs font-semibold capitalize ${
                              slip.status === 'paid' ? 'text-emerald-700' : 'text-indigo-700'
                            }`}
                          >
                            {slip.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600 tabular-nums">
                          <span>Basic: {formatINR(slip.basicSalary)}</span>
                          <span>·</span>
                          <span>
                            Days: {slip.daysWorked}/{slip.workingDays}
                          </span>
                          <span>·</span>
                          <span className="text-emerald-700">
                            OT: +{formatINR(slip.overtimePayTotal)} ({slip.overtimeHoursTotal}h)
                          </span>
                          <span>·</span>
                          <span className="text-rose-700">
                            Late Penalty: -{formatINR(slip.latePenaltyTotal)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-4">
                        <div className="sm:text-right tabular-nums">
                          <div className="text-[11px] text-slate-500">Net Payable</div>
                          <div className="font-display font-bold text-lg text-emerald-700">
                            {formatINR(slip.netPayable)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => triggerPrintSalarySlip(slip, currentShop, currentStaff)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          Print Slip
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 4. STAFF PROFILE SETTINGS & DIGITAL ID CARD */}
        {activeTab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start max-w-4xl">
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200">
                <h2 className="font-display font-bold text-base text-slate-900">Profile Settings</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update your personal contact information, photo, and login password
                </p>
              </div>

              <form onSubmit={handleSaveProfile} className="p-6 space-y-5">
                <div className="flex items-center gap-4 pb-5 border-b border-slate-200">
                  <div className="w-16 h-16 rounded-full bg-indigo-100 text-indigo-800 font-display font-bold text-xl flex items-center justify-center overflow-hidden shrink-0">
                    {profPhoto ? (
                      <img src={profPhoto} alt={profName} className="w-full h-full object-cover" />
                    ) : (
                      (profName || 'S').charAt(0).toUpperCase()
                    )}
                  </div>
                  <div>
                    <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      Change Photo
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handlePhotoUpload}
                        className="hidden"
                      />
                    </label>
                    <p className="text-[11px] text-slate-500 mt-1">
                      Login ID: <span className="font-mono">{currentStaff.loginId}</span>
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={profName}
                    onChange={(e) => setProfName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone Number</label>
                  <input
                    type="tel"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm font-mono border border-slate-300 rounded-lg"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Account Password (View or Reset)
                  </label>
                  <div className="relative">
                    <input
                      type={showProfPassword ? 'text' : 'password'}
                      value={profPassword}
                      onChange={(e) => setProfPassword(e.target.value)}
                      className="w-full pl-3.5 pr-10 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowProfPassword((prev) => !prev)}
                      aria-label={showProfPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-500 hover:text-slate-900"
                    >
                      {showProfPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  <Save className="w-4 h-4" />
                  Save Profile
                </button>
              </form>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="text-xs font-bold text-slate-700">Digital Staff ID Card</div>
              <StaffIdCard shop={currentShop} staff={currentStaff} photoDataUrl={profPhoto} />
            </div>
          </div>
        )}
        </>
        )}
      </DashboardShell>

      {captureMode && (
        <LiveAttendanceCaptureModal
          mode={captureMode}
          staffName={currentStaff.name}
          onConfirm={(capture) => {
            if (captureMode === 'check_in') {
              staffCheckIn(currentShop.id, currentStaff.id, capture);
            } else {
              staffCheckOut(currentShop.id, currentStaff.id, capture);
            }
            setCaptureMode(null);
          }}
          onClose={() => setCaptureMode(null)}
        />
      )}

      {proofRecord && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-xl border border-slate-200 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-display font-bold text-base text-slate-900">
                  My Attendance Proof · {formatDateIN(proofRecord.date)}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {currentStaff.name} · Check-In &amp; Check-Out verification
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofRecordId(null)}
                aria-label="Close proof modal"
                className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 overflow-y-auto">
              <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-emerald-700">Check-In Photo</span>
                  <span className="font-mono text-slate-700">{formatTime12h(proofRecord.checkIn)}</span>
                </div>
                {proofRecord.checkInPhoto ? (
                  <img
                    src={proofRecord.checkInPhoto}
                    alt="Check-in selfie"
                    className="w-full aspect-4/3 object-cover rounded-lg border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-4/3 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    No check-in photo saved
                  </div>
                )}
                {proofRecord.checkInLocation && (
                  <div className="text-[11px] text-slate-600 space-y-1">
                    <div className="flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{proofRecord.checkInLocation.address}</span>
                    </div>
                    {!(proofRecord.checkInLocation.lat === 0 && proofRecord.checkInLocation.lng === 0) && (
                      <a
                        href={`https://www.google.com/maps?q=${proofRecord.checkInLocation.lat},${proofRecord.checkInLocation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-700 hover:underline font-medium"
                      >
                        Open in Google Maps
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>

              <div className="border border-slate-200 rounded-xl p-3 space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-indigo-700">Check-Out Photo</span>
                  <span className="font-mono text-slate-700">
                    {proofRecord.checkOut ? formatTime12h(proofRecord.checkOut) : 'Pending'}
                  </span>
                </div>
                {proofRecord.checkOutPhoto ? (
                  <img
                    src={proofRecord.checkOutPhoto}
                    alt="Check-out selfie"
                    className="w-full aspect-4/3 object-cover rounded-lg border border-slate-200"
                  />
                ) : (
                  <div className="w-full aspect-4/3 rounded-lg bg-slate-100 flex items-center justify-center text-xs text-slate-400">
                    {proofRecord.checkOut ? 'No check-out photo saved' : 'Not checked out yet'}
                  </div>
                )}
                {proofRecord.checkOutLocation && (
                  <div className="text-[11px] text-slate-600 space-y-1">
                    <div className="flex items-start gap-1">
                      <MapPin className="w-3.5 h-3.5 text-indigo-600 shrink-0 mt-0.5" />
                      <span>{proofRecord.checkOutLocation.address}</span>
                    </div>
                    {!(proofRecord.checkOutLocation.lat === 0 && proofRecord.checkOutLocation.lng === 0) && (
                      <a
                        href={`https://www.google.com/maps?q=${proofRecord.checkOutLocation.lat},${proofRecord.checkOutLocation.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-700 hover:underline font-medium"
                      >
                        Open in Google Maps
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {previewInvoice && (
        <InvoiceModal
          invoice={previewInvoice}
          shop={currentShop}
          onClose={() => setPreviewInvoice(null)}
        />
      )}
    </>
  );
}
