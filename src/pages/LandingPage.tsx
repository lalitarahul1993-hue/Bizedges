import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Factory,
  FilePlus2,
  GraduationCap,
  IndianRupee,
  KeyRound,
  Layers,
  Menu,
  MessageCircle,
  Package,
  Pill,
  Receipt,
  ReceiptIndianRupee,
  ShieldCheck,
  Smartphone,
  Stethoscope,
  Store,
  Truck,
  UserRound,
  Users,
  X,
} from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../data/demoData';
import type { BusinessCategory, PlanId } from '../types';
import { formatINR } from '../utils/formatters';
import { LoginModal } from '../components/LoginModal';
import { BrandLogo } from '../components/BrandLogo';
import { useFirebaseSync } from '../context/FirebaseSyncContext';
import { useApp } from '../context/AppContext';

const RAZORPAY_STORAGE_KEY = 'royal_bizedge_last_payment';

interface PaymentFeedbackState {
  status: 'success' | 'error';
  planId: Exclude<PlanId, 'free_trial'>;
  planName: string;
  amountInr: number;
  paymentId?: string;
  message: string;
  savedToAccount?: boolean;
}

const HERO_3D_IMAGE = '/src/assets/images/hero_3d_command_hub_1797322215029.jpg';
const FACTORY_IMAGE = '/src/assets/images/store_enterprise_factory_1797322214768.jpg';

const RETAIL_SEGMENTS: Array<{
  title: string;
  category: BusinessCategory;
  subtitle: string;
  image: string;
  points: string[];
}> = [
  {
    title: 'Kirana & General Stores',
    category: 'Kirana & General Store',
    subtitle: 'Fast daily rashan billing with weight & pack units',
    image: '/src/assets/images/store_kirana_1796738037830.jpg',
    points: [
      'Bill in kg, litre, or pack units',
      'Instant low-stock alerts for staples',
      'Send daily bills on WhatsApp',
    ],
  },
  {
    title: 'Clothing & Garment Shops',
    category: 'Clothing & Garments',
    subtitle: 'Track kurtas, sarees, and seasonal collections cleanly',
    image: '/src/assets/images/store_clothing_1796738037883.jpg',
    points: [
      '5% & 12% apparel GST slab auto-split',
      'Hide wholesale purchase rates from staff',
      'Clean A4 & 80mm thermal customer receipts',
    ],
  },
  {
    title: 'Stationery & Book Stores',
    category: 'Stationery & Books',
    subtitle: 'Manage hundreds of fast-moving SKUs without leakage',
    image: '/src/assets/images/store_stationery_1796738039218.jpg',
    points: [
      'Instant SKU search during peak rush hours',
      'Automatic stock deduction per item sold',
      'Track box vs single-piece pricing',
    ],
  },
  {
    title: 'Electronics & Hardware',
    category: 'Electronics & Hardware',
    subtitle: 'HSN-compliant tax invoices for B2B & walk-in buyers',
    image: '/src/assets/images/store_electronics_1796738039179.jpg',
    points: [
      'Toggle CGST+SGST or IGST in one click',
      'Custom warranty terms printed on every bill',
      'Monitor staff shifts & monthly payroll',
    ],
  },
];

const ENTERPRISE_MODULES = [
  {
    index: '01',
    title: 'B2B CRM & Sales Pipeline',
    description:
      'Capture corporate inquiries, track deals from Lead to Won, log follow-up calls, and convert any CRM account directly into a GST invoice.',
    icon: Briefcase,
  },
  {
    index: '02',
    title: 'Department Payroll & Overtime',
    description:
      'Configure shift check-in/out timings, late grace windows, late penalties, and hourly overtime pay with live camera selfie & GPS attendance.',
    icon: Users,
  },
  {
    index: '03',
    title: 'GST Billing & Industrial Invoicing',
    description:
      'Generate B2B CGST+SGST or IGST tax invoices and non-GST memos with HSN codes, instant A4/thermal print, and WhatsApp dispatch.',
    icon: Receipt,
  },
  {
    index: '04',
    title: 'Raw Material & Finished Stock',
    description:
      'Track inventory in pcs, kg, ton, litre, metre, roll, box, or set with real-time deduction, low-stock watchlists, and owner-only cost valuation.',
    icon: Package,
  },
  {
    index: '05',
    title: 'Vendor Directory & Purchase Orders',
    description:
      'Manage suppliers, GSTINs, payment terms, and raise Purchase Orders that automatically add received stock into your inventory.',
    icon: Truck,
  },
  {
    index: '06',
    title: 'Factory Production & Work Orders',
    description:
      'Schedule manufacturing batches across departments, monitor QC progress, and stock finished goods directly into live inventory on completion.',
    icon: Factory,
  },
];

