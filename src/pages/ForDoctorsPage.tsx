import React, { useState } from 'react';
import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { optionalAuthFetch } from '../lib/firebase.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { FileUploadField, PageWrapper } from '../components/MotionPrimitives.tsx';

const PARTNERSHIP_TYPES = [
  'Gynecologist Consultation & Review',
  'Screening Report Review',
  'Clinical Guidance & Protocols',
  'Referral & Follow-up Coordination',
  'Awareness & Community Health Programs',
  'Multiple Collaboration Areas',
];

export function ForDoctorsPage() {
  const { profile } = useApp();
  const [form, setForm] = useState({
    fullName: profile?.displayName || '',
    specialization: '',
    registrationNumber: '',
    registeringCouncil: '',
    qualification: '',
    yearsExperience: '',
    clinicHospitalName: '',
    city: '',
    phone: '',
    email: profile?.email || '',
    partnershipType: PARTNERSHIP_TYPES[0],
  });
  const [credentialFileId, setCredentialFileId] = useState<number | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!consentGiven) {
      setError('Please acknowledge the credential verification terms before applying.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await optionalAuthFetch('/api/doctor-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          yearsExperience: Number(form.yearsExperience || 0),
          credentialFileId,
          consentGiven,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit application.');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper>
      <PageHeader
        kicker="For Doctors & Gynecologists"
        title="Your Expertise. A Wider Reach. Better Healthcare."
        description="Join CerviCare's growing medical network and collaborate to make preventive women's healthcare more accessible."
        note="Submitting an application expresses interest only. Clinical access is granted strictly after credential verification and a written agreement."
      />

      <section className="bg-white py-16 lg:py-22">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-12 lg:px-8">
          {/* Opportunities */}
          <div className="lg:col-span-5 space-y-6">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
                Partnership Opportunities
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#102C46]">
                Ways to Collaborate
              </h2>
            </div>
            <ul className="divide-y divide-[#102C46]/10 border-y border-[#102C46]/10 text-[15px] text-[#233746]/85">
              {[
                'Gynecologist partnerships',
                'Medical consultation',
                'Screening result review',
                'Clinical guidance',
                'Referral coordination',
                'Healthcare awareness initiatives',
                'Community health programs',
              ].map((item, idx) => (
                <li key={item} className="flex items-center gap-3 py-3.5">
                  <span className="font-mono text-xs tabular-nums text-[#0E877F]">0{idx + 1}</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-2xl bg-[#DDF5F1]/45 border border-[#13A89E]/25 p-5 text-sm leading-relaxed text-[#102C46]">
              <p className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="h-4.5 w-4.5 text-[#0E877F]" />
                Verification-first onboarding
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[#233746]/80">
                All medical partner applicants are clearly distinguished from verified doctors. Access to clinical review workflows requires completed registration verification. No patient volumes, earnings, or clinical outcomes are promised.
              </p>
            </div>
          </div>

          {/* Registration Form */}
          <div className="lg:col-span-7">
            {submitted ? (
              <div className="rounded-[2rem] border border-[#13A89E]/35 bg-[#DDF5F1]/35 p-9">
                <CheckCircle2 className="h-10 w-10 text-[#0E877F]" />
                <h2 className="mt-4 font-display text-2xl font-bold text-[#102C46]">
                  Medical Partner Application Received
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#233746]/85">
                  Thank you, Dr. {form.fullName.replace(/^Dr\.?\s*/i, '')}. Your profile is logged as <strong>Applicant (Pending Verification)</strong>. Our team will review your medical registration and credentials before activating any clinical workflow access.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-[2rem] border border-[#102C46]/10 bg-[#F5F9FC]/60 p-6 sm:p-9"
              >
                <h2 className="font-display text-xl font-bold text-[#102C46]">
                  Medical Partner Registration
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="dr-name">Full Name *</label>
                    <input id="dr-name" required className="cervi-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} placeholder="Dr. Full Name" />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="dr-spec">Medical Specialization *</label>
                    <input id="dr-spec" required className="cervi-input" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} placeholder="e.g. Obstetrics & Gynecology" />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="dr-reg">Medical Registration Number *</label>
                    <input id="dr-reg" required className="cervi-input tabular-nums" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} placeholder="Registration ID" />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="dr-council">Registering Medical Council</label>
                    <input id="dr-council" className="cervi-input" value={form.registeringCouncil} onChange={(e) => setForm({ ...form, registeringCouncil: e.target.value })} placeholder="State / National Medical Council" />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="dr-qual">Qualification *</label>
                    <input id="dr-qual" required className="cervi-input" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} placeholder="e.g. MBBS, MS / DGO" />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="dr-exp">Years of Experience *</label>
                    <input id="dr-exp" required type="number" min={0} max={70} className="cervi-input tabular-nums" value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })} placeholder="e.g. 8" />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="dr-clinic">Clinic / Hospital Name *</label>
                    <input id="dr-clinic" required className="cervi-input" value={form.clinicHospitalName} onChange={(e) => setForm({ ...form, clinicHospitalName: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="dr-city">City *</label>
                    <input id="dr-city" required className="cervi-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="dr-phone">Phone / WhatsApp Number *</label>
                    <input id="dr-phone" required type="tel" className="cervi-input tabular-nums" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="dr-email">Email Address *</label>
                    <input id="dr-email" required type="email" className="cervi-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>

                <div>
                  <label className="cervi-label" htmlFor="dr-type">Preferred Partnership Type *</label>
                  <select id="dr-type" className="cervi-input" value={form.partnershipType} onChange={(e) => setForm({ ...form, partnershipType: e.target.value })}>
                    {PARTNERSHIP_TYPES.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>

                <FileUploadField
                  label="Upload Medical Credentials (Registration / Degree)"
                  category="doctor_credential"
                  onUploaded={(res) => setCredentialFileId(res.id)}
                />

                <label className="flex items-start gap-3 rounded-xl border border-[#102C46]/12 bg-white p-4 cursor-pointer">
                  <input type="checkbox" checked={consentGiven} onChange={(e) => setConsentGiven(e.target.checked)} className="mt-1 h-4 w-4 accent-[#13A89E] shrink-0" />
                  <span className="text-xs leading-relaxed text-[#233746]/80">
                    I confirm the details above are accurate and understand that submitting this form expresses partnership interest subject to credential verification and written agreement.
                  </span>
                </label>

                {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#102C46] px-6 py-3.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Submitting Application…' : 'Apply as Medical Partner'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
