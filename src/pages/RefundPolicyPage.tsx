import { Link } from 'react-router-dom';
import { PublicPageLayout } from '../components/PublicPageLayout';

export function RefundPolicyPage() {
  return (
    <PublicPageLayout
      eyebrow="Billing & Cancellation"
      title="Refund & Cancellation Policy"
      subtitle="Transparent rules for our 1-week free trial, monthly subscription cancellations, refund eligibility, and processing timelines."
      lastUpdated="December 15, 2026"
    >
      <div className="bg-[#071122] border border-sky-400/15 rounded-2xl p-6 sm:p-10 space-y-8 text-sm text-slate-300 leading-relaxed">
        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            1. Risk-Free Evaluation with Our 1-Week Free Trial
          </h2>
          <p>
            Every new shop, company, or factory onboarding on Royal BizEdge can start with our{' '}
            <strong className="text-white">Free for 1 Week (7-Day Free Trial)</strong> at ₹0. No
            upfront payment is charged during the 7-day trial, and we encourage every business owner
            to test GST/Non-GST billing, inventory sync, CRM, factory work orders, and live photo +
            GPS staff attendance before subscribing to a paid plan.
          </p>
          <p>
            Because your service pauses automatically at the end of the 7-day trial unless you
            explicitly choose to activate a paid plan (Basic ₹1,499/mo, Growth ₹1,799/mo, or Pro
            ₹1,999/mo), you will never be surprised by an automatic charge after a free trial.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            2. Subscription Cancellation Policy
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>
              You may cancel your monthly Royal BizEdge subscription at any time prior to your next
              30-day renewal date by contacting our billing desk via email or the Contact Us page.
            </li>
            <li>
              Upon cancellation, your workspace remains fully active until the end of your current
              paid 30-day validity period, after which no further charges will be levied.
            </li>
            <li>
              You may reactivate your workspace later by choosing a plan, and your historical
              invoices and catalog data will remain intact.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">3. Refund Eligibility</h2>
          <p>
            Paid subscription charges are eligible for a full refund under the following genuine
            circumstances when requested within <strong className="text-white">7 calendar days</strong>{' '}
            of the transaction date:
          </p>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>
              <strong className="text-white">Duplicate or Erroneous Billing:</strong> If your UPI,
              card, or bank account was accidentally charged more than once for the same billing
              cycle.
            </li>
            <li>
              <strong className="text-white">Unresolved Technical Failure:</strong> If a verified
              platform-side defect prevents you from using core features (billing, inventory, or
              staff attendance) and our engineering team is unable to resolve the issue within 72
              business hours of your support ticket.
            </li>
            <li>
              <strong className="text-white">Accidental Plan Tier Selection:</strong> If you
              intended to purchase Basic or Growth and accidentally activated a higher tier, we will
              refund the price difference or adjust your billing cycle upon request within 7 days.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">4. Non-Refundable Cases</h2>
          <p>Refunds are generally not issued in the following cases:</p>
          <ul className="list-disc pl-5 space-y-2 text-slate-300">
            <li>
              Partial or pro-rata refunds for unused days within an active monthly billing cycle
              once more than 7 calendar days have elapsed since activation.
            </li>
            <li>
              Inability to use hardware-dependent features (such as thermal printers or camera/GPS
              attendance) caused solely by unsupported local device hardware or denied browser
              permissions.
            </li>
            <li>
              Accounts suspended or terminated due to violation of our{' '}
              <Link to="/terms-and-conditions" className="text-sky-400 hover:underline">
                Terms &amp; Conditions
              </Link>
              .
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl text-white">
            5. Refund Processing Timeline
          </h2>
          <p>
            Once your refund request is verified and approved, we initiate the refund within{' '}
            <strong className="text-white">2 business days</strong>. Refunds are credited back to
            the original payment instrument (UPI ID, Debit/Credit Card, or Net Banking account)
            within <strong className="text-white">5 to 7 business days</strong>, depending on your
            bank or payment gateway&apos;s settlement cycle.
          </p>
        </section>

        <section className="space-y-3 pt-4 border-t border-sky-400/15">
          <h2 className="font-display font-bold text-xl text-white">
            6. How to Request a Cancellation or Refund
          </h2>
          <p>
            Send your registered business email, shop/company name, payment date, and transaction
            reference number to:
          </p>
          <div className="bg-[#040B18] border border-sky-400/15 rounded-xl p-4 text-xs sm:text-sm space-y-1">
            <div>
              Billing &amp; Refunds Desk:{' '}
              <strong className="text-white">royalbizedge@gmail.com</strong>
            </div>
            <div>
              Support Helpline: +91 8447100282, +91 9953018034 (Mon–Sat, 9:30 AM – 7:00 PM IST)
            </div>
            <div className="pt-2">
              You can also submit your request directly through our{' '}
              <Link to="/contact-us" className="text-sky-400 hover:underline font-medium">
                Contact Us form
              </Link>{' '}
              by selecting &ldquo;Billing &amp; Refund Request&rdquo;.
            </div>
          </div>
        </section>
      </div>
    </PublicPageLayout>
  );
}
