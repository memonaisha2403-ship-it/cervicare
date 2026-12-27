import { ArrowRight, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { FadeIn, PageWrapper } from '../components/MotionPrimitives.tsx';
import { CerviCareVideoSection } from '../components/CerviCareVideoSection.tsx';

export function AboutPage() {
  const { navigate } = useApp();

  return (
    <PageWrapper>
      <PageHeader
        kicker="About CerviCare"
        title="Healthcare Should Be Accessible to Every Woman."
        description="CerviCare is building a connected healthcare platform that aims to make women's preventive healthcare more accessible through home-based screening coordination and professional medical partnerships."
        actions={
          <button
            type="button"
            onClick={() => navigate('/book')}
            className="inline-flex items-center gap-2 rounded-full bg-[#102C46] px-6 py-3 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] transition-colors"
          >
            Book a Home Screening
            <ArrowRight className="h-4 w-4" />
          </button>
        }
      />

      {/* Story + Mission & Vision */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto grid max-w-[1280px] gap-12 px-5 lg:grid-cols-12 lg:px-8">
          <FadeIn className="lg:col-span-6 space-y-5">
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">Our Story</p>
            <h2 className="font-display text-3xl font-bold tracking-[-0.025em]">
              Removing the Practical and Personal Barriers to Preventive Care.
            </h2>
            <p className="text-[15.5px] leading-[1.75] text-[#233746]/85">
              Many women postpone preventive gynecological screening for reasons that are practical, personal, and deeply understandable: limited access, travel and family duties, hesitation about clinical environments, low awareness, or wanting a trained female caregiver.
            </p>
            <p className="text-[15.5px] leading-[1.75] text-[#233746]/85">
              CerviCare was conceived to bridge this gap thoughtfully—starting with cervical health screening coordination at home, supported by trained female healthcare professionals, authorized diagnostic laboratories, and qualified doctors who provide clinical review and follow-up guidance.
            </p>
          </FadeIn>

          <div className="lg:col-span-6 grid gap-5">
            <FadeIn className="rounded-[1.5rem] cervi-navy-mesh p-8 text-white">
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#7FE2DA]">Our Mission</p>
              <p className="mt-3 font-display text-xl font-semibold leading-snug">
                To improve accessibility to women&apos;s healthcare through convenient services, awareness, and qualified medical collaboration.
              </p>
            </FadeIn>
            <FadeIn delay={0.08} className="rounded-[1.5rem] bg-[#DDF5F1]/70 p-8 border border-[#13A89E]/20">
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">Our Vision</p>
              <p className="mt-3 font-display text-xl font-semibold leading-snug text-[#102C46]">
                To create a connected healthcare ecosystem where patients can access essential healthcare services with greater convenience and confidence.
              </p>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* CerviCare Introduction Film (Hindi Voiceover) */}
      <CerviCareVideoSection compact onNavigate={navigate} />

      {/* Core Values */}
      <section className="bg-[#F5F9FC] py-20 border-y border-[#102C46]/8">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
            Our Core Values
          </p>
          <h2 className="mt-2.5 font-display text-3xl font-bold tracking-[-0.025em]">
            Principles That Guide Every Interaction.
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { title: 'Compassion', desc: 'We listen first and never judge every woman’s questions or hesitation.' },
              { title: 'Safety', desc: 'Approved clinical protocols and qualified scopes of practice guide every step.' },
              { title: 'Privacy', desc: 'Informed consent and strict confidentiality come before everything else.' },
              { title: 'Dignity', desc: 'Every woman stays in control and may pause or decline at any time.' },
              { title: 'Integrity', desc: 'We are transparent and honest about what screening can and cannot show.' },
              { title: 'Collaboration', desc: 'Better care emerges when doctors, nurses, laboratories, and patients align.' },
            ].map((val) => (
              <FadeIn key={val.title}>
                <div className="h-full rounded-2xl border border-[#102C46]/10 bg-white p-6">
                  <h3 className="font-display text-lg font-bold text-[#102C46]">{val.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#233746]/80">{val.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* Our Approach to Patient Care (6 principles from PDF page 5) */}
      <section className="bg-white py-20 lg:py-24">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
              Our Approach to Patient Care
            </p>
            <h2 className="mt-2.5 font-display text-3xl font-bold tracking-[-0.025em]">
              Six Steps Shaping Every Home Visit.
            </h2>
          </div>

          <div className="mt-12 divide-y divide-[#102C46]/10 border-y border-[#102C46]/10">
            {[
              ['01', 'Listen and inform', 'Explain the screening test, its purpose, and its limitations in clear, calm language.'],
              ['02', 'Ask for consent', 'Nothing proceeds without informed consent. A patient may pause, ask questions, or decline at any time.'],
              ['03', 'Follow protocol', 'Qualified professionals work strictly within approved clinical protocols and their scope of practice.'],
              ['04', 'Test with quality', 'Samples go to appropriately qualified diagnostic laboratories using validated testing methods.'],
              ['05', 'Review clinically', 'Qualified doctors—such as gynecologists—review results where clinically appropriate.'],
              ['06', 'Stay connected', 'Structured follow-up and referral coordination ensure results lead to timely next steps.'],
            ].map(([num, title, desc]) => (
              <div key={num} className="grid gap-3 py-6 sm:grid-cols-12 sm:items-baseline">
                <span className="font-mono text-sm font-medium tabular-nums text-[#0E877F] sm:col-span-1">
                  {num}
                </span>
                <h3 className="font-display text-lg font-bold text-[#102C46] sm:col-span-4">{title}</h3>
                <p className="text-[15px] leading-relaxed text-[#233746]/80 sm:col-span-7">{desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 flex flex-col gap-4 rounded-2xl bg-[#F5F9FC] p-7 border border-[#102C46]/10 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#13A89E]" />
              <p className="text-sm text-[#233746]/85 max-w-2xl">
                CerviCare operates in alignment with applicable healthcare, laboratory, professional licensing, and data-protection obligations. View our full Partnership Catalogue for additional governance details.
              </p>
            </div>
            <a
              href="/assets/aistudio/CerviCare_Partnership_Catalogue_18a6ec35.pdf"
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-full border border-[#102C46]/20 bg-white px-5 py-2.5 text-xs font-semibold text-[#102C46] hover:border-[#13A89E] hover:text-[#0E877F]"
            >
              Open Catalogue PDF
            </a>
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
