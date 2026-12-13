import { useState } from 'react';
import { Check, Copy, MessageCircle, Printer, X } from 'lucide-react';
import type { Invoice, Shop } from '../types';
import { useApp } from '../context/AppContext';
import {
  buildWhatsAppBillUrl,
  formatBillSummaryText,
  formatDateIN,
  formatINR,
} from '../utils/formatters';

interface InvoiceModalProps {
  invoice: Invoice;
  shop: Shop;
  onClose: () => void;
}

export function InvoiceModal({ invoice, shop, onClose }: InvoiceModalProps) {
  const { triggerPrintInvoice, pushToast } = useApp();
  const [format, setFormat] = useState<'a4' | 'thermal'>('a4');
  const [copied, setCopied] = useState(false);

  const whatsappUrl = buildWhatsAppBillUrl(invoice, shop);

  const handleCopySummary = async () => {
    try {
      await navigator.clipboard.writeText(formatBillSummaryText(invoice, shop));
      setCopied(true);
      pushToast('Bill summary copied for WhatsApp', 'success');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      pushToast('Copy failed — use the Send on WhatsApp link', 'warning');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4 print-hide"
      role="dialog"
      aria-modal="true"
      aria-label="Invoice Preview"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Top Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <h3 className="font-display font-semibold text-slate-900 text-base">
              {invoice.invoiceNumber}
            </h3>
            <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setFormat('a4')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  format === 'a4'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                A4 Invoice
              </button>
              <button
                type="button"
                onClick={() => setFormat('thermal')}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  format === 'thermal'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm Thermal
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopySummary}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Text'}
            </button>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Send on WhatsApp
            </a>
            <button
              type="button"
              onClick={() => triggerPrintInvoice(invoice, shop, format)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Bill
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice preview"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-200/70 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Invoice Visual Body */}
        <div className="overflow-y-auto p-6 bg-slate-100/70 flex justify-center">
          {format === 'thermal' ? (
            <div className="w-[320px] bg-white border border-slate-200 rounded-lg p-5 font-mono text-xs text-slate-900 shadow-xs">
              <div className="text-center border-b border-dashed border-slate-300 pb-3 mb-3">
                {shop.logoDataUrl && (
                  <img
                    src={shop.logoDataUrl}
                    alt={shop.name}
                    className="h-10 mx-auto mb-1.5 object-contain"
                  />
                )}
                <div className="font-bold text-sm font-display">{shop.name}</div>
                <div className="text-[11px] text-slate-600 mt-0.5">{shop.address}</div>
                <div className="text-[11px] text-slate-700">Ph: +91 {shop.phone}</div>
                {invoice.applyGst && shop.gstin && (
                  <div className="text-[11px] font-semibold mt-0.5">GSTIN: {shop.gstin}</div>
                )}
              </div>

              <div className="space-y-0.5 text-[11px] border-b border-dashed border-slate-300 pb-2.5 mb-2.5">
                <div className="flex justify-between">
                  <span className="font-semibold">{invoice.applyGst ? 'TAX INVOICE' : 'ESTIMATE / MEMO'}</span>
                  <span>{invoice.invoiceNumber}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>{formatDateIN(invoice.date)}</span>
                  <span>{invoice.paymentMethod}</span>
                </div>
                <div className="text-slate-700 pt-0.5">
                  Customer: {invoice.customerName}
                  {invoice.customerPhone ? ` · ${invoice.customerPhone}` : ''}
                </div>
              </div>

              <div className="space-y-2 border-b border-dashed border-slate-300 pb-3 mb-3">
                {invoice.items.map((item) => (
                  <div key={item.productId} className="text-[11px]">
                    <div className="font-medium text-slate-900">{item.name}</div>
                    <div className="flex justify-between text-slate-600 tabular-nums">
                      <span>
                        {item.quantity} {item.unit} x {formatINR(item.sellingPrice, true)}
                        {invoice.applyGst ? ` (+${item.gstRate}% GST)` : ''}
                      </span>
                      <span className="font-semibold text-slate-900">{formatINR(item.total, true)}</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px] tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(invoice.subtotal, true)}</span>
                </div>
                {invoice.applyGst && invoice.taxMode === 'cgst_sgst' && (
                  <>
                    <div className="flex justify-between text-slate-600">
                      <span>CGST</span>
                      <span>{formatINR(invoice.cgstTotal, true)}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>SGST</span>
                      <span>{formatINR(invoice.sgstTotal, true)}</span>
                    </div>
                  </>
                )}
                {invoice.applyGst && invoice.taxMode === 'igst' && (
                  <div className="flex justify-between text-slate-600">
                    <span>IGST</span>
                    <span>{formatINR(invoice.igstTotal, true)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-bold border-t border-dashed border-slate-300 pt-2 mt-1.5">
                  <span>TOTAL</span>
                  <span>{formatINR(invoice.grandTotal, true)}</span>
                </div>
              </div>

              {shop.invoiceFooter && (
                <p className="text-[10px] text-center text-slate-500 border-t border-dashed border-slate-300 pt-2.5 mt-3">
                  {shop.invoiceFooter}
                </p>
              )}
            </div>
          ) : (
            <div className="w-full bg-white border border-slate-200 rounded-lg p-7 text-sm text-slate-900 shadow-xs">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5 mb-5">
                <div className="flex items-start gap-3.5">
                  {shop.logoDataUrl && (
                    <img
                      src={shop.logoDataUrl}
                      alt={shop.name}
                      className="h-14 w-14 object-contain border border-slate-200 rounded-lg p-1 shrink-0"
                    />
                  )}
                  <div>
                    <h2 className="text-lg font-display font-bold text-slate-900">{shop.name}</h2>
                    <p className="text-xs text-slate-600 max-w-md mt-1">{shop.address}</p>
                    <p className="text-xs text-slate-600 mt-1">
                      Phone: +91 {shop.phone}
                      {invoice.applyGst && shop.gstin ? ` · GSTIN: ${shop.gstin}` : ''}
                    </p>
                  </div>
                </div>
                <div className="sm:text-right">
                  <div className="text-xs font-semibold text-indigo-700">
                    {invoice.applyGst ? 'Tax Invoice (GST)' : 'Cash Memo / Non-GST Estimate'}
                  </div>
                  <div className="font-mono text-sm font-semibold text-slate-900 mt-1">
                    {invoice.invoiceNumber}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {formatDateIN(invoice.date)} · {invoice.paymentMethod}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-4 bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 mb-5 text-xs">
                <div>
                  <div className="text-slate-500">Customer</div>
                  <div className="font-semibold text-slate-900 text-sm mt-0.5">{invoice.customerName}</div>
                  {invoice.customerPhone && (
                    <div className="text-slate-600">+91 {invoice.customerPhone}</div>
                  )}
                </div>
                <div className="sm:text-right">
                  <div className="text-slate-500">Generated By</div>
                  <div className="font-medium text-slate-900 mt-0.5">{invoice.createdByName}</div>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse mb-5">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-500">
                      <th className="py-2 pr-2 text-left font-medium">#</th>
                      <th className="py-2 px-2 text-left font-medium">Item</th>
                      {invoice.applyGst && <th className="py-2 px-2 text-left font-medium">HSN</th>}
                      <th className="py-2 px-2 text-right font-medium">Qty</th>
                      <th className="py-2 px-2 text-right font-medium">Rate</th>
                      {invoice.applyGst && <th className="py-2 px-2 text-right font-medium">GST</th>}
                      <th className="py-2 pl-2 text-right font-medium">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 tabular-nums">
                    {invoice.items.map((item, i) => (
                      <tr key={item.productId}>
                        <td className="py-2.5 pr-2 text-slate-500">{i + 1}</td>
                        <td className="py-2.5 px-2 font-medium text-slate-900">{item.name}</td>
                        {invoice.applyGst && (
                          <td className="py-2.5 px-2 font-mono text-slate-600">{item.hsnCode}</td>
                        )}
                        <td className="py-2.5 px-2 text-right text-slate-700">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-700">
                          {formatINR(item.sellingPrice, true)}
                        </td>
                        {invoice.applyGst && (
                          <td className="py-2.5 px-2 text-right text-slate-600">{item.gstRate}%</td>
                        )}
                        <td className="py-2.5 pl-2 text-right font-semibold text-slate-900">
                          {formatINR(item.total, true)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end">
                <div className="w-full sm:w-72 space-y-1.5 text-xs tabular-nums border-t border-slate-200 pt-3">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal</span>
                    <span className="font-medium text-slate-900">{formatINR(invoice.subtotal, true)}</span>
                  </div>
                  {invoice.applyGst && invoice.taxMode === 'cgst_sgst' && (
                    <>
                      <div className="flex justify-between text-slate-600">
                        <span>CGST</span>
                        <span>{formatINR(invoice.cgstTotal, true)}</span>
                      </div>
                      <div className="flex justify-between text-slate-600">
                        <span>SGST</span>
                        <span>{formatINR(invoice.sgstTotal, true)}</span>
                      </div>
                    </>
                  )}
                  {invoice.applyGst && invoice.taxMode === 'igst' && (
                    <div className="flex justify-between text-slate-600">
                      <span>IGST</span>
                      <span>{formatINR(invoice.igstTotal, true)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-base font-bold text-slate-900 border-t border-slate-300 pt-2.5 mt-1">
                    <span>Grand Total</span>
                    <span>{formatINR(invoice.grandTotal, true)}</span>
                  </div>
                </div>
              </div>

              {shop.invoiceFooter && (
                <p className="text-xs text-slate-500 border-t border-slate-200 pt-4 mt-6">
                  {shop.invoiceFooter}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
