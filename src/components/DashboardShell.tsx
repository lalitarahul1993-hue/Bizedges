import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, Menu, RotateCcw, ShieldCheck, Store, UserCheck, X } from 'lucide-react';
import type { UserRole } from '../types';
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
  headerAction,
  children,
}: DashboardShellProps) {
  const navigate = useNavigate();
  const { session, quickLoginDemo, logout, resetDemoData } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const activeNav = navItems.find((n) => n.id === activeTab);

  const handleSwitchRole = (targetRole: UserRole) => {
    quickLoginDemo(targetRole);
    setDrawerOpen(false);
    if (targetRole === 'super_admin') navigate('/super-admin');
    else if (targetRole === 'admin') navigate('/admin');
    else navigate('/staff');
  };

  const handleSignOut = () => {
    logout();
    navigate('/');
  };

  // Bottom bar takes up to 5 items cleanly on mobile
  const mobileBottomItems = navItems.slice(0, 5);

  const SidebarInner = (
    <div className="flex flex-col h-full bg-white">
      {/* Brand Header */}
      <div className="px-5 h-16 flex items-center justify-between border-b border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="BizEdge Home"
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
        <div className="text-[11px] font-medium text-indigo-700">{roleLabel}</div>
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
                  ? 'bg-indigo-50 text-indigo-800'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-indigo-700' : 'text-slate-400'}`} />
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

      {/* Demo Switcher & Account Footer */}
      <div className="p-3 border-t border-slate-200 space-y-2.5 shrink-0">
        <div className="px-2">
          <div className="text-[11px] font-medium text-slate-500 mb-1.5">Switch Demo Role</div>
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              onClick={() => handleSwitchRole('super_admin')}
              className={`flex flex-col items-center py-1.5 px-1 rounded-md text-[10px] font-medium border transition-colors ${
                session?.role === 'super_admin'
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5 mb-0.5" />
              Super
            </button>
            <button
              type="button"
              onClick={() => handleSwitchRole('admin')}
              className={`flex flex-col items-center py-1.5 px-1 rounded-md text-[10px] font-medium border transition-colors ${
                session?.role === 'admin'
                  ? 'bg-indigo-700 text-white border-indigo-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              <Store className="w-3.5 h-3.5 mb-0.5" />
              Owner
            </button>
            <button
              type="button"
              onClick={() => handleSwitchRole('staff')}
              className={`flex flex-col items-center py-1.5 px-1 rounded-md text-[10px] font-medium border transition-colors ${
                session?.role === 'staff'
                  ? 'bg-emerald-700 text-white border-emerald-700'
                  : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-300'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5 mb-0.5" />
              Staff
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pt-1 border-t border-slate-100">
          <button
            type="button"
            onClick={resetDemoData}
            title="Reset demo data"
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Data
          </button>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium text-rose-700 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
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
        <header className="sticky top-0 z-30 h-14 lg:h-16 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 -ml-1 text-slate-600 hover:bg-slate-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-slate-500 truncate">
                <span className="truncate">{workspaceName}</span>
                <span aria-hidden="true">/</span>
                <span className="text-slate-900 font-medium truncate">{activeNav?.label}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerAction}
            <div className="hidden sm:flex items-center gap-2 pl-2.5 border-l border-slate-200 text-xs">
              <div className="w-7 h-7 rounded-full bg-indigo-100 text-indigo-800 font-semibold flex items-center justify-center shrink-0">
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
                isActive ? 'text-indigo-700' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="truncate max-w-[68px]">{item.shortLabel || item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
