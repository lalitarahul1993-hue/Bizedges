import type { Invoice, Shop } from '../types';

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatNumberIN(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN').format(safe);
}

export function todayISODate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function offsetISODate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentTimeHHMM(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

export function parseTimeToMinutes(hhmm?: string): number | null {
  if (!hhmm) return null;
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return null;
  return h * 60 + m;
}

export function calcLateMinutes(
  actualCheckIn?: string,
  scheduledCheckIn?: string,
  graceMinutes = 0
): number {
  const actual = parseTimeToMinutes(actualCheckIn);
  const scheduled = parseTimeToMinutes(scheduledCheckIn);
  if (actual === null || scheduled === null) return 0;
  const diff = actual - (scheduled + Math.max(0, graceMinutes));
  return diff > 0 ? diff : 0;
}

export function calcOvertimeHours(
  actualCheckOut?: string,
  scheduledCheckOut?: string
): number {
  const actual = parseTimeToMinutes(actualCheckOut);
  const scheduled = parseTimeToMinutes(scheduledCheckOut);
  if (actual === null || scheduled === null) return 0;
  const diffMin = actual - scheduled;
  if (diffMin <= 0) return 0;
  return Math.round((diffMin / 60) * 100) / 100;
}

export function getEffectiveLateInfo(
  rec: { checkIn?: string; lateMinutes?: number; latePenalty?: number },
  member?: { shiftCheckIn?: string; lateGraceMinutes?: number; latePenaltyAmount?: number } | null
): { lateMinutes: number; latePenalty: number } {
  const recordedMin = Math.max(0, Number(rec.lateMinutes) || 0);
  const recordedPen = Math.max(0, Number(rec.latePenalty) || 0);
  const shiftIn = member?.shiftCheckIn;
  const grace = Math.max(0, Number(member?.lateGraceMinutes) || 0);
  const penaltyAmt = Math.max(0, Number(member?.latePenaltyAmount) || 0);

  const liveMin = shiftIn && rec.checkIn ? calcLateMinutes(rec.checkIn, shiftIn, grace) : 0;
  const lateMinutes = recordedMin > 0 ? recordedMin : liveMin;
  const latePenalty =
    recordedPen > 0 ? recordedPen : lateMinutes > 0 && penaltyAmt > 0 ? penaltyAmt : 0;

  return { lateMinutes, latePenalty };
}

export function formatDateIN(isoDate: string): string {
  if (!isoDate) return '-';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const dateObj = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatTime12h(hhmm?: string): string {
  if (!hhmm) return '--:--';
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(hour12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function calcHoursBetween(checkIn?: string, checkOut?: string): number {
  const m1 = parseTimeToMinutes(checkIn);
  const m2 = parseTimeToMinutes(checkOut);
  if (m1 === null || m2 === null) return 0;
  const diffMin = m2 - m1;
  if (diffMin <= 0) return 0;
  return Math.round((diffMin / 60) * 10) / 10;
}

export function daysUntilDate(isoDate: string): number {
  const today = new Date(todayISODate() + 'T00:00:00');
  const target = new Date(isoDate + 'T00:00:00');
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function isShopTrialExpired(shop: Shop, nowMs = Date.now()): boolean {
  if (shop.plan !== 'free_trial') return false;
  if (shop.trialEndsAt) {
    const endMs = new Date(shop.trialEndsAt).getTime();
    if (!Number.isNaN(endMs)) {
      return nowMs >= endMs;
    }
  }
  return daysUntilDate(shop.expiryDate) <= 0;
}

export function isShopPaymentPending(shop: Shop): boolean {
  return shop.plan !== 'free_trial' && shop.paymentStatus === 'pending';
}

export function isShopPaidExpired(shop: Shop): boolean {
  return (
    shop.plan !== 'free_trial' &&
    shop.paymentStatus !== 'pending' &&
    daysUntilDate(shop.expiryDate) <= 0
  );
}

export function isShopAccessBlocked(shop: Shop, nowMs = Date.now()): boolean {
  if (isShopPaymentPending(shop)) return true;
  if (isShopTrialExpired(shop, nowMs)) return true;
  if (isShopPaidExpired(shop)) return true;
  return false;
}

export function getTrialCountdown(shop: Shop, nowMs = Date.now()): {
  isTrial: boolean;
  isExpired: boolean;
  daysLeft: number;
  hoursLeft: number;
  expiresDateLabel: string;
} {
  if (shop.plan !== 'free_trial') {
    return {
      isTrial: false,
      isExpired: false,
      daysLeft: 0,
      hoursLeft: 0,
      expiresDateLabel: formatDateIN(shop.expiryDate),
    };
  }

  const endMs = shop.trialEndsAt
    ? new Date(shop.trialEndsAt).getTime()
    : new Date(shop.expiryDate + 'T23:59:59').getTime();
  const diffMs = endMs - nowMs;

  if (diffMs <= 0) {
    return {
      isTrial: true,
      isExpired: true,
      daysLeft: 0,
      hoursLeft: 0,
      expiresDateLabel: formatDateIN(shop.expiryDate),
    };
  }

  const totalHours = Math.ceil(diffMs / (1000 * 60 * 60));
  const daysLeft = Math.floor(totalHours / 24);
  const hoursLeft = totalHours % 24;

  return {
    isTrial: true,
    isExpired: false,
    daysLeft,
    hoursLeft,
    expiresDateLabel: formatDateIN(shop.expiryDate),
  };
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigitWords(n: number): string {
  if (n < 20) return ONES[n];
  const t = Math.floor(n / 10);
  const o = n % 10;
  return o > 0 ? `${TENS[t]} ${ONES[o]}` : TENS[t];
}

function intToIndianWords(num: number): string {
  if (num === 0) return 'Zero';
  const parts: string[] = [];
  const crore = Math.floor(num / 10000000);
  const remCrore = num % 10000000;
  const lakh = Math.floor(remCrore / 100000);
  const remLakh = remCrore % 100000;
  const thousand = Math.floor(remLakh / 1000);
  const remThousand = remLakh % 1000;
  const hundred = Math.floor(remThousand / 100);
  const rest = remThousand % 100;

  if (crore > 0) parts.push(`${intToIndianWords(crore)} Crore`);
  if (lakh > 0) parts.push(`${twoDigitWords(lakh)} Lakh`);
  if (thousand > 0) parts.push(`${twoDigitWords(thousand)} Thousand`);
  if (hundred > 0) parts.push(`${ONES[hundred]} Hundred`);
  if (rest > 0) parts.push(twoDigitWords(rest));
  return parts.join(' ');
}

export function amountToIndianWords(amount: number): string {
  const safe = Math.max(0, Number.isFinite(amount) ? amount : 0);
  const rupees = Math.floor(safe);
  const paise = Math.round((safe - rupees) * 100);
  const rupeeText = `Rupees ${intToIndianWords(rupees)}`;
  if (paise > 0) {
    return `${rupeeText} and ${twoDigitWords(paise)} Paise Only`;
  }
  return `${rupeeText} Only`;
}

export function formatBillSummaryText(invoice: Invoice, shop: Shop): string {
  const lines: string[] = [];
  lines.push(`*${shop.name}*`);
  if (shop.address) lines.push(shop.address);
  if (invoice.applyGst && shop.gstin) lines.push(`GSTIN: ${shop.gstin}`);
  lines.push(`------------------------`);
  lines.push(`${invoice.applyGst ? 'Tax Invoice' : 'Cash Memo / Estimate'}: ${invoice.invoiceNumber}`);
  lines.push(`Date: ${formatDateIN(invoice.date)}`);
  if (invoice.poNumber) lines.push(`PO / Ref #: ${invoice.poNumber}`);
  lines.push(`Customer: ${invoice.customerName || 'Walk-in Customer'}`);
  if (invoice.customerGstin) lines.push(`Buyer GSTIN: ${invoice.customerGstin}`);
  if (invoice.customerAddress) lines.push(`Address: ${invoice.customerAddress}`);
  lines.push(`------------------------`);

  invoice.items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.name} (${item.quantity} ${item.unit} x ${formatINR(item.sellingPrice, true)}) = ${formatINR(item.total, true)}`
    );
  });

  lines.push(`------------------------`);
  lines.push(`Subtotal: ${formatINR(invoice.subtotal, true)}`);
  if (invoice.discountAmount && invoice.discountAmount > 0) {
    lines.push(`Discount: -${formatINR(invoice.discountAmount, true)}`);
  }
  if (invoice.applyGst) {
    if (invoice.taxMode === 'cgst_sgst') {
      lines.push(`CGST: ${formatINR(invoice.cgstTotal, true)}`);
      lines.push(`SGST: ${formatINR(invoice.sgstTotal, true)}`);
    } else {
      lines.push(`IGST: ${formatINR(invoice.igstTotal, true)}`);
    }
  }
  if (invoice.shippingCharges && invoice.shippingCharges > 0) {
    lines.push(`Shipping / Freight: +${formatINR(invoice.shippingCharges, true)}`);
  }
  lines.push(`*Grand Total: ${formatINR(invoice.grandTotal, true)}*`);
  lines.push(`Payment: ${invoice.paymentMethod}`);
  if (shop.invoiceFooter) {
    lines.push('');
    lines.push(shop.invoiceFooter);
  }
  return lines.join('\n');
}

export function buildWhatsAppBillUrl(invoice: Invoice, shop: Shop): string {
  const cleanedDigits = (invoice.customerPhone || '').replace(/\D/g, '');
  const phoneWithCode =
    cleanedDigits.length === 10
      ? `91${cleanedDigits}`
      : cleanedDigits.length > 10
        ? cleanedDigits
        : '';
  const text = encodeURIComponent(formatBillSummaryText(invoice, shop));
  return phoneWithCode ? `https://wa.me/${phoneWithCode}?text=${text}` : `https://wa.me/?text=${text}`;
}
