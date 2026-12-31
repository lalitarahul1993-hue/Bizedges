import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, LogOut, Menu, RefreshCw, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useFirebaseSync } from '../context/FirebaseSyncContext';
import { BrandLogo } from './BrandLogo';
import { CloudSyncBanner } from './CloudSyncBanner';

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
  headerSwitcher?: React.ReactNode;
  theme?: 'light' | 'dark';
  accent?: 'sky' | 'amber' | 'emerald';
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
  headerSwitcher,
  theme = 'light',
  accent = 'sky',
  children,
}: DashboardShellProps) {
  const navigate = useNavigate();
  const { session } = useApp();
  const { signOutAll, refreshFromCloud, refreshingCloud, lastSyncedAt } = useFirebaseSync();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const isDark = theme === 'dark';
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
    void signOutAll();
    navigate('/');
  };

  const mobileBottomItems = navItems.slice(0, 5);

  const darkActiveNav =
    accent === 'amber'
      ? 'bg-amber-500/15 text-amber-200 border border-amber-400/35'
      : accent === 'emerald'
      ? 'bg-emerald-500/15 text-emerald-200 border border-emerald-400/35'
      : 'bg-sky-500/15 text-sky-200 border border-sky-400/35';

  const darkActiveIcon =
    accent === 'amber'
      ? 'text-amber-300'
      : accent === 'emerald'
      ? 'text-emerald-300'
      : 'text-sky-300';

  const darkRoleText =
    accent === 'amber'
      ? 'text-amber-400'
      : accent === 'emerald'
      ? 'text-emerald-400'
      : 'text-sky-400';

  const SidebarInner = (
    <div
      className={`flex flex-col h-full ${
        isDark ? 'bg-[#050C1B] text-slate-100' : 'bg-white text-slate-900'
      }`}
    >
      {/* Brand Header */}
      <div
        className={`px-4 h-16 flex items-center justify-between border-b shrink-0 ${
          isDark ? 'border-sky-400/15' : 'border-slate-200'
        }`}
      >
        <button
          type="button"
          onClick={() => navigate('/')}
          aria-label="Royal BizEdge Home"
          className="inline-flex items-center"
        >
          <BrandLogo size="sm" variant={isDark ? 'dark' : 'light'} />
        </button>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close navigation menu"
          className={`lg:hidden p-1.5 rounded-lg ${
            isDark ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-slate-900'
          }`}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Workspace Identity */}
      <div
        className={`px-5 py-4 border-b ${
          isDark ? 'border-sky-400/10 bg-[#071124]/60' : 'border-slate-100'
        }`}
      >
        <div
          className={`text-[11px] font-semibold uppercase tracking-wider ${
            isDark ? darkRoleText : 'text-sky-700'
          }`}
        >
          {roleLabel}
        </div>
        <div
          className={`font-display font-bold text-sm truncate mt-0.5 ${
            isDark ? 'text-white' : 'text-slate-900'
          }`}
        >
          {workspaceName}
        </div>
        {workspaceSubtext && (
          <div className={`text-xs truncate mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
            {workspaceSubtext}
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className={`flex-1 overflow-y-auto px-3 py-4 space-y-1 ${isDark ? 'dark-scroll' : ''}`}>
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
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                isDark
                  ? isActive
                    ? darkActiveNav
                    : 'border border-transparent text-slate-300 hover:bg-white/5 hover:text-white'
                  : isActive
                  ? 'bg-sky-50 text-sky-900'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isDark
                      ? isActive
                        ? darkActiveIcon
                        : 'text-slate-400'
                      : isActive
                      ? 'text-sky-700'
                      : 'text-slate-400'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badgeCount === 'number' && item.badgeCount > 0 && (
                <span
                  className={`text-xs font-mono font-semibold tabular-nums shrink-0 px-1.5 py-0.5 rounded-md ${
                    isDark
                      ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                      : 'text-amber-700'
                  }`}
                >
                  {item.badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Account Footer */}
      <div
        className={`p-3 border-t space-y-2 shrink-0 ${
          isDark ? 'border-sky-400/15 bg-[#040A16]' : 'border-slate-200'
        }`}
      >
        <div className="px-2 py-1">
          <div className={`text-xs font-semibold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
            {session?.name}
          </div>
          <div
            className={`text-[11px] truncate font-mono ${
              isDark ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            {session?.emailOrId}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setLogoutModalOpen(true)}
          className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
            isDark
              ? 'text-rose-300 bg-rose-500/10 border border-rose-400/25 hover:bg-rose-500/20'
              : 'text-rose-700 bg-rose-50/70 hover:bg-rose-100'
          }`}
        >
          <LogOut className="w-3.5 h-3.5" />
          Log Out
        </button>
      </div>
    </div>
  );

  return (
    <div
      className={`min-h-screen flex print-hide ${
        isDark ? 'bg-[#030712] text-slate-100' : 'bg-[#F8FAFC] text-slate-900'
      }`}
    >
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block w-64 shrink-0 border-r sticky top-0 h-screen ${
          isDark ? 'border-sky-400/15' : 'border-slate-200'
        }`}
      >
        {SidebarInner}
      </aside>

      {/* Mobile Drawer Overlay */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className={`w-72 max-w-[85vw] h-full shadow-2xl border-r ${
              isDark ? 'border-sky-400/20' : 'border-slate-200'
            }`}
          >
            {SidebarInner}
          </div>
          <div
            className="flex-1 bg-slate-950/65"
            onClick={() => setDrawerOpen(false)}
            aria-hidden="true"
          />
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 pb-16 lg:pb-0">
        {/* Contextual Top Bar */}
        <header
          className={`sticky top-0 z-30 min-h-14 lg:h-16 backdrop-blur-md border-b px-3 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2.5 ${
            isDark
              ? 'bg-[#050C1B]/95 border-sky-400/15 text-slate-100'
              : 'bg-white/95 border-slate-200 text-slate-900'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open menu"
              className={`lg:hidden p-2 -ml-1 rounded-lg ${
                isDark ? 'text-slate-300 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Menu className="w-5 h-5" />
            </button>

            {showBackButton && (
              <button
                type="button"
                onClick={handleBackClick}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  isDark
                    ? 'text-slate-200 bg-[#09152B] border-sky-400/25 hover:bg-[#0D1E3D]'
                    : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Back
              </button>
            )}

            <div className="min-w-0 pl-0.5 hidden md:block">
              <div
                className={`flex items-center gap-1.5 text-xs truncate ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                <span className="truncate max-w-[160px]">{workspaceName}</span>
                <span aria-hidden="true">/</span>
                <span className={`font-semibold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {activeNav?.label}
                </span>
              </div>
            </div>
          </div>

          {headerSwitcher && <div className="flex items-center justify-center">{headerSwitcher}</div>}

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void refreshFromCloud(false)}
              disabled={refreshingCloud}
              title={lastSyncedAt ? `Refresh from cloud (Last synced ${lastSyncedAt})` : 'Refresh latest data from cloud'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap disabled:opacity-60 ${
                isDark
                  ? 'text-slate-200 bg-[#09152B] border-sky-400/25 hover:bg-[#0D1E3D]'
                  : 'text-slate-700 bg-white border-slate-200 hover:bg-slate-50'
              }`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshingCloud ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">{refreshingCloud ? 'Syncing...' : 'Refresh'}</span>
            </button>
            {headerAction}
            <div
              className={`hidden xl:flex items-center gap-2 pl-2.5 border-l text-xs ${
                isDark ? 'border-sky-400/15' : 'border-slate-200'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full font-semibold flex items-center justify-center shrink-0 ${
                  isDark
                    ? 'bg-sky-500/20 text-sky-200 border border-sky-400/30'
                    : 'bg-sky-100 text-sky-900'
                }`}
              >
                {(session?.name || 'U').charAt(0).toUpperCase()}
              </div>
              <span
                className={`font-medium max-w-[120px] truncate ${
                  isDark ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                {session?.name}
              </span>
            </div>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          <CloudSyncBanner />
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className={`lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 border-t flex items-center justify-around px-1 ${
          isDark
            ? 'bg-[#050C1B] border-sky-400/15 text-slate-300'
            : 'bg-white border-slate-200 text-slate-600'
        }`}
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
                isDark
                  ? isActive
                    ? darkActiveIcon
                    : 'text-slate-400'
                  : isActive
                  ? 'text-sky-700'
                  : 'text-slate-500'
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Logout"
        >
          <div
            className={`rounded-xl w-full max-w-sm shadow-2xl overflow-hidden border ${
              isDark
                ? 'bg-[#09152B] text-white border-sky-400/25'
                : 'bg-white text-slate-900 border-slate-200'
            }`}
          >
            <div
              className={`flex items-center justify-between px-5 py-4 border-b ${
                isDark ? 'border-sky-400/15' : 'border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <LogOut className={`w-4 h-4 ${isDark ? 'text-rose-400' : 'text-rose-600'}`} />
                <h3 className="font-display font-bold text-base">Confirm Logout</h3>
              </div>
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                aria-label="Close dialog"
                className={`p-1 rounded-lg ${
                  isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 py-5">
              <p className={`text-sm leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Are you sure you want to log out of your Royal BizEdge account? You can sign back in
                anytime with your email and password.
              </p>
            </div>

            <div
              className={`px-5 py-3.5 border-t flex items-center justify-end gap-2.5 ${
                isDark ? 'bg-[#060E1F] border-sky-400/15' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <button
                type="button"
                onClick={() => setLogoutModalOpen(false)}
                className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors ${
                  isDark
                    ? 'text-slate-200 bg-transparent border-slate-600 hover:bg-white/5'
                    : 'text-slate-700 bg-white border-slate-300 hover:bg-slate-100'
                }`}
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
