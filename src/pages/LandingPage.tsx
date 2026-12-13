import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  IndianRupee,
  Menu,
  Package,
  Receipt,
  Smartphone,
  Store,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { SUBSCRIPTION_PLANS } from '../data/demoData';
import type { PlanId } from '../types';
import { useApp } from '../context/AppContext';
import { formatINR } from '../utils/formatters';
import { LoginModal } from '../components/LoginModal';
import { BrandLogo } from '../components/BrandLogo';

const RETAIL_SEGMENTS = [
  {
    title: 'Kirana & General Stores',
    subtitle: 'Fast daily rashan billing with weight & pack units',
    image: '/src/assets/images/store_kirana_1796738037830.jpg',
    points: ['Bill in kg, litre, or pack units', 'Instant low-stock alerts for staples', 'Send daily khata & bills on WhatsApp'],
  },
  {
    title: 'Clothing & Garment Shops',
    subtitle: 'Track kurtas, sarees, and seasonal inventory cleanly',
    image: '/src/assets/images/store_clothing_1796738037883.jpg',
    points: ['5% & 12% apparel GST slab auto-split', 'Hide wholesale purchase rates from staff', 'Clean A4 & thermal customer receipts'],
  },
  {
    title: 'Stationery & Book Stores',
    subtitle: 'Manage hundreds of low-ticket SKUs without leakage',
    image: '/src/assets/images/store_stationery_1796738039218.jpg',
    points: ['Quick SKU search at school-rush hours', 'Automatic stock deduction per item sold', 'Track box vs single-piece pricing'],
  },
  {
    title: 'Electronics & Hardware',
    subtitle: 'HSN-compliant tax invoices for B2B & walk-in buyers',
    image: '/src/assets/images/store_electronics_1796738039179.jpg',
    points: ['Toggle CGST+SGST or IGST in one click', 'Custom warranty footer printed on every bill', 'Monitor staff attendance & monthly payroll'],
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { quickLoginDemo } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [modalState, setModalState] = useState<{ open: boolean; tab: 'login' | 'trial'; plan: PlanId }>({
    open: false,
    tab: 'login',
    plan: 'growth',
  });
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const enterDemoRole = (role: 'super_admin' | 'admin' | 'staff') => {
    quickLoginDemo(role);
    if (role === 'super_admin') navigate('/super-admin');
    else if (role === 'admin') navigate('/admin');
    else navigate('/staff');
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      {/* Top Bar Contract: Single row, 3 zones */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Brand logo */}
          <a
            href="#top"
            aria-label="BizEdge Home"
            className="inline-flex items-center whitespace-nowrap shrink-0"
          >
            <BrandLogo size="md" />
          </a>

          {/* Zone 2: 4 single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#features"
              className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              Features
            </a>
            <a
              href="#how-it-works"
              className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              How It Works
            </a>
            <a
              href="#who-its-for"
              className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              Who It&apos;s For
            </a>
            <a
              href="#pricing"
              className="hover:text-indigo-700 transition-colors whitespace-nowrap shrink-0"
            >
              Pricing
            </a>
          </nav>

          {/* Zone 3: 1 primary CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setModalState({ open: true, tab: 'login', plan: 'growth' })}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Login / Start Free Trial
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-lg"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col space-y-2.5 text-sm font-medium text-slate-700">
              <a href="#features" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Features
              </a>
              <a href="#how-it-works" onClick={() => setMobileMenuOpen(false)} className="py-1">
                How It Works
              </a>
              <a href="#who-its-for" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Who It&apos;s For
              </a>
              <a href="#pricing" onClick={() => setMobileMenuOpen(false)} className="py-1">
                Pricing
              </a>
            </div>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setModalState({ open: true, tab: 'login', plan: 'growth' });
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-indigo-700 rounded-lg"
            >
              Login / Start Free Trial
            </button>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section id="top" className="pt-14 pb-16 lg:pt-24 lg:pb-24 bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center">
            <p className="text-sm font-medium text-indigo-700 mb-4">
              Built for Indian Kirana, Garment, Stationery &amp; Retail Counters
            </p>
            <h1
              className="font-display font-extrabold text-slate-900 tracking-tight leading-[1.12] [text-wrap:balance]"
              style={{ fontSize: 'clamp(2.25rem, 4.2vw, 3.75rem)' }}
            >
              Smart Billing, Stock &amp; Staff Management for Every Indian Dukaan
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Create GST or non-GST customer bills in seconds, deduct stock automatically on every
              sale, share receipts on WhatsApp, and track staff attendance and salary slips from one
              simple workspace.
            </p>

            <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
              <button
                type="button"
                onClick={() => setModalState({ open: true, tab: 'trial', plan: 'growth' })}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap"
              >
                Start Free Trial
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => enterDemoRole('admin')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:border-slate-400 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
              >
                Try Live Demo
              </button>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span>Works on Phone, Tablet &amp; Desktop</span>
              <span aria-hidden="true">·</span>
              <span>Thermal &amp; A4 Print Ready</span>
              <span aria-hidden="true">·</span>
              <span>Owner-Only Profit Privacy</span>
            </div>
          </div>

          {/* Full-width 4-column quantitative proof strip */}
          <div className="mt-16 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6 text-center lg:text-left">
            <div>
              <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">12 sec</div>
              <div className="text-xs text-slate-600 mt-1">Average counter bill checkout time</div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">100%</div>
              <div className="text-xs text-slate-600 mt-1">Automatic stock deduction on every bill</div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">3 Roles</div>
              <div className="text-xs text-slate-600 mt-1">Super Admin, Shop Owner &amp; Private Staff view</div>
            </div>
            <div>
              <div className="font-display font-bold text-2xl text-slate-900 tabular-nums">₹1,499/mo</div>
              <div className="text-xs text-slate-600 mt-1">Starting plan with up to 10 staff included</div>
            </div>
          </div>
        </div>
      </section>

      {/* Key Features Asymmetric Bento Grid */}
      <section id="features" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight [text-wrap:balance]">
              Everything Needed to Run a Modern Retail Counter
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Designed around real Indian counter workflows — fast keyboard or touch billing,
              instant tax toggles, and strict separation between owner finances and staff tasks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-5">
            {/* 01 - Wide */}
            <div className="md:col-span-4 bg-white border border-slate-200 rounded-xl p-6 sm:p-7 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-mono font-medium text-indigo-700">01. Billing</span>
                  <Receipt className="w-5 h-5 text-indigo-700" />
                </div>
                <h3 className="font-display font-bold text-lg text-slate-900">
                  Smart GST &amp; Non-GST Counter Billing
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed max-w-xl">
                  Switch between a full HSN Tax Invoice (with automatic CGST + SGST or IGST split)
                  and a clean Non-GST cash estimate using a single checkbox. Print on 80mm thermal
                  printers, A4 sheets, or send the itemized bill directly to the customer&apos;s
                  WhatsApp.
                </p>
              </div>
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-500">
                <span>0% / 5% / 12% / 18% / 28% GST Slabs</span>
                <span>·</span>
                <span>Cash, UPI &amp; Card Tracking</span>
                <span>·</span>
                <span>1-Tap WhatsApp Share</span>
              </div>
            </div>

            {/* 02 */}
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-medium text-emerald-700">02. Inventory</span>
                <Package className="w-5 h-5 text-emerald-700" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Real-Time Auto Stock Deduction
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Every bill generated by the owner or staff immediately deducts sold quantities from
                inventory and flags amber alerts before fast-moving staples run out.
              </p>
            </div>

            {/* 03 */}
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-medium text-indigo-700">03. Workforce</span>
                <Users className="w-5 h-5 text-indigo-700" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Staff Attendance &amp; Salary Slips
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Staff tap Check-In and Check-Out from their phone. Owners review exact daily hours
                and generate printable monthly salary slips in ₹ based on days worked.
              </p>
            </div>

            {/* 04 */}
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-medium text-emerald-700">04. Privacy</span>
                <TrendingUp className="w-5 h-5 text-emerald-700" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Owner-Only Profit &amp; Valuation
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Purchase rates, total remaining stock valuation, and daily net profit margins stay
                strictly hidden from staff accounts.
              </p>
            </div>

            {/* 05 */}
            <div className="md:col-span-2 bg-white border border-slate-200 rounded-xl p-6 sm:p-7">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-mono font-medium text-amber-600">05. Mobility</span>
                <Smartphone className="w-5 h-5 text-amber-600" />
              </div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Mobile-First Counter Access
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Responsive bottom navigation on phones and full-width tables on desktop so owners
                check today&apos;s galla from anywhere.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 bg-white border-y border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-xl mb-10">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
              Go Digital in Three Straightforward Steps
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="pt-5 border-t border-slate-200">
              <div className="font-mono text-sm font-semibold text-indigo-700 mb-2">Step 01</div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Set Up Your Dukaan &amp; Items
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Add your shop logo, optional GSTIN, invoice footer, and product stock with purchase
                price, selling price, and low-stock limits.
              </p>
            </div>

            <div className="pt-5 border-t border-slate-200">
              <div className="font-mono text-sm font-semibold text-indigo-700 mb-2">Step 02</div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Bill Customers &amp; Share on WhatsApp
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Search items, toggle GST on or off, print a thermal or A4 invoice, or send the
                summary directly to your buyer&apos;s WhatsApp number.
              </p>
            </div>

            <div className="pt-5 border-t border-slate-200">
              <div className="font-mono text-sm font-semibold text-indigo-700 mb-2">Step 03</div>
              <h3 className="font-display font-bold text-lg text-slate-900">
                Monitor Profit, Stock &amp; Staff
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                Review net daily profits, restock low items on time, verify staff check-ins, and
                approve monthly salary slips with one click.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Who It's For */}
      <section id="who-its-for" className="py-16 lg:py-24">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight [text-wrap:balance]">
              Built for Every Kind of Indian Retail Store
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Whether you sell 15-rupee notebooks or 15,000-rupee silk sarees, BizEdge adapts to
              your units, tax rates, and counter team.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {RETAIL_SEGMENTS.map((seg) => (
              <div
                key={seg.title}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                  {failedImages[seg.title] ? (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-indigo-50 to-slate-100 p-4 text-center">
                      <Store className="w-8 h-8 text-indigo-700 mb-2" />
                      <span className="text-xs font-semibold text-slate-700">{seg.title}</span>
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
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <h3 className="font-display font-bold text-base text-slate-900">{seg.title}</h3>
                  <p className="text-xs text-slate-500 mt-1">{seg.subtitle}</p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-600 flex-1">
                    {seg.points.map((pt) => (
                      <li key={pt} className="flex items-start gap-2">
                        <Check className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{pt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Subscription Pricing Section */}
      <section id="pricing" className="py-16 lg:py-24 bg-white border-t border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-slate-900 tracking-tight">
              Simple, Transparent Indian Rupee Pricing
            </h2>
            <p className="text-slate-600 mt-3 text-base">
              Start free for 30 days. Upgrade, pause, or extend anytime directly with your shop
              account.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {SUBSCRIPTION_PLANS.map((plan) => (
              <div
                key={plan.id}
                className={`rounded-xl p-7 flex flex-col justify-between border ${
                  plan.highlighted
                    ? 'border-indigo-700 bg-indigo-50/30 ring-1 ring-indigo-700/15'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-bold text-xl text-slate-900">{plan.name}</h3>
                    {plan.highlighted && (
                      <span className="text-xs font-semibold text-indigo-700">Most Popular</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{plan.tagline}</p>

                  <div className="mt-5 pb-5 border-b border-slate-200 flex items-baseline gap-1 tabular-nums">
                    <span className="font-display font-extrabold text-3xl text-slate-900">
                      {formatINR(plan.priceMonthly)}
                    </span>
                    <span className="text-sm text-slate-500">/month</span>
                  </div>

                  <div className="py-3 border-b border-slate-100 flex items-center justify-between text-xs text-slate-600 tabular-nums">
                    <span>Inventory Limit: <strong className="text-slate-900">{plan.maxProducts}</strong></span>
                    <span>Staff Seats: <strong className="text-slate-900">{plan.maxStaff}</strong></span>
                  </div>

                  <ul className="mt-5 space-y-2.5 text-sm text-slate-700">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setModalState({ open: true, tab: 'trial', plan: plan.id })}
                  className={`mt-8 w-full py-2.5 px-4 rounded-lg text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? 'bg-indigo-700 hover:bg-indigo-800 text-white'
                      : 'bg-white border border-slate-300 hover:border-indigo-700 hover:text-indigo-700 text-slate-900'
                  }`}
                >
                  Choose {plan.name} Plan
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="bg-slate-900 text-slate-300 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-8 border-b border-slate-800">
            <div className="md:col-span-2">
              <BrandLogo variant="dark" size="sm" />
              <p className="text-sm text-slate-400 mt-3 max-w-md leading-relaxed">
                Smart GST billing, automatic stock tracking, and staff attendance software built
                specifically for Indian kirana stores, apparel outlets, stationery shops, and
                hardware merchants.
              </p>
            </div>

            <div>
              <div className="text-sm font-semibold text-white mb-3">Quick Links</div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>
                  <a href="#features" className="hover:text-white transition-colors">
                    Features
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-white transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#pricing" className="hover:text-white transition-colors">
                    Pricing in INR
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setModalState({ open: true, tab: 'login', plan: 'growth' })}
                    className="hover:text-white transition-colors"
                  >
                    Dashboard Login
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <div className="text-sm font-semibold text-white mb-3">Merchant Support</div>
              <ul className="space-y-2 text-sm text-slate-400">
                <li>support@bizedge.in</li>
                <li className="tabular-nums">+91 731 408 2910</li>
                <li>Indore · Bengaluru, India</li>
                <li className="inline-flex items-center gap-1 text-xs text-slate-400 pt-1">
                  <IndianRupee className="w-3.5 h-3.5" />
                  100% GST Ready Software
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div>© {new Date().getFullYear()} BizEdge Retail Technologies Pvt. Ltd. All rights reserved.</div>
            <div>Made for Indian Shopkeepers</div>
          </div>
        </div>
      </footer>

      {modalState.open && (
        <LoginModal
          initialTab={modalState.tab}
          initialPlan={modalState.plan}
          onClose={() => setModalState((s) => ({ ...s, open: false }))}
        />
      )}
    </div>
  );
}
