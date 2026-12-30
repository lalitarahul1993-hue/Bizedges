import type { CrmStage } from '../../../types';

export interface PipelineStageDef {
  id: CrmStage;
  label: string;
  tone: string;
  badgeBg: string;
  borderTop: string;
}

export const PIPELINE_STAGES: PipelineStageDef[] = [
  {
    id: 'lead',
    label: 'New Lead',
    tone: 'text-slate-700',
    badgeBg: 'bg-slate-100 text-slate-700 border-slate-200',
    borderTop: 'border-t-slate-400',
  },
  {
    id: 'contacted',
    label: 'Contacted',
    tone: 'text-sky-700',
    badgeBg: 'bg-sky-50 text-sky-700 border-sky-200',
    borderTop: 'border-t-sky-500',
  },
  {
    id: 'followup_scheduled',
    label: 'Follow-up Scheduled',
    tone: 'text-amber-700',
    badgeBg: 'bg-amber-50 text-amber-800 border-amber-200',
    borderTop: 'border-t-amber-500',
  },
  {
    id: 'proposal',
    label: 'Proposal Sent',
    tone: 'text-indigo-700',
    badgeBg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    borderTop: 'border-t-indigo-600',
  },
  {
    id: 'won',
    label: 'Won',
    tone: 'text-emerald-700',
    badgeBg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    borderTop: 'border-t-emerald-600',
  },
  {
    id: 'lost',
    label: 'Lost',
    tone: 'text-rose-700',
    badgeBg: 'bg-rose-50 text-rose-700 border-rose-200',
    borderTop: 'border-t-rose-500',
  },
];

/**
 * Maps legacy stage IDs ('qualified', 'negotiation') safely onto the 6 canonical pipeline columns
 * without mutating saved localStorage/Firestore documents.
 */
export function toCanonicalStage(stage: CrmStage): CrmStage {
  if (stage === 'qualified') return 'followup_scheduled';
  if (stage === 'negotiation') return 'proposal';
  return stage;
}

export function getStageDef(stage: CrmStage): PipelineStageDef {
  const canonical = toCanonicalStage(stage);
  return PIPELINE_STAGES.find((s) => s.id === canonical) || PIPELINE_STAGES[0];
}

export const LEAD_SOURCES = [
  'Manual',
  'Facebook/Meta',
  'IndiaMart',
  'Walk-in',
  'Referral',
] as const;

/**
 * Strips Meta Ads prefixes like `p:+91`, `+91`, spaces, dashes, and parentheses
 * to normalize mobile numbers cleanly.
 */
export function cleanPhoneNumber(raw: string): string {
  if (!raw) return '';
  let str = String(raw).trim();
  str = str.replace(/^p\s*:\s*/i, '');
  str = str.replace(/^\+?91[\s\-()]*/, (match) => {
    const digitsOnly = str.replace(/\D/g, '');
    return digitsOnly.length > 10 ? '' : match;
  });
  const digits = str.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length > 10) {
    return digits.slice(-10);
  }
  return digits;
}

