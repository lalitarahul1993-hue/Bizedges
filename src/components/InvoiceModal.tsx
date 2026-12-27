import { useState } from 'react';
import { Building2, MessageCircle, Printer, X } from 'lucide-react';
import type { Invoice, Shop } from '../types';
import { useApp } from '../context/AppContext';
import {
  amountToIndianWords,
  buildWhatsAppBillUrl,
  formatDateIN,
  formatINR,
} from '../utils/formatters';

interface InvoiceModalProps {
  invoice: Invoice;
  shop: Shop;
  onClose: () => void;
}

export function InvoiceModal({ invoice, shop, onClose }: InvoiceModalProps) {
  const { triggerPrintInvoice } = useApp();
  const [format, setFormat] = useState<'a4' | 'thermal'>('a4');

  const whatsappUrl = buildWhatsAppBillUrl(invoice, shop);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-[2px] p-0 sm:p-4 print-hide"
      role="dialog"
      aria-modal="true"
      aria-label="Invoice Preview"
    >
      <div className="bg-white border-0 sm:border border-slate-200 rounded-none sm:rounded-xl w-full max-w-4xl h-[100dvh] sm:h-auto sm:max-h-[92dvh] flex flex-col overflow-hidden shadow-2xl">
        {/* Top Action Bar — Mobile-safe 2-row layout on small screens, single row on desktop */}
        <div className="shrink-0 px-3.5 sm:px-5 py-3 border-b border-slate-200 bg-slate-50 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <h3 className="font-display font-bold text-slate-900 text-sm sm:text-base whitespace-nowrap truncate">
                {invoice.invoiceNumber}
              </h3>
              {/* Desktop inline format toggle */}
              <div className="hidden md:flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg shrink-0">
                <button
                  type="button"
                  onClick={() => setFormat('a4')}
                  className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    format === 'a4'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  A4 Professional Invoice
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

            <div className="flex items-center gap-2 shrink-0">
              {/* Desktop inline actions */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                Send on WhatsApp
              </a>
              <button
                type="button"
                onClick={() => triggerPrintInvoice(invoice, shop, format)}
                className="hidden md:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5" />
                Print Bill
              </button>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close invoice preview"
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Close</span>
              </button>
            </div>
          </div>

          {/* Mobile/Tablet controls: clean stacked full-width grids that never overflow */}
          <div className="flex flex-col sm:flex-row gap-2 md:hidden">
            <div className="grid grid-cols-2 gap-1 p-0.5 bg-slate-200/80 rounded-lg w-full sm:w-auto sm:flex-1">
              <button
                type="button"
                onClick={() => setFormat('a4')}
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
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
                className={`px-2 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  format === 'thermal'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                80mm Thermal
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 transition-colors whitespace-nowrap"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={() => triggerPrintInvoice(invoice, shop, format)}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-white bg-indigo-700 rounded-lg hover:bg-indigo-800 transition-colors whitespace-nowrap"
              >
                <Printer className="w-3.5 h-3.5 shrink-0" />
                Print Bill
              </button>
            </div>
          </div>
        </div>

        {/* Invoice Visual Body — flex-1 min-h-0 block scroll container guarantees mobile scrolling */}
        <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain p-3 pb-10 sm:p-7 bg-slate-100/80">
          {format === 'thermal' ? (
            <div className="w-full max-w-[330px] mx-auto bg-white border border-slate-200 rounded-lg p-4 sm:p-5 font-mono text-xs text-slate-900 shadow-xs">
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
                  <span className="font-semibold">
                    {invoice.applyGst ? 'TAX INVOICE' : 'ESTIMATE / MEMO'}
                  </span>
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
                {invoice.customerGstin && (
                  <div className="text-[10px] text-slate-600">
                    Buyer GSTIN: {invoice.customerGstin}
                  </div>
                )}
                {invoice.poNumber && (
                  <div className="text-[10px] text-slate-600">PO #: {invoice.poNumber}</div>
                )}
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
                      <span className="font-semibold text-slate-900">
                        {formatINR(item.total, true)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-1 text-[11px] tabular-nums">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatINR(invoice.subtotal, true)}</span>
                </div>
                {invoice.discountAmount && invoice.discountAmount > 0 ? (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>- {formatINR(invoice.discountAmount, true)}</span>
                  </div>
                ) : null}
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
                {invoice.shippingCharges && invoice.shippingCharges > 0 ? (
                  <div className="flex justify-between text-slate-600">
                    <span>Shipping</span>
                    <span>+ {formatINR(invoice.shippingCharges, true)}</span>
                  </div>
                ) : null}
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
            /* Executive Corporate A4 Professional Invoice */
            <div className="w-full bg-white border border-slate-200 rounded-xl overflow-hidden shadow-md text-slate-900">
              {/* Top Navy Accent Banner */}
              <div className="bg-[#0B1325] text-white px-4 py-5 sm:px-7 sm:py-6 border-b-4 border-sky-500">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 sm:gap-5">
                  <div className="flex items-start gap-4">
                    <div className="h-14 w-14 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center overflow-hidden shrink-0">
                      {shop.logoDataUrl ? (
                        <img
                          src={shop.logoDataUrl}
                          alt={shop.name}
                          className="h-full w-full object-contain p-1.5 bg-white rounded-lg"
                        />
                      ) : (
                        <Building2 className="w-7 h-7 text-sky-400" />
                      )}
                    </div>
                    <div>
                      <h2 className="text-xl font-display font-bold tracking-tight text-white">
                        {shop.name}
                      </h2>
                      <p className="text-xs text-slate-300 max-w-md mt-1 leading-relaxed">
                        {shop.address}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-1.5">
                        <span>Phone: +91 {shop.phone}</span>
                        {invoice.applyGst && shop.gstin && (
                          <span className="font-mono text-sky-300 font-semibold">
                            GSTIN: {shop.gstin}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="sm:text-right shrink-0">
                    <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-sky-400">
                      {invoice.applyGst ? 'Tax Invoice' : 'Bill of Supply'}
                    </div>
                    <div className="font-mono text-lg font-bold text-white mt-1">
                      {invoice.invoiceNumber}
                    </div>
                    <div className="text-xs text-slate-300 mt-1">
                      Issued: {formatDateIN(invoice.date)}
                    </div>
                    {invoice.dueDate && (
                      <div className="text-xs text-amber-300 mt-0.5">
                        Due Date: {formatDateIN(invoice.dueDate)}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 sm:p-7 space-y-5 sm:space-y-6">
                {/* 2-Column Billed To & Invoice Metadata */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 sm:gap-5">
                  <div className="md:col-span-7 bg-slate-50 border border-slate-200 rounded-xl p-4">
                    <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-sky-700 mb-2">
                      Billed To / Buyer Details
                    </div>
                    <div className="font-display font-bold text-base text-slate-900">
                      {invoice.customerName}
                    </div>
                    {invoice.customerAddress && (
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        {invoice.customerAddress}
                      </p>
                    )}
                    <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
                      {invoice.customerPhone && (
                        <div>
                          <span className="text-slate-400">Phone:</span>{' '}
                          <span className="font-mono">+91 {invoice.customerPhone}</span>
                        </div>
                      )}
                      {invoice.customerEmail && (
                        <div>
                          <span className="text-slate-400">Email:</span> {invoice.customerEmail}
                        </div>
                      )}
                      {invoice.customerGstin && (
                        <div className="sm:col-span-2">
                          <span className="text-slate-400">Buyer GSTIN:</span>{' '}
                          <span className="font-mono font-semibold text-slate-900">
                            {invoice.customerGstin}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="md:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-1.5 text-xs">
                    <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-sky-700 mb-2">
                      Invoice Summary
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Payment Mode</span>
                      <span className="font-semibold text-slate-900">{invoice.paymentMethod}</span>
                    </div>
                    {invoice.paymentTerms && (
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Payment Terms</span>
                        <span className="font-medium text-slate-900">{invoice.paymentTerms}</span>
                      </div>
                    )}
                    {invoice.poNumber && (
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Buyer PO / Ref #</span>
                        <span className="font-mono font-semibold text-slate-900">
                          {invoice.poNumber}
                        </span>
                      </div>
                    )}
                    {invoice.placeOfSupply && (
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Place of Supply</span>
                        <span className="font-medium text-slate-900">{invoice.placeOfSupply}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">Prepared By</span>
                      <span className="font-medium text-slate-900">{invoice.createdByName}</span>
                    </div>
                  </div>
                </div>

                {/* Line Items Table */}
                <div className="overflow-x-auto border border-slate-200 rounded-xl">
                  <table className="w-full min-w-[500px] text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-900 text-white">
                        <th className="py-2.5 px-3 text-left font-semibold w-9">#</th>
                        <th className="py-2.5 px-3 text-left font-semibold">Item &amp; Description</th>
                        {invoice.applyGst && (
                          <th className="py-2.5 px-3 text-left font-semibold">HSN</th>
                        )}
                        <th className="py-2.5 px-3 text-right font-semibold">Qty</th>
                        <th className="py-2.5 px-3 text-right font-semibold">Rate (₹)</th>
                        {invoice.applyGst && (
                          <th className="py-2.5 px-3 text-right font-semibold">Taxable</th>
                        )}
                        {invoice.applyGst && (
                          <th className="py-2.5 px-3 text-right font-semibold">GST</th>
                        )}
                        <th className="py-2.5 px-3 text-right font-semibold">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 tabular-nums">
                      {invoice.items.map((item, i) => (
                        <tr key={item.productId} className={i % 2 === 1 ? 'bg-slate-50/70' : 'bg-white'}>
                          <td className="py-3 px-3 text-slate-500">{i + 1}</td>
                          <td className="py-3 px-3 font-semibold text-slate-900">{item.name}</td>
                          {invoice.applyGst && (
                            <td className="py-3 px-3 font-mono text-slate-600">
                              {item.hsnCode || '—'}
                            </td>
                          )}
                          <td className="py-3 px-3 text-right text-slate-700 whitespace-nowrap">
                            {item.quantity} {item.unit}
                          </td>
                          <td className="py-3 px-3 text-right text-slate-700 whitespace-nowrap">
                            {formatINR(item.sellingPrice, true)}
                          </td>
                          {invoice.applyGst && (
                            <td className="py-3 px-3 text-right text-slate-700 whitespace-nowrap">
                              {formatINR(item.subtotal, true)}
                            </td>
                          )}
                          {invoice.applyGst && (
                            <td className="py-3 px-3 text-right text-slate-600 whitespace-nowrap">
                              {item.gstRate}%
                            </td>
                          )}
                          <td className="py-3 px-3 text-right font-bold text-slate-900 whitespace-nowrap">
                            {formatINR(item.total, true)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Split Bottom: Amount in Words + Notes on Left, Financial Summary on Right */}
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
                  <div className="md:col-span-7 space-y-4">
                    <div className="bg-sky-50/70 border border-sky-200/80 rounded-xl p-4">
                      <div className="text-[10px] font-bold uppercase tracking-[0.15em] text-sky-800">
                        Amount Chargeable (In Words)
                      </div>
                      <div className="text-xs font-semibold text-slate-900 mt-1">
                        {amountToIndianWords(invoice.grandTotal)}
                      </div>
                    </div>

                    {invoice.invoiceNotes && (
                      <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-xs">
                        <div className="font-semibold text-slate-800 mb-1">
                          Dispatch / Special Notes
                        </div>
                        <p className="text-slate-600 leading-relaxed">{invoice.invoiceNotes}</p>
                      </div>
                    )}

                    {shop.invoiceFooter && (
                      <div className="text-xs text-slate-500 leading-relaxed">
                        <div className="font-semibold text-slate-700 mb-0.5">
                          Terms &amp; Declaration
                        </div>
                        <p>{shop.invoiceFooter}</p>
                      </div>
                    )}
                  </div>

                  <div className="md:col-span-5 space-y-4">
                    <div className="border border-slate-200 rounded-xl overflow-hidden text-xs tabular-nums">
                      <div className="p-4 space-y-2 bg-white">
                        <div className="flex justify-between text-slate-600">
                          <span>Taxable Subtotal</span>
                          <span className="font-semibold text-slate-900">
                            {formatINR(invoice.subtotal, true)}
                          </span>
                        </div>
                        {invoice.discountAmount && invoice.discountAmount > 0 ? (
                          <div className="flex justify-between text-emerald-700">
                            <span>Discount</span>
                            <span className="font-semibold">
                              - {formatINR(invoice.discountAmount, true)}
                            </span>
                          </div>
                        ) : null}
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
                        {invoice.shippingCharges && invoice.shippingCharges > 0 ? (
                          <div className="flex justify-between text-slate-600">
                            <span>Shipping / Freight</span>
                            <span>+ {formatINR(invoice.shippingCharges, true)}</span>
                          </div>
                        ) : null}
                      </div>
                      <div className="bg-[#0B1325] text-white px-4 py-3 flex items-center justify-between">
                        <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                          Grand Total
                        </span>
                        <span className="font-display font-bold text-lg text-white">
                          {formatINR(invoice.grandTotal, true)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-4 text-right">
                      <div className="text-[11px] text-slate-400">For {shop.name}</div>
                      <div className="h-9" />
                      <div className="border-t border-slate-300 pt-1.5 text-xs font-semibold text-slate-700">
                        Authorized Signatory
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
