import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandLogo } from './BrandLogo';

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  badgeCount?: number;
}

interface DashboardShellProps {
  roleLabel: string;
  workspaceName: string;
  workspaceSubtext?: string;
  navItems: NavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onBack?: () => void;
  showBackButton?: boolean;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function DashboardShell({
  roleLabel,
  workspaceName,
  workspaceSubtext,
  navItems,
  activeTab,
  onSelectTab,
  onBack,
  showBackButton = true,
  headerAction,
  children,
}: DashboardShellProps) {
  const navigate = useNavigate();
  const { session, logout } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const activeNav = navItems.find((n) => n.id === activeTab);

  const handleBackClick = () => {
    if (onBack) {
      onBack();
      return;
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const confirmSignOut = () => {
    setLogoutModalOpen(false);
    setDrawerOpen(false);
    logout();
    navigate('/');
  };

  const mobileBottomItems = navItems.slice(0, 5);

  const SidebarInner = (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header */}
      <div className="px-4 h-16 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Royal BizEdge Home"
          className="inline-flex items-center"
        >
          <BrandLogo size="sm" />
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Workspace Identity */}
      <div className="px-5 py-4 border-b border-slate-100">
        <div className="text-[11px] font-medium text-sky-700">{roleLabel}</div>
        <div className="font-display font-bold text-sm text-slate-900 truncate mt-0.5">
          {workspaceName}
        </div>
        {workspaceSubtext && (
          <div className="text-xs text-slate-500 truncate mt-0.5">{workspaceSubtext}</div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setDrawerOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-sky-50 text-sky-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-sky-700' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span className="text-xs font-mono font-semibold text-amber-700 tabular-nums shrink-0">
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div className="p-3 border-t border-slate-200 space-y-2 shrink-0">
        <div className="px-2 py-1">
          <div className="text-xs font-semibold text-slate-900 truncate">{session?.name}</div>
          <div className="text-[11px] text-slate-500 truncate font-mono">{session?.emailOrId}</div>
        </div>
        <button
          type="button"
          onClick={() => setLogoutModalOpen(true)}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold text-rose-700 bg-rose-50/70 hover:bg-rose-100 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex print-hide">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-200 sticky top-0 h-screen">
        {SidebarInner}
      </aside>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full shadow-2xl border-r border-slate-200">
            {SidebarInner}
          </div>
          <div
            className="flex-1 bg-slate-900/45"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Contextual Top Bar */}
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>

            {showBackButton && (
              <button
                type="button"
                onClick={handleBackClick}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}

            <div className="min-w-0 pl-0.5">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <span className="hidden sm:inline truncate">{workspaceName}</span>
                <span className="hidden sm:inline" aria-hidden="true">/</span>
                <span className="text-slate-900 font-semibold truncate">{activeNav?.label}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerAction}
            <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-slate-200 text-xs">
              <div className="w-7 h-7 rounded-full bg-sky-100 text-sky-900 font-semibold flex items-center justify-center shrink-0">
                {(session?.name || 'U').charAt(0).toUpperCase()}
              </div>
              <span className="font-medium text-slate-800 max-w-[120px] truncate">
                {session?.name}
              </span>
            </div>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1360px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-white border-t border-slate-200 flex items-center justify-around px-1"
      >
        {mobileBottomItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.id === activeTab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex-1 flex flex-col items-center justify-center py-1 gap-0.5 text-[11px] font-medium transition-colors ${
                isActive ? 'text-sky-700' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">{item.shortLabel || item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* English Logout Confirmation Pop-up */}
      {logoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Logout"
        >
          <div className="bg-white text-slate-900 border border-slate-200 rounded-xl w-full max-w-sm shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <LogOut className="w-4 h-4 text-rose-600" />
                <h3 className="font-display font-bold text-base text-slate-900">Confirm Logout</h3>
              </div>
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                aria-label="Close dialog"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-5">
              <p className="text-sm text-slate-700 leading-relaxed">
                Are you sure you want to log out of your Royal BizEdge account? You can sign back in
                anytime with your email and password.
              </p>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmSignOut}
                className="px-4 py-2 text-xs font-semibold text-white bg-rose-600 hover:bg-rose-700 rounded-lg transition-colors"
              >
                Yes, Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
