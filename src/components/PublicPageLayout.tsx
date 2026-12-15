import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Menu, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { LoginModal } from './LoginModal';

interface PublicPageLayoutProps {
  eyebrow: string;
  title: string;
  subtitle: string;
  lastUpdated?: string;
  children: React.ReactNode;
}

const LEGAL_NAV = [
  { to: '/privacy-policy', label: 'Privacy Policy' },
  { to: '/terms-and-conditions', label: 'Terms & Conditions' },
  { to: '/refund-policy', label: 'Refund Policy' },
  { to: '/contact-us', label: 'Contact Us' },
];

export function PublicPageLayout({
  eyebrow,
  title,
  subtitle,
  lastUpdated,
  children,
}: PublicPageLayoutProps) {
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#030712]/90 backdrop-blur-md border-b border-sky-400/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" aria-label="Royal BizEdge Home" className="inline-flex items-center shrink-0">
            <BrandLogo variant="dark" size="md" />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            <Link to="/" className="hover:text-sky-400 transition-colors whitespace-nowrap">
              Home
            </Link>
            {LEGAL_NAV.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`transition-colors whitespace-nowrap ${
                    active ? 'text-sky-400 font-semibold' : 'hover:text-sky-400'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg transition-colors whitespace-nowrap"
            >
              Start 1-Week Free Trial
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="Toggle menu"
              className="md:hidden p-2 text-slate-200 hover:bg-white/10 rounded-lg"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-sky-400/15 bg-[#060D1A] px-4 py-4 space-y-2.5">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="block py-1.5 text-sm font-medium text-slate-200"
            >
              Home
            </Link>
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`block py-1.5 text-sm font-medium ${
                  location.pathname === item.to ? 'text-sky-400' : 'text-slate-200'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setAuthModalOpen(true);
              }}
              className="w-full mt-2 py-2.5 px-4 text-sm font-semibold text-slate-950 bg-sky-400 hover:bg-sky-300 rounded-lg"
            >
              Start 1-Week Free Trial
            </button>
          </div>
        )}
      </header>

      {/* Hero Title Header */}
      <section className="relative border-b border-sky-400/15 py-12 sm:py-16 overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 60% at 75% 15%, rgba(14, 165, 233, 0.18) 0%, transparent 70%)',
          }}
        />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-400 hover:text-sky-300 mb-5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Royal BizEdge Home
          </Link>
          <p className="text-xs font-mono font-semibold uppercase tracking-[0.16em] text-sky-400">
            {eyebrow}
          </p>
          <h1 className="font-display font-extrabold text-3xl sm:text-4xl text-white tracking-tight mt-2">
            {title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 mt-3 max-w-3xl leading-relaxed">
            {subtitle}
          </p>
          {lastUpdated && (
            <p className="text-xs text-slate-400 mt-4 font-mono">
              Effective Date / Last Updated: {lastUpdated}
            </p>
          )}
        </div>
      </section>

      {/* Page Content */}
      <main className="flex-1 py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">{children}</div>
      </main>

      {/* Consistent Footer */}
      <footer className="bg-[#02050C] border-t border-sky-400/15 text-slate-400 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div>
            © {new Date().getFullYear()} Royal BizEdge Retail &amp; Enterprise Technologies Pvt.
            Ltd. All rights reserved.
          </div>
          <div className="flex flex-wrap items-center gap-5">
            {LEGAL_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="hover:text-sky-300 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </footer>

      {authModalOpen && (
        <LoginModal
          initialTab="trial"
          initialPlan="free_trial"
          onClose={() => setAuthModalOpen(false)}
        />
      )}
    </div>
  );
}
