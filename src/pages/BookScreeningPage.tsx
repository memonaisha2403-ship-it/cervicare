import React, { useState } from 'react';
import { CheckCircle2, Loader2, Lock, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { optionalAuthFetch } from '../lib/firebase.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageWrapper } from '../components/MotionPrimitives.tsx';

const SLOTS = [
  'Morning · 8:00 AM – 11:00 AM',
  'Midday · 11:00 AM – 2:00 PM',
  'Afternoon · 2:00 PM – 5:00 PM',
  'Evening · 5:00 PM – 7:30 PM',
];

export function BookScreeningPage() {
  const { profile, loginWithGoogle, navigate } = useApp();

  const [fullName, setFullName] = useState(profile?.displayName || '');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [email, setEmail] = useState(profile?.email || '');
  const [city, setCity] = useState(profile?.city || '');
  const [addressArea, setAddressArea] = useState('');
  const [preferredDate, setPreferredDate] = useState('');
  const [preferredSlot, setPreferredSlot] = useState(SLOTS[0]);
  const [screeningType, setScreeningType] = useState('HPV / Cervical Health Screening Coordination');
  const [notes, setNotes] = useState('');
  const [consentGiven, setConsentGiven] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    preferredDate: string;
    preferredSlot: string;
  } | null>(null);

  const minDate = new Date(Date.now() + 86400000).toISOString().split('T')[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!consentGiven) {
      setError('Please acknowledge the informed consent statement before submitting.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await optionalAuthFetch('/api/screening-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          age: age ? Number(age) : null,
          phone,
          email,
          city,
          addressArea,
          preferredDate,
          preferredSlot,
          screeningType,
          notes,
          consentGiven,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to submit your request.');
      }
      setConfirmation(data.request);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageWrapper>
      <PageHeader
        kicker="Appointment Request"
        title="Book a Home Screening."
        description="Submit your preferred date and locality. Our coordination team verifies availability and assigns an eligible, trained female healthcare professional."
        note="Your contact details are protected and separated from clinical records."
      />

      <section className="bg-white py-16 lg:py-22">
        <div className="mx-auto grid max-w-[1200px] gap-12 px-5 lg:grid-cols-12 lg:px-8">
          <div className="lg:col-span-8">
            {confirmation ? (
              <div className="rounded-[2rem] border border-[#13A89E]/35 bg-[#DDF5F1]/35 p-8 lg:p-10">
                <CheckCircle2 className="h-10 w-10 text-[#0E877F]" />
                <h2 className="mt-4 font-display text-2xl font-bold text-[#102C46]">
                  Screening Request Received
                </h2>
                <p className="mt-3 text-[15px] leading-relaxed text-[#233746]/85">
                  Thank you. Your appointment request has been recorded securely. Our coordination team will contact you to confirm availability and share calm preparation instructions.
                </p>
                <div className="mt-6 grid gap-4 rounded-2xl bg-white p-5 border border-[#102C46]/10 sm:grid-cols-3 text-sm">
                  <div>
                    <p className="text-xs text-[#233746]/60">Reference Code</p>
                    <p className="mt-1 font-mono font-semibold text-[#102C46] tabular-nums">
                      {confirmation.referenceCode}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#233746]/60">Preferred Date</p>
                    <p className="mt-1 font-semibold text-[#102C46] tabular-nums">
                      {confirmation.preferredDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#233746]/60">Requested Slot</p>
                    <p className="mt-1 font-semibold text-[#102C46]">
                      {confirmation.preferredSlot.split('·')[0].trim()}
                    </p>
                  </div>
                </div>
                <div className="mt-8 flex flex-wrap gap-3">
                  <button
                    type="button"
                    onClick={() => navigate('/portal')}
                    className="rounded-full bg-[#102C46] px-6 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E]"
                  >
                    Open Patient Portal
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmation(null);
                      setConsentGiven(false);
                      setNotes('');
                    }}
                    className="rounded-full border border-[#102C46]/20 bg-white px-6 py-2.5 text-sm font-semibold text-[#102C46] cursor-pointer"
                  >
                    Submit Another Request
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="space-y-6 rounded-[2rem] border border-[#102C46]/10 bg-[#F5F9FC]/55 p-6 sm:p-9"
              >
                {!profile && (
                  <div className="flex flex-col gap-3 rounded-2xl border border-[#13A89E]/25 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-xs leading-relaxed text-[#233746]/80">
                      Sign in with Google to track this appointment and access future reports inside your Patient Portal.
                    </p>
                    <button
                      type="button"
                      onClick={() => loginWithGoogle()}
                      className="shrink-0 rounded-full border border-[#102C46]/20 px-4 py-2 text-xs font-semibold text-[#102C46] hover:border-[#13A89E] hover:text-[#0E877F] cursor-pointer"
                    >
                      Sign in (Optional)
                    </button>
                  </div>
                )}

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="bk-name">Full Name *</label>
                    <input
                      id="bk-name"
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="cervi-input"
                    />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="bk-age">Age (Years)</label>
                    <input
                      id="bk-age"
                      type="number"
                      min={18}
                      max={110}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      placeholder="e.g. 34"
                      className="cervi-input tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="bk-phone">Phone / WhatsApp Number *</label>
                    <input
                      id="bk-phone"
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 XXXXX XXXXX"
                      className="cervi-input tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="bk-email">Email Address *</label>
                    <input
                      id="bk-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="cervi-input"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="bk-city">City *</label>
                    <input
                      id="bk-city"
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Enter your city"
                      className="cervi-input"
                    />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="bk-area">Locality / Home Address Area *</label>
                    <input
                      id="bk-area"
                      type="text"
                      required
                      value={addressArea}
                      onChange={(e) => setAddressArea(e.target.value)}
                      placeholder="Neighbourhood, landmark, or PIN"
                      className="cervi-input"
                    />
                  </div>
                </div>

                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="cervi-label" htmlFor="bk-date">Preferred Date *</label>
                    <input
                      id="bk-date"
                      type="date"
                      required
                      min={minDate}
                      value={preferredDate}
                      onChange={(e) => setPreferredDate(e.target.value)}
                      className="cervi-input tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="bk-slot">Preferred Time Slot *</label>
                    <select
                      id="bk-slot"
                      value={preferredSlot}
                      onChange={(e) => setPreferredSlot(e.target.value)}
                      className="cervi-input"
                    >
                      {SLOTS.map((slot) => (
                        <option key={slot} value={slot}>{slot}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="cervi-label" htmlFor="bk-type">Screening Coordination Request *</label>
                  <select
                    id="bk-type"
                    value={screeningType}
                    onChange={(e) => setScreeningType(e.target.value)}
                    className="cervi-input"
                  >
                    <option value="HPV / Cervical Health Screening Coordination">
                      HPV / Cervical Health Screening Coordination
                    </option>
                    <option value="Gynecologist Consultation & Screening Guidance">
                      Gynecologist Consultation & Screening Guidance
                    </option>
                    <option value="General Preventive Screening Enquiry">
                      General Preventive Screening Enquiry
                    </option>
                  </select>
                </div>

                <div>
                  <label className="cervi-label" htmlFor="bk-notes">
                    Scheduling Preference Note (Optional — do not enter sensitive medical history)
                  </label>
                  <textarea
                    id="bk-notes"
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Preferred language, calling window, or access instructions"
                    className="cervi-input"
                  />
                </div>

                <label className="flex items-start gap-3 rounded-xl border border-[#102C46]/12 bg-white p-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={consentGiven}
                    onChange={(e) => setConsentGiven(e.target.checked)}
                    className="mt-1 h-4 w-4 accent-[#13A89E] shrink-0"
                  />
                  <span className="text-xs leading-relaxed text-[#233746]/85">
                    I understand this is a screening appointment request subject to availability and not a medical diagnosis. I consent to CerviCare contacting me to coordinate this request and acknowledge that any sample collection proceeds only after separate informed consent during the home visit.
                  </span>
                </label>

                {error && (
                  <p role="alert" className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-800">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#102C46] px-6 py-3.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] disabled:opacity-60 transition-colors"
                >
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {submitting ? 'Submitting Request…' : 'Submit Screening Request'}
                </button>
              </form>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC] p-6 space-y-4">
              <div className="flex items-center gap-2 text-[#102C46]">
                <Lock className="h-5 w-5 text-[#13A89E]" />
                <h2 className="font-display text-base font-bold">Privacy & Confidentiality</h2>
              </div>
              <p className="text-sm leading-relaxed text-[#233746]/80">
                Your contact information is used solely for appointment coordination. Clinical documentation and laboratory reports are isolated from general business enquiries and accessible only with proper authorization.
              </p>
            </div>
            <div className="rounded-2xl border border-[#102C46]/10 bg-white p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#102C46]">
                <ShieldCheck className="h-5 w-5 text-[#13A89E]" />
                <h2 className="font-display text-base font-bold">Important Reminder</h2>
              </div>
              <p className="text-sm leading-relaxed text-[#233746]/80">
                Cervical screening checks for HPV infection or early cellular changes and does not independently establish a cancer diagnosis. If you experience unusual bleeding or acute symptoms, please consult a qualified doctor promptly.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </PageWrapper>
  );
}
