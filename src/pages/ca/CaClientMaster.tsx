import { useState } from 'react';
import { Briefcase, Pencil, Plus, Search, Trash2, X } from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { CaClient, CaEntityType } from '../../types/modes';
import { formatINR, todayISODate } from '../../utils/formatters';
import { DARK_CARD_CLS, DARK_INPUT_CLS } from './caUtils';

const ENTITY_TYPES: CaEntityType[] = [
  'Proprietorship',
  'Pvt Ltd',
  'LLP',
  'Partnership',
  'Individual',
];

const EMPTY_FORM: Omit<CaClient, 'id' | 'createdAt'> = {
  firmName: '',
  contactName: '',
  phone: '',
  email: '',
  pan: '',
  gstin: '',
  tan: '',
  financialYear: 'FY 2026-27',
  entityType: 'Proprietorship',
  retainerFee: 5000,
  address: '',
};

export function CaClientMaster() {
  const { caData, updateCaData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [entityFilter, setEntityFilter] = useState<'all' | CaEntityType>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const filtered = caData.clients.filter((c) => {
    const matchesEntity = entityFilter === 'all' || c.entityType === entityFilter;
    const q = search.trim().toLowerCase();
    const matchesQuery =
      !q ||
      c.firmName.toLowerCase().includes(q) ||
      c.contactName.toLowerCase().includes(q) ||
      c.pan.toLowerCase().includes(q) ||
      c.gstin.toLowerCase().includes(q) ||
      c.phone.includes(q);
    return matchesEntity && matchesQuery;
  });

  const openAdd = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (client: CaClient) => {
    setEditingId(client.id);
    setForm({
      firmName: client.firmName,
      contactName: client.contactName,
      phone: client.phone,
      email: client.email,
      pan: client.pan,
      gstin: client.gstin,
      tan: client.tan,
      financialYear: client.financialYear,
      entityType: client.entityType,
      retainerFee: client.retainerFee,
      address: client.address || '',
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.firmName.trim() || !form.phone.trim() || !form.pan.trim()) {
      pushToast('Firm name, phone number, and PAN are required.', 'error');
      return;
    }

    const cleaned = {
      ...form,
      firmName: form.firmName.trim(),
      contactName: form.contactName.trim() || form.firmName.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      pan: form.pan.trim().toUpperCase(),
      gstin: form.gstin.trim().toUpperCase(),
      tan: form.tan.trim().toUpperCase(),
      retainerFee: Number(form.retainerFee) || 0,
    };

    if (editingId) {
      updateCaData((prev) => ({
        ...prev,
        clients: prev.clients.map((c) => (c.id === editingId ? { ...c, ...cleaned } : c)),
      }));
      pushToast(`Updated client "${cleaned.firmName}"`, 'success');
    } else {
      const newClient: CaClient = {
        ...cleaned,
        id: `ca-cli-${Date.now()}`,
        createdAt: todayISODate(),
      };
      updateCaData((prev) => ({ ...prev, clients: [newClient, ...prev.clients] }));
      pushToast(`Added client "${newClient.firmName}"`, 'success');
    }
    setModalOpen(false);
  };

  const handleDelete = (client: CaClient) => {
    updateCaData((prev) => ({
      ...prev,
      clients: prev.clients.filter((c) => c.id !== client.id),
    }));
    pushToast(`Removed "${client.firmName}" from Client Master`, 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <Briefcase className="w-6 h-6 text-amber-400" />
            Client Master
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Manage PAN, GSTIN, TAN, entity structure, financial year, and monthly retainer fees.
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          Add Client
        </button>
      </div>

      {/* Filters */}
      <div className={`${DARK_CARD_CLS} p-4 flex flex-col sm:flex-row gap-3`}>
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search firm name, contact, PAN, GSTIN, or mobile..."
            className={`${DARK_INPUT_CLS} pl-9`}
          />
        </div>
        <select
          value={entityFilter}
          onChange={(e) => setEntityFilter(e.target.value as 'all' | CaEntityType)}
          className={`${DARK_INPUT_CLS} sm:w-52`}
        >
          <option value="all">All Entity Types</option>
          {ENTITY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Client Table */}
      <div className={`${DARK_CARD_CLS} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs min-w-[820px]">
            <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
              <tr>
                <th className="px-4 py-3.5">Firm / Client Name</th>
                <th className="px-4 py-3.5">Entity &amp; FY</th>
                <th className="px-4 py-3.5">PAN / GSTIN / TAN</th>
                <th className="px-4 py-3.5">Contact</th>
                <th className="px-4 py-3.5 text-right">Retainer Fee</th>
                <th className="px-4 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-400/10">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                    No matching clients found. Add your first client to get started.
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-4 py-3.5">
                      <div className="font-semibold text-white text-sm">{c.firmName}</div>
                      <div className="text-slate-400 mt-0.5">{c.contactName}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-block px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30 font-medium">
                        {c.entityType}
                      </span>
                      <div className="text-slate-400 font-mono mt-1">{c.financialYear}</div>
                    </td>
                    <td className="px-4 py-3.5 font-mono space-y-0.5">
                      <div className="text-slate-200">PAN: {c.pan}</div>
                      <div className="text-slate-400">
                        GSTIN: {c.gstin || 'N/A'}
                      </div>
                      {c.tan && <div className="text-slate-400">TAN: {c.tan}</div>}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-mono text-slate-200">+91 {c.phone}</div>
                      <div className="text-slate-400 mt-0.5">{c.email}</div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-semibold text-amber-300 tabular-nums">
                      {formatINR(c.retainerFee)}/mo
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          title="Edit Client"
                          className="p-1.5 rounded-lg bg-sky-500/15 text-sky-300 hover:bg-sky-500/25 border border-sky-400/25"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(c)}
                          title="Delete Client"
                          className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-400/25"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-2xl shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">
                {editingId ? 'Edit Client Record' : 'Add New CA Client'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1 text-slate-400 hover:text-white rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Firm / Client Name *
                  </label>
                  <input
                    required
                    value={form.firmName}
                    onChange={(e) => setForm({ ...form, firmName: e.target.value })}
                    placeholder="e.g. Bharat Precision Tools Pvt Ltd"
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Contact Person
                  </label>
                  <input
                    value={form.contactName}
                    onChange={(e) => setForm({ ...form, contactName: e.target.value })}
                    placeholder="e.g. Rajesh Verma"
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Mobile Number *
                  </label>
                  <input
                    required
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    placeholder="98XXXXXXXX"
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="accounts@client.in"
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">PAN *</label>
                  <input
                    required
                    value={form.pan}
                    onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })}
                    placeholder="AAECB1234F"
                    maxLength={10}
                    className={`${DARK_INPUT_CLS} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">GSTIN</label>
                  <input
                    value={form.gstin}
                    onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
                    placeholder="07AAECB1234F1Z5"
                    maxLength={15}
                    className={`${DARK_INPUT_CLS} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">TAN</label>
                  <input
                    value={form.tan}
                    onChange={(e) => setForm({ ...form, tan: e.target.value.toUpperCase() })}
                    placeholder="DELB12345C"
                    maxLength={10}
                    className={`${DARK_INPUT_CLS} font-mono uppercase`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Entity Type
                  </label>
                  <select
                    value={form.entityType}
                    onChange={(e) =>
                      setForm({ ...form, entityType: e.target.value as CaEntityType })
                    }
                    className={DARK_INPUT_CLS}
                  >
                    {ENTITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Financial Year
                  </label>
                  <input
                    value={form.financialYear}
                    onChange={(e) => setForm({ ...form, financialYear: e.target.value })}
                    placeholder="FY 2026-27"
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Monthly Retainer Fee (₹)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.retainerFee}
                    onChange={(e) =>
                      setForm({ ...form, retainerFee: Number(e.target.value) || 0 })
                    }
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Address</label>
                <input
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Registered office address"
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-3 border-t border-sky-400/15">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-200 hover:bg-white/5"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  {editingId ? 'Save Changes' : 'Add Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
