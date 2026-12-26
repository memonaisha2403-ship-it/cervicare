import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { optionalAuthFetch } from '../lib/firebase.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageWrapper } from '../components/MotionPrimitives.tsx';

const ORG_TYPES = [
  'Diagnostic Laboratory',
  'Hospital',
  'Clinic',
  'Healthcare Organization',
  'Medical Institution',
  'Other',
];

export function PartnersPage() {
  const [form, setForm] = useState({
    organizationName: '',
    organizationType: ORG_TYPES[0],
    contactName: '',
    designation: '',
    city: '',
    phone: '',
    email: '',
    collaborationAreas: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await optionalAuthFetch('/api/partner-enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit enquiry.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper>
      <PageHeader
        kicker="Healthcare Partnerships"
        title="Explore a Partnership With CerviCare."
        description="We invite diagnostic laboratories, hospitals, clinics, healthcare organizations, and medical institutions to help build a connected, patient-first women's healthcare ecosystem."
      />

      <section className="bg-white py-16 lg:py-22">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-5 space-y-8">
            <div>
              <h2 className="font-display text-2xl font-bold text-[#102C46]">
                Who We Partner With
              </h2>
              <div className="mt-5 divide-y divide-[#102C46]/10 border-y border-[#102C46]/10">
                {[
                  ['Diagnostic Laboratories', 'Validated testing, quality assurance, and secure report transmission.'],
                  ['Hospitals & Clinics', 'Specialist evaluation, colposcopy, referrals, and treatment pathways.'],
                  ['Healthcare Organizations', 'Preventive women’s health awareness programs and community initiatives.'],
                  ['Medical Institutions', 'Clinical protocol alignment, education, and outreach collaboration.'],
                ].map(([title, desc]) => (
                  <div key={title} className="py-4">
                    <h3 className="font-display text-[15.5px] font-bold text-[#102C46]">{title}</h3>
                    <p className="mt-1 text-sm text-[#233746]/80">{desc}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl bg-[#102C46] p-6 text-white">
              <p className="font-display text-base font-bold text-white">Clear Agreements. Clear Protocols.</p>
              <p className="mt-2 text-xs leading-relaxed text-white/75">
                Every institutional collaboration operates under documented responsibilities, quality standards, applicable licensing requirements, and strict patient confidentiality obligations.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {submitted ? (
              <div className="rounded-[2rem] border border-[#13A89E]/35 bg-[#DDF5F1]/35 p-9">
                <CheckCircle2 className="h-10 w-10 text-[#0E877F]" />
                <h2 className="mt-4 font-display text-2xl font-bold text-[#102C46]">
                  Partnership Enquiry Received
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#233746]/85">
                  Thank you for reaching out on behalf of <strong>{form.organizationName}</strong>. Our partnerships team will review your enquiry and connect to discuss collaboration scope.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-[2rem] border border-[#102C46]/10 bg-[#F5F9FC]/60 p-6 sm:p-9"
              >
                <h2 className="font-display text-xl font-bold text-[#102C46]">
                  Institutional Partnership Enquiry
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="pt-org">Organization Name *</label>
                    <input id="pt-org" required className="cervi-input" value={form.organizationName} onChange={(e) => setForm({ ...form, organizationName: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pt-type">Organization Type *</label>
                    <select id="pt-type" className="cervi-input" value={form.organizationType} onChange={(e) => setForm({ ...form, organizationType: e.target.value })}>
                      {ORG_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="pt-name">Contact Person *</label>
                    <input id="pt-name" required className="cervi-input" value={form.contactName} onChange={(e) => setForm({ ...form, contactName: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pt-desig">Designation / Role</label>
                    <input id="pt-desig" className="cervi-input" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-3">
                  <div>
                    <label className="cervi-label" htmlFor="pt-city">City *</label>
                    <input id="pt-city" required className="cervi-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pt-phone">Phone *</label>
                    <input id="pt-phone" required type="tel" className="cervi-input tabular-nums" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pt-email">Email *</label>
                    <input id="pt-email" required type="email" className="cervi-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>

                <div>
                  <label className="cervi-label" htmlFor="pt-areas">Areas of Collaboration *</label>
                  <input id="pt-areas" required className="cervi-input" value={form.collaborationAreas} onChange={(e) => setForm({ ...form, collaborationAreas: e.target.value })} placeholder="e.g. HPV lab processing, referral pathway, screening camps" />
                </div>

                <div>
                  <label className="cervi-label" htmlFor="pt-msg">Additional Details (Optional)</label>
                  <textarea id="pt-msg" rows={4} className="cervi-input" value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                </div>

                {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#102C46] px-6 py-3.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Sending Enquiry…' : 'Explore a Partnership With CerviCare'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
