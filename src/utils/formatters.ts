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
  if (!checkIn || !checkOut) return 0;
  const [h1, m1] = checkIn.split(':').map(Number);
  const [h2, m2] = checkOut.split(':').map(Number);
  if ([h1, m1, h2, m2].some((v) => Number.isNaN(v))) return 0;
  const diffMin = h2 * 60 + m2 - (h1 * 60 + m1);
  if (diffMin <= 0) return 0;
  return Math.round((diffMin / 60) * 10) / 10;
}

export function daysUntilDate(isoDate: string): number {
  const today = new Date(todayISODate() + 'T00:00:00');
  const target = new Date(isoDate + 'T00:00:00');
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function formatBillSummaryText(invoice: Invoice, shop: Shop): string {
  const lines: string[] = [];
  lines.push(`*${shop.name}*`);
  if (shop.address) lines.push(shop.address);
  if (invoice.applyGst && shop.gstin) lines.push(`GSTIN: ${shop.gstin}`);
  lines.push(`------------------------`);
  lines.push(`${invoice.applyGst ? 'Tax Invoice' : 'Cash Memo / Estimate'}: ${invoice.invoiceNumber}`);
  lines.push(`Date: ${formatDateIN(invoice.date)}`);
  lines.push(`Customer: ${invoice.customerName || 'Walk-in Customer'}`);
  lines.push(`------------------------`);

  invoice.items.forEach((item, idx) => {
    lines.push(
      `${idx + 1}. ${item.name} (${item.quantity} ${item.unit} x ${formatINR(item.sellingPrice, true)}) = ${formatINR(item.total, true)}`
    );
  });

  lines.push(`------------------------`);
  lines.push(`Subtotal: ${formatINR(invoice.subtotal, true)}`);
  if (invoice.applyGst) {
    if (invoice.taxMode === 'cgst_sgst') {
      lines.push(`CGST: ${formatINR(invoice.cgstTotal, true)}`);
      lines.push(`SGST: ${formatINR(invoice.sgstTotal, true)}`);
    } else {
      lines.push(`IGST: ${formatINR(invoice.igstTotal, true)}`);
    }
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
