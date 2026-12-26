import { useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  CalendarCheck2,
  FileCheck2,
  Home,
  Layers,
  MessageCircleHeart,
  Microscope,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { FaqAccordion } from '../components/FaqAccordion.tsx';
import { PageWrapper } from '../components/MotionPrimitives.tsx';

const ECOSYSTEM_NODES = [
  {
    key: 'patient',
    title: 'Patient',
    subtitle: 'Requests care and gives informed consent',
    detail: 'A woman submits an appointment request comfortably from her phone or computer, selects a preferred slot, and stays in full control of consent.',
    icon: UserCheck,
    dark: false,
  },
  {
    key: 'platform',
    title: 'CerviCare Platform',
    subtitle: 'Connects, coordinates, and protects privacy',
    detail: 'Separates scheduling and operational coordination from clinical records, maintaining audit trails and access controls.',
    icon: Layers,
    dark: true,
  },
  {
    key: 'appointment',
    title: 'Appointment Coordination',
    subtitle: 'Schedules visits and shares preparation info',
    detail: 'Matches service availability with an eligible female healthcare professional and keeps the patient informed.',
    icon: CalendarCheck2,
    dark: false,
  },
  {
    key: 'nurse',
    title: 'Trained Healthcare Professional',
    subtitle: 'Visits home and supports collection',
    detail: 'Conducts the home visit respectfully, confirms consent, and facilitates protocol-based collection within professional qualifications.',
    icon: Home,
    dark: false,
  },
  {
    key: 'lab',
    title: 'Authorized Diagnostic Laboratory',
    subtitle: 'Validated testing and quality reporting',
    detail: 'Processes properly labelled samples under quality assurance workflows and transmits reports securely.',
    icon: Microscope,
    dark: false,
  },
  {
    key: 'doctor',
    title: 'Qualified Doctor / Gynecologist',
    subtitle: 'Reviews results and advises clinically',
    detail: 'Verified medical professionals review findings where clinically appropriate and recommend follow-up or evaluation.',
    icon: Stethoscope,
    dark: false,
  },
  {
    key: 'guidance',
    title: 'Medical Guidance',
    subtitle: 'Patient understands clear next steps',
    detail: 'Plain-language guidance explains routine repeat screening intervals or any recommended diagnostic follow-up.',
    icon: MessageCircleHeart,
    dark: false,
  },
  {
    key: 'followup',
    title: 'Follow-up & Referral',
    subtitle: 'Care continues smoothly',
    detail: 'Helps arrange follow-up appointments, gynecologist consultations, and referrals where required.',
    icon: FileCheck2,
    dark: true,
  },
];

export function HowItWorksPage() {
  const { faqs, navigate } = useApp();
  const [selected, setSelected] = useState(0);
  const current = ECOSYSTEM_NODES[selected];

  return (
    <PageWrapper>
      <PageHeader
        kicker="How CerviCare Works"
        title="One Connected Journey Around Every Patient."
        description="Understand in seconds how CerviCare coordinates patients, trained female professionals, authorized laboratories, and qualified doctors."
      />

      {/* Interactive Ecosystem Flow */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 items-start">
            <div className="lg:col-span-7 flex flex-col items-stretch">
              {ECOSYSTEM_NODES.map((node, idx) => {
                const Icon = node.icon;
                const active = selected === idx;
                return (
                  <div key={node.key} className="flex flex-col items-center">
                    <button
                      type="button"
                      onClick={() => setSelected(idx)}
                      className={`w-full flex items-center gap-4 rounded-2xl border px-5 py-4 text-left cursor-pointer transition-all ${
                        active
                          ? 'bg-[#102C46] border-[#102C46] text-white shadow-[0_12px_30px_rgba(16,44,70,0.18)]'
                          : node.dark
                            ? 'bg-[#DDF5F1]/50 border-[#13A89E]/30 text-[#102C46] hover:border-[#13A89E]'
                            : 'bg-[#F5F9FC] border-[#102C46]/10 text-[#102C46] hover:border-[#13A89E]'
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                          active ? 'bg-white/12 text-[#7FE2DA]' : 'bg-white text-[#0E877F]'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className={`font-display text-[15.5px] font-bold ${active ? 'text-white' : 'text-[#102C46]'}`}>
                          {node.title}
                        </p>
                        <p className={`text-xs ${active ? 'text-white/75' : 'text-[#233746]/70'}`}>
                          {node.subtitle}
                        </p>
                      </div>
                      <span className={`font-mono text-xs tabular-nums ${active ? 'text-[#7FE2DA]' : 'text-[#0E877F]'}`}>
                        0{idx + 1}
                      </span>
                    </button>
                    {idx < ECOSYSTEM_NODES.length - 1 && (
                      <ArrowDown className="my-1.5 h-4 w-4 text-[#13A89E]" aria-hidden="true" />
                    )}
                  </div>
                );
              })}
            </div>

            {/* Sticky Stage Explanation */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 rounded-[2rem] border border-[#102C46]/10 bg-[#F5F9FC] p-8">
              <p className="font-mono text-xs tabular-nums text-[#0E877F]">
                Stage 0{selected + 1} of 08
              </p>
              <h2 className="mt-2 font-display text-2xl font-bold text-[#102C46]">
                {current.title}
              </h2>
              <p className="mt-2 text-sm font-medium text-[#0E877F]">{current.subtitle}</p>
              <p className="mt-5 text-[15px] leading-[1.75] text-[#233746]/85">
                {current.detail}
              </p>

              <div className="mt-8 border-t border-[#102C46]/10 pt-6">
                <h3 className="font-display text-sm font-bold text-[#102C46]">
                  Partnership Model Roles
                </h3>
                <dl className="mt-3 space-y-2 text-xs text-[#233746]/80">
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#102C46]">Patient</dt>
                    <dd className="text-right">Registration & informed consent</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#102C46]">Nurse</dt>
                    <dd className="text-right">Qualified home-based support</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#102C46]">Gynecologist</dt>
                    <dd className="text-right">Medical review & guidance</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#102C46]">Laboratory</dt>
                    <dd className="text-right">Diagnostic testing & reporting</dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="font-semibold text-[#102C46]">CerviCare</dt>
                    <dd className="text-right">Platform, coordination & follow-up</dd>
                  </div>
                </dl>
              </div>

              <button
                type="button"
                onClick={() => navigate('/book')}
                className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#102C46] px-6 py-3 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] transition-colors"
              >
                Book a Home Screening
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full Patient FAQ Accordion */}
      <section className="bg-[#F5F9FC] border-t border-[#102C46]/8 py-20 lg:py-24">
        <div className="mx-auto max-w-[1000px] px-5 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
            Frequently Asked Questions
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em]">
            Your Comfort Comes First.
          </h2>
          <p className="mt-3 mb-10 text-[15px] text-[#233746]/80">
            Clear, medically accurate answers about home screening, privacy, laboratory review, and follow-up.
          </p>
          <div className="rounded-3xl bg-white p-6 sm:p-8 border border-[#102C46]/10">
            <FaqAccordion items={faqs} />
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
