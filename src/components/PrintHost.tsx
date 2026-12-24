import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { amountToIndianWords, formatDateIN, formatINR } from '../utils/formatters';

export function PrintHost() {
  const { printJob, clearPrintJob } = useApp();

  useEffect(() => {
    if (!printJob) return;

    const handleAfterPrint = () => {
      clearPrintJob();
    };
    window.addEventListener('afterprint', handleAfterPrint);

    let raf2 = 0;
    let timer = 0;
    const raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        timer = window.setTimeout(() => {
          window.print();
        }, 120);
      });
    });

    return () => {
      window.removeEventListener('afterprint', handleAfterPrint);
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
      window.clearTimeout(timer);
    };
  }, [printJob, clearPrintJob]);

  if (!printJob) return null;

  if (printJob.type === 'invoice') {
    const { invoice, shop, format } = printJob;
    const isThermal = format === 'thermal';

    return (
      <div className={`print-only-root bg-white text-slate-900 ${isThermal ? 'print-thermal' : 'print-a4'}`}>
        {isThermal ? (
          <div className="p-2 font-mono text-[11px] leading-snug">
            <div className="text-center border-b border-dashed border-slate-400 pb-2 mb-2">
              {shop.logoDataUrl && (
                <img
                  src={shop.logoDataUrl}
                  alt={shop.name}
                  className="h-10 mx-auto mb-1 object-contain"
                />
              )}
              <div className="font-bold text-sm">{shop.name}</div>
              <div className="text-[10px] text-slate-600">{shop.address}</div>
              <div className="text-[10px]">Ph: +91 {shop.phone}</div>
              {invoice.applyGst && shop.gstin && (
                <div className="text-[10px] font-semibold">GSTIN: {shop.gstin}</div>
              )}
            </div>

            <div className="flex justify-between text-[10px] mb-1">
              <span>{invoice.applyGst ? 'TAX INVOICE' : 'CASH MEMO'}</span>
              <span>{invoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between text-[10px] mb-1">
              <span>Date: {formatDateIN(invoice.date)}</span>
              <span>Pay: {invoice.paymentMethod}</span>
            </div>
            <div className="text-[10px] border-b border-dashed border-slate-400 pb-1.5 mb-2 space-y-0.5">
              <div>
                Customer: {invoice.customerName}
                {invoice.customerPhone ? ` (${invoice.customerPhone})` : ''}
              </div>
              {invoice.customerGstin && <div>Buyer GSTIN: {invoice.customerGstin}</div>}
              {invoice.poNumber && <div>PO #: {invoice.poNumber}</div>}
            </div>

            <table className="w-full text-[10px] border-b border-dashed border-slate-400 mb-2">
              <thead>
                <tr className="border-b border-slate-300">
                  <th className="text-left py-1">Item</th>
                  <th className="text-right py-1">Qty</th>
                  <th className="text-right py-1">Rate</th>
                  <th className="text-right py-1">Amt</th>
                </tr>
              </thead>
              <tbody>
                {invoice.items.map((item) => (
                  <tr key={item.productId} className="align-top">
                    <td className="py-1 pr-1">
                      <div>{item.name}</div>
                      {invoice.applyGst && (
                        <div className="text-[9px] text-slate-500">
                          HSN {item.hsnCode} · GST {item.gstRate}%
                        </div>
                      )}
                    </td>
                    <td className="py-1 text-right tabular-nums">{item.quantity}</td>
                    <td className="py-1 text-right tabular-nums">{item.sellingPrice}</td>
                    <td className="py-1 text-right tabular-nums">{item.total.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="space-y-0.5 text-[10px] tabular-nums">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <span>{formatINR(invoice.subtotal, true)}</span>
              </div>
              {invoice.discountAmount && invoice.discountAmount > 0 ? (
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span>- {formatINR(invoice.discountAmount, true)}</span>
                </div>
              ) : null}
              {invoice.applyGst && invoice.taxMode === 'cgst_sgst' && (
                <>
                  <div className="flex justify-between">
                    <span>CGST</span>
                    <span>{formatINR(invoice.cgstTotal, true)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>SGST</span>
                    <span>{formatINR(invoice.sgstTotal, true)}</span>
                  </div>
                </>
              )}
              {invoice.applyGst && invoice.taxMode === 'igst' && (
                <div className="flex justify-between">
                  <span>IGST</span>
                  <span>{formatINR(invoice.igstTotal, true)}</span>
                </div>
              )}
              {invoice.shippingCharges && invoice.shippingCharges > 0 ? (
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>+ {formatINR(invoice.shippingCharges, true)}</span>
                </div>
              ) : null}
              <div className="flex justify-between font-bold text-xs border-t border-dashed border-slate-400 pt-1.5 mt-1">
                <span>GRAND TOTAL</span>
                <span>{formatINR(invoice.grandTotal, true)}</span>
              </div>
            </div>

            {shop.invoiceFooter && (
              <div className="text-center text-[9px] text-slate-600 border-t border-dashed border-slate-400 pt-2 mt-3">
                {shop.invoiceFooter}
              </div>
            )}
            <div className="text-center text-[8px] text-slate-400 mt-2">
              Powered by Royal BizEdge
            </div>
          </div>
        ) : (
          /* Executive Corporate A4 Print Template */
          <div className="p-6 text-sm text-slate-900">
            <div className="border border-slate-300 rounded-lg overflow-hidden">
              {/* Top Corporate Header */}
              <div className="bg-slate-900 text-white px-6 py-5 border-b-4 border-sky-500 flex items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  {shop.logoDataUrl && (
                    <img
                      src={shop.logoDataUrl}
                      alt={shop.name}
                      className="h-14 w-14 object-contain bg-white border border-slate-200 rounded-md p-1"
                    />
                  )}
                  <div>
                    <h1 className="text-xl font-bold text-white">{shop.name}</h1>
                    <p className="text-xs text-slate-200 max-w-md mt-1">{shop.address}</p>
                    <p className="text-xs text-slate-200 mt-1">
                      Phone: +91 {shop.phone}
                      {invoice.applyGst && shop.gstin ? `  |  GSTIN: ${shop.gstin}` : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold uppercase tracking-widest text-sky-300">
                    {invoice.applyGst ? 'TAX INVOICE' : 'BILL OF SUPPLY'}
                  </div>
                  <div className="font-mono text-base font-bold text-white mt-1">
                    {invoice.invoiceNumber}
                  </div>
                  <div className="text-xs text-slate-200 mt-0.5">
                    Date: {formatDateIN(invoice.date)}
                  </div>
                  {invoice.dueDate && (
                    <div className="text-xs text-amber-200">
                      Due: {formatDateIN(invoice.dueDate)}
                    </div>
                  )}
                </div>
              </div>

              <div className="p-6 space-y-5">
                {/* Billed To & Invoice Metadata */}
                <div className="grid grid-cols-12 gap-4 text-xs">
                  <div className="col-span-7 bg-slate-50 border border-slate-200 rounded-md p-3.5">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-800 mb-1">
                      Billed To / Buyer Details
                    </div>
                    <div className="font-bold text-slate-900 text-sm">{invoice.customerName}</div>
                    {invoice.customerAddress && (
                      <div className="text-slate-600 mt-0.5">{invoice.customerAddress}</div>
                    )}
                    <div className="mt-1.5 space-y-0.5 text-slate-700">
                      {invoice.customerPhone && <div>Phone: +91 {invoice.customerPhone}</div>}
                      {invoice.customerEmail && <div>Email: {invoice.customerEmail}</div>}
                      {invoice.customerGstin && (
                        <div className="font-mono font-semibold text-slate-900">
                          Buyer GSTIN: {invoice.customerGstin}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="col-span-5 bg-slate-50 border border-slate-200 rounded-md p-3.5 space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-sky-800 mb-1">
                      Invoice Details
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Payment Mode:</span>
                      <span className="font-semibold">{invoice.paymentMethod}</span>
                    </div>
                    {invoice.paymentTerms && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Terms:</span>
                        <span className="font-medium">{invoice.paymentTerms}</span>
                      </div>
                    )}
                    {invoice.poNumber && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Buyer PO #:</span>
                        <span className="font-mono font-semibold">{invoice.poNumber}</span>
                      </div>
                    )}
                    {invoice.placeOfSupply && (
                      <div className="flex justify-between">
                        <span className="text-slate-500">Place of Supply:</span>
                        <span className="font-medium">{invoice.placeOfSupply}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-slate-500">Billed By:</span>
                      <span className="font-medium">{invoice.createdByName}</span>
                    </div>
                  </div>
                </div>

                {/* Items Table */}
                <table className="w-full text-xs border-collapse border border-slate-300">
                  <thead>
                    <tr className="bg-slate-900 text-white">
                      <th className="border border-slate-700 px-2.5 py-2 text-left w-9">#</th>
                      <th className="border border-slate-700 px-2.5 py-2 text-left">
                        Item Description
                      </th>
                      {invoice.applyGst && (
                        <th className="border border-slate-700 px-2.5 py-2 text-left">HSN</th>
                      )}
                      <th className="border border-slate-700 px-2.5 py-2 text-right">Qty</th>
                      <th className="border border-slate-700 px-2.5 py-2 text-right">Rate (₹)</th>
                      {invoice.applyGst && (
                        <th className="border border-slate-700 px-2.5 py-2 text-right">Taxable</th>
                      )}
                      {invoice.applyGst && (
                        <th className="border border-slate-700 px-2.5 py-2 text-right">GST %</th>
                      )}
                      <th className="border border-slate-700 px-2.5 py-2 text-right">Amount (₹)</th>
                    </tr>
                  </thead>
                  <tbody className="tabular-nums">
                    {invoice.items.map((item, index) => (
                      <tr key={item.productId} className={index % 2 === 1 ? 'bg-slate-50' : ''}>
                        <td className="border border-slate-300 px-2.5 py-2">{index + 1}</td>
                        <td className="border border-slate-300 px-2.5 py-2 font-medium">
                          {item.name}
                        </td>
                        {invoice.applyGst && (
                          <td className="border border-slate-300 px-2.5 py-2 font-mono">
                            {item.hsnCode}
                          </td>
                        )}
                        <td className="border border-slate-300 px-2.5 py-2 text-right">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-2 text-right">
                          {formatINR(item.sellingPrice, true)}
                        </td>
                        {invoice.applyGst && (
                          <td className="border border-slate-300 px-2.5 py-2 text-right">
                            {formatINR(item.subtotal, true)}
                          </td>
                        )}
                        {invoice.applyGst && (
                          <td className="border border-slate-300 px-2.5 py-2 text-right">
                            {item.gstRate}%
                          </td>
                        )}
                        <td className="border border-slate-300 px-2.5 py-2 text-right font-semibold">
                          {formatINR(item.total, true)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {/* Bottom Split: Words & Notes + Financial Totals */}
                <div className="grid grid-cols-12 gap-5 items-start">
                  <div className="col-span-7 space-y-3 text-xs">
                    <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                        Amount in Words
                      </div>
                      <div className="font-semibold text-slate-900 mt-0.5">
                        {amountToIndianWords(invoice.grandTotal)}
                      </div>
                    </div>

                    {invoice.invoiceNotes && (
                      <div className="text-slate-700">
                        <span className="font-semibold">Dispatch / Notes:</span>{' '}
                        {invoice.invoiceNotes}
                      </div>
                    )}

                    {shop.invoiceFooter && (
                      <div className="text-slate-600 pt-1">
                        <div className="font-semibold text-slate-800">Terms &amp; Declaration</div>
                        <div>{shop.invoiceFooter}</div>
                      </div>
                    )}
                  </div>

                  <div className="col-span-5">
                    <div className="border border-slate-300 rounded-md overflow-hidden text-xs tabular-nums">
                      <div className="p-3 space-y-1.5">
                        <div className="flex justify-between">
                          <span className="text-slate-600">Taxable Subtotal</span>
                          <span className="font-medium">{formatINR(invoice.subtotal, true)}</span>
                        </div>
                        {invoice.discountAmount && invoice.discountAmount > 0 ? (
                          <div className="flex justify-between text-emerald-700">
                            <span>Discount</span>
                            <span>- {formatINR(invoice.discountAmount, true)}</span>
                          </div>
                        ) : null}
                        {invoice.applyGst && invoice.taxMode === 'cgst_sgst' && (
                          <>
                            <div className="flex justify-between">
                              <span className="text-slate-600">CGST</span>
                              <span>{formatINR(invoice.cgstTotal, true)}</span>
                            </div>
                            <div className="flex justify-between">
                              <span className="text-slate-600">SGST</span>
                              <span>{formatINR(invoice.sgstTotal, true)}</span>
                            </div>
                          </>
                        )}
                        {invoice.applyGst && invoice.taxMode === 'igst' && (
                          <div className="flex justify-between">
                            <span className="text-slate-600">IGST</span>
                            <span>{formatINR(invoice.igstTotal, true)}</span>
                          </div>
                        )}
                        {invoice.shippingCharges && invoice.shippingCharges > 0 ? (
                          <div className="flex justify-between">
                            <span className="text-slate-600">Shipping / Freight</span>
                            <span>+ {formatINR(invoice.shippingCharges, true)}</span>
                          </div>
                        ) : null}
                      </div>
                      <div className="bg-slate-900 text-white px-3 py-2.5 flex justify-between font-bold text-sm">
                        <span>Grand Total</span>
                        <span>{formatINR(invoice.grandTotal, true)}</span>
                      </div>
                    </div>

                    <div className="mt-8 text-right text-xs text-slate-600">
                      <div className="h-10" />
                      <div className="border-t border-slate-400 pt-1 font-semibold text-slate-800">
                        Authorized Signatory · {shop.name}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (printJob.type === 'ca_invoice') {
    const { invoice, firm } = printJob;
    return (
      <div className="print-only-root bg-white text-slate-900 p-6 print-a4">
        <div className="border border-slate-300 rounded-lg overflow-hidden">
          <div className="bg-slate-900 text-white px-6 py-5 border-b-4 border-amber-400 flex items-start justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-widest text-amber-300">
                Chartered Accountants · Tax Invoice
              </div>
              <h1 className="text-xl font-bold mt-1">{firm.firmName}</h1>
              <p className="text-xs text-slate-200 mt-1">{firm.address}</p>
              <p className="text-xs text-slate-200 mt-0.5">
                Partner: {firm.partnerName} · FRN: {firm.frn}
                {firm.gstin ? ` · GSTIN: ${firm.gstin}` : ''}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                Ph: +91 {firm.phone} · {firm.email}
              </p>
            </div>
            <div className="text-right shrink-0">
              <div className="font-mono text-base font-bold text-amber-300">
                {invoice.invoiceNumber}
              </div>
              <div className="text-xs text-slate-200 mt-1">Date: {formatDateIN(invoice.date)}</div>
              <div className="text-xs text-slate-200">Due: {formatDateIN(invoice.dueDate)}</div>
              <div
                className={`inline-block mt-2 px-2 py-0.5 rounded text-[11px] font-bold ${
                  invoice.paymentStatus === 'Paid'
                    ? 'bg-emerald-500 text-white'
                    : 'bg-amber-400 text-slate-900'
                }`}
              >
                {invoice.paymentStatus.toUpperCase()}
              </div>
            </div>
          </div>

          <div className="p-6 space-y-5 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-md p-4 flex justify-between gap-4">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700 mb-1">
                  Bill To (Client)
                </div>
                <div className="font-bold text-sm text-slate-900">{invoice.clientName}</div>
                <div className="text-slate-600 mt-0.5">Phone: +91 {invoice.clientPhone}</div>
                {invoice.clientPan && (
                  <div className="font-mono text-slate-700 mt-0.5">PAN: {invoice.clientPan}</div>
                )}
                {invoice.clientGstin && (
                  <div className="font-mono text-slate-700">GSTIN: {invoice.clientGstin}</div>
                )}
              </div>
              <div className="text-right">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Payment Details (UPI)
                </div>
                <div className="font-mono font-semibold text-slate-900">{invoice.upiId || firm.upiId}</div>
                {invoice.paidDate && (
                  <div className="text-emerald-700 font-medium mt-1">
                    Paid on: {formatDateIN(invoice.paidDate)}
                  </div>
                )}
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300 tabular-nums">
              <thead>
                <tr className="bg-slate-900 text-white">
                  <th className="border border-slate-700 px-3 py-2 text-left w-10">#</th>
                  <th className="border border-slate-700 px-3 py-2 text-left">
                    Professional Service Description
                  </th>
                  <th className="border border-slate-700 px-3 py-2 text-left">SAC Code</th>
                  <th className="border border-slate-700 px-3 py-2 text-right">Taxable Value</th>
                  <th className="border border-slate-700 px-3 py-2 text-right">GST %</th>
                  <th className="border border-slate-700 px-3 py-2 text-right">Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-3 py-3">1</td>
                  <td className="border border-slate-300 px-3 py-3 font-medium">
                    {invoice.serviceDescription}
                  </td>
                  <td className="border border-slate-300 px-3 py-3 font-mono">{invoice.sacCode}</td>
                  <td className="border border-slate-300 px-3 py-3 text-right">
                    {formatINR(invoice.taxableAmount, true)}
                  </td>
                  <td className="border border-slate-300 px-3 py-3 text-right">
                    {invoice.gstRate}%
                  </td>
                  <td className="border border-slate-300 px-3 py-3 text-right font-semibold">
                    {formatINR(invoice.totalAmount, true)}
                  </td>
                </tr>
              </tbody>
            </table>

            <div className="grid grid-cols-12 gap-5 items-start">
              <div className="col-span-7 bg-slate-50 border border-slate-200 rounded-md p-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Amount in Words
                </div>
                <div className="font-semibold text-slate-900 mt-1">
                  {amountToIndianWords(invoice.totalAmount)}
                </div>
              </div>
              <div className="col-span-5 border border-slate-300 rounded-md overflow-hidden tabular-nums">
                <div className="p-3 space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-slate-600">Taxable Fees</span>
                    <span>{formatINR(invoice.taxableAmount, true)}</span>
                  </div>
                  {invoice.taxMode === 'cgst_sgst' && invoice.gstRate > 0 && (
                    <>
                      <div className="flex justify-between">
                        <span className="text-slate-600">CGST (9%)</span>
                        <span>{formatINR(invoice.cgst, true)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-slate-600">SGST (9%)</span>
                        <span>{formatINR(invoice.sgst, true)}</span>
                      </div>
                    </>
                  )}
                  {invoice.taxMode === 'igst' && invoice.gstRate > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">IGST (18%)</span>
                      <span>{formatINR(invoice.igst, true)}</span>
                    </div>
                  )}
                </div>
                <div className="bg-slate-900 text-white px-3 py-2.5 flex justify-between font-bold text-sm">
                  <span>Total Payable</span>
                  <span>{formatINR(invoice.totalAmount, true)}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-end pt-10 text-xs text-slate-600">
              <div>Subject to jurisdiction of local courts. Computer-generated invoice.</div>
              <div className="text-right">
                <div className="h-8" />
                <div className="border-t border-slate-400 pt-1 font-semibold text-slate-900">
                  For {firm.firmName} · Authorized Signatory
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (printJob.type === 'clinic_rx') {
    const { prescription, clinic, paperSize } = printJob;
    return (
      <div
        className={`print-only-root bg-white text-slate-900 p-5 ${
          paperSize === 'a5' ? 'print-a5' : 'print-a4'
        }`}
      >
        <div className="border border-slate-300 rounded-lg overflow-hidden">
          {/* Clinic Letterhead */}
          <div className="bg-slate-900 text-white px-5 py-4 border-b-4 border-emerald-500 flex items-start justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold text-white">{clinic.clinicName}</h1>
              <div className="text-sm font-semibold text-emerald-300 mt-0.5">
                {clinic.doctorName}
              </div>
              <div className="text-[11px] text-slate-200">{clinic.qualifications}</div>
              <div className="text-[10px] text-slate-300 font-mono mt-0.5">
                Reg No: {clinic.regNo}
              </div>
            </div>
            <div className="text-right text-[11px] text-slate-200 max-w-[210px]">
              <div>{clinic.address}</div>
              <div className="font-mono mt-0.5">Ph: +91 {clinic.phone}</div>
              <div className="text-emerald-200 mt-0.5">{clinic.timings}</div>
            </div>
          </div>

          <div className="p-5 space-y-4 text-xs">
            {/* Patient Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-slate-50 border border-slate-200 rounded-md p-3">
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Patient</div>
                <div className="font-bold text-slate-900">{prescription.patientName}</div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Age / Gender</div>
                <div className="font-semibold">
                  {prescription.patientAge} Y / {prescription.patientGender}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase">Rx No.</div>
                <div className="font-mono font-semibold">{prescription.rxNumber}</div>
              </div>
              <div className="sm:text-right">
                <div className="text-[10px] text-slate-500 uppercase">Date</div>
                <div className="font-semibold">{formatDateIN(prescription.date)}</div>
              </div>
            </div>

            {/* Vitals Row */}
            <div className="flex flex-wrap gap-4 text-[11px] border-b border-slate-200 pb-2.5">
              <span>
                <strong>BP:</strong> {prescription.vitals.bp || '—'}
              </span>
              <span>
                <strong>Pulse:</strong> {prescription.vitals.pulse || '—'}
              </span>
              <span>
                <strong>Temp:</strong> {prescription.vitals.temp || '—'}
              </span>
              <span>
                <strong>Weight:</strong> {prescription.vitals.weight || '—'}
              </span>
            </div>

            {/* Complaints & Diagnosis */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-500">
                  Chief Complaints
                </div>
                <div className="text-slate-900 mt-0.5">{prescription.chiefComplaints || '—'}</div>
              </div>
              <div>
                <div className="text-[10px] font-bold uppercase text-emerald-700">Diagnosis</div>
                <div className="font-semibold text-slate-900 mt-0.5">
                  {prescription.diagnosis || '—'}
                </div>
              </div>
            </div>

            {/* Rx Table */}
            <div>
              <div className="text-xl font-serif font-bold text-slate-900 mb-1.5">℞</div>
              <table className="w-full border-collapse border border-slate-300 text-[11px]">
                <thead>
                  <tr className="bg-slate-100 text-slate-800">
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left w-7">#</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Medicine</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Dosage</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Timing</th>
                    <th className="border border-slate-300 px-2.5 py-1.5 text-left">Duration</th>
                  </tr>
                </thead>
                <tbody>
                  {prescription.medicines.map((m, idx) => (
                    <tr key={m.id}>
                      <td className="border border-slate-300 px-2.5 py-2">{idx + 1}</td>
                      <td className="border border-slate-300 px-2.5 py-2 font-semibold">
                        {m.name}
                        {m.instructions && (
                          <div className="text-[10px] font-normal text-slate-500">
                            {m.instructions}
                          </div>
                        )}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-2 font-mono">{m.dosage}</td>
                      <td className="border border-slate-300 px-2.5 py-2">{m.timing}</td>
                      <td className="border border-slate-300 px-2.5 py-2">{m.duration}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Advice & Follow-up */}
            {prescription.advice && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-md p-3">
                <div className="text-[10px] font-bold uppercase text-emerald-800">
                  Advice / Instructions
                </div>
                <div className="text-slate-800 mt-0.5">{prescription.advice}</div>
              </div>
            )}

            <div className="flex justify-between items-end pt-6 border-t border-slate-200">
              <div>
                {prescription.nextFollowUpDate && (
                  <div className="text-xs font-semibold text-slate-900">
                    Next Follow-up: {formatDateIN(prescription.nextFollowUpDate)}
                  </div>
                )}
                <div className="text-[10px] text-slate-500 mt-0.5">
                  Bring this prescription on your next visit.
                </div>
              </div>
              <div className="text-right">
                <div className="h-8" />
                <div className="border-t border-slate-400 pt-1 font-semibold text-slate-900">
                  {clinic.doctorName}
                </div>
                <div className="text-[10px] text-slate-500">{clinic.regNo}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (printJob.type === 'clinic_receipt') {
    const { receipt, clinic } = printJob;
    return (
      <div className="print-only-root bg-white text-slate-900 p-5 print-a5">
        <div className="border border-slate-300 rounded-lg overflow-hidden">
          <div className="bg-slate-900 text-white px-5 py-4 border-b-4 border-emerald-500 flex justify-between items-start gap-3">
            <div>
              <h1 className="text-base font-bold">{clinic.clinicName}</h1>
              <div className="text-[11px] text-slate-200">{clinic.doctorName}</div>
              <div className="text-[10px] text-slate-300">{clinic.address}</div>
              <div className="text-[10px] text-slate-300 font-mono">Ph: +91 {clinic.phone}</div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                OPD / Pharmacy Receipt
              </div>
              <div className="font-mono font-bold text-sm mt-0.5">{receipt.receiptNumber}</div>
              <div className="text-[11px] text-slate-200">{formatDateIN(receipt.date)}</div>
            </div>
          </div>

          <div className="p-5 space-y-4 text-xs">
            <div className="flex justify-between bg-slate-50 border border-slate-200 rounded-md p-3">
              <div>
                <div className="text-[10px] uppercase text-slate-500">Patient Name</div>
                <div className="font-bold text-slate-900">{receipt.patientName}</div>
                <div className="text-slate-600">+91 {receipt.patientPhone}</div>
              </div>
              <div className="text-right">
                <div className="text-[10px] uppercase text-slate-500">Payment Mode</div>
                <div className="font-bold text-emerald-700">{receipt.paymentMode}</div>
                {receipt.rxNumber && (
                  <div className="font-mono text-[10px] text-slate-600 mt-0.5">
                    Ref: {receipt.rxNumber}
                  </div>
                )}
              </div>
            </div>

            <table className="w-full border-collapse border border-slate-300 tabular-nums">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-slate-300 px-3 py-2 text-left">Particulars</th>
                  <th className="border border-slate-300 px-3 py-2 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Consultation Fee</td>
                  <td className="border border-slate-300 px-3 py-2 text-right">
                    {formatINR(receipt.consultationFee, true)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Pharmacy / Medicines</td>
                  <td className="border border-slate-300 px-3 py-2 text-right">
                    {formatINR(receipt.pharmacyCharges, true)}
                  </td>
                </tr>
                <tr>
                  <td className="border border-slate-300 px-3 py-2">Lab / Diagnostic Charges</td>
                  <td className="border border-slate-300 px-3 py-2 text-right">
                    {formatINR(receipt.labCharges, true)}
                  </td>
                </tr>
                {receipt.discount > 0 && (
                  <tr className="text-emerald-700">
                    <td className="border border-slate-300 px-3 py-2">Discount</td>
                    <td className="border border-slate-300 px-3 py-2 text-right">
                      - {formatINR(receipt.discount, true)}
                    </td>
                  </tr>
                )}
                <tr className="bg-slate-900 text-white font-bold">
                  <td className="border border-slate-700 px-3 py-2.5">Total Paid</td>
                  <td className="border border-slate-700 px-3 py-2.5 text-right">
                    {formatINR(receipt.totalAmount, true)}
                  </td>
                </tr>
              </tbody>
            </table>

            {receipt.itemsNote && (
              <div className="text-[11px] text-slate-600">
                <strong>Note:</strong> {receipt.itemsNote}
              </div>
            )}

            <div className="text-center text-[10px] text-slate-500 pt-2 border-t border-slate-200">
              Get well soon · Powered by Royal BizEdge
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Salary Slip Print View (with Late Penalty & Hourly Overtime Breakdown)
  const { slip, shop, staff } = printJob;
  return (
    <div className="print-only-root bg-white text-slate-900 p-8 print-a4">
      <div className="border border-slate-300 rounded-lg p-6">
        <div className="flex items-start justify-between border-b border-slate-300 pb-4 mb-5">
          <div>
            <h1 className="text-xl font-bold text-slate-900">{shop.name}</h1>
            <p className="text-xs text-slate-600 mt-1">{shop.address}</p>
            <p className="text-xs text-slate-600">Phone: +91 {shop.phone}</p>
          </div>
          <div className="text-right">
            <div className="text-base font-bold text-indigo-800">MONTHLY SALARY SLIP</div>
            <div className="text-sm font-semibold mt-0.5">{slip.monthLabel}</div>
            <div className="text-xs text-slate-500 mt-0.5">Generated: {formatDateIN(slip.generatedAt)}</div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs mb-6 bg-slate-50 border border-slate-200 rounded-md p-4">
          <div>
            <div className="text-slate-500">Employee Name</div>
            <div className="font-semibold text-sm text-slate-900">{staff.name}</div>
          </div>
          <div>
            <div className="text-slate-500">Designation</div>
            <div className="font-semibold text-sm text-slate-900">{staff.roleTitle}</div>
          </div>
          <div>
            <div className="text-slate-500">Shift Timing</div>
            <div className="font-medium text-slate-900 font-mono">
              {staff.shiftCheckIn} – {staff.shiftCheckOut}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Attendance Summary</div>
            <div className="font-medium text-slate-900 tabular-nums">
              {slip.daysWorked} / {slip.workingDays} working days
            </div>
          </div>
        </div>

        <table className="w-full text-xs border-collapse border border-slate-300 mb-6 tabular-nums">
          <thead>
            <tr className="bg-slate-100">
              <th className="border border-slate-300 px-3 py-2 text-left">Salary Component</th>
              <th className="border border-slate-300 px-3 py-2 text-right">Amount (₹)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="border border-slate-300 px-3 py-2">Monthly Basic Salary</td>
              <td className="border border-slate-300 px-3 py-2 text-right">{formatINR(slip.basicSalary, true)}</td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-2">
                Pro-rata Earnings ({slip.daysWorked} of {slip.workingDays} days)
              </td>
              <td className="border border-slate-300 px-3 py-2 text-right">
                {formatINR(Math.round((slip.basicSalary / Math.max(1, slip.workingDays)) * slip.daysWorked), true)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-2">
                Overtime Earnings ({slip.overtimeHoursTotal} hrs @ {formatINR(staff.overtimeRatePerHour)}/hr)
              </td>
              <td className="border border-slate-300 px-3 py-2 text-right text-emerald-700">
                + {formatINR(slip.overtimePayTotal, true)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-2">Incentive / Festival Bonus</td>
              <td className="border border-slate-300 px-3 py-2 text-right text-emerald-700">
                + {formatINR(slip.bonus, true)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-2">
                Late Check-In Penalty ({slip.lateDays} late {slip.lateDays === 1 ? 'day' : 'days'})
              </td>
              <td className="border border-slate-300 px-3 py-2 text-right text-rose-700">
                - {formatINR(slip.latePenaltyTotal, true)}
              </td>
            </tr>
            <tr>
              <td className="border border-slate-300 px-3 py-2">Other Deductions / Advance</td>
              <td className="border border-slate-300 px-3 py-2 text-right text-rose-700">
                - {formatINR(slip.deductions, true)}
              </td>
            </tr>
            <tr className="bg-slate-50 font-bold text-sm">
              <td className="border border-slate-300 px-3 py-2.5">Net Payable Salary</td>
              <td className="border border-slate-300 px-3 py-2.5 text-right">{formatINR(slip.netPayable, true)}</td>
            </tr>
          </tbody>
        </table>

        <div className="flex justify-between items-end pt-8 text-xs text-slate-600">
          <div>Employee Signature</div>
          <div>Employer Signatory · {shop.name}</div>
        </div>
      </div>
    </div>
  );
}
