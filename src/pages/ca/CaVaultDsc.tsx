import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileText,
  KeyRound,
  Plus,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useWorkspaceMode } from '../../context/WorkspaceModeContext';
import { useApp } from '../../context/AppContext';
import type { CaDocumentChecklistItem, CaDscRecord } from '../../types/modes';
import { formatDateIN, todayISODate } from '../../utils/formatters';
import { DARK_CARD_CLS, DARK_INPUT_CLS, daysUntil } from './caUtils';

const DOC_TYPES: CaDocumentChecklistItem['docType'][] = [
  'Bank Statement',
  'Sales/Purchase Register',
  'Form-16',
  'TDS Challan',
  'Audit Trial Balance',
];

export function CaVaultDsc() {
  const { caData, updateCaData } = useWorkspaceMode();
  const { pushToast } = useApp();
  const [section, setSection] = useState<'docs' | 'dsc'>('docs');
  const [docModal, setDocModal] = useState(false);
  const [dscModal, setDscModal] = useState(false);

  const [docForm, setDocForm] = useState<{
    clientId: string;
    docType: CaDocumentChecklistItem['docType'];
    financialYear: string;
    period: string;
    remarks: string;
  }>({
    clientId: caData.clients[0]?.id || '',
    docType: 'Bank Statement',
    financialYear: 'FY 2026-27',
    period: 'Dec 2026',
    remarks: '',
  });

  const [dscForm, setDscForm] = useState<{
    clientId: string;
    holderName: string;
    dscClass: CaDscRecord['dscClass'];
    provider: string;
    tokenSerial: string;
    expiryDate: string;
    custodian: string;
  }>({
    clientId: caData.clients[0]?.id || '',
    holderName: '',
    dscClass: 'Class 3 (Combo)',
    provider: 'eMudhra',
    tokenSerial: '',
    expiryDate: todayISODate(),
    custodian: 'Office Vault',
  });

  const clientMap = new Map(caData.clients.map((c) => [c.id, c]));
  const expiringSoonCount = caData.dscRecords.filter((d) => daysUntil(d.expiryDate) <= 30).length;

  const toggleDocReceived = (docId: string) => {
    updateCaData((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === docId
          ? {
              ...d,
              received: !d.received,
              receivedDate: !d.received ? todayISODate() : undefined,
            }
          : d
      ),
    }));
  };

  const addDocument = (e: React.FormEvent) => {
    e.preventDefault();
    if (!docForm.clientId) {
      pushToast('Please select a client first.', 'error');
      return;
    }
    const newDoc: CaDocumentChecklistItem = {
      id: `ca-doc-${Date.now()}`,
      clientId: docForm.clientId,
      docType: docForm.docType,
      financialYear: docForm.financialYear.trim() || 'FY 2026-27',
      period: docForm.period.trim() || 'FY 2026-27',
      received: false,
      remarks: docForm.remarks.trim(),
    };
    updateCaData((prev) => ({ ...prev, documents: [newDoc, ...prev.documents] }));
    pushToast(`Added "${newDoc.docType}" to Document Vault`, 'success');
    setDocModal(false);
  };

  const addDsc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!dscForm.clientId || !dscForm.holderName.trim()) {
      pushToast('Client and DSC holder name are required.', 'error');
      return;
    }
    const newDsc: CaDscRecord = {
      id: `ca-dsc-${Date.now()}`,
      clientId: dscForm.clientId,
      holderName: dscForm.holderName.trim(),
      dscClass: dscForm.dscClass,
      provider: dscForm.provider.trim() || 'eMudhra',
      tokenSerial: dscForm.tokenSerial.trim() || 'N/A',
      expiryDate: dscForm.expiryDate,
      custodian: dscForm.custodian,
    };
    updateCaData((prev) => ({ ...prev, dscRecords: [newDsc, ...prev.dscRecords] }));
    pushToast(`Saved DSC record for ${newDsc.holderName}`, 'success');
    setDscModal(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-white flex items-center gap-2">
            <KeyRound className="w-6 h-6 text-amber-400" />
            Document Vault &amp; DSC Tracker
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Track received client documents and auto-flag Digital Signature Certificates expiring within 30 days.
          </p>
        </div>

        <button
          type="button"
          onClick={() => (section === 'docs' ? setDocModal(true) : setDscModal(true))}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors shrink-0"
        >
          <Plus className="w-4 h-4" />
          {section === 'docs' ? 'Add Document Item' : 'Add DSC Token'}
        </button>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#071124] border border-sky-400/20">
        <button
          type="button"
          onClick={() => setSection('docs')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            section === 'docs'
              ? 'bg-sky-500/20 text-sky-200 border border-sky-400/40'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Client Documents ({caData.documents.length})
        </button>
        <button
          type="button"
          onClick={() => setSection('dsc')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            section === 'dsc'
              ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
              : 'text-slate-400 hover:text-white border border-transparent'
          }`}
        >
          <ShieldAlert className="w-3.5 h-3.5" />
          DSC Tokens ({caData.dscRecords.length})
          {expiringSoonCount > 0 && (
            <span className="px-1.5 py-0.5 rounded bg-rose-500/25 text-rose-300 text-[10px] font-mono">
              {expiringSoonCount} alert
            </span>
          )}
        </button>
      </div>

      {section === 'docs' ? (
        <div className={`${DARK_CARD_CLS} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[720px]">
              <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
                <tr>
                  <th className="px-4 py-3.5">Client</th>
                  <th className="px-4 py-3.5">Document Type</th>
                  <th className="px-4 py-3.5">FY / Period</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Remarks</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/10">
                {caData.documents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                      No document checklist entries yet.
                    </td>
                  </tr>
                ) : (
                  caData.documents.map((doc) => {
                    const client = clientMap.get(doc.clientId);
                    return (
                      <tr key={doc.id} className="hover:bg-white/[0.02]">
                        <td className="px-4 py-3.5 font-semibold text-white">
                          {client?.firmName || 'Client Deleted'}
                        </td>
                        <td className="px-4 py-3.5 text-slate-200">{doc.docType}</td>
                        <td className="px-4 py-3.5 font-mono text-slate-300">
                          {doc.financialYear} · {doc.period}
                        </td>
                        <td className="px-4 py-3.5">
                          <button
                            type="button"
                            onClick={() => toggleDocReceived(doc.id)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] font-semibold transition-colors ${
                              doc.received
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35 hover:bg-emerald-500/25'
                                : 'bg-amber-500/15 text-amber-300 border-amber-400/35 hover:bg-amber-500/25'
                            }`}
                          >
                            {doc.received ? (
                              <>
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Received {doc.receivedDate ? `(${formatDateIN(doc.receivedDate)})` : ''}
                              </>
                            ) : (
                              <>
                                <Clock className="w-3.5 h-3.5" />
                                Pending (Click to Mark)
                              </>
                            )}
                          </button>
                        </td>
                        <td className="px-4 py-3.5 text-slate-400">{doc.remarks || '—'}</td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => {
                              updateCaData((prev) => ({
                                ...prev,
                                documents: prev.documents.filter((d) => d.id !== doc.id),
                              }));
                              pushToast('Document item removed', 'info');
                            }}
                            className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-400/25"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className={`${DARK_CARD_CLS} overflow-hidden`}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="bg-[#060E1F] text-slate-400 uppercase tracking-wider text-[11px] border-b border-sky-400/15">
                <tr>
                  <th className="px-4 py-3.5">Holder &amp; Client</th>
                  <th className="px-4 py-3.5">Class &amp; Provider</th>
                  <th className="px-4 py-3.5">Token Serial</th>
                  <th className="px-4 py-3.5">Custodian</th>
                  <th className="px-4 py-3.5">Expiry Status</th>
                  <th className="px-4 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-400/10">
                {caData.dscRecords.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-slate-400 text-sm">
                      No DSC tokens added yet.
                    </td>
                  </tr>
                ) : (
                  [...caData.dscRecords]
                    .sort((a, b) => a.expiryDate.localeCompare(b.expiryDate))
                    .map((dsc) => {
                      const client = clientMap.get(dsc.clientId);
                      const diff = daysUntil(dsc.expiryDate);
                      const isExpired = diff < 0;
                      const isUrgent = diff >= 0 && diff <= 30;
                      return (
                        <tr
                          key={dsc.id}
                          className={`${
                            isExpired || isUrgent ? 'bg-rose-500/[0.06]' : 'hover:bg-white/[0.02]'
                          }`}
                        >
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-white text-sm">
                              {dsc.holderName}
                            </div>
                            <div className="text-slate-400 mt-0.5">
                              {client?.firmName || 'Client'}
                            </div>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="text-slate-200 font-medium">{dsc.dscClass}</div>
                            <div className="text-slate-400">{dsc.provider}</div>
                          </td>
                          <td className="px-4 py-3.5 font-mono text-slate-200">
                            {dsc.tokenSerial}
                          </td>
                          <td className="px-4 py-3.5">
                            <span className="px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-400/30">
                              {dsc.custodian}
                            </span>
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="font-mono text-slate-200">
                              {formatDateIN(dsc.expiryDate)}
                            </div>
                            <span
                              className={`inline-block mt-1 px-2 py-0.5 rounded text-[10px] font-bold border ${
                                isExpired
                                  ? 'bg-rose-500/25 text-rose-200 border-rose-400/60'
                                  : isUrgent
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-400/45'
                                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/30'
                              }`}
                            >
                              {isExpired
                                ? `EXPIRED ${Math.abs(diff)}d AGO`
                                : isUrgent
                                ? `EXPIRING IN ${diff} DAYS`
                                : `Valid (${diff}d left)`}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                updateCaData((prev) => ({
                                  ...prev,
                                  dscRecords: prev.dscRecords.filter((d) => d.id !== dsc.id),
                                }));
                                pushToast('DSC record deleted', 'info');
                              }}
                              className="p-1.5 rounded-lg bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-400/25"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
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

      {/* Add Document Modal */}
      {docModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">Add Document Checklist</h3>
              <button
                type="button"
                onClick={() => setDocModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={addDocument} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Client *</label>
                <select
                  required
                  value={docForm.clientId}
                  onChange={(e) => setDocForm({ ...docForm, clientId: e.target.value })}
                  className={DARK_INPUT_CLS}
                >
                  {caData.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firmName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Document</label>
                <select
                  value={docForm.docType}
                  onChange={(e) =>
                    setDocForm({
                      ...docForm,
                      docType: e.target.value as CaDocumentChecklistItem['docType'],
                    })
                  }
                  className={DARK_INPUT_CLS}
                >
                  {DOC_TYPES.map((dt) => (
                    <option key={dt} value={dt}>
                      {dt}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">FY</label>
                  <input
                    value={docForm.financialYear}
                    onChange={(e) => setDocForm({ ...docForm, financialYear: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Period</label>
                  <input
                    value={docForm.period}
                    onChange={(e) => setDocForm({ ...docForm, period: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Remarks</label>
                <input
                  value={docForm.remarks}
                  onChange={(e) => setDocForm({ ...docForm, remarks: e.target.value })}
                  placeholder="Optional notes"
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDocModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  Add Document
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add DSC Modal */}
      {dscModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-xs">
          <div className="bg-[#09152B] border border-sky-400/25 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-sky-400/15 flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">Add DSC Token</h3>
              <button
                type="button"
                onClick={() => setDscModal(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={addDsc} className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Client *</label>
                <select
                  required
                  value={dscForm.clientId}
                  onChange={(e) => setDscForm({ ...dscForm, clientId: e.target.value })}
                  className={DARK_INPUT_CLS}
                >
                  {caData.clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.firmName}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  DSC Holder Name *
                </label>
                <input
                  required
                  value={dscForm.holderName}
                  onChange={(e) => setDscForm({ ...dscForm, holderName: e.target.value })}
                  placeholder="Director / Proprietor Name"
                  className={DARK_INPUT_CLS}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Class</label>
                  <select
                    value={dscForm.dscClass}
                    onChange={(e) =>
                      setDscForm({ ...dscForm, dscClass: e.target.value as CaDscRecord['dscClass'] })
                    }
                    className={DARK_INPUT_CLS}
                  >
                    <option value="Class 2">Class 2</option>
                    <option value="Class 3 (Signing)">Class 3 (Signing)</option>
                    <option value="Class 3 (Combo)">Class 3 (Combo)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">Provider</label>
                  <input
                    value={dscForm.provider}
                    onChange={(e) => setDscForm({ ...dscForm, provider: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Token Serial
                  </label>
                  <input
                    value={dscForm.tokenSerial}
                    onChange={(e) => setDscForm({ ...dscForm, tokenSerial: e.target.value })}
                    className={`${DARK_INPUT_CLS} font-mono`}
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Expiry Date *
                  </label>
                  <input
                    required
                    type="date"
                    value={dscForm.expiryDate}
                    onChange={(e) => setDscForm({ ...dscForm, expiryDate: e.target.value })}
                    className={DARK_INPUT_CLS}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Custodian</label>
                <select
                  value={dscForm.custodian}
                  onChange={(e) => setDscForm({ ...dscForm, custodian: e.target.value })}
                  className={DARK_INPUT_CLS}
                >
                  <option value="Office Vault">Office Vault</option>
                  <option value="With Client">With Client</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setDscModal(false)}
                  className="px-4 py-2 text-xs font-semibold rounded-lg border border-slate-600 text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold rounded-lg bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  Save DSC
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
