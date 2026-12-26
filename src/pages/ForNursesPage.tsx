import React, { useState } from 'react';
import { CheckCircle2, Loader2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { optionalAuthFetch } from '../lib/firebase.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { FileUploadField, PageWrapper } from '../components/MotionPrimitives.tsx';

export function ForNursesPage() {
  const { profile } = useApp();
  const [form, setForm] = useState({
    fullName: profile?.displayName || '',
    gender: 'Female',
    qualification: '',
    registrationNumber: '',
    yearsExperience: '',
    city: '',
    serviceArea: '',
    languages: '',
    phone: '',
    email: profile?.email || '',
    availability: '',
  });
  const [resumeFileId, setResumeFileId] = useState<number | null>(null);
  const [certificateFileId, setCertificateFileId] = useState<number | null>(null);
  const [consentGiven, setConsentGiven] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!consentGiven) {
      setError('Please acknowledge the onboarding and verification terms before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await optionalAuthFetch('/api/nurse-applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          yearsExperience: Number(form.yearsExperience || 0),
          resumeFileId,
          certificateFileId,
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
        kicker="For Nurses & Female Healthcare Staff"
        title="Be the Human Connection Behind Better Healthcare."
        description="Join CerviCare's healthcare network and help make professional healthcare more accessible to women."
        note="CerviCare training and onboarding complement—and do not replace—professional clinical qualifications or council registration."
      />

      {/* Onboarding Path */}
      <section className="bg-white border-b border-[#102C46]/8 py-12">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
            Onboarding Path
          </p>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ['01', 'Apply', 'Submit qualifications, availability, and documents.'],
              ['02', 'Verify Credentials', 'Applicant records undergo verification review.'],
              ['03', 'Role Training', 'SOPs, patient communication, and safety protocols.'],
              ['04', 'Supervised Start', 'Authorized to coordinate home visits within scope.'],
            ].map(([n, title, desc], idx) => (
              <div
                key={n}
                className={`rounded-2xl p-5 ${
                  idx % 2 === 0 ? 'bg-[#102C46] text-white' : 'bg-[#0E877F] text-white'
                }`}
              >
                <p className="font-mono text-xs opacity-75 tabular-nums">{n}</p>
                <h2 className="mt-2 font-display text-base font-bold text-white">{title}</h2>
                <p className="mt-1.5 text-xs leading-relaxed text-white/80">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#F5F9FC]/60 py-16 lg:py-22">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-12 lg:px-8">
          {/* Role details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-2xl border border-[#102C46]/10 bg-white p-6">
              <h2 className="font-display text-lg font-bold text-[#102C46]">Key Responsibilities</h2>
              <ul className="mt-3 space-y-2 text-sm text-[#233746]/85">
                <li>· Home healthcare opportunities & scheduled visits</li>
                <li>· Calm, respectful patient communication</li>
                <li>· Appointment coordination & informed consent</li>
                <li>· Sample collection within professional qualifications</li>
                <li>· Strict clinical safety & labelling protocols</li>
                <li>· Documentation and lab transport coordination</li>
              </ul>
            </div>

            <div className="rounded-2xl border border-[#13A89E]/25 bg-[#DDF5F1]/40 p-6">
              <h2 className="font-display text-lg font-bold text-[#102C46]">What CerviCare Provides</h2>
              <ul className="mt-3 space-y-2 text-sm text-[#233746]/85">
                <li>· Professional onboarding & role-specific training</li>
                <li>· Standard operating procedures & safety guidelines</li>
                <li>· Appointment coordination & professional support</li>
                <li>· Clear distinction between applicants and verified staff</li>
              </ul>
            </div>
          </div>

          {/* Registration Form */}
          <div className="lg:col-span-7">
            {submitted ? (
              <div className="rounded-[2rem] border border-[#13A89E]/35 bg-white p-9 shadow-sm">
                <CheckCircle2 className="h-10 w-10 text-[#0E877F]" />
                <h2 className="mt-4 font-display text-2xl font-bold text-[#102C46]">
                  Application Submitted
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#233746]/85">
                  Thank you for applying to join CerviCare. Your record is registered under <strong>Applicant (Pending Verification)</strong>. Only verified and authorized healthcare professionals are assigned to patient visits.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-5 rounded-[2rem] border border-[#102C46]/10 bg-white p-6 sm:p-9 shadow-[0_12px_36px_rgba(16,44,70,0.05)]"
              >
                <h2 className="font-display text-xl font-bold text-[#102C46]">
                  Join the CerviCare Healthcare Professional Network
                </h2>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="nr-name">Full Name *</label>
                    <input id="nr-name" required className="cervi-input" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="nr-gender">Gender *</label>
                    <select id="nr-gender" className="cervi-input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                      <option value="Female">Female</option>
                      <option value="Prefer not to disclose">Prefer not to disclose</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="nr-qual">Qualification (GNM / B.Sc. Nursing / ANM / Other) *</label>
                    <input id="nr-qual" required className="cervi-input" value={form.qualification} onChange={(e) => setForm({ ...form, qualification: e.target.value })} placeholder="e.g. B.Sc. Nursing" />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="nr-reg">Nursing Registration Number (if applicable)</label>
                    <input id="nr-reg" className="cervi-input tabular-nums" value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="nr-exp">Years of Experience *</label>
                    <input id="nr-exp" required type="number" min={0} max={60} className="cervi-input tabular-nums" value={form.yearsExperience} onChange={(e) => setForm({ ...form, yearsExperience: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="nr-lang">Languages Spoken</label>
                    <input id="nr-lang" className="cervi-input" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} placeholder="e.g. English, Hindi" />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="nr-city">Current City *</label>
                    <input id="nr-city" required className="cervi-input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="nr-area">Service Area *</label>
                    <input id="nr-area" required className="cervi-input" value={form.serviceArea} onChange={(e) => setForm({ ...form, serviceArea: e.target.value })} placeholder="Localities you can serve" />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="nr-phone">Contact / WhatsApp Number *</label>
                    <input id="nr-phone" required type="tel" className="cervi-input tabular-nums" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="nr-email">Email Address *</label>
                    <input id="nr-email" required type="email" className="cervi-input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  </div>
                </div>

                <div>
                  <label className="cervi-label" htmlFor="nr-avail">Availability (Days & Hours) *</label>
                  <input id="nr-avail" required className="cervi-input" value={form.availability} onChange={(e) => setForm({ ...form, availability: e.target.value })} placeholder="e.g. Mon–Fri, 9 AM – 5 PM" />
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <FileUploadField label="Resume Upload" category="nurse_resume" onUploaded={(r) => setResumeFileId(r.id)} />
                  <FileUploadField label="Certificates Upload" category="nurse_certificate" onUploaded={(r) => setCertificateFileId(r.id)} />
                </div>

                <label className="flex items-start gap-3 rounded-xl border border-[#102C46]/12 bg-[#F5F9FC] p-4 cursor-pointer">
                  <input type="checkbox" checked={consentGiven} onChange={(e) => setConsentGiven(e.target.checked)} className="mt-1 h-4 w-4 accent-[#13A89E] shrink-0" />
                  <span className="text-xs leading-relaxed text-[#233746]/80">
                    I confirm these details are accurate and understand that applicants are authorized for patient visits only after credential verification and role onboarding.
                  </span>
                </label>

                {error && <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#102C46] px-6 py-3.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Submitting Application…' : 'Join Our Healthcare Team'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
