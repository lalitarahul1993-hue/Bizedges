import type { ClinicPrescription, ClinicReceipt } from '../../types/modes';
import { formatDateIN, formatINR, todayISODate } from '../../utils/formatters';

export function clinicDaysUntil(isoDate: string): number {
  const today = new Date(todayISODate() + 'T00:00:00').getTime();
  const target = new Date(isoDate + 'T00:00:00').getTime();
  if (Number.isNaN(target)) return 9999;
  return Math.round((target - today) / (1000 * 60 * 60 * 24));
}

function cleanPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function buildRxWhatsAppUrl(
  rx: ClinicPrescription,
  clinicName: string,
  doctorName: string
): string {
  const phone = cleanPhone(rx.patientPhone);
  const medsText = rx.medicines
    .map((m, i) => `${i + 1}. *${m.name}* — ${m.dosage} (${m.timing}) for ${m.duration}`)
    .join('\n');
  const msg =
    `Namaste ${rx.patientName},\n\n` +
    `Your digital prescription from *${clinicName}* (${doctorName}):\n` +
    `• Rx No: *${rx.rxNumber}* | Date: ${formatDateIN(rx.date)}\n` +
    `• Diagnosis: ${rx.diagnosis}\n\n` +
    `*Medicines:*\n${medsText}\n\n` +
    (rx.advice ? `*Advice:* ${rx.advice}\n` : '') +
    (rx.nextFollowUpDate ? `*Next Follow-up:* ${formatDateIN(rx.nextFollowUpDate)}\n` : '') +
    `\nWishing you a speedy recovery!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export function buildReceiptWhatsAppUrl(receipt: ClinicReceipt, clinicName: string): string {
  const phone = cleanPhone(receipt.patientPhone);
  const msg =
    `Namaste ${receipt.patientName},\n\n` +
    `Payment receipt from *${clinicName}*:\n` +
    `• Receipt No: *${receipt.receiptNumber}*\n` +
    `• Date: ${formatDateIN(receipt.date)}\n` +
    `• Total Paid: *${formatINR(receipt.totalAmount)}* (${receipt.paymentMode})\n` +
    (receipt.itemsNote ? `• Details: ${receipt.itemsNote}\n` : '') +
    `\nThank you for visiting!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
}

export const COMMON_RX_TEMPLATES = [
  { name: 'Paracetamol 650mg (Dolo 650)', dosage: '1-0-1', timing: 'After Food' as const, duration: '3 Days' },
  { name: 'Pantoprazole 40mg (Pan 40)', dosage: '1-0-0', timing: 'Empty Stomach' as const, duration: '5 Days' },
  { name: 'Azithromycin 500mg (Azee 500)', dosage: '1-0-0', timing: 'After Food' as const, duration: '3 Days' },
  { name: 'Amoxicillin + Clavulanate 625mg', dosage: '1-0-1', timing: 'After Food' as const, duration: '5 Days' },
  { name: 'Cetirizine 10mg', dosage: '0-0-1', timing: 'After Food' as const, duration: '5 Days' },
  { name: 'Metformin 500mg SR', dosage: '1-0-1', timing: 'With Food' as const, duration: '30 Days' },
  { name: 'Telmisartan 40mg', dosage: '1-0-0', timing: 'After Food' as const, duration: '30 Days' },
  { name: 'Vitamin D3 60000 IU Sachet', dosage: 'Once Weekly', timing: 'After Food' as const, duration: '4 Weeks' },
];

export const CLINIC_INPUT_CLS =
  'w-full px-3 py-2 text-sm bg-[#040B18] text-white border border-sky-400/25 rounded-lg placeholder:text-slate-400 focus:outline-none focus:border-emerald-400/70 transition-colors';

export const CLINIC_CARD_CLS =
  'bg-[#081226] border border-sky-400/18 rounded-xl shadow-[0_12px_32px_-12px_rgba(0,0,0,0.65)]';
