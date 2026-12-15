import { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { formatDateIN, formatINR } from '../utils/formatters';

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
            <div className="text-[10px] border-b border-dashed border-slate-400 pb-1.5 mb-2">
              Customer: {invoice.customerName}
              {invoice.customerPhone ? ` (${invoice.customerPhone})` : ''}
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
          <div className="p-6 text-sm text-slate-900">
            <div className="flex items-start justify-between border-b border-slate-300 pb-5 mb-5">
              <div className="flex items-start gap-4">
                {shop.logoDataUrl && (
                  <img
                    src={shop.logoDataUrl}
                    alt={shop.name}
                    className="h-14 w-14 object-contain border border-slate-200 rounded-md p-1"
                  />
                )}
                <div>
                  <h1 className="text-xl font-bold text-slate-900">{shop.name}</h1>
                  <p className="text-xs text-slate-600 max-w-md mt-1">{shop.address}</p>
                  <p className="text-xs text-slate-700 mt-1">
                    Phone: +91 {shop.phone}
                    {invoice.applyGst && shop.gstin ? `  |  GSTIN: ${shop.gstin}` : ''}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-base font-bold text-indigo-800">
                  {invoice.applyGst ? 'TAX INVOICE' : 'BILL OF SUPPLY / ESTIMATE'}
                </div>
                <div className="font-mono text-xs text-slate-700 mt-1">{invoice.invoiceNumber}</div>
                <div className="text-xs text-slate-600 mt-0.5">Date: {formatDateIN(invoice.date)}</div>
                <div className="text-xs text-slate-600">Payment: {invoice.paymentMethod}</div>
              </div>
            </div>

            <div className="mb-5 flex justify-between text-xs bg-slate-50 border border-slate-200 rounded-md p-3">
              <div>
                <div className="text-slate-500 font-medium">Billed To</div>
                <div className="font-semibold text-slate-900 text-sm mt-0.5">{invoice.customerName}</div>
                {invoice.customerPhone && <div className="text-slate-600">Phone: +91 {invoice.customerPhone}</div>}
              </div>
              <div className="text-right">
                <div className="text-slate-500 font-medium">Billed By</div>
                <div className="font-medium text-slate-900 mt-0.5">{invoice.createdByName}</div>
              </div>
            </div>

            <table className="w-full text-xs border-collapse border border-slate-300 mb-5">
              <thead>
                <tr className="bg-slate-100 text-slate-700">
                  <th className="border border-slate-300 px-2.5 py-2 text-left w-10">#</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-left">Item Description</th>
                  {invoice.applyGst && (
                    <th className="border border-slate-300 px-2.5 py-2 text-left">HSN</th>
                  )}
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Qty</th>
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Rate (₹)</th>
                  {invoice.applyGst && (
                    <th className="border border-slate-300 px-2.5 py-2 text-right">GST %</th>
                  )}
                  <th className="border border-slate-300 px-2.5 py-2 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {invoice.items.map((item, index) => (
                  <tr key={item.productId}>
                    <td className="border border-slate-300 px-2.5 py-2">{index + 1}</td>
                    <td className="border border-slate-300 px-2.5 py-2 font-medium">{item.name}</td>
                    {invoice.applyGst && (
                      <td className="border border-slate-300 px-2.5 py-2 font-mono">{item.hsnCode}</td>
                    )}
                    <td className="border border-slate-300 px-2.5 py-2 text-right">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="border border-slate-300 px-2.5 py-2 text-right">
                      {formatINR(item.sellingPrice, true)}
                    </td>
                    {invoice.applyGst && (
                      <td className="border border-slate-300 px-2.5 py-2 text-right">{item.gstRate}%</td>
                    )}
                    <td className="border border-slate-300 px-2.5 py-2 text-right font-medium">
                      {formatINR(item.total, true)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex justify-end">
              <div className="w-72 space-y-1.5 text-xs tabular-nums">
                <div className="flex justify-between py-1 border-b border-slate-200">
                  <span className="text-slate-600">Taxable Subtotal</span>
                  <span className="font-medium">{formatINR(invoice.subtotal, true)}</span>
                </div>
                {invoice.applyGst && invoice.taxMode === 'cgst_sgst' && (
                  <>
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-600">CGST</span>
                      <span>{formatINR(invoice.cgstTotal, true)}</span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-200">
                      <span className="text-slate-600">SGST</span>
                      <span>{formatINR(invoice.sgstTotal, true)}</span>
                    </div>
                  </>
                )}
                {invoice.applyGst && invoice.taxMode === 'igst' && (
                  <div className="flex justify-between py-1 border-b border-slate-200">
                    <span className="text-slate-600">IGST</span>
                    <span>{formatINR(invoice.igstTotal, true)}</span>
                  </div>
                )}
                <div className="flex justify-between py-2 text-sm font-bold text-slate-900 border-t-2 border-slate-800">
                  <span>Grand Total</span>
                  <span>{formatINR(invoice.grandTotal, true)}</span>
                </div>
              </div>
            </div>

            <div className="mt-10 pt-4 border-t border-slate-200 flex items-end justify-between text-xs text-slate-600">
              <div className="max-w-md">{shop.invoiceFooter}</div>
              <div className="text-right">
                <div className="h-10" />
                <div className="border-t border-slate-400 pt-1 font-medium text-slate-800">
                  Authorized Signatory · {shop.name}
                </div>
              </div>
            </div>
          </div>
        )}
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
