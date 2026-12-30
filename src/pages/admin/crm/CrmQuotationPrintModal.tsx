import React from 'react';
import { Printer, Receipt, X } from 'lucide-react';
import type { CrmQuotation, Shop } from '../../../types';
import { amountToIndianWords, formatDateIN, formatINR } from '../../../utils/formatters';

interface CrmQuotationPrintModalProps {
  quotation: CrmQuotation;
  shop: Shop;
  onClose: () => void;
  onConvertToGstBill?: () => void;
}

export function CrmQuotationPrintModal({
  quotation,
  shop,
  onClose,
  onConvertToGstBill,
}: CrmQuotationPrintModalProps) {
  const isProforma = quotation.kind === 'proforma';

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
      <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl shadow-2xl overflow-hidden print:border-0 print:shadow-none print:rounded-none print:max-w-none">
        {/* Action bar (hidden in print) */}
        <div className="print-hide px-6 py-3.5 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
          <div className="font-display font-bold text-sm text-slate-900">
            {isProforma ? 'Proforma Invoice Preview' : 'Quotation Preview'} · {quotation.quoteNumber}
          </div>
          <div className="flex items-center gap-2">
            {onConvertToGstBill && (
              <button
                type="button"
                onClick={onConvertToGstBill}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-lg"
              >
                <Receipt className="w-3.5 h-3.5" />
                Final GST Bill
              </button>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg"
            >
              <Printer className="w-3.5 h-3.5" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Sheet */}
        <div className="p-8 space-y-6 text-slate-900 print-a4">
          <div className="flex items-start justify-between gap-6 border-b border-slate-300 pb-5">
            <div className="flex items-start gap-3.5">
              {shop.logoDataUrl && (
                <img
                  src={shop.logoDataUrl}
                  alt={shop.name}
                  className="w-16 h-16 object-contain rounded-lg border border-slate-200 p-1 bg-white"
                />
              )}
              <div>
                <h1 className="font-display font-bold text-xl text-slate-900">{shop.name}</h1>
                <p className="text-xs text-slate-600 max-w-sm mt-0.5">{shop.address}</p>
                <div className="text-xs text-slate-700 mt-1 space-x-3">
                  {shop.phone && <span>Phone: {shop.phone}</span>}
                  {shop.gstin && <span className="font-mono font-semibold">GSTIN: {shop.gstin}</span>}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="inline-block px-3 py-1 rounded bg-indigo-50 border border-indigo-200 text-indigo-800 text-[11px] font-bold uppercase tracking-wider">
                {isProforma ? 'Proforma Invoice' : 'Quotation'}
              </div>
              <div className="font-mono font-bold text-base text-slate-900 mt-1.5">
                {quotation.quoteNumber}
              </div>
              <div className="text-xs text-slate-600 mt-0.5">
                Date: {formatDateIN(quotation.issueDate)}
              </div>
              <div className="text-xs text-slate-600">
                Valid Until: {formatDateIN(quotation.validUntil)}
              </div>
            </div>
          </div>

          {/* Client Box */}
          <div className="rounded-lg bg-slate-50 border border-slate-200 p-4 flex flex-wrap justify-between gap-4 text-xs">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Prepared For
              </div>
              <div className="font-bold text-sm text-slate-900 mt-0.5">
                {quotation.companyName || quotation.clientName}
              </div>
              {quotation.clientName && quotation.companyName && (
                <div className="text-slate-700">Attn: {quotation.clientName}</div>
              )}
              {quotation.clientAddress && (
                <div className="text-slate-600 mt-0.5">{quotation.clientAddress}</div>
              )}
            </div>
            <div className="text-right text-slate-700 space-y-0.5">
              {quotation.clientPhone && <div>Mobile: {quotation.clientPhone}</div>}
              {quotation.clientEmail && <div>Email: {quotation.clientEmail}</div>}
              {quotation.clientGstin && (
                <div className="font-mono font-semibold">GSTIN: {quotation.clientGstin}</div>
              )}
            </div>
          </div>

          {/* Line Items */}
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-y-2 border-slate-800 bg-slate-50 text-slate-800">
                <th className="py-2.5 px-3 font-bold">#</th>
                <th className="py-2.5 px-3 font-bold">Item / Service Description</th>
                <th className="py-2.5 px-3 font-bold text-right">Qty</th>
                <th className="py-2.5 px-3 font-bold text-right">Rate</th>
                {quotation.applyGst && <th className="py-2.5 px-3 font-bold text-right">GST</th>}
                <th className="py-2.5 px-3 font-bold text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {quotation.items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-3 text-slate-500">{idx + 1}</td>
                  <td className="py-2.5 px-3 font-medium text-slate-900">
                    {item.name}
                    {item.hsnCode && (
                      <div className="text-[10px] text-slate-500 font-mono">HSN: {item.hsnCode}</div>
                    )}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    {item.qty} {item.unit || ''}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {formatINR(item.rate, true)}
                  </td>
                  {quotation.applyGst && (
                    <td className="py-2.5 px-3 text-right tabular-nums">{item.gstRate}%</td>
                  )}
                  <td className="py-2.5 px-3 text-right font-mono font-semibold tabular-nums">
                    {formatINR(item.amount, true)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-start pt-2">
            <div className="sm:col-span-7 space-y-3">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Amount in Words
                </div>
                <div className="text-xs font-semibold text-slate-800 mt-0.5">
                  {amountToIndianWords(quotation.grandTotal)}
                </div>
              </div>
              {quotation.terms && (
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Terms &amp; Conditions
                  </div>
                  <p className="text-[11px] text-slate-600 whitespace-pre-line mt-0.5">
                    {quotation.terms}
                  </p>
                </div>
              )}
            </div>
            <div className="sm:col-span-5 border border-slate-200 rounded-lg p-3.5 space-y-1.5 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">
                  {formatINR(quotation.subtotal, true)}
                </span>
              </div>
              {quotation.applyGst && quotation.taxMode === 'cgst_sgst' && (
                <>
                  <div className="flex justify-between text-slate-600">
                    <span>CGST</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(quotation.cgstTotal, true)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-600">
                    <span>SGST</span>
                    <span className="font-mono tabular-nums">
                      {formatINR(quotation.sgstTotal, true)}
                    </span>
                  </div>
                </>
              )}
              {quotation.applyGst && quotation.taxMode === 'igst' && (
                <div className="flex justify-between text-slate-600">
                  <span>IGST</span>
                  <span className="font-mono tabular-nums">
                    {formatINR(quotation.igstTotal, true)}
                  </span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-800 flex justify-between text-sm font-bold text-slate-900">
                <span>Grand Total</span>
                <span className="font-mono tabular-nums">
                  {formatINR(quotation.grandTotal, true)}
                </span>
              </div>
            </div>
          </div>

          <div className="pt-6 border-t border-slate-200 flex items-end justify-between text-xs text-slate-600">
            <div>{shop.invoiceFooter || 'Thank you for your business!'}</div>
            <div className="text-right">
              <div className="font-semibold text-slate-900">For {shop.name}</div>
              <div className="mt-8 text-[11px] text-slate-500">Authorized Signatory</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