export function normalizePhoneKey(raw: string): string {
  const digits = (raw || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function buildTelHref(phone: string): string {
  const digits = (phone || '').replace(/\D/g, '');
  if (!digits) return '';
  return `tel:${digits.length === 10 ? `+91${digits}` : `+${digits}`}`;
}

export function buildWhatsAppGreetingUrl(params: {
  phone: string;
  clientName: string;
  shopName: string;
  companyName?: string;
}): string {
  const digits = (params.phone || '').replace(/\D/g, '');
  const phoneWithCode =
    digits.length === 10 ? `91${digits}` : digits.length > 10 ? digits : '';
  const name = params.clientName || params.companyName || 'Sir/Madam';
  const greeting = `Namaste ${name}, greetings from ${params.shopName}! Following up regarding your inquiry. Please let us know a convenient time to connect.`;
  const encoded = encodeURIComponent(greeting);
  return phoneWithCode
    ? `https://wa.me/${phoneWithCode}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

/**
 * Parses CSV text handling quoted fields, escaped quotes, and CRLF/LF newlines.
 */
export function parseCsvText(text: string): { headers: string[]; rows: string[][] } {
  const cleanedText = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentCell = '';
  let inQuotes = false;

  for (let i = 0; i < cleanedText.length; i++) {
    const ch = cleanedText[i];
    const next = cleanedText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentCell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentCell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentCell.trim());
      currentCell = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c !== '')) rows.push(currentRow);
      currentRow = [];
      currentCell = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentCell.trim());
      if (currentRow.some((c) => c !== '')) rows.push(currentRow);
      currentRow = [];
      currentCell = '';
    } else {
      currentCell += ch;
    }
  }
  currentRow.push(currentCell.trim());
  if (currentRow.some((c) => c !== '')) rows.push(currentRow);

  if (rows.length === 0) return { headers: [], rows: [] };
  const headers = rows[0].map((h, idx) => h || `column_${idx + 1}`);
  return { headers, rows: rows.slice(1) };
}

export interface CsvColumnMapping {
  name: string;
  phone: string;
  email: string;
  city: string;
  company: string;
  campaign: string;
  notes: string;
  dealValue: string;
}

const NAME_CANDIDATES = ['full_name', 'fullname', 'name', 'first_name', 'firstname', 'client_name', 'customer_name'];
const PHONE_CANDIDATES = ['phone_number', 'phonenumber', 'phone', 'mobile', 'mobile_number', 'contact', 'whatsapp_number', 'whatsapp'];
const EMAIL_CANDIDATES = ['email', 'email_address', 'e-mail', 'mail'];
const CITY_CANDIDATES = ['city', 'location', 'state', 'address', 'town'];
const COMPANY_CANDIDATES = ['company_name', 'company', 'business_name', 'shop_name', 'organization', 'firm'];
const CAMPAIGN_CANDIDATES = ['campaign_name', 'ad_name', 'form_name', 'adset_name', 'campaign', 'ad'];
const NOTES_CANDIDATES = ['notes', 'note', 'remarks', 'message', 'comments', 'inquiry'];
const VALUE_CANDIDATES = ['deal_value', 'value', 'budget', 'amount', 'price'];

function findHeader(headers: string[], candidates: string[]): string {
  const lowerMap = headers.map((h) => ({ raw: h, key: h.trim().toLowerCase().replace(/\s+/g, '_') }));
  for (const candidate of candidates) {
    const exact = lowerMap.find((h) => h.key === candidate);
    if (exact) return exact.raw;
  }
  for (const candidate of candidates) {
    const partial = lowerMap.find((h) => h.key.includes(candidate));
    if (partial) return partial.raw;
  }
  return '';
}

export function autoMapCsvHeaders(headers: string[]): {
  mapping: CsvColumnMapping;
  looksLikeMeta: boolean;
} {
  const mapping: CsvColumnMapping = {
    name: findHeader(headers, NAME_CANDIDATES),
    phone: findHeader(headers, PHONE_CANDIDATES),
    email: findHeader(headers, EMAIL_CANDIDATES),
    city: findHeader(headers, CITY_CANDIDATES),
    company: findHeader(headers, COMPANY_CANDIDATES),
    campaign: findHeader(headers, CAMPAIGN_CANDIDATES),
    notes: findHeader(headers, NOTES_CANDIDATES),
    dealValue: findHeader(headers, VALUE_CANDIDATES),
  };

  const lowerSet = new Set(headers.map((h) => h.trim().toLowerCase()));
  const looksLikeMeta =
    lowerSet.has('campaign_name') ||
    lowerSet.has('ad_name') ||
    lowerSet.has('form_name') ||
    lowerSet.has('adset_name') ||
    lowerSet.has('full_name') ||
    lowerSet.has('phone_number');

  return { mapping, looksLikeMeta };
}

export function downloadSampleCsvTemplate() {
  const csv = [
    'full_name,company_name,phone_number,email,city,campaign_name,ad_name,deal_value,notes',
    'Rohan Sharma,Sharma Traders,p:+91 9876543210,rohan@sharmatraders.in,Delhi,Diwali Wholesale Offer,Reel Ad 1,45000,Interested in bulk supply',
    'Priya Verma,Verma Enterprises,+91-9811122233,priya@vermaent.in,Jaipur,Facebook Lead Form,Catalog Carousel,28000,Requested quotation PDF',
    'Amit Patel,Patel Hardware,9822233344,amit@patelhw.in,Ahmedabad,IndiaMart Inquiry,,65000,Follow up tomorrow morning',
  ].join('\n');

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'royal_bizedge_leads_template.csv';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