const CA_BENEFITS = [
  {
    title: 'Client Master & Entity Profiles',
    description:
      'Keep every client’s PAN, GSTIN, TAN, Financial Year, entity type (Proprietorship, Pvt Ltd, LLP, Partnership), and monthly retainer fee organized in one searchable directory.',
    icon: Briefcase,
  },
  {
    title: 'GST, ITR, TDS & ROC Filing Tracker',
    description:
      'Assign GST-1, GST-3B, ITR, TDS, Audit, and ROC work to staff or articles. Track status from Documents Pending to Filed with automatic overdue deadline badges.',
    icon: ClipboardCheck,
  },
  {
    title: '1-Click WhatsApp Document Reminders',
    description:
      'Chase pending bank statements, sales registers, or invoices politely in one click with pre-filled WhatsApp reminder messages sent directly to your client.',
    icon: MessageCircle,
  },
  {
    title: 'Document Vault & 30-Day DSC Alerts',
    description:
      'Maintain a per-client document checklist and track Class 2/3 Digital Signature tokens with automatic red alerts for DSCs expiring within 30 days.',
    icon: KeyRound,
  },
  {
    title: 'GST Retainer Billing (SAC 998222)',
    description:
      'Issue printable A4 tax invoices for audit or monthly retainers with automatic CGST+SGST or IGST calculation, UPI details, Paid/Unpaid toggles, and WhatsApp share.',
    icon: ReceiptIndianRupee,
  },
  {
    title: 'Staff & Articleship Payroll',
    description:
      'Record daily attendance (Present, Half-Day, Absent) for tax executives, paid assistants, and article trainees with automatic pro-rata stipend and salary tracking.',
    icon: GraduationCap,
  },
];

