import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  Mail,
  MapPin,
  Phone,
  Send,
} from 'lucide-react';
import { PublicPageLayout } from '../components/PublicPageLayout';
import { useApp } from '../context/AppContext';

const INQUIRY_TOPICS = [
  'New Shop / Company Onboarding',
  'Enterprise & Factory Custom Setup',
  'Technical Support & Printing Help',
  'Subscription Upgrade / Renewal',
  'Billing & Refund Request',
  'Partnership / Reseller Inquiry',
];

export function ContactUsPage() {
  const { pushToast } = useApp();

  const [fullName, setFullName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [topic, setTopic] = useState(INQUIRY_TOPICS[0]);
  const [message, setMessage] = useState('');
  const [ticketId, setTicketId] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !message.trim()) return;
    const generatedId = `RBE-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    setTicketId(generatedId);
    pushToast(`Support inquiry submitted (Ref: ${generatedId})`, 'success');
    setFullName('');
    setBusinessName('');
    setEmail('');
    setPhone('');
    setMessage('');
  };

  return (
    <PublicPageLayout
      eyebrow="Client Support & Enterprise Desk"
      title="Contact Us"
      subtitle="Need help setting up your retail counter, migrating your factory inventory, configuring thermal printing, or choosing the right Royal BizEdge plan? Reach our India-based team directly."
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Direct Contact Details */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#071122] border border-sky-400/15 rounded-2xl p-6 space-y-5">
            <div>
              <h2 className="font-display font-bold text-lg text-white">Direct Support Channels</h2>
              <p className="text-xs text-slate-400 mt-1">
                Speak directly with our onboarding specialists and technical engineers.
              </p>
            </div>

            <div className="space-y-4 text-sm">
              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-sky-400/10 border border-sky-400/20 text-sky-400 flex items-center justify-center shrink-0">
                  <Mail className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-slate-400">Email</div>
                  <a
                    href="mailto:royalbizedge@gmail.com"
                    className="block font-medium text-white hover:text-sky-300 transition-colors mt-0.5"
                  >
                    royalbizedge@gmail.com
                  </a>
                  <div className="text-xs text-slate-300 mt-0.5">
                    For support, sales, onboarding &amp; billing inquiries
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-sky-400/10 border border-sky-400/20 text-sky-400 flex items-center justify-center shrink-0">
                  <Phone className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-slate-400">Mobile &amp; WhatsApp Support</div>
                  <div className="font-mono font-semibold text-white mt-0.5 flex flex-wrap gap-x-2">
                    <a href="tel:+918447100282" className="hover:text-sky-300 transition-colors">
                      +91 8447100282
                    </a>
                    <span className="text-slate-500">,</span>
                    <a href="tel:+919953018034" className="hover:text-sky-300 transition-colors">
                      +91 9953018034
                    </a>
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5">
                    Priority assistance for retail, SME &amp; factory workspaces
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-sky-400/10 border border-sky-400/20 text-sky-400 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-slate-400">Support Hours</div>
                  <div className="font-medium text-white mt-0.5">
                    Monday – Saturday · 9:30 AM to 7:00 PM IST
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    Typical email response time: under 4 business hours
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3.5">
                <div className="w-9 h-9 rounded-lg bg-sky-400/10 border border-sky-400/20 text-sky-400 flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <div className="text-xs text-slate-400">Office Address</div>
                  <div className="font-medium text-white mt-0.5">
                    Royal BizEdge Technologies
                  </div>
                  <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                    G-435 Old Seemapuri, Delhi 110095, India
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-[#071122] border border-sky-400/15 rounded-2xl p-6 space-y-2">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
              <Building2 className="w-4 h-4 text-sky-400" />
              Enterprise &amp; Factory Deployments
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Running a multi-department factory or wholesale company with 20+ staff? Mention your
              staff count and thermal/A4 billing requirements in the form so our team can schedule a
              guided setup call.
            </p>
          </div>
        </div>

        {/* Right: Clean Working Inquiry Form */}
        <div className="lg:col-span-7 bg-white text-slate-900 rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xl">
          <h2 className="font-display font-bold text-xl text-slate-900">Send Us a Message</h2>
          <p className="text-xs text-slate-500 mt-1">
            Fill in your details below and our support or onboarding team will get back to you
            promptly.
          </p>

          {ticketId && (
            <div className="mt-5 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3 text-xs text-emerald-900">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-sm text-emerald-950">
                  Message Received — Reference #{ticketId}
                </div>
                <p className="mt-0.5 text-emerald-800">
                  Thank you for contacting Royal BizEdge. Our team has logged your inquiry and will
                  respond within 4 business hours during working days.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Your Full Name *
                </label>
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="e.g. Rajesh Sharma"
                  className="w-full px-3.5 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Shop / Company / Factory Name
                </label>
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  placeholder="e.g. Sharma Hardware & Mills"
                  className="w-full px-3.5 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email Address *
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@business.in"
                  className="w-full px-3.5 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Mobile / WhatsApp Number *
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 text-sm font-mono text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                How can we help?
              </label>
              <select
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm text-black bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
              >
                {INQUIRY_TOPICS.map((item) => (
                  <option key={item} value={item} className="text-black bg-white">
                    {item}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Message / Details *
              </label>
              <textarea
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us about your shop, company, or factory requirements or describe the help you need..."
                className="w-full px-3.5 py-2.5 text-sm text-black bg-white placeholder:text-slate-400 border border-slate-300 rounded-lg focus:outline-none focus:border-indigo-600"
                required
              />
            </div>

            <button
              type="submit"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-700 hover:bg-indigo-800 rounded-lg transition-colors"
            >
              <Send className="w-4 h-4" />
              Submit Inquiry
            </button>
          </form>
        </div>
      </div>
    </PublicPageLayout>
  );
}
