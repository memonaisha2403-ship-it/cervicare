import React, { useState } from 'react';
import { CheckCircle2, Loader2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { optionalAuthFetch } from '../lib/firebase.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageWrapper } from '../components/MotionPrimitives.tsx';

export function ContactPage() {
  const { settings } = useApp();
  const contact = settings.contact_info;
  const social = settings.social_links;

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    subject: '',
    category: 'General',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const cleanWhatsapp = (contact?.whatsapp || '').replace(/[^\d]/g, '');
  const hasRealWhatsapp = cleanWhatsapp.length >= 10;
  const mapQuery = (contact?.mapEmbedQuery || '').trim();
  const mapsApiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

  const activeSocials = [
    { label: 'Instagram', url: social?.instagram },
    { label: 'LinkedIn', url: social?.linkedin },
    { label: 'Facebook', url: social?.facebook },
    { label: 'YouTube', url: social?.youtube },
    { label: 'X / Twitter', url: social?.twitter },
  ].filter((s) => Boolean(s.url && s.url.startsWith('http')));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await optionalAuthFetch('/api/contact-enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not send message.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper>
      <PageHeader
        kicker="Contact CerviCare"
        title="We're Here to Answer Your Questions."
        description="Reach out for general enquiries, appointment coordination assistance, or collaboration discussions. Do not include sensitive medical reports in this general contact form."
      />

      <section className="bg-white py-16 lg:py-22">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-12 lg:px-8">
          {/* Contact Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="divide-y divide-[#102C46]/10 rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC]/60 px-6">
              <div className="flex items-start gap-3.5 py-5">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[#13A89E]" />
                <div>
                  <p className="text-xs font-semibold text-[#233746]/60">Phone</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#102C46]">
                    {contact?.phone || '[Contact Number]'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5 py-5">
                <MessageCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#13A89E]" />
                <div>
                  <p className="text-xs font-semibold text-[#233746]/60">WhatsApp</p>
                  {hasRealWhatsapp ? (
                    <a
                      href={`https://wa.me/${cleanWhatsapp}`}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 inline-block text-[15px] font-semibold text-[#0E877F] underline underline-offset-4"
                    >
                      {contact?.whatsapp}
                    </a>
                  ) : (
                    <p className="mt-0.5 text-[15px] font-semibold text-[#102C46]">
                      {contact?.whatsapp || '[WhatsApp Number]'}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex items-start gap-3.5 py-5">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[#13A89E]" />
                <div>
                  <p className="text-xs font-semibold text-[#233746]/60">Email</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#102C46]">
                    {contact?.email || '[Official Email]'}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3.5 py-5">
                <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[#13A89E]" />
                <div>
                  <p className="text-xs font-semibold text-[#233746]/60">Office Address</p>
                  <p className="mt-0.5 text-[15px] font-semibold text-[#102C46]">
                    {contact?.address || '[Office Address]'}
                  </p>
                  {contact?.operatingHours && (
                    <p className="mt-1 text-xs text-[#233746]/65">{contact.operatingHours}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Social Links */}
            {activeSocials.length > 0 && (
              <div className="rounded-2xl border border-[#102C46]/10 bg-white p-5">
                <p className="text-xs font-semibold text-[#233746]/60 mb-3">Official Channels</p>
                <div className="flex flex-wrap gap-3">
                  {activeSocials.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-full border border-[#102C46]/15 px-4 py-1.5 text-xs font-semibold text-[#102C46] hover:border-[#13A89E] hover:text-[#0E877F]"
                    >
                      {s.label}
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Google Maps Slot (activates when address/query is supplied in Admin Website Management) */}
            <div className="overflow-hidden rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC]">
              {mapQuery && mapsApiKey ? (
                <iframe
                  title="CerviCare office location map"
                  className="h-56 w-full border-0"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  src={`https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(mapsApiKey)}&q=${encodeURIComponent(mapQuery)}`}
                />
              ) : (
                <div className="p-6 text-xs leading-relaxed text-[#233746]/70">
                  <p className="font-semibold text-[#102C46]">Location Map</p>
                  <p className="mt-1.5">
                    {mapQuery
                      ? `Location configured: ${mapQuery}. Provide VITE_GOOGLE_MAPS_API_KEY to activate the interactive map embed.`
                      : 'Interactive Google Maps view will display here once an official office address is configured in the Admin Dashboard.'}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7">
            {submitted ? (
              <div className="rounded-[2rem] border border-[#13A89E]/35 bg-[#DDF5F1]/35 p-9">
                <CheckCircle2 className="h-10 w-10 text-[#0E877F]" />
                <h2 className="mt-4 font-display text-2xl font-bold text-[#102C46]">
                  Message Sent
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#233746]/85">
                  Thank you for contacting CerviCare. We have received your enquiry and will respond via your provided email or phone.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ fullName: '', phone: '', email: '', subject: '', category: 'General', message: '' });
                  }}
                  className="mt-6 rounded-full border border-[#102C46]/20 bg-white px-5 py-2 text-xs font-semibold text-[#102C46] cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-[2rem] border border-[#102C46]/10 bg-[#F5F9FC]/60 p-6 sm:p-9"
              >
                <h2 className="font-display text-xl font-bold text-[#102C46]">Send an Enquiry</h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="ct-name">Full Name *</label>
                    <input id="ct-name" required className="cervi-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="ct-phone">Phone / WhatsApp</label>
                    <input id="ct-phone" type="tel" className="cervi-input tabular-nums" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="ct-email">Email Address *</label>
                    <input id="ct-email" required type="email" className="cervi-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="ct-cat">Enquiry Category</label>
                    <select id="ct-cat" className="cervi-input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      <option value="General">General Enquiry</option>
                      <option value="Screening Information">Screening Information</option>
                      <option value="Medical Partnership">Medical Partnership</option>
                      <option value="Nursing Careers">Nursing Careers</option>
                      <option value="Institutional Partnership">Institutional Partnership</option>
                      <option value="Feedback / Grievance">Feedback / Grievance</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="cervi-label" htmlFor="ct-subj">Subject *</label>
                  <input id="ct-subj" required className="cervi-input" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
                </div>

                <div>
                  <label className="cervi-label" htmlFor="ct-msg">Message *</label>
                  <textarea id="ct-msg" required rows={5} className="cervi-input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </div>

                {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#102C46] px-6 py-3.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Sending…' : 'Send Message'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
