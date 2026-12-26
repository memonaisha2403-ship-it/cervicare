import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  Building2,
  CalendarCheck2,
  ClipboardCheck,
  Eye,
  FileCheck2,
  HeartHandshake,
  Home,
  Lock,
  MessageCircleHeart,
  Microscope,
  ShieldCheck,
  Stethoscope,
  UserCheck,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CerviCareLogo } from '../components/CerviCareLogo.tsx';
import { FadeIn, PageWrapper } from '../components/MotionPrimitives.tsx';
import { FaqAccordion } from '../components/FaqAccordion.tsx';

const ANATOMY_IMAGE_URL = '/assets/aistudio/images_cad57782.jpg';

const JOURNEY_STEPS = [
  { num: '01', title: 'Register', desc: 'Patient submits a screening request.', icon: ClipboardCheck },
  { num: '02', title: 'Schedule', desc: 'Choose an available appointment slot.', icon: CalendarCheck2 },
  { num: '03', title: 'Home Visit', desc: 'An eligible trained female professional visits.', icon: Home },
  { num: '04', title: 'Sample Collection', desc: 'Performed with informed consent and clinical protocol.', icon: UserCheck },
  { num: '05', title: 'Laboratory Testing', desc: 'Transported to a qualified diagnostic laboratory.', icon: Microscope },
  { num: '06', title: 'Medical Review', desc: 'Reviewed by qualified medical professionals.', icon: Stethoscope },
  { num: '07', title: 'Patient Guidance', desc: 'Clear guidance on results and next steps.', icon: MessageCircleHeart },
  { num: '08', title: 'Follow-up', desc: 'Coordinate appointments and referrals if required.', icon: FileCheck2 },
];

