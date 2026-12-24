import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  Building2,
  CalendarPlus,
  ExternalLink,
  IndianRupee,
  LayoutDashboard,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Store,
  X,
} from 'lucide-react';
import type { BusinessCategory, PlanId } from '../types';
import { useApp } from '../context/AppContext';
import { DashboardShell, type NavItem } from '../components/DashboardShell';
import { daysUntilDate, formatDateIN, formatINR, isShopTrialExpired } from '../utils/formatters';

const CATEGORIES: BusinessCategory[] = [
  'Kirana & General Store',
  'Clothing & Garments',
  'Stationery & Books',
  'Electronics & Hardware',
  'Company, SME & Factory',
  'CA & Tax Consultant',
  'Doctor & Clinic',
];

type SuperTab = 'overview' | 'shops' | 'analytics';

export function SuperAdminDashboard() {
  const navigate = useNavigate();
  const {
    shops,
    addShop,
    updateShopPlan,
    extendShopExpiry,
    expireShopTrialNow,
    toggleShopStatus,
    openShopAsOwner,
  } = useApp();

  const [activeTab, setActiveTab] = useState<SuperTab>('overview');
  const [tabHistory, setTabHistory] = useState<SuperTab[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'suspended' | 'expiring'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addError, setAddError] = useState('');

  // Add Shop Form state
  const [shopName, setShopName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('admin123');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<BusinessCategory>('Kirana & General Store');
  const [plan, setPlan] = useState<PlanId>('growth');
  const [gstin, setGstin] = useState('');
  const [address, setAddress] = useState('');

  const handleSelectTab = (next: string) => {
    const nextTab = next as SuperTab;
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

  const metrics = useMemo(() => {
    const totalShops = shops.length;
    const activeShops = shops.filter((s) => s.status === 'active');
    const mrr = activeShops.reduce((sum, s) => sum + s.monthlyFee, 0);
    const pendingRenewals = shops.filter((s) => daysUntilDate(s.expiryDate) <= 7);
    return {
      totalShops,
      activeCount: activeShops.length,
      suspendedCount: totalShops - activeShops.length,
      mrr,
      pendingRenewalsCount: pendingRenewals.length,
    };
  }, [shops]);

  const filteredShops = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return shops.filter((shop) => {
      if (statusFilter === 'active' && shop.status !== 'active') return false;
      if (statusFilter === 'suspended' && shop.status !== 'suspended') return false;
      if (statusFilter === 'expiring' && daysUntilDate(shop.expiryDate) > 7) return false;
      if (!q) return true;
      return (
        shop.name.toLowerCase().includes(q) ||
        shop.ownerName.toLowerCase().includes(q) ||
        shop.category.toLowerCase().includes(q) ||
        shop.phone.includes(q)
      );
    });
  }, [shops, searchQuery, statusFilter]);

  const planBreakdown = useMemo(() => {
    const counts: Record<PlanId, { count: number; mrr: number }> = {
      free_trial: { count: 0, mrr: 0 },
      basic: { count: 0, mrr: 0 },
      growth: { count: 0, mrr: 0 },
      pro: { count: 0, mrr: 0 },
    };
    shops.forEach((s) => {
      counts[s.plan].count += 1;
      if (s.status === 'active') counts[s.plan].mrr += s.monthlyFee;
    });
    return counts;
  }, [shops]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    shops.forEach((s) => {
      map.set(s.category, (map.get(s.category) || 0) + 1);
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [shops]);

  const handleAddShopSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    const res = addShop({
      name: shopName,
      ownerName,
      ownerEmail,
      ownerPassword,
      phone,
      category,
      plan,
      gstin,
      address: address || 'Main Market Road, India',
    });
    if (!res.ok) {
      setAddError(res.error || 'Could not onboard shop.');
      return;
    }
    setShopName('');
    setOwnerName('');
    setOwnerEmail('');
    setPhone('');
    setGstin('');
    setAddress('');
    setShowAddModal(false);
  };

  const handleInspectShop = (shopId: string) => {
    openShopAsOwner(shopId);
    navigate('/admin');
  };

  const navItems: NavItem[] = [
    { id: 'overview', label: 'Platform Overview', shortLabel: 'Overview', icon: LayoutDashboard },
    {
      id: 'shops',
      label: 'Client Shops',
      shortLabel: 'Shops',
      icon: Building2,
      badgeCount: metrics.pendingRenewalsCount,
    },
    { id: 'analytics', label: 'Revenue Analytics', shortLabel: 'Analytics', icon: BarChart3 },
  ];

  const planChartBars = [
    { label: 'Basic (₹1,499)', count: planBreakdown.basic.count, mrr: planBreakdown.basic.mrr },
    { label: 'Growth (₹1,799)', count: planBreakdown.growth.count, mrr: planBreakdown.growth.mrr },
    { label: 'Pro (₹1,999)', count: planBreakdown.pro.count, mrr: planBreakdown.pro.mrr },
  ];
  const maxPlanMrr = Math.max(...planChartBars.map((b) => b.mrr), 1999);

  return (
    <DashboardShell
      roleLabel="Super Admin Console"
      workspaceName="Royal BizEdge Platform"
      workspaceSubtext="Multi-Tenant SaaS Control"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      onBack={handleBack}
      showBackButton={activeTab !== 'overview' || tabHistory.length > 0}
      headerAction={
        <button
          type="button"
          onClick={() => {
            setAddError('');
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Add Client Shop
        </button>
      }
    >
      {/* Top KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Total Registered Shops</span>
            <Store className="w-4 h-4 text-indigo-700" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {metrics.totalShops}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {metrics.activeCount} active · {metrics.suspendedCount} suspended
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Subscriptions</span>
            <Building2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-slate-900 tabular-nums mt-2">
            {metrics.activeCount}
          </div>
          <div className="text-xs text-emerald-700 mt-1">
            {metrics.totalShops > 0
              ? `${Math.round((metrics.activeCount / metrics.totalShops) * 100)}% active`
              : 'Waiting for first client'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Monthly Recurring Revenue</span>
            <IndianRupee className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="font-display font-bold text-2xl text-emerald-700 tabular-nums mt-2">
            {formatINR(metrics.mrr)}
          </div>
          <div className="text-xs text-slate-500 mt-1 tabular-nums">
            ARR projection: {formatINR(metrics.mrr * 12)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Pending Renewals</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="font-display font-bold text-2xl text-amber-600 tabular-nums mt-2">
            {metrics.pendingRenewalsCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Expiring within 7 days or overdue</div>
        </div>
      </div>

      {/* Overview / Analytics Charts */}
      {(activeTab === 'overview' || activeTab === 'analytics') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-display font-bold text-base text-slate-900">
                  Live MRR by Subscription Tier
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Computed in real time from onboarded Royal BizEdge client shops
                </p>
              </div>
              <div className="text-right tabular-nums">
                <div className="text-xs text-slate-500">Active MRR</div>
                <div className="font-display font-bold text-emerald-700 text-base">
                  {formatINR(metrics.mrr)}
                </div>
              </div>
            </div>

            {shops.length === 0 ? (
              <div className="h-44 flex flex-col items-center justify-center text-center text-sm text-slate-500 border border-dashed border-slate-200 rounded-lg">
                <p>No shops onboarded yet.</p>
                <button
                  type="button"
                  onClick={() => setShowAddModal(true)}
                  className="mt-3 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  Onboard First Client Shop
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-3 gap-6 items-end h-48 pt-4">
                {planChartBars.map((bar) => {
                  const heightPct = bar.mrr > 0 ? Math.max(16, Math.round((bar.mrr / maxPlanMrr) * 100)) : 4;
                  return (
                    <div key={bar.label} className="flex flex-col items-center h-full justify-end">
                      <div className="text-xs font-mono font-semibold text-slate-700 tabular-nums mb-1.5">
                        {formatINR(bar.mrr)}
                      </div>
                      <div className="w-full max-w-[64px] bg-slate-100 rounded-t-md flex items-end h-32 overflow-hidden">
                        <div
                          className="w-full bg-indigo-700 rounded-t-md transition-all duration-300"
                          style={{ height: `${heightPct}%` }}
                        />
                      </div>
                      <div className="text-xs font-medium text-slate-800 mt-2 text-center">
                        {bar.label}
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {bar.count} {bar.count === 1 ? 'shop' : 'shops'}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Subscription Plan Distribution
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Active revenue contribution by tier</p>

              <div className="mt-5 space-y-4">
                {(['pro', 'growth', 'basic', 'free_trial'] as PlanId[]).map((pid) => {
                  const data = planBreakdown[pid];
                  const share = metrics.totalShops > 0 ? Math.round((data.count / metrics.totalShops) * 100) : 0;
                  const label = pid === 'free_trial' ? '1-Week Free Trial' : `${pid} Plan`;
                  return (
                    <div key={pid}>
                      <div className="flex items-center justify-between text-xs mb-1.5 tabular-nums">
                        <span className="font-semibold text-slate-800 capitalize">
                          {label} · {data.count} {data.count === 1 ? 'shop' : 'shops'}
                        </span>
                        <span className="font-mono text-slate-700">{formatINR(data.mrr)}/mo</span>
                      </div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pid === 'pro'
                              ? 'bg-indigo-700'
                              : pid === 'growth'
                                ? 'bg-emerald-600'
                                : pid === 'basic'
                                  ? 'bg-sky-500'
                                  : 'bg-amber-400'
                          }`}
                          style={{ width: `${share}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200">
              <div className="text-xs font-semibold text-slate-700 mb-2.5">Shops by Retail Category</div>
              {categoryBreakdown.length === 0 ? (
                <div className="text-xs text-slate-400">Categories appear once clients sign up.</div>
              ) : (
                <div className="space-y-1.5 text-xs">
                  {categoryBreakdown.map(([cat, count]) => (
                    <div key={cat} className="flex items-center justify-between text-slate-600 tabular-nums">
                      <span>{cat}</span>
                      <span className="font-semibold text-slate-900">{count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Client / Shop Management Table */}
      {(activeTab === 'overview' || activeTab === 'shops') && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">
                Onboarded Client Shops
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Every client registered via public signup or Super Admin appears here live
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search shop, owner, phone..."
                  className="pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg w-56 focus:outline-none focus:border-indigo-600"
                />
              </div>

              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'active', label: 'Active' },
                    { id: 'expiring', label: 'Expiring' },
                    { id: 'suspended', label: 'Suspended' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setStatusFilter(f.id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      statusFilter === f.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs text-slate-500">
                  <th className="py-3 px-4 font-medium">Shop &amp; Owner</th>
                  <th className="py-3 px-4 font-medium">Category</th>
                  <th className="py-3 px-4 font-medium">Phone</th>
                  <th className="py-3 px-4 font-medium">Plan (₹/mo)</th>
                  <th className="py-3 px-4 font-medium">Expiry Date</th>
                  <th className="py-3 px-4 font-medium">Status</th>
                  <th className="py-3 px-4 font-medium text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredShops.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-sm text-slate-500">
                      {shops.length === 0
                        ? 'No client shops onboarded yet. Clients can sign up on the landing page or you can add one above.'
                        : 'No shops match your current filter.'}
                    </td>
                  </tr>
                ) : (
                  filteredShops.map((shop) => {
                    const daysLeft = daysUntilDate(shop.expiryDate);
                    const isExpiringSoon = daysLeft <= 7;
                    const trialPaused = isShopTrialExpired(shop);
                    return (
                      <tr key={shop.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{shop.name}</div>
                          <div className="text-xs text-slate-500">
                            {shop.ownerName} · {shop.ownerEmail}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                          {shop.category}
                        </td>
                        <td className="py-3.5 px-4 text-xs font-mono text-slate-700 tabular-nums whitespace-nowrap">
                          +91 {shop.phone}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <select
                            aria-label={`Plan for ${shop.name}`}
                            value={shop.plan}
                            onChange={(e) => updateShopPlan(shop.id, e.target.value as PlanId)}
                            className="text-xs font-medium border border-slate-200 rounded-md px-2 py-1 bg-white text-slate-800 focus:outline-none focus:border-indigo-600"
                          >
                            <option value="free_trial">Free for 1 Week (₹0)</option>
                            <option value="basic">Basic (₹1,499 · 25 Staff)</option>
                            <option value="growth">Growth (₹1,799 · 40 Staff)</option>
                            <option value="pro">Pro (₹1,999 · Unlimited)</option>
                          </select>
                        </td>
                        <td className="py-3.5 px-4 text-xs tabular-nums whitespace-nowrap">
                          <div className="font-medium text-slate-800">{formatDateIN(shop.expiryDate)}</div>
                          <div
                            className={`text-[11px] ${
                              trialPaused || daysLeft < 0
                                ? 'text-rose-600 font-medium'
                                : isExpiringSoon
                                  ? 'text-amber-600 font-medium'
                                  : 'text-slate-400'
                            }`}
                          >
                            {trialPaused
                              ? 'Trial ended · Paused'
                              : daysLeft < 0
                                ? `Expired ${Math.abs(daysLeft)}d ago`
                                : daysLeft === 0
                                  ? 'Expires today'
                                  : `${daysLeft} days left`}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                          <span
                            className={`font-semibold ${
                              trialPaused
                                ? 'text-amber-700'
                                : shop.status === 'active'
                                  ? 'text-emerald-700'
                                  : 'text-rose-700'
                            }`}
                          >
                            {trialPaused
                              ? 'Trial Paused'
                              : shop.status === 'active'
                                ? 'Active'
                                : 'Suspended'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {shop.plan === 'free_trial' && !trialPaused && (
                              <button
                                type="button"
                                onClick={() => expireShopTrialNow(shop.id)}
                                title="End 1-week free trial now and auto-pause service"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 hover:bg-rose-50 border border-rose-200 rounded-md transition-colors"
                              >
                                End Trial
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => extendShopExpiry(shop.id, 30)}
                              title="Extend validity by 30 days"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-50 border border-slate-200 rounded-md transition-colors"
                            >
                              <CalendarPlus className="w-3.5 h-3.5" />
                              +30d
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleShopStatus(shop.id)}
                              title={shop.status === 'active' ? 'Suspend shop' : 'Activate shop'}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-slate-200 rounded-md transition-colors ${
                                shop.status === 'active'
                                  ? 'text-amber-700 hover:bg-amber-50'
                                  : 'text-emerald-700 hover:bg-emerald-50'
                              }`}
                            >
                              {shop.status === 'active' ? (
                                <>
                                  <PauseCircle className="w-3.5 h-3.5" />
                                  Suspend
                                </>
                              ) : (
                                <>
                                  <PlayCircle className="w-3.5 h-3.5" />
                                  Activate
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleInspectShop(shop.id)}
                              title="Open shop dashboard as owner"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-md transition-colors"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                              Open
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add New Client Shop Modal */}
      {showAddModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Add new client shop"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
              <h3 className="font-display font-bold text-base text-slate-900">
                Onboard New Client Shop
              </h3>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <form onSubmit={handleAddShopSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Shop Name</label>
                  <input
                    type="text"
                    value={shopName}
                    onChange={(e) => setShopName(e.target.value)}
                    placeholder="e.g. Agrawal Provision Store"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="e.g. Mukesh Agrawal"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Owner Login Email</label>
                  <input
                    type="email"
                    value={ownerEmail}
                    onChange={(e) => setOwnerEmail(e.target.value)}
                    placeholder="owner@shop.in"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98XXXXXXXX"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Business Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Subscription Plan</label>
                  <select
                    value={plan}
                    onChange={(e) => setPlan(e.target.value as PlanId)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="free_trial">Free for 1 Week — ₹0 (7-Day Trial)</option>
                    <option value="basic">Basic — ₹1,499/mo (25 Staff)</option>
                    <option value="growth">Growth — ₹1,799/mo (40 Staff)</option>
                    <option value="pro">Pro — ₹1,999/mo (Unlimited Staff)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    GSTIN (Optional)
                  </label>
                  <input
                    type="text"
                    value={gstin}
                    onChange={(e) => setGstin(e.target.value)}
                    placeholder="23AABCS1429B1Z5"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Initial Password</label>
                  <input
                    type="text"
                    value={ownerPassword}
                    onChange={(e) => setOwnerPassword(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Shop Address</label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Shop No., Market Area, City, State"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>

              {addError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {addError}
                </p>
              )}

              <div className="pt-2 flex justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
                >
                  Onboard Shop
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
