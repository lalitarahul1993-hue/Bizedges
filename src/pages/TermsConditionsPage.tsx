import { Link } from 'react-router-dom';
import { PublicPageLayout } from '../components/PublicPageLayout';

export function TermsConditionsPage() {
  return (
    <PublicPageLayout
      eyebrow="Terms of Service"
      title="Terms & Conditions"
      subtitle="The contractual terms governing your use of the Royal BizEdge multi-tenant platform for billing, inventory, CRM, factory operations, and staff payroll."
      lastUpdated="December 15, 2026"
    >
      <div className="bg-[#071122] border border-sky-400/15 rounded-2xl p-6 sm:p-10 space-y-8 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">1. Acceptance of Terms</h2>
          <p>
            By onboarding a shop, company, or factory workspace on Royal BizEdge or signing in as
            an authorized Owner or Staff member, you agree to be bound by these Terms &amp;
            Conditions and our{' '}
            <Link to="/privacy-policy" className="text-sky-400 hover:underline">
              Privacy Policy
            </Link>
            . If you are registering on behalf of a business entity, you confirm that you are
            authorized to bind that business to these terms.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            2. 1-Week Free Trial &amp; Automatic Service Pause
          </h2>
          <p>
            New clients onboarding on Royal BizEdge may select the{' '}
            <strong className="text-white">Free for 1 Week (7-Day Free Trial)</strong> plan at ₹0 to
            evaluate our full suite of services before committing to a paid plan.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>
              Your 7-day trial begins immediately on the date of onboarding, and a live countdown
              notification is displayed inside your dashboard showing your exact trial expiry date.
            </li>
            <li>
              <strong className="text-white">Automatic Service Pause:</strong> Once the 7-day free
              trial expires, access to operational services (POS billing, inventory, CRM, factory
              orders, and staff attendance/payroll) is automatically paused.
            </li>
            <li>
              <strong className="text-white">Data Preservation &amp; Instant Resume:</strong> Pausing
              does not delete your data. All saved products, invoices, CRM clients, and staff
              profiles resume immediately the moment you activate a paid subscription plan.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            3. Subscription Plans, Staff Limits &amp; Renewals
          </h2>
          <p>Paid monthly plans are billed in Indian Rupees (INR) for 30-day billing cycles:</p>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>
              <strong className="text-white">Basic Plan — ₹1,499/month:</strong> Supports up to 10
              staff seats and up to 1,000 inventory items with GST/Non-GST billing, CRM, and live
              attendance.
            </li>
            <li>
              <strong className="text-white">Growth Plan — ₹1,799/month:</strong> Supports up to 20
              staff seats, up to 5,000 inventory items, vendor Purchase Orders, and automated shift
              penalty &amp; overtime payroll.
            </li>
            <li>
              <strong className="text-white">Pro Plan — ₹1,999/month:</strong> Supports unlimited
              staff seats, unlimited inventory items, full Factory Work Orders, multi-department
              payroll, and priority onboarding support.
            </li>
          </ul>
          <p>
            You may upgrade your plan at any time directly from your dashboard. Plan cancellations
            and refund eligibility are governed by our{' '}
            <Link to="/refund-policy" className="text-sky-400 hover:underline">
              Refund &amp; Cancellation Policy
            </Link>
            .
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            4. Account Security &amp; Role-Based Access
          </h2>
          <p>
            Business owners are responsible for creating, maintaining, and revoking Staff Login IDs
            when employees join or leave. You agree not to share Super Admin or Owner credentials
            with unauthorized individuals. Password recovery requires verification of your
            registered email / login ID alongside your registered 10-digit mobile number.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            5. GST Invoicing &amp; Statutory Compliance Disclaimer
          </h2>
          <p>
            Royal BizEdge provides tools to configure HSN codes, GST slabs (0%, 5%, 12%, 18%, 28%),
            CGST/SGST and IGST splits, buyer GSTINs, and printed Tax Invoices or non-GST estimates.
            While we maintain accurate arithmetic calculations, the business owner remains solely
            responsible for verifying GST rates, HSN classifications, statutory invoice compliance,
            e-way bill obligations, and periodic GST return filings with tax authorities in India.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            6. Acceptable Use &amp; Account Suspension
          </h2>
          <p>
            You agree to use Royal BizEdge strictly for lawful retail, commercial, or manufacturing
            operations. You must not attempt to reverse-engineer the platform, bypass subscription
            or staff-seat controls, upload malicious code, or generate fraudulent tax documents.
            Royal BizEdge reserves the right to suspend workspaces that violate applicable laws or
            these terms.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            7. Intellectual Property &amp; Ownership of Your Data
          </h2>
          <p>
            All software code, UI design, Royal BizEdge trademarks, and branding belong exclusively
            to Royal BizEdge Retail &amp; Enterprise Technologies Pvt. Ltd. You retain 100%
            ownership of all business records, invoices, product catalogs, CRM accounts, and
            employee data that you enter into your workspace.
          </p>
        </section>

        <section className="space-y-3 pt-4 border-t border-sky-400/15">
          <h2 className="font-display font-bold text-xl text-white">
            8. Limitation of Liability &amp; Governing Law
          </h2>
          <p>
            To the maximum extent permitted under Indian law, Royal BizEdge shall not be liable for
            indirect, incidental, or consequential losses, including loss of business profits or tax
            penalties arising from incorrect user-entered data. Our aggregate liability for any claim
            relating to the service shall not exceed the subscription fees paid by your business
            during the preceding three (3) months.
          </p>
          <p>
            These Terms &amp; Conditions are governed by the laws of India, and any disputes shall
            be subject to the exclusive jurisdiction of the courts in Indore, Madhya Pradesh.
          </p>
        </section>
      </div>
    </PublicPageLayout>
  );
}
