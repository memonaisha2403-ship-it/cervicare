import { useState } from 'react';
import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { FadeIn, PageWrapper } from '../components/MotionPrimitives.tsx';

const ROADMAP = [
  {
    phase: 'Phase 1',
    status: 'Current focus',
    title: "Women's healthcare and cervical screening",
    items: [
      'Cervical screening facilitation & home coordination',
      "Women's preventive health awareness",
      'Gynecologist consultation partnerships',
      'Protocol-based home sample collection network',
    ],
  },
  {
    phase: 'Phase 2',
    status: 'Planned development',
    title: 'Home blood collection and laboratory integration',
    items: [
      'Routine blood sample collection at home',
      'Expanded diagnostic laboratory partnerships',
      'Preventive health test panels',
    ],
  },
  {
    phase: 'Phase 3',
    status: 'Planned development',
    title: 'Diagnostic imaging and additional testing partnerships',
    items: [
      'X-ray coordination via equipped, licensed providers',
      'Additional diagnostic centre integrations',
    ],
  },
  {
    phase: 'Phase 4',
    status: 'Planned development',
    title: 'General physician and specialist consultations',
    items: [
      'General physician consultations and guidance',
      'Expanded specialist consultation pathways',
      'Continuity of care and referrals',
    ],
  },
  {
    phase: 'Phase 5',
    status: 'Planned development',
    title: 'Integrated healthcare ecosystem',
    items: [
      'Patient profiles, appointments, and authorized reports',
      'Unified doctor, nurse, and diagnostic laboratory network',
      'Coordinated follow-up across all service phases',
    ],
  },
];

