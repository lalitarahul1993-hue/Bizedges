import { Link } from 'react-router-dom';
import { PublicPageLayout } from '../components/PublicPageLayout';

export function PrivacyPolicyPage() {
  return (
    <PublicPageLayout
      eyebrow="Legal & Data Governance"
      title="Privacy Policy"
      subtitle="How Royal BizEdge collects, stores, protects, and handles business, billing, CRM, inventory, and staff attendance records across retail stores, companies, and factories."
      lastUpdated="December 15, 2026"
    >
      <div className="bg-[#071122] border border-sky-400/15 rounded-2xl p-6 sm:p-10 space-y-8 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">1. Overview &amp; Scope</h2>
          <p>
            Royal BizEdge Retail &amp; Enterprise Technologies Pvt. Ltd. (&ldquo;Royal BizEdge&rdquo;,
            &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates a multi-tenant
            business management software platform designed for Indian retail shops, kirana stores,
            garment and stationery outlets, SMEs, corporate offices, and manufacturing factories.
            This Privacy Policy explains how we handle information processed when you register a
            business workspace, manage staff, generate invoices, or contact our support team.
          </p>
          <p>
            This policy is framed in accordance with the Information Technology Act, 2000, the
            Information Technology (Reasonable Security Practices and Procedures and Sensitive
            Personal Data or Information) Rules, 2011, and the principles of the Digital Personal
            Data Protection Act, 2023 (DPDP Act) of India.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">2. Information You Provide &amp; Process</h2>
          <p>Depending on the modules your organization activates, Royal BizEdge processes:</p>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>
              <strong className="text-white">Account &amp; Business Registration Data:</strong>{' '}
              Shop, company, or factory name, owner/director name, business email address, mobile /
              WhatsApp number, GSTIN (optional), registered business address, category, logo, and
              account credentials.
            </li>
            <li>
              <strong className="text-white">Billing, Invoicing &amp; Customer Records:</strong>{' '}
              Customer names, phone numbers, email addresses, buyer GSTINs, billing addresses,
              Place of Supply, Purchase Order references, line items, HSN codes, GST splits (CGST,
              SGST, IGST), discounts, freight charges, and payment mode records.
            </li>
            <li>
              <strong className="text-white">Inventory, CRM, Vendor &amp; Factory Operations:</strong>{' '}
              Product catalogs, purchase and selling rates, stock quantities, CRM lead contacts,
              follow-up notes, supplier details, Purchase Orders, and manufacturing Work Orders.
            </li>
            <li>
              <strong className="text-white">Staff Attendance &amp; Payroll Information:</strong>{' '}
              Employee names, designations, departments, phone numbers, shift timings, late grace
              rules, overtime rates, salary slips, and check-in / check-out logs.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            3. Camera Photo &amp; GPS Location for Staff Attendance
          </h2>
          <p>
            To prevent proxy attendance, Royal BizEdge requests device camera and GPS location
            permissions exclusively when a staff member manually taps{' '}
            <strong className="text-white">Check In</strong> or{' '}
            <strong className="text-white">Check Out</strong>.
          </p>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>
              We <strong className="text-white">never</strong> capture photos or track GPS
              coordinates in the background or outside an explicit check-in/check-out action.
            </li>
            <li>
              Captured attendance photos and location stamps are accessible solely to the
              respective staff member and the authorized owner/administrator of their onboarded
              business workspace.
            </li>
            <li>
              Staff may deny camera or GPS permission on their device, though their employer&apos;s
              attendance policy requires verified check-in captures to record attendance.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            4. How We Use Information &amp; Strict Role Isolation
          </h2>
          <p>We use your data exclusively to deliver and improve your workspace operations:</p>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>Generating GST/Non-GST A4 and 80mm thermal invoices and WhatsApp bill summaries.</li>
            <li>Automatically deducting stock on sales and restocking on received Purchase Orders or completed factory Work Orders.</li>
            <li>Computing attendance hours, late penalties, hourly overtime, and printable monthly salary slips.</li>
            <li>Managing subscription status, 1-week free trial notifications, renewals, and password recovery verification via your registered mobile number.</li>
            <li>
              <strong className="text-white">Owner-Only Confidentiality:</strong> Wholesale purchase
              prices, warehouse valuation, net profit analytics, and other employees&apos; payroll
              records are isolated strictly to Owner/Admin accounts and hidden from Staff logins.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            5. Data Storage, Security &amp; No Third-Party Selling
          </h2>
          <p>
            We do not sell, rent, or trade your business records, customer lists, supplier rates, or
            employee data to third-party advertisers or data brokers. Workspace data is scoped to
            your unique business tenant identifier. When you choose to share an invoice or CRM
            message via WhatsApp, the formatted bill text is opened directly in your own WhatsApp
            client only upon your explicit click.
          </p>
          <p>
            You are responsible for maintaining the confidentiality of your owner password and
            issuing unique Staff Login IDs. If you suspect unauthorized access, you can reset your
            password immediately using your registered mobile number in Sign In or Company Profile.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">6. Data Retention &amp; Your Rights</h2>
          <p>
            If your 1-week free trial expires or your subscription pauses, your business records
            remain safely preserved so you can resume immediately upon activating a paid plan.
            Account owners may update, correct, or request deletion of their workspace data at any
            time by reaching out to our support desk.
          </p>
        </section>

        <section className="space-y-3 pt-4 border-t border-sky-400/15">
          <h2 className="font-display font-bold text-xl text-white">7. Grievance Officer &amp; Privacy Contact</h2>
          <p>
            For questions regarding this Privacy Policy, data access requests, or privacy concerns,
            contact our Grievance &amp; Data Protection Desk:
          </p>
          <div className="bg-[#040B18] border border-sky-400/15 rounded-xl p-4 text-xs sm:text-sm space-y-1">
            <div className="font-semibold text-white">
              Royal BizEdge Retail &amp; Enterprise Technologies Pvt. Ltd.
            </div>
            <div>Email: support@royalbizedge.in</div>
            <div>Phone: +91 731 408 2910 (Mon–Sat, 9:30 AM – 7:00 PM IST)</div>
            <div>
              Address: 402 Orbit Corporate Tower, Vijay Nagar, Indore, Madhya Pradesh 452010, India
            </div>
            <div className="pt-2">
              Or submit a direct request via our{' '}
              <Link to="/contact-us" className="text-sky-400 hover:underline font-medium">
                Contact Us page
              </Link>
              .
            </div>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}
