import { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  ClipboardCheck,
  FileCheck2,
  Home,
  MessageCircleHeart,
  Microscope,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { FadeIn, PageWrapper } from '../components/MotionPrimitives.tsx';

const STEPS = [
  {
    num: '01',
    title: 'Register',
    icon: ClipboardCheck,
    summary: 'Patient submits a screening request.',
    detail: 'Share your contact details, city/area, preferred date, and acknowledge informed consent through our secure request form.',
  },
  {
    num: '02',
    title: 'Schedule',
    icon: CalendarCheck2,
    summary: 'Choose an available appointment.',
    detail: 'Our coordination team confirms an available home-visit slot and provides calm, practical preparation guidance before the visit.',
  },
  {
    num: '03',
    title: 'Home Visit',
    icon: Home,
    summary: 'An eligible trained female healthcare professional visits.',
    detail: 'Only verified, appropriately qualified female professionals operating within their clinical scope are assigned to home visits.',
  },
  {
    num: '04',
    title: 'Sample Collection',
    icon: UserCheck,
    summary: 'Performed with informed consent and applicable clinical protocol.',
    detail: 'The procedure, purpose, and limitations are explained first. Collection proceeds strictly after informed consent and proper labelling.',
  },
  {
    num: '05',
    title: 'Laboratory Testing',
    icon: Microscope,
    summary: 'Transported to an appropriately qualified diagnostic laboratory.',
    detail: 'Samples maintain chain-of-identification integrity during transport to partner laboratories performing validated testing.',
  },
  {
    num: '06',
    title: 'Medical Review',
    icon: Stethoscope,
    summary: 'Results available to qualified medical professionals.',
    detail: 'Reports are made available for review by qualified doctors—such as verified gynecologists—where clinically appropriate.',
  },
  {
    num: '07',
    title: 'Patient Guidance',
    icon: MessageCircleHeart,
    summary: 'Appropriate guidance on results and further evaluation.',
    detail: 'Patients receive clear explanations of whether routine repeat screening or further diagnostic assessment is advisable.',
  },
  {
    num: '08',
    title: 'Follow-up',
    icon: FileCheck2,
    summary: 'Coordinate future appointments and referrals where required.',
    detail: 'CerviCare helps coordinate referrals to specialists and reminds patients about recommended follow-up intervals.',
  },
];

export function CervicalScreeningPage() {
  const { navigate } = useApp();
  const [activeStep, setActiveStep] = useState(0);
  const current = STEPS[activeStep];
  const CurrentIcon = current.icon;

  return (
    <PageWrapper>
      <PageHeader
        kicker="Core Service · Cervical Health Screening"
        title="Take a Step Towards Better Cervical Health."
        description="Calm, medically accurate information and home-based screening coordination built around privacy, informed consent, and qualified medical follow-up."
        actions={
          <button
            type="button"
            onClick={() => navigate('/book')}
            className="inline-flex items-center gap-2 rounded-full bg-[#102C46] px-6.5 py-3 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] transition-colors"
          >
            Request a Home Screening
            <ArrowRight className="h-4 w-4" />
          </button>
        }
        note="Informational overview only — not a substitute for personalized medical advice."
      />

      {/* Educational Overview */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: 'What is cervical cancer?',
                body: 'A cancer that begins in the cells of the cervix—the lower part of the uterus that opens into the vagina. Because cervical cell changes typically develop slowly over years, regular screening helps detect potential changes early.',
              },
              {
                title: 'What is HPV?',
                body: 'Human papillomavirus (HPV) is a very common virus. Most HPV infections clear naturally on their own, while persistent infections with certain high-risk HPV types can lead to cervical cell changes over time.',
              },
              {
                title: 'Why cervical screening matters',
                body: 'Screening checks for high-risk HPV or early cellular changes before noticeable symptoms develop. Identifying changes early expands options for timely evaluation and preventive treatment by qualified doctors.',
              },
              {
                title: 'What is an HPV test?',
                body: 'An HPV DNA test checks for the presence of high-risk HPV types associated with cervical cell changes. Global guidance (WHO 2021) highlights HPV DNA testing as a preferred primary screening method.',
              },
              {
                title: 'What is a Pap test?',
                body: 'A Pap test (cervical cytology) examines cervical cells under a microscope for abnormal changes. A trained healthcare provider collects the sample during a speculum examination.',
              },
              {
                title: 'Who may need screening & follow-up?',
                body: 'Screening schedules depend on age, medical history, risk factors, and national guidelines (WHO broadly notes starting around age 30 for the general population, or earlier for higher-risk groups). One test is not lifelong protection—follow-up matters, and even vaccinated women still need routine screening.',
              },
            ].map((item) => (
              <FadeIn key={item.title}>
                <div className="h-full rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC]/60 p-6">
                  <h2 className="font-display text-lg font-bold text-[#102C46]">{item.title}</h2>
                  <p className="mt-3 text-[14.5px] leading-[1.7] text-[#233746]/82">{item.body}</p>
                </div>
              </FadeIn>
            ))}
          </div>

          {/* Comparison Table (from PDF p.10) */}
          <div className="mt-16 overflow-hidden rounded-2xl border border-[#102C46]/10">
            <div className="bg-[#102C46] px-6 py-4 text-white">
              <h2 className="font-display text-lg font-bold text-white">Common Screening Approaches</h2>
              <p className="mt-0.5 text-xs text-white/75">
                Not every test can be performed the same way at home. Available methods are determined with medical and laboratory partners.
              </p>
            </div>
            <div className="overflow-x-auto bg-white">
              <table className="w-full min-w-[600px] text-left text-sm">
                <thead className="border-b border-[#102C46]/10 bg-[#F5F9FC] text-xs font-semibold text-[#102C46]">
                  <tr>
                    <th className="px-6 py-3.5">Method</th>
                    <th className="px-6 py-3.5">What it checks</th>
                    <th className="px-6 py-3.5">Important context</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#102C46]/8 text-[#233746]/85">
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#102C46]">HPV DNA test</td>
                    <td className="px-6 py-4">Presence of high-risk HPV types</td>
                    <td className="px-6 py-4">WHO&apos;s preferred primary screening test</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#102C46]">Pap test (cytology)</td>
                    <td className="px-6 py-4">Changes in cervical cells</td>
                    <td className="px-6 py-4">Collected by a trained provider during speculum exam</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#102C46]">VIA</td>
                    <td className="px-6 py-4">Visible changes after applying dilute acetic acid</td>
                    <td className="px-6 py-4">Performed in person by a trained provider</td>
                  </tr>
                  <tr>
                    <td className="px-6 py-4 font-semibold text-[#102C46]">HPV self-sampling</td>
                    <td className="px-6 py-4">HPV using a sample collected by the woman herself</td>
                    <td className="px-6 py-4">WHO notes it can be offered for HPV DNA testing with proper guidance</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 8-Step Screening Journey */}
      <section className="bg-[#F5F9FC] border-y border-[#102C46]/8 py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
              Interactive Workflow
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em]">
              Our 8-Step Home-Based Screening Journey
            </h2>
            <p className="mt-3 text-sm text-[#233746]/80">
              Select any step below to explore how CerviCare coordinates privacy, safety, and medical review.
            </p>
          </div>

          <div className="mt-10 grid gap-8 lg:grid-cols-12">
            {/* Step Selector List */}
            <div className="lg:col-span-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-1">
              {STEPS.map((step, idx) => {
                const Icon = step.icon;
                const active = idx === activeStep;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#102C46] border-[#102C46] text-white shadow-md'
                        : 'bg-white border-[#102C46]/10 text-[#102C46] hover:border-[#13A89E]'
                    }`}
                  >
                    <span className={`font-mono text-xs tabular-nums ${active ? 'text-[#7FE2DA]' : 'text-[#0E877F]'}`}>
                      {step.num}
                    </span>
                    <Icon className="h-4 w-4 shrink-0 hidden sm:block" />
                    <span className="text-sm font-semibold truncate">{step.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Detail Panel */}
            <div className="lg:col-span-7 flex flex-col justify-between rounded-[2rem] border border-[#102C46]/10 bg-white p-8 lg:p-10 shadow-[0_14px_40px_rgba(16,44,70,0.06)]">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DDF5F1] text-[#0E877F]">
                    <CurrentIcon className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="font-mono text-xs tabular-nums text-[#0E877F]">Step {current.num} of 08</p>
                    <h3 className="font-display text-2xl font-bold text-[#102C46]">{current.title}</h3>
                  </div>
                </div>
                <p className="mt-6 text-lg font-medium text-[#102C46]">{current.summary}</p>
                <p className="mt-3 text-[15.5px] leading-[1.75] text-[#233746]/85">{current.detail}</p>
              </div>

              <div className="mt-10 flex items-center justify-between border-t border-[#102C46]/10 pt-6">
                <button
                  type="button"
                  disabled={activeStep === 0}
                  onClick={() => setActiveStep((s) => Math.max(0, s - 1))}
                  className="text-sm font-semibold text-[#102C46] disabled:opacity-35 cursor-pointer hover:text-[#0E877F]"
                >
                  ← Previous step
                </button>
                {activeStep < STEPS.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setActiveStep((s) => Math.min(STEPS.length - 1, s + 1))}
                    className="rounded-full bg-[#102C46] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E]"
                  >
                    Next step →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate('/book')}
                    className="rounded-full bg-[#13A89E] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#0E877F]"
                  >
                    Book a Screening →
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Screening Is Not Diagnosis (PDF p.8) */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-[1000px] px-5 lg:px-8">
          <div className="rounded-[2rem] border border-[#102C46]/12 bg-[#F5F9FC] p-8 lg:p-10">
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-1 h-6 w-6 shrink-0 text-[#0E877F]" />
              <div>
                <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
                  Medical Accuracy
                </p>
                <h2 className="mt-1.5 font-display text-2xl font-bold text-[#102C46]">
                  Screening Is Not Diagnosis
                </h2>
                <p className="mt-3 text-[15px] leading-[1.7] text-[#233746]/85">
                  A screening sample checks for HPV infection or cellular changes. It does <strong>not</strong> independently diagnose cancer or establish a cancer stage. No home visit guarantees a diagnosis.
                </p>
              </div>
            </div>

            <div className="mt-8 grid gap-3 sm:grid-cols-5 text-center">
              {[
                ['Screening test', 'HPV, Pap, or approved method'],
                ['Result reviewed', 'Routine repeat or further review'],
                ['Further evaluation', 'Triage or colposcopy if indicated'],
                ['Diagnosis', 'Biopsy & pathology when required'],
                ['Staging & care', 'Guided by qualified specialists'],
              ].map(([title, sub], i) => (
                <div key={title} className="rounded-xl bg-white p-4 border border-[#102C46]/10">
                  <p className="font-mono text-[11px] text-[#0E877F] tabular-nums">0{i + 1}</p>
                  <p className="mt-1 text-xs font-bold text-[#102C46]">{title}</p>
                  <p className="mt-1 text-[11.5px] leading-snug text-[#233746]/70">{sub}</p>
                </div>
              ))}
            </div>

            <p className="mt-6 text-xs leading-relaxed text-[#233746]/75">
              Always consult a qualified doctor promptly if you notice unusual bleeding, persistent discharge, or pelvic discomfort—even after a previous normal screening result.
            </p>
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
