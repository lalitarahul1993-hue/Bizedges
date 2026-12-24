import type { CaComplianceTask, CaClient, CaRetainerInvoice } from '../../types/modes';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';

export function daysUntil(isoDate: string): number {
  const today = new Date(todayISODate() + 'T00:00:00').getTime();
  const target = new Date(isoDate + 'T00:00:00').getTime();
  if (Number.isNaN(target)) return 9999;
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

export function cleanWhatsAppPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildComplianceWhatsAppUrl(
  client: CaClient,
  task: CaComplianceTask,
  firmName: string
): string {
  const phone = cleanWhatsAppPhone(client.phone);
  const msg =
    `Namaste ${client.contactName} (${client.firmName}),\n\n` +
    `This is a gentle reminder from *${firmName}* regarding your pending compliance filing:\n` +
    `• Filing: *${task.taskType}* (${task.period})\n` +
    `• Due Date: *${formatDateIN(task.dueDate)}*\n` +
    `• Current Status: *${task.status}*\n\n` +
    `Kindly share the pending documents at the earliest so we can file on time and avoid late fees. Thank you!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export function buildInvoiceWhatsAppUrl(invoice: CaRetainerInvoice, firmName: string): string {
  const phone = cleanWhatsAppPhone(invoice.clientPhone);
  const msg =
    `Namaste ${invoice.clientName},\n\n` +
    `Greetings from *${firmName}*. Please find your professional fee invoice details:\n` +
    `• Invoice No: *${invoice.invoiceNumber}*\n` +
    `• Service: ${invoice.serviceDescription}\n` +
    `• Amount Payable: *${formatINR(invoice.totalAmount)}*\n` +
    `• Due Date: ${formatDateIN(invoice.dueDate)}\n` +
    `• Status: *${invoice.paymentStatus}*\n` +
    (invoice.upiId ? `• Pay via UPI: ${invoice.upiId}\n` : '') +
    `\nThank you for your continued association!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export const DARK_INPUT_CLS =
  'w-full px-3 py-2 text-sm bg-[#040B18] text-white border border-sky-400/25 rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-amber-400/70 transition-colors';

export const DARK_CARD_CLS =
  'bg-[#081226] border border-sky-400/18 rounded-xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.65)]';