const CLINIC_BENEFITS = [
  {
    title: 'Live OPD Token & TV Queue Display',
    description:
      'Generate sequential tokens for walk-in and booked patients, update status from Waiting to In Consultation, and project a clean fullscreen TV display in your waiting room.',
    icon: Stethoscope,
  },
  {
    title: 'Fast Digital Prescription (E-Rx) Pad',
    description:
      'Record vitals (BP, Pulse, Temp, Weight), complaints, and diagnosis in seconds. Pick common Indian medicine templates with dosage/timing and print clean A4 or A5 letterheads.',
    icon: FilePlus2,
  },
  {
    title: 'Patient Directory & EMR Timeline',
    description:
      'Search patients instantly by mobile number, name, or UHID. View allergies, chronic conditions (BP, Diabetes), and a chronological history of past visits and prescriptions.',
    icon: UserRound,
  },
  {
    title: 'In-House Pharmacy & 60-Day Expiry Alerts',
    description:
      'Manage batch numbers, MRP, purchase rate, and live stock quantities. Automatically highlight medicines expiring within 60 days or running below 10 units.',
    icon: Pill,
  },
  {
    title: '1-Click Pharmacy Deduct & OPD Billing',
    description:
      'Turn any saved E-Rx into an instant OPD + Pharmacy receipt while automatically deducting dispensed medicine quantities from stock. Track Cash, UPI, and Card collections.',
    icon: ReceiptIndianRupee,
  },
  {
    title: 'WhatsApp E-Rx & Clinic Staff Payroll',
    description:
      'Send prescriptions and follow-up dates straight to patients on WhatsApp, and track attendance and monthly salary for receptionists, nurses, and compounders.',
    icon: MessageCircle,
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { pendingGoogleRedirect, clearPendingGoogleRedirect } = useFirebaseSync();
  const { activeShop, activatePaidPlan, pushToast } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalState, setModalState] = useState<{
    open: boolean;
    tab: 'login' | 'trial';
    plan: PlanId;
    category: BusinessCategory;
    googleUser?: { email: string; displayName?: string } | null;
  }>({
    open: false,
    tab: 'trial',
    plan: 'growth',
    category: 'Kirana & General Store',
    googleUser: null,
  });
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [heroTilt, setHeroTilt] = useState<{ rx: number; ry: number }>({ rx: 0, ry: 0 });
  const [paymentFeedback, setPaymentFeedback] = useState<PaymentFeedbackState | null>(null);
  const [processingPlanId, setProcessingPlanId] = useState<PlanId | null>(null);

  useEffect(() => {
    if (!pendingGoogleRedirect) return;
    if (pendingGoogleRedirect.status === 'signed_in') {
      clearPendingGoogleRedirect();
      navigate('/admin');
    } else if (pendingGoogleRedirect.status === 'needs_onboarding' && pendingGoogleRedirect.email) {
      setModalState({
        open: true,
        tab: 'trial',
        plan: 'growth',
        category: 'Kirana & General Store',
        googleUser: {
          email: pendingGoogleRedirect.email,
          displayName: pendingGoogleRedirect.displayName,
        },
      });
      clearPendingGoogleRedirect();
    }
  }, [pendingGoogleRedirect, clearPendingGoogleRedirect, navigate]);

  const openModal = (
    tab: 'login' | 'trial',
    plan: PlanId = 'growth',
    category: BusinessCategory = 'Kirana & General Store'
  ) => {
    setModalState({ open: true, tab, plan, category, googleUser: null });
  };

  const handleRazorpayCheckout = (plan: (typeof SUBSCRIPTION_PLANS)[number]) => {
    if (plan.id === 'free_trial') {
      openModal('trial', 'free_trial', 'Kirana & General Store');
      return;
    }

    const paidPlanId = plan.id;
    const razorpayKey = import.meta.env.VITE_RAZORPAY_KEY_ID?.trim();

    if (!razorpayKey) {
      const msg =
        'Payment gateway key (VITE_RAZORPAY_KEY_ID) is not configured yet. Please add your Razorpay Key ID in environment variables and try again.';
      setPaymentFeedback({
        status: 'error',
        planId: paidPlanId,
        planName: plan.name,
        amountInr: plan.priceMonthly,
        message: msg,
      });
      pushToast('Razorpay key missing — payment could not be started.', 'error');
      return;
    }

    if (!window.Razorpay) {
      const msg =
        'Unable to load Razorpay Checkout right now. Please check your internet connection or disable ad-blockers and try again.';
      setPaymentFeedback({
        status: 'error',
        planId: paidPlanId,
        planName: plan.name,
        amountInr: plan.priceMonthly,
        message: msg,
      });
      pushToast('Razorpay checkout script failed to load.', 'error');
      return;
    }

    const amountInPaise = Math.round(plan.priceMonthly * 100);
    setProcessingPlanId(paidPlanId);

    try {
      const rzp = new window.Razorpay({
        key: razorpayKey,
        amount: amountInPaise,
        currency: 'INR',
        name: 'Royal BizEdge',
        description: `${plan.name} Plan — Monthly Subscription (₹${plan.priceMonthly})`,
        prefill: activeShop
          ? {
              name: activeShop.ownerName,
              email: activeShop.ownerEmail,
              contact: activeShop.phone,
            }
          : undefined,
        notes: {
          planId: paidPlanId,
          planName: plan.name,
          amountInr: String(plan.priceMonthly),
          ...(activeShop ? { shopId: activeShop.id } : {}),
        },
        theme: {
          color: '#0EA5E9',
        },
        modal: {
          escape: true,
          backdropclose: false,
          ondismiss: () => {
            setProcessingPlanId(null);
            setPaymentFeedback({
              status: 'error',
              planId: paidPlanId,
              planName: plan.name,
              amountInr: plan.priceMonthly,
              message:
                'Payment popup was closed before completion. No amount was deducted and your plan was not changed.',
            });
            pushToast('Payment cancelled.', 'info');
          },
        },
        handler: (response) => {
          setProcessingPlanId(null);
          const paymentId = response.razorpay_payment_id;
          const paymentRecord = {
            planId: paidPlanId,
            planName: plan.name,
            amountInr: plan.priceMonthly,
            paymentId,
            paidAt: new Date().toISOString(),
            shopId: activeShop?.id || null,
          };

          try {
            window.localStorage.setItem(RAZORPAY_STORAGE_KEY, JSON.stringify(paymentRecord));
          } catch {
            // Ignore localStorage quota/privacy errors gracefully
          }

          if (activeShop) {
            activatePaidPlan(activeShop.id, paidPlanId, paymentId);
          } else {
            pushToast(`Payment successful! ID: ${paymentId}`, 'success');
          }

          setPaymentFeedback({
            status: 'success',
            planId: paidPlanId,
            planName: plan.name,
            amountInr: plan.priceMonthly,
            paymentId,
            savedToAccount: Boolean(activeShop),
            message: activeShop
              ? `Your ${plan.name} Plan is now active and saved to your account.`
              : `Your ${plan.name} Plan payment is recorded. Sign in or create your workspace to start using your plan immediately.`,
          });
        },
      });

      rzp.on('payment.failed', (failure) => {
        setProcessingPlanId(null);
        const desc =
          failure?.error?.description ||
          'The payment could not be completed. Please try again or use another payment method.';
        setPaymentFeedback({
          status: 'error',
          planId: paidPlanId,
          planName: plan.name,
          amountInr: plan.priceMonthly,
          message: desc,
        });
        pushToast(`Payment failed: ${desc}`, 'error');
      });

      rzp.open();
    } catch {
      setProcessingPlanId(null);
      setPaymentFeedback({
        status: 'error',
        planId: paidPlanId,
        planName: plan.name,
        amountInr: plan.priceMonthly,
        message: 'Something went wrong while opening Razorpay Checkout. Please try again.',
      });
      pushToast('Could not open Razorpay Checkout.', 'error');
    }
  };

  const handleHeroPointerMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setHeroTilt({
      rx: Math.round(-py * 11 * 10) / 10,
      ry: Math.round(px * 13 * 10) / 10,
    });
  };

  const resetHeroTilt = () => setHeroTilt({ rx: 0, ry: 0 });

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 overflow-x-clip">
      {/* Top Bar Contract: 1-row, 3 zones */}
      <header className="sticky top-0 z-40 bg-[#030712]/90 backdrop-blur-md border-b border-sky-400/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand wordmark + logo */}
          <a
            href="#top"
            aria-label="Royal BizEdge Home"
            className="inline-flex items-center whitespace-nowrap shrink-0"
          >
            <BrandLogo variant="dark" size="md" />
          </a>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300">
            <a
              href="#enterprise"
              className="hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Companies &amp; Factories
            </a>
            <a
              href="#features"
              className="hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#industries"
              className="hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Industries
            </a>
            <a
              href="#pricing"
              className="hover:text-sky-400 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openModal('login', 'growth', 'Kirana & General Store')}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Login / Sign Up
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-slate-200 hover:bg-white/10 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-sky-400/15 bg-[#060D1A] px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5 text-sm font-medium text-slate-200">
              <a href="#enterprise" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Companies &amp; Factories
              </a>
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Capabilities
              </a>
              <a href="#industries" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Industries
              </a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-1.5">
                Pricing
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                openModal('login', 'growth', 'Kirana & General Store');
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg"
            >
              Login / Sign Up
            </button>
          </div>
        )}
      </header>

      {/* 3D Spatial Hero Section — Sky-Blue + Obsidian Black */}
      <section
        id="top"
        className="relative pt-14 pb-16 lg:pt-20 lg:pb-24 border-b border-sky-400/15 overflow-hidden"
      >
        {/* Atmospheric sky-blue illumination over deep black + perspective grid floor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 65% 55% at 72% 28%, rgba(14, 165, 233, 0.24) 0%, rgba(2, 132, 199, 0.08) 42%, transparent 72%), radial-gradient(ellipse 50% 45% at 15% 15%, rgba(56, 189, 248, 0.14) 0%, transparent 65%)',
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-72 sky-grid-floor opacity-70"
          style={{
            maskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,0.9), transparent)',
          }}
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-sky-400 tracking-wide mb-4">
                Royal BizEdge · Retail · Companies &amp; Factories · CA &amp; Tax · Doctors &amp; Clinics
              </p>

              <h1
                className="font-display font-extrabold text-white tracking-tight leading-[1.08] [text-wrap:balance]"
                style={{ fontSize: 'clamp(2.25rem, 4.1vw, 3.75rem)' }}
              >
                Next-Gen 3D Business Command for{' '}
                <span className="bg-gradient-to-r from-sky-300 via-sky-400 to-cyan-200 bg-clip-text text-transparent">
                  Shops, Firms &amp; Clinics
                </span>
              </h1>

              <p className="mt-6 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl tracking-[0.01em]">
                Run GST and non-GST billing, B2B CRM pipelines, raw-material and retail stock,
                purchase orders, factory work batches, and live photo + GPS staff payroll from one
                unified platform built for Indian businesses.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => openModal('trial', 'free_trial', 'Kirana & General Store')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-all shadow-[0_12px_32px_-8px_rgba(56,189,248,0.65)] whitespace-nowrap"
                >
                  Start Free for 1 Week
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openModal('trial', 'free_trial', 'Company, SME & Factory')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 text-sm font-semibold text-sky-200 bg-sky-950/60 border border-sky-400/35 hover:border-sky-300 hover:bg-sky-900/50 rounded-lg transition-all whitespace-nowrap"
                >
                  <Factory className="w-4 h-4 text-sky-400" />
                  Company / Factory Setup
                </button>
              </div>

              <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-400">
                <span>CRM &amp; Purchase Orders</span>
                <span aria-hidden="true">·</span>
                <span>Live Photo &amp; GPS Payroll</span>
                <span aria-hidden="true">·</span>
                <span>Thermal &amp; A4 GST Print</span>
              </div>
            </div>

            {/* Right Interactive 3D Visual Stage */}
            <div
              className="lg:col-span-6 perspective-stage flex items-center"
              onMouseMove={handleHeroPointerMove}
              onMouseLeave={resetHeroTilt}
            >
              <div
                className="w-full preserve-3d rounded-2xl surface-3d p-3 sm:p-4"
                style={{
                  transform: `rotateX(${heroTilt.rx}deg) rotateY(${heroTilt.ry}deg)`,
                  transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                <div className="relative aspect-[16/10] rounded-xl overflow-hidden bg-black border border-sky-400/20">
                  {failedImages['hero3d'] ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-sky-950 via-slate-950 to-black p-6 text-center">
                      <Layers className="w-12 h-12 text-sky-400 mb-3" />
                      <div className="font-display font-bold text-lg text-white">
                        Royal BizEdge 3D Enterprise Core
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        Unified Retail, Corporate CRM &amp; Factory Operations
                      </p>
                    </div>
                  ) : (
                    <img
                      src={HERO_3D_IMAGE}
                      alt="Royal BizEdge 3D interconnected enterprise, factory and retail operations core"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((p) => ({ ...p, hero3d: true }))}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030712]/80 via-transparent to-sky-400/5" />
                </div>

                {/* Connected 3D Platform Layers Strip */}
                <div className="mt-3.5 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                  {[
                    { label: 'Billing', sub: 'GST / Memo' },
                    { label: 'CRM', sub: 'B2B Deals' },
                    { label: 'Stock', sub: 'Auto Sync' },
                    { label: 'Payroll', sub: 'GPS + OT' },
                    { label: 'Factory', sub: 'PO & Batch' },
                  ].map((node) => (
                    <div
                      key={node.label}
                      className="rounded-lg bg-[#071122] border border-sky-400/15 px-2.5 py-2"
                    >
                      <div className="font-display font-bold text-xs text-sky-300">
                        {node.label}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">{node.sub}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Full-width 4-column quantitative proof strip */}
          <div className="mt-14 pt-8 border-t border-sky-400/15 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-sky-300 tabular-nums">
                12 sec
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Average GST or non-GST invoice generation time
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-white tabular-nums">
                6-in-1
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Billing, CRM, Stock, Vendors, Factory &amp; Payroll
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-sky-300 tabular-nums">
                Live GPS
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Camera photo &amp; location verified shift attendance
              </div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl sm:text-3xl text-white tabular-nums">
                ₹1,499/mo
              </div>
              <div className="text-xs text-slate-400 mt-1">
                Starts with 25 staff seats · scales to Unlimited
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SPECIAL CATEGORY SPOTLIGHT: Companies, SMEs & Factories */}
      <section
        id="enterprise"
        className="relative py-16 lg:py-24 border-b border-sky-400/15"
        style={{
          background:
            'linear-gradient(180deg, #040B18 0%, #030712 100%)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch mb-12">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-sky-400 mb-3">
                Dedicated Special Category · Small Companies · Enterprises · Factories
              </p>
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight leading-tight [text-wrap:balance]">
                Enterprise &amp; Factory Operating Suite
              </h2>
              <p className="mt-4 text-base text-slate-300 leading-relaxed">
                Built specifically for small &amp; large companies, wholesalers, and manufacturing
                units. Onboard under the <strong className="text-sky-300">Company, SME &amp; Factory</strong>{' '}
                category to unlock full B2B CRM, Vendor Purchase Orders, Factory Work Orders,
                department-wise shift payroll, overtime automation, and GST billing in one workspace.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => openModal('trial', 'pro', 'Company, SME & Factory')}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  Onboard Company / Factory
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => openModal('login', 'pro', 'Company, SME & Factory')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-200 border border-sky-400/30 hover:border-sky-300 hover:bg-white/5 rounded-lg transition-colors whitespace-nowrap"
                >
                  Existing Company Login
                </button>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="h-full rounded-2xl surface-3d p-3">
                <div className="relative h-full min-h-[260px] rounded-xl overflow-hidden bg-slate-950 border border-sky-400/20">
                  {failedImages['factory'] ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-sky-950 to-black p-6 text-center">
                      <Factory className="w-10 h-10 text-sky-400 mb-2" />
                      <span className="font-display font-bold text-white">
                        Company, SME &amp; Factory Suite
                      </span>
                    </div>
                  ) : (
                    <img
                      src={FACTORY_IMAGE}
                      alt="Modern Indian factory production floor and corporate glass management offices"
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((p) => ({ ...p, factory: true }))}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030712]/85 via-[#030712]/20 to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-200">
                    <span className="font-display font-bold text-white text-sm">
                      Special Category: Company, SME &amp; Factory
                    </span>
                    <span className="text-sky-300 font-medium">
                      CRM · Vendors · Production · Payroll · Billing
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Professional Enterprise Modules in 3D Elevated Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {ENTERPRISE_MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.index}
                  className="surface-3d rounded-xl p-6 hover:-translate-y-1 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="font-mono text-xs font-semibold text-sky-400">
                        {mod.index}. Module
                      </span>
                      <Icon className="w-5 h-5 text-sky-400" />
                    </div>
                    <h3 className="font-display font-bold text-lg text-white">{mod.title}</h3>
                    <p className="text-sm text-slate-300 mt-2 leading-relaxed">{mod.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* DEDICATED PROFESSIONAL SUITES: CA & Tax Consultants + Doctors & Clinics */}
      <section
        id="professionals"
        className="relative py-16 lg:py-24 border-b border-sky-400/15 overflow-hidden"
        style={{
          background:
            'radial-gradient(ellipse 55% 45% at 15% 30%, rgba(245, 158, 11, 0.08) 0%, transparent 65%), radial-gradient(ellipse 55% 45% at 85% 70%, rgba(16, 185, 129, 0.08) 0%, transparent 65%), #030712',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-sky-400 mb-2">
              Dedicated Practice Workspaces · Zero Clutter
            </p>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight leading-tight [text-wrap:balance]">
              Purpose-Built Software for CA Firms &amp; Medical Clinics
            </h2>
            <p className="text-slate-300 mt-3 text-base leading-relaxed">
              Simply choose <strong className="text-amber-300">CA &amp; Tax Consultant</strong> or{' '}
              <strong className="text-emerald-300">Doctor &amp; Clinic</strong> during sign-up. Your
              account automatically opens a dedicated, locked workspace crafted specifically for your
              daily workflow—no unrelated retail menus or clutter.
            </p>
          </div>

          {/* 1. CA & Tax Consultant Benefits Block */}
          <div className="surface-3d rounded-2xl p-6 sm:p-8 lg:p-10 border-amber-400/25">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-amber-400/15">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-amber-300 mb-2">
                  <Briefcase className="w-4 h-4 text-amber-400" />
                  Category: CA &amp; Tax Consultant
                </div>
                <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  Run Your Entire CA &amp; Tax Practice Without Missed Deadlines
                </h3>
                <p className="text-sm sm:text-base text-slate-300 mt-2.5 leading-relaxed">
                  Stop juggling Excel sheets for GST dates, WhatsApp chats for bank statements, and
                  manual word docs for retainer bills. Manage every client, compliance return, DSC
                  token expiry, and article trainee stipend from one royal dark dashboard.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openModal('trial', 'free_trial', 'CA & Tax Consultant')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
              >
                Start Free CA Trial
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {CA_BENEFITS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl bg-[#050C1B]/90 border border-amber-400/15 hover:border-amber-400/40 p-5 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-xs font-semibold text-amber-400">
                        0{idx + 1}
                      </span>
                      <Icon className="w-5 h-5 text-amber-400" />
                    </div>
                    <h4 className="font-display font-bold text-base text-white">{item.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 2. Doctor & Clinic Benefits Block */}
          <div className="surface-3d rounded-2xl p-6 sm:p-8 lg:p-10 border-emerald-400/25">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8 pb-6 border-b border-emerald-400/15">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase tracking-wider text-emerald-300 mb-2">
                  <Stethoscope className="w-4 h-4 text-emerald-400" />
                  Category: Doctor &amp; Clinic
                </div>
                <h3 className="font-display font-extrabold text-2xl sm:text-3xl text-white">
                  Faster Consultations, Organized EMR &amp; Zero Pharmacy Losses
                </h3>
                <p className="text-sm sm:text-base text-slate-300 mt-2.5 leading-relaxed">
                  Give patients a modern clinic experience from the moment they walk in. Manage
                  live OPD tokens with a TV screen, write printed A4/A5 digital prescriptions in
                  under 30 seconds, stop medicine expiry losses, and track daily clinic collections
                  effortlessly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openModal('trial', 'free_trial', 'Doctor & Clinic')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
              >
                Start Free Clinic Trial
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {CLINIC_BENEFITS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-xl bg-[#050C1B]/90 border border-emerald-400/15 hover:border-emerald-400/40 p-5 transition-colors"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-xs font-semibold text-emerald-400">
                        0{idx + 1}
                      </span>
                      <Icon className="w-5 h-5 text-emerald-400" />
                    </div>
                    <h4 className="font-display font-bold text-base text-white">{item.title}</h4>
                    <p className="text-xs sm:text-sm text-slate-300 mt-2 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Core Platform Capabilities Bento Grid */}
      <section id="features" className="py-16 lg:py-24 border-b border-sky-400/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-sky-400 mb-2">Platform Architecture</p>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight [text-wrap:balance]">
              Engineered for Daily Speed and Owner-Level Control
            </h2>
            <p className="text-slate-300 mt-3 text-base">
              Every counter bill, stock purchase, CRM follow-up, and shift attendance stamp stays
              synchronized in real time with zero manual reconciliation.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            <div className="md:col-span-4 surface-3d rounded-xl p-6 sm:p-7 hover:-translate-y-1 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono font-semibold text-sky-400">01. Billing Engine</span>
                  <Receipt className="w-5 h-5 text-sky-400" />
                </div>
                <h3 className="font-display font-bold text-xl text-white">
                  Smart GST &amp; Non-GST Billing with Real Printing
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed max-w-xl">
                  Toggle full HSN Tax Invoices (automatic CGST + SGST or IGST calculation) or clean
                  non-GST estimates in one click. Pick clients directly from CRM, print on 80mm
                  thermal rolls or A4 sheets, or dispatch directly on WhatsApp.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-sky-400/15 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-400">
                <span>0% / 5% / 12% / 18% / 28% GST Slabs</span>
                <span>·</span>
                <span>Auto Stock Deduction</span>
                <span>·</span>
                <span>CRM Client Quick-Fill</span>
              </div>
            </div>

            <div className="md:col-span-2 surface-3d rounded-xl p-6 sm:p-7 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-semibold text-sky-400">02. Attendance</span>
                <Users className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-display font-bold text-lg text-white">
                Live Photo &amp; GPS Verification
              </h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Attendance is strictly manual by staff using a live camera selfie and GPS stamp.
                Shift late penalties and hourly overtime feed straight into printable salary slips.
              </p>
            </div>

            <div className="md:col-span-2 surface-3d rounded-xl p-6 sm:p-7 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-semibold text-sky-400">03. Privacy</span>
                <ShieldCheck className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-display font-bold text-lg text-white">
                Owner-Only Cost &amp; Profit Lock
              </h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Wholesale purchase prices, total warehouse valuation, and daily net profit margins
                remain completely invisible to staff logins.
              </p>
            </div>

            <div className="md:col-span-2 surface-3d rounded-xl p-6 sm:p-7 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-semibold text-sky-400">04. Supply Chain</span>
                <Building2 className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-display font-bold text-lg text-white">
                Purchase &amp; Production Sync
              </h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Receive supplier Purchase Orders or complete factory Work Orders and watch live
                stock quantities increment automatically without double entry.
              </p>
            </div>

            <div className="md:col-span-2 surface-3d rounded-xl p-6 sm:p-7 hover:-translate-y-1">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-semibold text-sky-400">05. Anywhere</span>
                <Smartphone className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="font-display font-bold text-lg text-white">
                Desktop &amp; Mobile Counter Ready
              </h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Manage shop counters, factory floors, and sales reps from phones, tablets, or
                desktop billing stations with clean Back navigation everywhere.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Who It's For — All 5 Business Categories */}
      <section
        id="industries"
        className="py-16 lg:py-24 border-b border-sky-400/15"
        style={{ background: 'linear-gradient(180deg, #030712 0%, #050E1E 100%)' }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <p className="text-sm font-medium text-sky-400 mb-2">Industries Supported</p>
            <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight [text-wrap:balance]">
              Tailored for Every Retail Shop, Company &amp; Factory
            </h2>
            <p className="text-slate-300 mt-3 text-base">
              Choose your business category during sign-up to activate the exact units, workflows,
              and modules suited to your operations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {RETAIL_SEGMENTS.map((seg) => (
              <div
                key={seg.title}
                className="surface-3d rounded-xl overflow-hidden flex flex-col hover:-translate-y-1"
              >
                <div className="aspect-[4/3] bg-slate-950 overflow-hidden relative">
                  {failedImages[seg.title] ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-sky-950 to-slate-950 p-4 text-center">
                      <Store className="w-8 h-8 text-sky-400 mb-2" />
                      <span className="text-xs font-semibold text-slate-200">{seg.title}</span>
                    </div>
                  ) : (
                    <img
                      src={seg.image}
                      alt={seg.title}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [seg.title]: true }))}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050A14]/75 via-transparent to-transparent" />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="font-display font-bold text-base text-white">{seg.title}</h3>
                    <p className="text-xs text-slate-400 mt-1">{seg.subtitle}</p>
                    <ul className="mt-4 space-y-2 text-xs text-slate-300">
                      {seg.points.map((pt) => (
                        <li key={pt} className="flex items-start gap-2">
                          <Check className="w-3.5 h-3.5 text-sky-400 mt-0.5 shrink-0" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <button
                    type="button"
                    onClick={() => openModal('trial', 'growth', seg.category)}
                    className="mt-5 w-full py-2 px-3 text-xs font-semibold text-sky-300 bg-sky-400/10 hover:bg-sky-400/20 border border-sky-400/25 rounded-lg transition-colors"
                  >
                    Start as {seg.category.split(' ')[0]} Store
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* 5th Special Category Wide Banner Card */}
          <div className="mt-6 surface-3d rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 border-sky-400/35">
            <div className="max-w-2xl">
              <div className="text-xs font-mono font-semibold text-sky-400 mb-1.5">
                Special Category · Companies, SMEs &amp; Manufacturing Units
              </div>
              <h3 className="font-display font-extrabold text-xl sm:text-2xl text-white">
                Company, SME &amp; Factory Enterprise Edition
              </h3>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                Includes everything in Retail plus dedicated B2B CRM Lead &amp; Deal Pipeline,
                Vendor Directory, Purchase Orders with automatic stock-in, Factory Production Work
                Orders, multi-department staff shifts, late penalties, and hourly overtime payroll.
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => openModal('trial', 'pro', 'Company, SME & Factory')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap"
              >
                Select Company / Factory
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          {/* Professional Practice Cards (CA & Tax + Doctor & Clinic) */}
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="surface-3d rounded-2xl p-6 sm:p-7 border-amber-400/30 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-amber-300 mb-1.5">
                  <Briefcase className="w-4 h-4 text-amber-400" />
                  CA &amp; Tax Consultant Edition
                </div>
                <h3 className="font-display font-extrabold text-xl text-white">
                  Chartered Accountants, Tax Advisors &amp; GST Practitioners
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                  Complete client master, GST/ITR/TDS/ROC filing tracker with 1-click WhatsApp
                  reminders, document vault, 30-day DSC expiry alerts, SAC 998222 retainer billing,
                  and articleship payroll.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => openModal('trial', 'free_trial', 'CA & Tax Consultant')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  Select CA &amp; Tax Consultant
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="surface-3d rounded-2xl p-6 sm:p-7 border-emerald-400/30 flex flex-col justify-between gap-5">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono font-semibold text-emerald-300 mb-1.5">
                  <Stethoscope className="w-4 h-4 text-emerald-400" />
                  Doctor &amp; Clinic Edition
                </div>
                <h3 className="font-display font-extrabold text-xl text-white">
                  Doctors, Polyclinics, Dental &amp; Family Healthcare Centers
                </h3>
                <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                  Patient EMR timeline, live OPD token queue with TV display, printable A4/A5 E-Rx
                  pad with WhatsApp sharing, 60-day pharmacy expiry alerts, instant billing, and
                  clinic staff payroll.
                </p>
              </div>
              <div>
                <button
                  type="button"
                  onClick={() => openModal('trial', 'free_trial', 'Doctor & Clinic')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 rounded-lg transition-colors whitespace-nowrap"
                >
                  Select Doctor &amp; Clinic
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Subscription Pricing Section (Exact ₹1,499 / ₹1,799 / ₹1,999 plans) */}
      <section id="pricing" className="py-16 lg:py-24 border-b border-sky-400/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-sky-400 mb-2">Transparent INR Plans</p>
              <h2 className="font-display font-extrabold text-2xl sm:text-4xl text-white tracking-tight">
                Simple Monthly Pricing for Shops &amp; Enterprises
              </h2>
              <p className="text-slate-300 mt-3 text-base">
                Start with a <strong className="text-sky-300">Free for 1 Week</strong> trial or
                pick the staff capacity that fits your business today and upgrade anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={() => openModal('trial', 'free_trial', 'Kirana & General Store')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-sky-200 bg-sky-950/70 border border-sky-400/40 hover:border-sky-300 hover:bg-sky-900/60 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
            >
              Try Free for 1 Week (₹0)
              <ArrowRight className="w-4 h-4 text-sky-400" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-2xl p-7 flex flex-col justify-between transition-all hover:-translate-y-1 ${
                  plan.highlighted
                    ? 'surface-3d border-sky-400/60 shadow-[0_24px_60px_-15px_rgba(14,165,233,0.32)]'
                    : 'surface-3d'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-bold text-xl text-white">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="text-xs font-semibold text-sky-400">Most Popular</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-1">{plan.tagline}</p>

                  <div className="mt-5 pb-5 border-b border-sky-400/15 flex items-baseline gap-1 tabular-nums">
                    <span className="font-display font-extrabold text-4xl text-white">
                      {formatINR(plan.priceMonthly)}
                    </span>
                    <span className="text-sm text-slate-400">/month</span>
                  </div>

                  <div className="py-3 border-b border-white/10 flex items-center justify-between text-xs text-slate-300 tabular-nums">
                    <span>
                      Inventory: <strong className="text-white">{plan.maxProducts}</strong>
                    </span>
                    <span>
                      Staff Limit:{' '}
                      <strong className="text-sky-300">
                        {plan.maxStaff === 'Unlimited' ? 'Unlimited Staff' : `${plan.maxStaff} Staff`}
                      </strong>
                    </span>
                  </div>

                  <ul className="mt-5 space-y-2.5 text-sm text-slate-300">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-sky-400 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={processingPlanId === plan.id}
                  onClick={() => handleRazorpayCheckout(plan)}
                  className={`mt-8 w-full py-3 px-4 rounded-lg text-sm font-bold transition-colors disabled:opacity-60 disabled:cursor-not-allowed ${
                    plan.highlighted
                      ? 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                      : 'bg-white/5 border border-sky-400/30 hover:border-sky-300 hover:bg-sky-400/10 text-white'
                  }`}
                >
                  {processingPlanId === plan.id
                    ? 'Opening Checkout...'
                    : `Choose ${plan.name} Plan`}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Obsidian Footer */}
      <footer className="bg-[#02050C] text-slate-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-sky-400/15">
            <div className="md:col-span-5">
              <BrandLogo variant="dark" size="sm" />
              <p className="text-sm text-slate-400 mt-3 max-w-md leading-relaxed">
                Royal BizEdge — Smart GST billing, B2B CRM, automatic stock &amp; vendor purchase
                orders, factory production batches, and live photo/GPS staff payroll for Indian
                retail shops, companies, and factories.
              </p>
            </div>

            <div className="md:col-span-2">
              <div className="text-sm font-semibold text-white mb-3">Platform</div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <a href="#enterprise" className="hover:text-sky-300 transition-colors">
                    Companies &amp; Factories
                  </a>
                </li>
                <li>
                  <a href="#professionals" className="hover:text-sky-300 transition-colors">
                    CA &amp; Tax / Clinics
                  </a>
                </li>
                <li>
                  <a href="#features" className="hover:text-sky-300 transition-colors">
                    Capabilities
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-sky-300 transition-colors">
                    Pricing in INR
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openModal('login', 'growth', 'Kirana & General Store')}
                    className="hover:text-sky-300 transition-colors"
                  >
                    Dashboard Login
                  </button>
                </li>
              </ul>
            </div>

            <div className="md:col-span-2">
              <div className="text-sm font-semibold text-white mb-3">Legal &amp; Policies</div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <Link to="/privacy-policy" className="hover:text-sky-300 transition-colors">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms-and-conditions" className="hover:text-sky-300 transition-colors">
                    Terms &amp; Conditions
                  </Link>
                </li>
                <li>
                  <Link to="/refund-policy" className="hover:text-sky-300 transition-colors">
                    Refund Policy
                  </Link>
                </li>
                <li>
                  <Link to="/contact-us" className="hover:text-sky-300 transition-colors">
                    Contact Us
                  </Link>
                </li>
              </ul>
            </div>

            <div className="md:col-span-3">
              <div className="text-sm font-semibold text-white mb-3">Client Support</div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <a
                    href="mailto:royalbizedge@gmail.com"
                    className="hover:text-sky-300 transition-colors"
                  >
                    royalbizedge@gmail.com
                  </a>
                </li>
                <li className="tabular-nums">
                  <a href="tel:+918447100282" className="hover:text-sky-300 transition-colors">
                    +91 8447100282
                  </a>
                  ,{' '}
                  <a href="tel:+919953018034" className="hover:text-sky-300 transition-colors">
                    +91 9953018034
                  </a>
                </li>
                <li className="leading-relaxed">
                  Royal BizEdge Technologies
                  <br />
                  G-435 Old Seemapuri, Delhi 110095, India
                </li>
                <li className="inline-flex items-center gap-1 text-xs text-sky-400 pt-1">
                  <IndianRupee className="w-3.5 h-3.5" />
                  100% GST Ready Enterprise Software
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div>
              © {new Date().getFullYear()} Royal BizEdge Technologies. All rights reserved.
            </div>
            <div>Built for Indian Shops, Companies &amp; Factories</div>
          </div>
        </div>
      </footer>

      {paymentFeedback && (
        <div className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white text-slate-900 w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    paymentFeedback.status === 'success'
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-rose-100 text-rose-700'
                  }`}
                >
                  {paymentFeedback.status === 'success' ? (
                    <CheckCircle2 className="w-5 h-5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <h3 className="font-display font-bold text-lg text-slate-900">
                    {paymentFeedback.status === 'success'
                      ? 'Payment Successful'
                      : 'Payment Not Completed'}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {paymentFeedback.planName} Plan · {formatINR(paymentFeedback.amountInr)}/month
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setPaymentFeedback(null)}
                aria-label="Close payment status"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{paymentFeedback.message}</p>

            {paymentFeedback.paymentId && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 text-xs space-y-1">
                <div className="text-emerald-800 font-medium">Razorpay Payment ID</div>
                <div className="font-mono font-bold text-emerald-950 break-all">
                  {paymentFeedback.paymentId}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              {paymentFeedback.status === 'success' ? (
                paymentFeedback.savedToAccount ? (
                  <button
                    type="button"
                    onClick={() => {
                      setPaymentFeedback(null);
                      navigate('/admin');
                    }}
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
                  >
                    Go to Dashboard
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const planId = paymentFeedback.planId;
                      setPaymentFeedback(null);
                      openModal(
                        'trial',
                        planId,
                        planId === 'pro' ? 'Company, SME & Factory' : 'Kirana & General Store'
                      );
                    }}
                    className="px-4 py-2.5 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
                  >
                    Continue to Workspace
                  </button>
                )
              ) : null}
              <button
                type="button"
                onClick={() => setPaymentFeedback(null)}
                className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {modalState.open && (
        <LoginModal
          initialTab={modalState.tab}
          initialPlan={modalState.plan}
          initialCategory={modalState.category}
          initialGoogleUser={modalState.googleUser || null}
          onClose={() => setModalState((s) => ({ ...s, open: false, googleUser: null }))}
        />
      )}
    </div>
  );
}
