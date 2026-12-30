import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type { CrmLead, StaffMember } from '../../../types';
import { todayISODate } from '../../../utils/formatters';
import {
  autoMapCsvHeaders,
  cleanPhoneNumber,
  downloadSampleCsvTemplate,
  LEAD_SOURCES,
  normalizePhoneKey,
  parseCsvText,
  type CsvColumnMapping,
} from './crmUtils';

interface FacebookCsvImportModalProps {
  shopId: string;
  existingLeads: CrmLead[];
  staff: StaffMember[];
  onImport: (leads: Array<Omit<CrmLead, 'id' | 'activities' | 'createdAt'>>) => number;
  onClose: () => void;
}

const MAPPING_FIELDS: Array<{ key: keyof CsvColumnMapping; label: string; required?: boolean }> = [
  { key: 'name', label: 'Client Name', required: true },
  { key: 'phone', label: 'Mobile / Phone', required: true },
  { key: 'company', label: 'Company / Shop Name' },
  { key: 'email', label: 'Email' },
  { key: 'city', label: 'City / Location' },
  { key: 'campaign', label: 'Campaign / Ad Name' },
  { key: 'dealValue', label: 'Deal Value (₹)' },
  { key: 'notes', label: 'Notes' },
];

export function FacebookCsvImportModal({
  shopId,
  existingLeads,
  staff,
  onImport,
  onClose,
}: FacebookCsvImportModalProps) {
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<CsvColumnMapping>({
    name: '',
    phone: '',
    email: '',
    city: '',
    company: '',
    campaign: '',
    notes: '',
    dealValue: '',
  });
  const [defaultSource, setDefaultSource] = useState<string>('Facebook/Meta');
  const [assignStaffId, setAssignStaffId] = useState<string>('');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [error, setError] = useState('');

  const existingPhoneSet = useMemo(() => {
    const s = new Set<string>();
    for (const l of existingLeads) {
      const k = normalizePhoneKey(l.phone);
      if (k) s.add(k);
    }
    return s;
  }, [existingLeads]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        const parsed = parseCsvText(text);
        if (parsed.headers.length === 0 || parsed.rows.length === 0) {
          setError('No data rows found in this CSV file. Please upload a valid CSV.');
          return;
        }
        const { mapping: autoMap, looksLikeMeta } = autoMapCsvHeaders(parsed.headers);
        setFileName(file.name);
        setHeaders(parsed.headers);
        setRows(parsed.rows);
        setMapping(autoMap);
        if (looksLikeMeta) {
          setDefaultSource('Facebook/Meta');
        }
      } catch {
        setError('Could not read this CSV file. Check that it is saved as UTF-8 CSV.');
      }
    };
    reader.readAsText(file);
  };

  const colIndex = (headerName: string) => (headerName ? headers.indexOf(headerName) : -1);

  const previewLeads = useMemo(() => {
    const nameIdx = colIndex(mapping.name);
    const phoneIdx = colIndex(mapping.phone);
    const emailIdx = colIndex(mapping.email);
    const cityIdx = colIndex(mapping.city);
    const companyIdx = colIndex(mapping.company);
    const campaignIdx = colIndex(mapping.campaign);
    const notesIdx = colIndex(mapping.notes);
    const valIdx = colIndex(mapping.dealValue);

    const seenInFile = new Set<string>();
    const results: Array<{
      name: string;
      companyName: string;
      phone: string;
      email: string;
      city: string;
      campaign: string;
      notes: string;
      dealValue: number;
      isDuplicate: boolean;
      valid: boolean;
    }> = [];

    for (const r of rows) {
      const rawName = nameIdx >= 0 ? (r[nameIdx] || '').trim() : '';
      const rawPhone = phoneIdx >= 0 ? (r[phoneIdx] || '').trim() : '';
      const rawCompany = companyIdx >= 0 ? (r[companyIdx] || '').trim() : '';
      const cleanedPhone = cleanPhoneNumber(rawPhone);
      const phoneKey = normalizePhoneKey(cleanedPhone);
      const isDuplicate = Boolean(
        phoneKey && (existingPhoneSet.has(phoneKey) || seenInFile.has(phoneKey))
      );
      if (phoneKey) seenInFile.add(phoneKey);

      const rawCampaign = campaignIdx >= 0 ? (r[campaignIdx] || '').trim() : '';
      const rawNotes = notesIdx >= 0 ? (r[notesIdx] || '').trim() : '';
      const rawVal = valIdx >= 0 ? Number(String(r[valIdx] || '').replace(/[^\d.]/g, '')) : 0;

      results.push({
        name: rawName || rawCompany || 'Unnamed Lead',
        companyName: rawCompany || rawName || 'Lead Account',
        phone: cleanedPhone || rawPhone,
        email: emailIdx >= 0 ? (r[emailIdx] || '').trim() : '',
        city: cityIdx >= 0 ? (r[cityIdx] || '').trim() : '',
        campaign: rawCampaign,
        notes: [rawCampaign ? `Campaign: ${rawCampaign}` : '', rawNotes]
          .filter(Boolean)
          .join(' | '),
        dealValue: Number.isFinite(rawVal) && rawVal > 0 ? rawVal : 0,
        isDuplicate,
        valid: Boolean(rawName || rawCompany || cleanedPhone),
      });
    }
    return results;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, headers, mapping, existingPhoneSet]);

  const duplicateCount = previewLeads.filter((p) => p.isDuplicate).length;
  const toImportList = previewLeads.filter((p) => p.valid && (!skipDuplicates || !p.isDuplicate));

  const handleConfirmImport = () => {
    if (toImportList.length === 0) {
      setError('No valid new leads ready to import.');
      return;
    }
    const today = todayISODate();
    const payload: Array<Omit<CrmLead, 'id' | 'activities' | 'createdAt'>> = toImportList.map((item) => ({
      shopId,
      companyName: item.companyName,
      contactName: item.name,
      phone: item.phone,
      email: item.email,
      gstin: '',
      city: item.city,
      source: defaultSource || 'Facebook/Meta',
      campaignName: item.campaign || undefined,
      dealValue: item.dealValue,
      stage: 'lead',
      priority: 'medium',
      assignedStaffId: assignStaffId || undefined,
      nextFollowUpDate: today,
      notes: item.notes,
    }));
    onImport(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">
                Import Facebook (Meta) Lead Ads &amp; CSV
              </h3>
              <p className="text-xs text-slate-500">
                Auto-maps Meta columns, cleans <code>p:+91</code> phone numbers &amp; skips duplicates.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Upload Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50">
            <div className="space-y-1">
              <div className="text-sm font-semibold text-slate-900">
                {fileName ? `Loaded: ${fileName} (${rows.length} rows)` : 'Upload Meta Ads Manager / Excel CSV file'}
              </div>
              <p className="text-xs text-slate-600">
                Supports <code>full_name</code>, <code>phone_number</code>, <code>email</code>, <code>city</code>, <code>campaign_name</code>, <code>ad_name</code>, <code>form_name</code>.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadSampleCsvTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
              >
                <Download className="w-3.5 h-3.5" />
                Download Sample CSV Template
              </button>
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
              >
                <Upload className="w-3.5 h-3.5" />
                {fileName ? 'Choose Another CSV' : 'Upload .CSV File'}
              </button>
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
              <AlertCircle className="w-4 h-4 shrink-0" />
              {error}
            </div>
          )}

          {headers.length > 0 && (
            <>
              {/* Mapping Grid */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Column Mapping (Override if Needed)
                  </h4>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <label className="flex items-center gap-1.5 text-slate-700 font-medium">
                      Source:
                      <select
                        value={defaultSource}
                        onChange={(e) => setDefaultSource(e.target.value)}
                        className="px-2 py-1 rounded-md border border-slate-300 bg-white text-xs"
                      >
                        {LEAD_SOURCES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 text-slate-700 font-medium">
                      Assign Staff:
                      <select
                        value={assignStaffId}
                        onChange={(e) => setAssignStaffId(e.target.value)}
                        className="px-2 py-1 rounded-md border border-slate-300 bg-white text-xs"
                      >
                        <option value="">Unassigned (Owner)</option>
                        {staff.map((st) => (
                          <option key={st.id} value={st.id}>
                            {st.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {MAPPING_FIELDS.map((field) => (
                    <div key={field.key}>
                      <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                        {field.label}
                        {field.required ? ' *' : ''}
                      </label>
                      <select
                        value={mapping[field.key]}
                        onChange={(e) =>
                          setMapping((prev) => ({ ...prev, [field.key]: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="">-- Skip --</option>
                        {headers.map((h) => (
                          <option key={h} value={h}>
                            {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              {/* Duplicate Guard */}
              <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-700"
                  />
                  Skip Duplicate Mobile Numbers
                </label>
                <div className="flex items-center gap-3 text-xs tabular-nums">
                  <span className="text-emerald-700 font-semibold inline-flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {toImportList.length} ready to import
                  </span>
                  {duplicateCount > 0 && (
                    <span className="text-amber-700 font-semibold">
                      {duplicateCount} duplicate{duplicateCount === 1 ? '' : 's'} detected
                    </span>
                  )}
                </div>
              </div>

              {/* 5-Row Preview Table */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                  Preview (First 5 Rows)
                </h4>
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <th className="py-2 px-3 font-semibold">Client Name</th>
                        <th className="py-2 px-3 font-semibold">Mobile (Cleaned)</th>
                        <th className="py-2 px-3 font-semibold">Email</th>
                        <th className="py-2 px-3 font-semibold">City</th>
                        <th className="py-2 px-3 font-semibold">Campaign / Notes</th>
                        <th className="py-2 px-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {previewLeads.slice(0, 5).map((item, idx) => (
                        <tr key={idx} className={item.isDuplicate ? 'bg-amber-50/40' : ''}>
                          <td className="py-2 px-3 font-medium text-slate-900">{item.name}</td>
                          <td className="py-2 px-3 font-mono text-slate-800">{item.phone || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{item.email || '—'}</td>
                          <td className="py-2 px-3 text-slate-600">{item.city || '—'}</td>
                          <td className="py-2 px-3 text-slate-600 max-w-[180px] truncate">
                            {item.notes || '—'}
                          </td>
                          <td className="py-2 px-3 whitespace-nowrap">
                            {item.isDuplicate ? (
                              <span className="text-amber-700 font-semibold">
                                Duplicate{skipDuplicates ? ' (Skip)' : ''}
                              </span>
                            ) : (
                              <span className="text-emerald-700 font-semibold">New</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={toImportList.length === 0}
            onClick={handleConfirmImport}
            className="px-4 py-2 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg"
          >
            Import {toImportList.length} Lead{toImportList.length === 1 ? '' : 's'}
          </button>
        </div>
      </div>
    </div>
  );
}
