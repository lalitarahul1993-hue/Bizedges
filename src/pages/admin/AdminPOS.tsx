import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  MessageCircle,
  Minus,
  Plus,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import type { CrmLead, Invoice, PaymentMethod, Product, Shop, TaxMode } from '../../types';
import { useApp } from '../../context/AppContext';
import { buildWhatsAppBillUrl, formatINR } from '../../utils/formatters';

export interface PrefillCustomerInfo {
  name: string;
  phone: string;
  email?: string;
  gstin?: string;
  address?: string;
}

interface AdminPOSProps {
  shop: Shop;
  products: Product[];
  crmLeads?: CrmLead[];
  prefillCustomer?: PrefillCustomerInfo | null;
  onClearPrefill?: () => void;
  createdByName: string;
  createdByRole: 'admin' | 'staff';
  onInvoiceCreated: (invoice: Invoice) => void;
}

interface CartLine {
  productId: string;
  quantity: number;
}

const PAYMENT_TERMS_OPTIONS = [
  'Due on Receipt',
  'Net 7 Days',
  'Net 15 Days',
  'Net 30 Days',
  '50% Advance / 50% on Delivery',
];

export function AdminPOS({
  shop,
  products,
  crmLeads = [],
  prefillCustomer,
  onClearPrefill,
  createdByName,
  createdByRole,
  onInvoiceCreated,
}: AdminPOSProps) {
  const { createInvoice, triggerPrintInvoice } = useApp();
  const isEnterprise = shop.category === 'Company, SME & Factory';

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState<CartLine[]>([]);

  // Customer & Professional B2B Invoice Details
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerGstin, setCustomerGstin] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [placeOfSupply, setPlaceOfSupply] = useState('');
  const [poNumber, setPoNumber] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [paymentTerms, setPaymentTerms] = useState('Due on Receipt');
  const [discountInput, setDiscountInput] = useState('');
  const [shippingInput, setShippingInput] = useState('');
  const [invoiceNotes, setInvoiceNotes] = useState('');
  const [showDetailedCustomer, setShowDetailedCustomer] = useState(isEnterprise);

  const [applyGst, setApplyGst] = useState(true);
  const [taxMode, setTaxMode] = useState<TaxMode>('cgst_sgst');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI');
  const [error, setError] = useState('');
  const [lastCreated, setLastCreated] = useState<Invoice | null>(null);

  useEffect(() => {
    if (prefillCustomer) {
      setCustomerName(prefillCustomer.name);
      setCustomerPhone(prefillCustomer.phone);
      setCustomerEmail(prefillCustomer.email || '');
      setCustomerGstin(prefillCustomer.gstin || '');
      setCustomerAddress(prefillCustomer.address || '');
      if (prefillCustomer.email || prefillCustomer.gstin || prefillCustomer.address) {
        setShowDetailedCustomer(true);
      }
      onClearPrefill?.();
    }
  }, [prefillCustomer, onClearPrefill]);

  const categories = useMemo(() => {
    const set = new Set<string>(['All']);
    products.forEach((p) => set.add(p.category));
    return Array.from(set);
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.hsnCode.toLowerCase().includes(q)
      );
    });
  }, [products, search, selectedCategory]);

  const addToCart = (product: Product) => {
    setError('');
    if (product.stock <= 0) {
      setError(`${product.name} is currently out of stock.`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((l) => l.productId === product.id);
      if (existing) {
        if (existing.quantity + 1 > product.stock) {
          setError(`Only ${product.stock} ${product.unit} available for ${product.name}.`);
          return prev;
        }
        return prev.map((l) =>
          l.productId === product.id ? { ...l, quantity: l.quantity + 1 } : l
        );
      }
      return [...prev, { productId: product.id, quantity: 1 }];
    });
  };

  const updateCartQty = (productId: string, nextQty: number) => {
    setError('');
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    if (nextQty <= 0) {
      setCart((prev) => prev.filter((l) => l.productId !== productId));
      return;
    }
    if (nextQty > prod.stock) {
      setError(`Only ${prod.stock} ${prod.unit} available for ${prod.name}.`);
      return;
    }
    setCart((prev) =>
      prev.map((l) => (l.productId === productId ? { ...l, quantity: nextQty } : l))
    );
  };

  const discountAmount = Math.max(0, Number(discountInput) || 0);
  const shippingCharges = Math.max(0, Number(shippingInput) || 0);

  const cartBreakdown = useMemo(() => {
    const detailed = cart
      .map((line) => {
        const product = products.find((p) => p.id === line.productId);
        if (!product) return null;
        const subtotal = Math.round(product.sellingPrice * line.quantity * 100) / 100;
        const tax = applyGst ? Math.round(((subtotal * product.gstRate) / 100) * 100) / 100 : 0;
        const cgst = applyGst && taxMode === 'cgst_sgst' ? Math.round((tax / 2) * 100) / 100 : 0;
        const sgst = applyGst && taxMode === 'cgst_sgst' ? Math.round((tax - cgst) * 100) / 100 : 0;
        const igst = applyGst && taxMode === 'igst' ? tax : 0;
        return {
          product,
          quantity: line.quantity,
          subtotal,
          cgst,
          sgst,
          igst,
          total: Math.round((subtotal + cgst + sgst + igst) * 100) / 100,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const subtotal = Math.round(detailed.reduce((s, d) => s + d.subtotal, 0) * 100) / 100;
    const cgstTotal = Math.round(detailed.reduce((s, d) => s + d.cgst, 0) * 100) / 100;
    const sgstTotal = Math.round(detailed.reduce((s, d) => s + d.sgst, 0) * 100) / 100;
    const igstTotal = Math.round(detailed.reduce((s, d) => s + d.igst, 0) * 100) / 100;
    const grandTotal = Math.max(
      0,
      Math.round((subtotal - discountAmount + cgstTotal + sgstTotal + igstTotal + shippingCharges) * 100) /
        100
    );

    return { detailed, subtotal, cgstTotal, sgstTotal, igstTotal, grandTotal };
  }, [cart, products, applyGst, taxMode, discountAmount, shippingCharges]);

  const handleCheckout = () => {
    setError('');
    const result = createInvoice({
      shopId: shop.id,
      customerName,
      customerPhone,
      customerEmail,
      customerGstin,
      customerAddress,
      placeOfSupply,
      poNumber,
      dueDate,
      paymentTerms,
      discountAmount,
      shippingCharges,
      invoiceNotes,
      applyGst,
      taxMode,
      paymentMethod,
      lines: cart,
      createdByName,
      createdByRole,
    });
    if (!result.ok || !result.invoice) {
      setError(result.error || 'Could not create bill.');
      return;
    }
    setLastCreated(result.invoice);
    setCart([]);
    setCustomerName('');
    setCustomerPhone('');
    setCustomerEmail('');
    setCustomerGstin('');
    setCustomerAddress('');
    setPlaceOfSupply('');
    setPoNumber('');
    setDueDate('');
    setPaymentTerms('Due on Receipt');
    setDiscountInput('');
    setShippingInput('');
    setInvoiceNotes('');
    onInvoiceCreated(result.invoice);
  };

  return (
    <div className="space-y-5">
      {/* Quick Post-Bill Confirmation Strip */}
      {lastCreated && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm text-emerald-900">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>
              Bill <strong className="font-mono">{lastCreated.invoiceNumber}</strong> (
              <strong className="tabular-nums">{formatINR(lastCreated.grandTotal, true)}</strong>)
              saved &amp; stock deducted automatically.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => triggerPrintInvoice(lastCreated, shop, 'thermal')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-200 rounded-lg hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Thermal
            </button>
            <button
              type="button"
              onClick={() => triggerPrintInvoice(lastCreated, shop, 'a4')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-800 bg-white border border-indigo-200 rounded-lg hover:bg-indigo-50"
            >
              <Printer className="w-3.5 h-3.5" />
              Print A4
            </button>
            <a
              href={buildWhatsAppBillUrl(lastCreated, shop)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              Send on WhatsApp
            </a>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Product Catalog Picker */}
        <div className="lg:col-span-6 xl:col-span-7 bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search item name, category, or HSN..."
                className="w-full pl-9 pr-3 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
            <select
              aria-label="Filter category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2.5 text-xs font-medium border border-slate-200 rounded-lg bg-white text-slate-700"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[640px] overflow-y-auto pr-1">
            {filteredProducts.map((product) => {
              const inCart = cart.find((l) => l.productId === product.id);
              const outOfStock = product.stock <= 0;
              return (
                <button
                  key={product.id}
                  type="button"
                  disabled={outOfStock}
                  onClick={() => addToCart(product)}
                  className={`text-left p-3.5 rounded-lg border transition-colors flex flex-col justify-between ${
                    outOfStock
                      ? 'border-slate-200 bg-slate-50 opacity-55 cursor-not-allowed'
                      : inCart
                        ? 'border-indigo-600 bg-indigo-50/40'
                        : 'border-slate-200 hover:border-indigo-300 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-medium text-sm text-slate-900 leading-snug">
                      {product.name}
                    </div>
                    {inCart && (
                      <span className="font-mono text-xs font-bold text-indigo-700 shrink-0 tabular-nums">
                        x{inCart.quantity}
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline justify-between text-xs tabular-nums">
                    <span className="font-display font-bold text-slate-900 text-sm">
                      {formatINR(product.sellingPrice, true)}
                      <span className="text-[11px] font-normal text-slate-500">/{product.unit}</span>
                    </span>
                    <span
                      className={`${
                        product.stock <= product.lowStockThreshold
                          ? 'text-amber-700 font-medium'
                          : 'text-slate-500'
                      }`}
                    >
                      {outOfStock ? 'Out of stock' : `${product.stock} ${product.unit} left`}
                    </span>
                  </div>
                </button>
              );
            })}
            {filteredProducts.length === 0 && (
              <div className="col-span-full py-10 text-center text-sm text-slate-500">
                {products.length === 0
                  ? 'No products added yet. Add items in Inventory & Stock to start billing.'
                  : `No items found matching "${search}".`}
              </div>
            )}
          </div>
        </div>

        {/* Right: Active Bill Builder */}
        <div className="lg:col-span-6 xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4 text-indigo-700" />
              <h2 className="font-display font-bold text-base text-slate-900">
                {isEnterprise ? 'Professional B2B Invoice Builder' : 'Customer Bill'}
              </h2>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs text-slate-500 hover:text-rose-600"
              >
                Clear Cart
              </button>
            )}
          </div>

          {/* Optional CRM Quick-Pick Client */}
          {crmLeads.length > 0 && (
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                Quick-Fill from CRM Client
              </label>
              <select
                defaultValue=""
                onChange={(e) => {
                  const chosen = crmLeads.find((l) => l.id === e.target.value);
                  if (chosen) {
                    setCustomerName(`${chosen.companyName} (${chosen.contactName})`);
                    setCustomerPhone(chosen.phone);
                    setCustomerEmail(chosen.email || '');
                    setCustomerGstin(chosen.gstin || '');
                    setCustomerAddress(chosen.city || '');
                    setShowDetailedCustomer(true);
                  }
                }}
                className="w-full px-3 py-2 text-xs text-black border border-slate-200 rounded-lg bg-slate-50 focus:outline-none focus:border-indigo-600"
              >
                <option value="">Select a saved CRM company / client...</option>
                {crmLeads.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.companyName} — {l.contactName} ({l.phone})
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Core Customer Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                {isEnterprise ? 'Buyer / Company Name' : 'Customer Name'}
              </label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder={isEnterprise ? 'e.g. Apex Steel Traders Pvt Ltd' : 'Walk-in Customer'}
                className="w-full px-3 py-2 text-xs text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-600 mb-1">
                WhatsApp / Phone
              </label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="w-full px-3 py-2 text-xs font-mono text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-600"
              />
            </div>
          </div>

          {/* Toggle for Professional Customer & B2B Invoice Details */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowDetailedCustomer((prev) => !prev)}
              className="w-full flex items-center justify-between px-3 py-2.5 bg-slate-50 hover:bg-slate-100/80 text-xs font-semibold text-slate-800 transition-colors"
            >
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-indigo-700" />
                Additional Customer, GST &amp; Invoice Details
              </span>
              {showDetailedCustomer ? (
                <ChevronUp className="w-4 h-4 text-slate-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-500" />
              )}
            </button>

            {showDetailedCustomer && (
              <div className="p-3 bg-white space-y-3 border-t border-slate-200">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Customer Email
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="accounts@buyer.in"
                      className="w-full px-2.5 py-1.5 text-xs text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Customer GSTIN
                    </label>
                    <input
                      type="text"
                      value={customerGstin}
                      onChange={(e) => setCustomerGstin(e.target.value)}
                      placeholder="27AABCA1234F1Z5"
                      className="w-full px-2.5 py-1.5 text-xs font-mono text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Billing / Delivery Address
                  </label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Plot No., Street, Industrial Area, City, PIN"
                    className="w-full px-2.5 py-1.5 text-xs text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Place of Supply (State)
                    </label>
                    <input
                      type="text"
                      value={placeOfSupply}
                      onChange={(e) => setPlaceOfSupply(e.target.value)}
                      placeholder="e.g. Maharashtra (27)"
                      className="w-full px-2.5 py-1.5 text-xs text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Buyer PO / Ref Number
                    </label>
                    <input
                      type="text"
                      value={poNumber}
                      onChange={(e) => setPoNumber(e.target.value)}
                      placeholder="e.g. PO-2026-884"
                      className="w-full px-2.5 py-1.5 text-xs font-mono text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Payment Terms
                    </label>
                    <select
                      value={paymentTerms}
                      onChange={(e) => setPaymentTerms(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs text-black bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    >
                      {PAYMENT_TERMS_OPTIONS.map((term) => (
                        <option key={term} value={term}>
                          {term}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Payment Due Date
                    </label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 text-xs font-mono text-black bg-white border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Discount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={discountInput}
                      onChange={(e) => setDiscountInput(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 text-xs font-mono text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Shipping / Freight (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={shippingInput}
                      onChange={(e) => setShippingInput(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-2.5 py-1.5 text-xs font-mono text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-600 mb-1">
                    Dispatch / Bank / Special Notes
                  </label>
                  <input
                    type="text"
                    value={invoiceNotes}
                    onChange={(e) => setInvoiceNotes(e.target.value)}
                    placeholder="e.g. Dispatched via Transport LR #4412 · Vehicle MH12-AB-1234"
                    className="w-full px-2.5 py-1.5 text-xs text-black bg-white placeholder:text-slate-400 border border-slate-200 rounded-md focus:outline-none focus:border-indigo-600"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Optional GST Toggle */}
          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-900 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={applyGst}
                  onChange={(e) => setApplyGst(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-700 focus:ring-indigo-600"
                />
                Apply GST
              </label>
              <span className="text-[11px] text-slate-500">
                {applyGst ? 'Tax Invoice (HSN + GST)' : 'Clean Non-GST Estimate'}
              </span>
            </div>

            {applyGst && (
              <div className="flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-md">
                <button
                  type="button"
                  onClick={() => setTaxMode('cgst_sgst')}
                  className={`flex-1 py-1 text-[11px] font-medium rounded-xs transition-colors ${
                    taxMode === 'cgst_sgst' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  CGST + SGST (Intra-state)
                </button>
                <button
                  type="button"
                  onClick={() => setTaxMode('igst')}
                  className={`flex-1 py-1 text-[11px] font-medium rounded-xs transition-colors ${
                    taxMode === 'igst' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  IGST (Inter-state)
                </button>
              </div>
            )}
          </div>

          {/* Cart Items */}
          <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto border-y border-slate-200">
            {cartBreakdown.detailed.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">
                Tap products on the left to add them to this bill.
              </div>
            ) : (
              cartBreakdown.detailed.map(({ product, quantity, total }) => (
                <div key={product.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-slate-900 truncate">{product.name}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {formatINR(product.sellingPrice, true)}
                      {applyGst ? ` · GST ${product.gstRate}%` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, quantity - 1)}
                      aria-label="Decrease quantity"
                      className="w-6 h-6 inline-flex items-center justify-center border border-slate-200 rounded-md hover:bg-slate-100"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={product.stock}
                      value={quantity}
                      onChange={(e) => updateCartQty(product.id, Number(e.target.value) || 0)}
                      className="w-11 text-center text-xs font-mono text-black bg-white border border-slate-200 rounded-md py-0.5 tabular-nums"
                    />
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, quantity + 1)}
                      aria-label="Increase quantity"
                      className="w-6 h-6 inline-flex items-center justify-center border border-slate-200 rounded-md hover:bg-slate-100"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                    <span className="w-20 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {formatINR(total, true)}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(product.id, 0)}
                      aria-label="Remove item"
                      className="p-1 text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Payment Method */}
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600">Payment Mode</span>
            <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg">
              {(['UPI', 'Cash', 'Card'] as PaymentMethod[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                    paymentMethod === m ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Totals */}
          <div className="space-y-1.5 text-xs tabular-nums pt-1">
            <div className="flex justify-between text-slate-600">
              <span>Taxable Subtotal</span>
              <span className="font-medium text-slate-900">
                {formatINR(cartBreakdown.subtotal, true)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>- {formatINR(discountAmount, true)}</span>
              </div>
            )}
            {applyGst && taxMode === 'cgst_sgst' && (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>CGST</span>
                  <span>{formatINR(cartBreakdown.cgstTotal, true)}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>SGST</span>
                  <span>{formatINR(cartBreakdown.sgstTotal, true)}</span>
                </div>
              </>
            )}
            {applyGst && taxMode === 'igst' && (
              <div className="flex justify-between text-slate-600">
                <span>IGST</span>
                <span>{formatINR(cartBreakdown.igstTotal, true)}</span>
              </div>
            )}
            {shippingCharges > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Shipping / Freight</span>
                <span>+ {formatINR(shippingCharges, true)}</span>
              </div>
            )}
            <div className="flex justify-between items-baseline pt-2.5 border-t border-slate-200">
              <span className="font-semibold text-sm text-slate-900">Grand Total</span>
              <span className="font-display font-bold text-xl text-indigo-700">
                {formatINR(cartBreakdown.grandTotal, true)}
              </span>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={cart.length === 0}
            onClick={handleCheckout}
            className="w-full py-3 px-4 rounded-lg text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 disabled:bg-slate-300 disabled:cursor-not-allowed transition-colors"
          >
            Generate Invoice &amp; Deduct Stock ({formatINR(cartBreakdown.grandTotal, true)})
          </button>
        </div>
      </div>
    </div>
  );
}