export function ServicesPage() {
  const { services, navigate, contentLoading } = useApp();
  const [filter, setFilter] = useState<'all' | 'active' | 'upcoming'>('all');

  const filtered = services.filter((s) => {
    if (filter === 'all') return true;
    return s.status === filter;
  });

  return (
    <PageWrapper>
      <PageHeader
        kicker="Our Services & Roadmap"
        title="Focused Today. Built to Grow Responsibly."
        description="Explore our currently prioritized cervical health screening program alongside upcoming healthcare services clearly marked as planned developments."
      />

      {/* Interactive Filter & Service Cards */}
      <section className="bg-white py-16 lg:py-22">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#102C46]/10 pb-6">
            <div className="inline-flex items-center gap-1 rounded-xl bg-[#F5F9FC] p-1 border border-[#102C46]/10">
              {[
                { key: 'all', label: 'All Services' },
                { key: 'active', label: 'Current Focus' },
                { key: 'upcoming', label: 'Coming Soon' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setFilter(tab.key as 'all' | 'active' | 'upcoming')}
                  className={`rounded-lg px-4 py-2 text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                    filter === tab.key
                      ? 'bg-white text-[#102C46] shadow-sm'
                      : 'text-[#233746]/70 hover:text-[#102C46]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#233746]/65 tabular-nums">
              {filtered.length} service{filtered.length === 1 ? '' : 's'} shown
            </p>
          </div>

          {contentLoading ? (
            <div className="mt-10 grid gap-6 md:grid-cols-2">
              {[1, 2, 3, 4].map((n) => (
                <div key={n} className="h-64 rounded-2xl bg-[#F5F9FC] animate-pulse" />
              ))}
            </div>
          ) : (
            <div className="mt-10 grid gap-7 md:grid-cols-2">
              {filtered.map((service) => {
                const isActive = service.status === 'active';
                return (
                  <FadeIn key={service.id} className={isActive && filter === 'all' ? 'md:col-span-2' : ''}>
                    <div
                      className={`h-full rounded-[1.75rem] border p-7 lg:p-8 flex flex-col justify-between ${
                        isActive
                          ? 'border-[#13A89E]/40 bg-gradient-to-br from-white to-[#DDF5F1]/35 shadow-[0_14px_38px_rgba(16,44,70,0.06)]'
                          : 'border-[#102C46]/10 bg-white'
                      }`}
                    >
                      <div>
                        {service.imageUrl && (
                          <div className="mb-6 aspect-[16/7] overflow-hidden rounded-2xl bg-[#F5F9FC]">
                            <img
                              src={service.imageUrl}
                              alt={service.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover"
                            />
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                          <span className={isActive ? 'text-[#0E877F]' : 'text-[#233746]/60'}>
                            {isActive ? 'Current Focus' : 'Coming Soon · Planned Development'}
                          </span>
                          {service.phaseLabel && (
                            <>
                              <span aria-hidden="true" className="text-[#102C46]/25">·</span>
                              <span className="text-[#233746]/65">{service.phaseLabel}</span>
                            </>
                          )}
                        </div>
                        <h2 className="mt-3 font-display text-2xl font-bold text-[#102C46]">
                          {service.title}
                        </h2>
                        <p className="mt-3 text-[15px] leading-[1.7] text-[#233746]/82">
                          {service.description}
                        </p>
                        {service.features.length > 0 && (
                          <ul className="mt-6 grid gap-2.5 sm:grid-cols-2 text-sm text-[#233746]/85">
                            {service.features.map((feat) => (
                              <li key={feat} className="flex items-start gap-2">
                                {isActive ? (
                                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#0E877F]" />
                                ) : (
                                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#102C46]/45" />
                                )}
                                <span>{feat}</span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="mt-8 pt-5 border-t border-[#102C46]/8 flex flex-wrap gap-3">
                        {isActive ? (
                          <>
                            <button
                              type="button"
                              onClick={() => navigate('/book')}
                              className="inline-flex items-center gap-2 rounded-full bg-[#102C46] px-5.5 py-2.5 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] transition-colors"
                            >
                              Book a Home Screening
                              <ArrowRight className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate('/cervical-screening')}
                              className="rounded-full border border-[#102C46]/20 px-5 py-2.5 text-sm font-semibold text-[#102C46] cursor-pointer hover:border-[#13A89E] hover:text-[#0E877F]"
                            >
                              How screening works
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            onClick={() => navigate('/partners')}
                            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0E877F] hover:text-[#102C46] cursor-pointer"
                          >
                            Partner with us for future launch
                            <ArrowRight className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </FadeIn>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Future Roadmap Timeline */}
      <section className="bg-[#F5F9FC] border-t border-[#102C46]/8 py-20 lg:py-24">
        <div className="mx-auto max-w-[1060px] px-5 lg:px-8">
          <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
            Future Roadmap
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold tracking-[-0.025em]">
            Building the CerviCare Healthcare Ecosystem.
          </h2>
          <p className="mt-3 max-w-2xl text-[15px] text-[#233746]/80">
            All services beyond Phase 1 are planned future developments, not currently operational offerings.
          </p>

          <div className="mt-12 relative space-y-6 before:absolute before:left-[19px] before:top-4 before:bottom-4 before:w-[2px] before:bg-[#13A89E]/25">
            {ROADMAP.map((stage, i) => (
              <FadeIn key={stage.phase} delay={i * 0.04} className="relative pl-14">
                <span
                  className={`absolute left-0 top-5 flex h-10 w-10 items-center justify-center rounded-full font-mono text-xs font-bold tabular-nums ${
                    i === 0
                      ? 'bg-[#102C46] text-white'
                      : 'bg-white text-[#0E877F] border border-[#13A89E]/40'
                  }`}
                >
                  0{i + 1}
                </span>
                <div
                  className={`rounded-2xl border p-6 ${
                    i === 0 ? 'bg-white border-[#13A89E]/40' : 'bg-white/90 border-[#102C46]/10'
                  }`}
                >
                  <p className="text-xs font-semibold text-[#0E877F]">
                    {stage.phase} · {stage.status}
                  </p>
                  <h3 className="mt-1.5 font-display text-xl font-bold text-[#102C46]">
                    {stage.title}
                  </h3>
                  <ul className="mt-3 space-y-1.5 text-sm text-[#233746]/80">
                    {stage.items.map((pt) => (
                      <li key={pt}>· {pt}</li>
                    ))}
                  </ul>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>
    </PageWrapper>
  );
}