export function HomePage() {
  const { navigate, services, faqs, settings, testimonials } = useApp();
  const [diagramOpen, setDiagramOpen] = useState(false);
  const hero = settings.hero_content;

  useEffect(() => {
    if (!diagramOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setDiagramOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [diagramOpen]);

  const activeService = services.find((s) => s.status === 'active');
  const upcomingServices = services.filter((s) => s.status === 'upcoming');

  return (
    <PageWrapper>
      {/* HERO SECTION */}
      <section className="cervi-gradient-mesh relative overflow-hidden border-b border-[#102C46]/8">
        {/* Animated Cervical Anatomy Background Layer */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
          {/* Soft ambient drifting glow */}
          <motion.div
            animate={{ scale: [1, 1.12, 1], opacity: [0.32, 0.52, 0.32] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -right-24 -top-20 h-[460px] w-[460px] rounded-full bg-[#13A89E]/20 blur-3xl"
          />
          <motion.div
            animate={{ scale: [1.05, 0.96, 1.05], opacity: [0.25, 0.45, 0.25] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="absolute -bottom-28 left-1/4 h-[380px] w-[380px] rounded-full bg-[#DDF5F1]/90 blur-3xl"
          />

          {/* Slowly drifting anatomical background image */}
          <motion.img
            src={ANATOMY_IMAGE_URL}
            alt=""
            referrerPolicy="no-referrer"
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{
              opacity: 0.24,
              scale: [1.02, 1.08, 1.02],
              y: [0, -12, 0],
              x: [0, 8, 0],
            }}
            transition={{
              opacity: { duration: 1.1, ease: 'easeOut' },
              scale: { duration: 18, repeat: Infinity, ease: 'easeInOut' },
              y: { duration: 14, repeat: Infinity, ease: 'easeInOut' },
              x: { duration: 20, repeat: Infinity, ease: 'easeInOut' },
            }}
            className="h-full w-full object-contain object-center mix-blend-multiply lg:object-[42%_center]"
          />

          {/* Measured directional scrim preserving WCAG AA text legibility */}
          <div className="absolute inset-0 bg-gradient-to-r from-white/88 via-white/62 to-[#DDF5F1]/45" />
          <div className="absolute inset-0 bg-gradient-to-b from-white/55 via-transparent to-[#F5F9FC]/90" />
        </div>

        <div className="relative z-10 mx-auto grid max-w-[1320px] items-center gap-14 px-5 py-16 lg:grid-cols-12 lg:px-8 lg:py-24">
          {/* Left Copy */}
          <div className="lg:col-span-6 xl:col-span-6 relative z-10">
            {hero?.announcementText && (
              <p className="mb-4 text-xs font-semibold tracking-[0.06em] text-[#0E877F]">
                {hero.announcementText}
              </p>
            )}
            <p className="text-xs font-semibold tracking-[0.14em] uppercase text-[#0E877F]">
              Women&apos;s Preventive Healthcare Platform
            </p>
            <h1 className="mt-4 font-display text-[clamp(2.35rem,4.4vw,3.85rem)] font-bold leading-[1.08] tracking-[-0.03em] text-[#102C46]">
              {hero?.headline || "Women's Healthcare, Reimagined Around You."}
            </h1>
            <p className="mt-6 max-w-xl text-[16px] leading-[1.72] text-[#233746]/85 lg:text-[17px]">
              {hero?.subheadline ||
                "Access professional women's healthcare services from the comfort of your home. CerviCare connects women with trained healthcare professionals, diagnostic partners and qualified doctors to make preventive care more accessible."}
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => navigate('/book')}
                className="inline-flex items-center gap-2 rounded-full bg-[#102C46] px-6.5 py-3.5 text-sm font-semibold text-white cursor-pointer shadow-[0_12px_28px_rgba(16,44,70,0.2)] transition-all hover:bg-[#13A89E] hover:-translate-y-0.5"
              >
                {hero?.primaryCta || 'Book a Home Screening'}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/for-doctors')}
                className="inline-flex items-center gap-2 rounded-full border border-[#102C46]/20 bg-white/90 px-6.5 py-3.5 text-sm font-semibold text-[#102C46] cursor-pointer transition-all hover:border-[#13A89E] hover:text-[#0E877F]"
              >
                {hero?.secondaryCta || 'Become a Medical Partner'}
              </button>
            </div>

            <div className="mt-9 flex flex-wrap items-center justify-between gap-x-5 gap-y-3 border-t border-[#102C46]/10 pt-6 text-[13px] font-medium text-[#233746]/80">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-[#13A89E] shrink-0" />
                {hero?.trustStatement || 'Built Around Comfort, Confidentiality & Professional Care.'}
              </span>
              <button
                type="button"
                onClick={() => setDiagramOpen(true)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0E877F] hover:text-[#102C46] underline underline-offset-4 cursor-pointer whitespace-nowrap"
              >
                <Eye className="h-3.5 w-3.5" />
                View anatomy guide
              </button>
            </div>
          </div>

          {/* Right Editorial Brand Composition */}
          <div className="lg:col-span-6 xl:col-span-6 relative">
            <div className="relative mx-auto aspect-[4/3.6] max-w-[560px] rounded-[2rem] border border-[#102C46]/10 cervi-navy-mesh p-6 sm:p-8 shadow-[0_30px_70px_rgba(16,44,70,0.22)] overflow-hidden">
              {/* Abstract concentric care rings */}
              <svg
                className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
                viewBox="0 0 500 450"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="250" cy="215" r="110" stroke="#5EE3D8" strokeWidth="1" />
                <circle cx="250" cy="215" r="175" stroke="#FFFFFF" strokeWidth="0.7" strokeDasharray="4 6" />
                <circle cx="250" cy="215" r="240" stroke="#13A89E" strokeWidth="0.8" />
                <path d="M40 380C160 320 330 335 460 285" stroke="#5EE3D8" strokeWidth="1.2" opacity="0.6" />
              </svg>

              {/* Center Emblem Showcase */}
              <div className="relative flex h-full flex-col items-center justify-center text-center">
                <motion.div
                  animate={{ y: [0, -6, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                  className="flex flex-col items-center"
                >
                  <CerviCareLogo variant="badge" size="xl" />
                  <p className="mt-5 font-display text-lg font-semibold tracking-tight text-white/95">
                    Your Health. Your Comfort. <span className="text-[#7FE2DA]">Our Care.</span>
                  </p>
                </motion.div>

                {/* Bottom 3-pillar flow strip matching catalogue cover */}
                <div className="mt-8 grid w-full grid-cols-3 gap-2.5 sm:gap-3">
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.15, duration: 0.45 }}
                    className="cervi-glass rounded-2xl p-3 text-left text-[#102C46] shadow-lg"
                  >
                    <UserCheck className="h-4.5 w-4.5 text-[#13A89E]" />
                    <p className="mt-2 text-[12px] font-bold leading-snug">Female Care</p>
                    <p className="mt-0.5 text-[11px] text-[#233746]/70">Trained staff</p>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.28, duration: 0.45 }}
                    className="cervi-glass rounded-2xl p-3 text-left text-[#102C46] shadow-lg"
                  >
                    <Home className="h-4.5 w-4.5 text-[#13A89E]" />
                    <p className="mt-2 text-[12px] font-bold leading-snug">Care at Home</p>
                    <p className="mt-0.5 text-[11px] text-[#233746]/70">Scheduled visits</p>
                  </motion.div>
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4, duration: 0.45 }}
                    className="cervi-glass rounded-2xl p-3 text-left text-[#102C46] shadow-lg"
                  >
                    <Lock className="h-4.5 w-4.5 text-[#13A89E]" />
                    <p className="mt-2 text-[12px] font-bold leading-snug">Dignity First</p>
                    <p className="mt-0.5 text-[11px] text-[#233746]/70">Private records</p>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CORE PRINCIPLES STRIP */}
      <section className="bg-white border-b border-[#102C46]/8">
        <div className="mx-auto max-w-[1320px] px-5 py-16 lg:px-8 lg:py-20">
          <FadeIn>
            <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
                  Why CerviCare
                </p>
                <h2 className="mt-2.5 font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold tracking-[-0.025em]">
                  Bringing Professional Healthcare Closer to Home.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E877F] hover:text-[#102C46] cursor-pointer self-start lg:self-auto"
              >
                Read our story & mission
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </FadeIn>

          <div className="mt-12 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 border-t border-[#102C46]/10 pt-10">
            {[
              {
                num: '01',
                title: "Women's healthcare focus",
                desc: "Designed around women's comfort, modesty, and preventive health needs—beginning with cervical health screening.",
              },
              {
                num: '02',
                title: 'Home-based convenience',
                desc: 'Reduces travel, waiting rooms, and scheduling friction that often postpone vital preventive appointments.',
              },
              {
                num: '03',
                title: 'Trained female professionals',
                desc: 'Home visits are coordinated exclusively with appropriately qualified female staff working within approved protocols.',
              },
              {
                num: '04',
                title: 'Medical collaboration',
                desc: 'Authorized diagnostic laboratories and verified gynecologists review samples and guide clinical follow-up.',
              },
              {
                num: '05',
                title: 'Consent and confidentiality',
                desc: 'Nothing proceeds without informed consent. Personal enquiries and clinical records remain strictly segregated.',
              },
              {
                num: '06',
                title: 'Connected ecosystem',
                desc: 'One coordinated journey linking registration, collection, testing, medical review, guidance, and follow-up.',
              },
            ].map((item) => (
              <FadeIn key={item.num}>
                <div className="space-y-2.5">
                  <span className="font-mono text-xs tabular-nums text-[#0E877F]">{item.num}.</span>
                  <h3 className="font-display text-lg font-bold text-[#102C46]">{item.title}</h3>
                  <p className="text-[14.5px] leading-[1.65] text-[#233746]/80">{item.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* CORE SERVICE & UPCOMING SERVICES */}
      <section className="bg-[#F5F9FC] py-20 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-5 lg:px-8">
          <FadeIn>
            <div className="max-w-2xl">
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
                Our Services
              </p>
              <h2 className="mt-2.5 font-display text-[clamp(1.8rem,3.1vw,2.65rem)] font-bold tracking-[-0.025em]">
                Starting with Cervical Health. Built for a Connected Future.
              </h2>
              <p className="mt-4 text-[15.5px] leading-[1.7] text-[#233746]/80">
                CerviCare clearly distinguishes our current screening focus from planned services labeled as upcoming developments.
              </p>
            </div>
          </FadeIn>

          {/* Featured Active Service */}
          {activeService && (
            <FadeIn className="mt-12">
              <div className="grid gap-8 rounded-[2rem] border border-[#102C46]/10 bg-white p-7 shadow-[0_14px_40px_rgba(16,44,70,0.06)] lg:grid-cols-12 lg:p-10">
                <div className="lg:col-span-7 flex flex-col justify-between">
                  <div>
                    <p className="text-xs font-semibold tracking-[0.06em] text-[#0E877F]">
                      Current Focus · {activeService.phaseLabel || 'Phase 1'}
                    </p>
                    <h3 className="mt-3 font-display text-[clamp(1.5rem,2.5vw,2.15rem)] font-bold tracking-[-0.02em] text-[#102C46]">
                      {activeService.title}
                    </h3>
                    <p className="mt-4 text-[15.5px] leading-[1.72] text-[#233746]/85">
                      {activeService.description}
                    </p>
                  </div>
                  <div className="mt-8 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/cervical-screening')}
                      className="inline-flex items-center gap-2 rounded-full bg-[#102C46] px-5.5 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] transition-colors"
                    >
                      Explore Screening Program
                      <ArrowRight className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate('/book')}
                      className="inline-flex items-center gap-2 rounded-full border border-[#102C46]/20 px-5.5 py-2.5 text-sm font-semibold text-[#102C46] cursor-pointer hover:border-[#13A89E] hover:text-[#0E877F] transition-colors"
                    >
                      Request Home Visit
                    </button>
                  </div>
                </div>
                <div className="lg:col-span-5 rounded-2xl bg-[#DDF5F1]/45 p-6 lg:p-7">
                  <p className="font-display text-sm font-bold text-[#102C46]">Included coordination</p>
                  <ul className="mt-4 space-y-3 text-sm text-[#233746]/90">
                    {activeService.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#0E877F]" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </FadeIn>
          )}

          {/* Upcoming Services */}
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {upcomingServices.map((service) => (
              <FadeIn key={service.id}>
                <button
                  type="button"
                  onClick={() => navigate('/services')}
                  className="flex h-full w-full flex-col justify-between rounded-2xl border border-[#102C46]/10 bg-white p-6 text-left cursor-pointer transition-all hover:border-[#13A89E]/60 hover:shadow-[0_12px_30px_rgba(16,44,70,0.06)]"
                >
                  <div>
                    <p className="text-xs font-medium text-[#233746]/60">
                      Coming Soon · {service.phaseLabel?.replace(/·.*$/, '').trim() || 'Planned'}
                    </p>
                    <h3 className="mt-2.5 font-display text-[17px] font-bold leading-snug text-[#102C46]">
                      {service.title}
                    </h3>
                    <p className="mt-2.5 text-[13.5px] leading-[1.6] text-[#233746]/75">
                      {service.shortSummary}
                    </p>
                  </div>
                  <span className="mt-5 inline-flex items-center gap-1 text-xs font-semibold text-[#0E877F]">
                    View roadmap details
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* 8-STEP SCREENING JOURNEY PREVIEW */}
      <section className="bg-white border-y border-[#102C46]/8 py-20 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-5 lg:px-8">
          <FadeIn>
            <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
                  Screening Journey
                </p>
                <h2 className="mt-2.5 font-display text-[clamp(1.8rem,3vw,2.55rem)] font-bold tracking-[-0.025em]">
                  Eight Clear Steps From Request to Follow-Up.
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/cervical-screening')}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E877F] hover:text-[#102C46] cursor-pointer self-start lg:self-auto"
              >
                Full clinical overview
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </FadeIn>

          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {JOURNEY_STEPS.map((step) => {
              const Icon = step.icon;
              return (
                <FadeIn key={step.num}>
                  <div className="h-full rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC]/70 p-5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs font-medium tabular-nums text-[#0E877F]">
                        {step.num}
                      </span>
                      <Icon className="h-5 w-5 text-[#102C46]/70" />
                    </div>
                    <h3 className="mt-4 font-display text-[16px] font-bold text-[#102C46]">
                      {step.title}
                    </h3>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#233746]/80">
                      {step.desc}
                    </p>
                  </div>
                </FadeIn>
              );
            })}
          </div>

          <p className="mt-8 text-xs leading-relaxed text-[#233746]/70 max-w-3xl">
            Screening checks for HPV infection or cellular changes and does not independently establish a cancer diagnosis or cancer stage. Abnormal findings may require further evaluation by a qualified doctor.
          </p>
        </div>
      </section>

      {/* APPROVED TESTIMONIALS (only renders when consent-verified records exist in PostgreSQL) */}
      {testimonials.length > 0 && (
        <section className="bg-[#F5F9FC] py-20 border-b border-[#102C46]/8">
          <div className="mx-auto max-w-[1320px] px-5 lg:px-8">
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
              Verified Voices
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.02em]">
              Shared With Explicit Consent.
            </h2>
            <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className="rounded-2xl border border-[#102C46]/10 bg-white p-6 flex flex-col justify-between"
                >
                  <p className="text-[15px] leading-[1.7] text-[#233746]">&ldquo;{t.quote}&rdquo;</p>
                  <footer className="mt-5 pt-4 border-t border-[#102C46]/8">
                    <p className="text-sm font-semibold text-[#102C46]">{t.authorName}</p>
                    <p className="text-xs text-[#233746]/65">
                      {t.authorRole}
                      {t.organization ? ` · ${t.organization}` : ''}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* NETWORK / PARTNER INVITATION */}
      <section className="bg-[#F5F9FC] py-20 lg:py-24">
        <div className="mx-auto max-w-[1320px] px-5 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-3">
            {[
              {
                icon: Stethoscope,
                kicker: 'For Doctors',
                title: 'Become a Medical Partner',
                desc: 'Collaborate on gynecological consultations, result reviews, referrals, and preventive awareness programs.',
                cta: 'Apply as Medical Partner',
                to: '/for-doctors',
              },
              {
                icon: HeartHandshake,
                kicker: 'For Nurses',
                title: 'Join Our Healthcare Team',
                desc: 'Support compassionate, protocol-based home visits as a trained female healthcare professional.',
                cta: 'Apply as Nurse',
                to: '/for-nurses',
              },
              {
                icon: Building2,
                kicker: 'Healthcare Partners',
                title: 'Explore a Partnership',
                desc: 'Partner with CerviCare as a diagnostic laboratory, hospital, clinic, or community healthcare institution.',
                cta: 'Start Partnership Enquiry',
                to: '/partners',
              },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <FadeIn key={card.to}>
                  <div className="flex h-full flex-col justify-between rounded-[1.5rem] border border-[#102C46]/10 bg-white p-7">
                    <div>
                      <Icon className="h-6 w-6 text-[#13A89E]" />
                      <p className="mt-5 text-xs font-semibold tracking-[0.1em] uppercase text-[#0E877F]">
                        {card.kicker}
                      </p>
                      <h3 className="mt-2 font-display text-xl font-bold text-[#102C46]">
                        {card.title}
                      </h3>
                      <p className="mt-3 text-[14.5px] leading-[1.65] text-[#233746]/80">
                        {card.desc}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => navigate(card.to)}
                      className="mt-7 inline-flex items-center gap-1.5 text-sm font-semibold text-[#102C46] hover:text-[#0E877F] cursor-pointer self-start"
                    >
                      {card.cta}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </FadeIn>
              );
            })}
          </div>
        </div>
      </section>

      {/* FAQ PREVIEW */}
      <section className="bg-white border-t border-[#102C46]/8 py-20 lg:py-24">
        <div className="mx-auto max-w-[1000px] px-5 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-10">
            <div>
              <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
                Patient Experience
              </p>
              <h2 className="mt-2 font-display text-[clamp(1.7rem,3vw,2.35rem)] font-bold tracking-[-0.025em]">
                Your Comfort Comes First.
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigate('/how-it-works')}
              className="text-sm font-semibold text-[#0E877F] hover:text-[#102C46] cursor-pointer"
            >
              See all questions →
            </button>
          </div>
          <FaqAccordion items={faqs.slice(0, 5)} />
        </div>
      </section>
      {/* ANATOMY DIAGRAM LIGHTBOX MODAL */}
      <AnimatePresence>
        {diagramOpen && (
          <motion.div
            key="anatomy-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setDiagramOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#102C46]/70 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="anatomy-modal-title"
          >
            <motion.div
              key="anatomy-modal-panel"
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-2xl overflow-hidden rounded-3xl border border-[#102C46]/12 bg-white shadow-[0_32px_80px_rgba(16,44,70,0.32)]"
            >
              <div className="flex items-start justify-between gap-4 border-b border-[#102C46]/10 px-6 py-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0E877F]">
                    Educational Reference
                  </p>
                  <h2 id="anatomy-modal-title" className="mt-0.5 font-display text-lg font-bold text-[#102C46]">
                    Cervical Anatomy &amp; Screening Context
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setDiagramOpen(false)}
                  aria-label="Close anatomy guide"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#102C46]/12 text-[#233746] cursor-pointer transition-colors hover:border-[#13A89E] hover:bg-[#DDF5F1]/60 hover:text-[#102C46]"
                >
                  <X className="h-4.5 w-4.5" />
                </button>
              </div>

              <div className="bg-[#F5F9FC]/70 p-4 sm:p-6">
                <div className="overflow-hidden rounded-2xl border border-[#102C46]/8 bg-white p-3">
                  <img
                    src={ANATOMY_IMAGE_URL}
                    alt="Cervical anatomy diagram showing ovary, uterus, cervix, cancerous tissue, and vaginal wall (Cleveland Clinic ©2024)"
                    referrerPolicy="no-referrer"
                    className="mx-auto h-auto max-h-[60vh] w-full object-contain"
                  />
                </div>
                <p className="mt-3.5 text-xs leading-relaxed text-[#233746]/80">
                  Illustration credited to Cleveland Clinic &copy;2024. Shown for general educational awareness only. Screening looks for HPV infection or cellular changes before symptoms appear and is not a cancer diagnosis. Consult a qualified doctor for medical evaluation.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#102C46]/10 bg-white px-6 py-4">
                <button
                  type="button"
                  onClick={() => {
                    setDiagramOpen(false);
                    navigate('/cervical-screening');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#102C46]/20 px-4.5 py-2 text-xs font-semibold text-[#102C46] cursor-pointer transition-colors hover:border-[#13A89E] hover:text-[#0E877F]"
                >
                  Read screening guide
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDiagramOpen(false);
                    navigate('/book');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#102C46] px-4.5 py-2 text-xs font-semibold text-white cursor-pointer transition-colors hover:bg-[#13A89E]"
                >
                  Book a home screening
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </PageWrapper>
  );
}
