import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { CerviCareHero3D } from './CerviCareHero3D.tsx';
import { CERVICARE_LOGO_URL } from './CerviCareLogo.tsx';

export const ANATOMY_IMAGE_URL = '/assets/aistudio/images_cad57782.jpg';
const INTRO_STORAGE_KEY = 'cervicare_hero_intro_seen';

interface CerviCareHeroProps {
  onNavigate: (to: string) => void;
  onOpenDiagram: () => void;
}

const HEADLINE_LINES = [
  { words: ['Advancing'], color: 'text-[#f1b98a]', indent: false },
  { words: ["Women's", 'Health', 'Closer'], color: 'text-[#fbeee3]', indent: true },
  { words: ['To', 'Home.'], color: 'text-[#fbeee3]', indent: false },
];

export function CerviCareHero({ onNavigate, onOpenDiagram }: CerviCareHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const loaderRef = useRef<HTMLDivElement>(null);
  const ruleRef = useRef<HTMLDivElement>(null);
  const [showLoader, setShowLoader] = useState(false);

  useEffect(() => {
    const heroEl = heroRef.current;
    if (!heroEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      return;
    }

    const alreadySeen = (() => {
      try {
        return sessionStorage.getItem(INTRO_STORAGE_KEY) === '1';
      } catch {
        return false;
      }
    })();

    // Set initial hidden states only if playing the Web Animations intro sequence.
    const wordSpans = Array.from(heroEl.querySelectorAll<HTMLElement>('.cervi-hero-w > span'));
    const fadeEls = Array.from(heroEl.querySelectorAll<HTMLElement>('.cervi-hero-fade'));
    const ruleEl = ruleRef.current;

    if (!alreadySeen) {
      setShowLoader(true);
    }

    wordSpans.forEach((el) => {
      el.style.transform = 'translateY(112%)';
    });
    fadeEls.forEach((el) => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(16px)';
    });
    if (ruleEl) {
      ruleEl.style.transform = 'scaleX(0)';
    }

    let started = false;
    const animations: Animation[] = [];
    const baseDelay = alreadySeen ? 80 : 980;

    const start = () => {
      if (started) return;
      started = true;

      if (!alreadySeen) {
        try {
          sessionStorage.setItem(INTRO_STORAGE_KEY, '1');
        } catch {
          // ignore storage errors
        }
      }

      const loaderEl = loaderRef.current;
      if (loaderEl && !alreadySeen) {
        const loaderAnim = loaderEl.animate(
          [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)' }],
          {
            delay: 580,
            duration: 620,
            easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
            fill: 'forwards',
          }
        );
        loaderAnim.onfinish = () => setShowLoader(false);
        animations.push(loaderAnim);
      }

      const wordDelays = [0, 220, 360, 480, 620, 740];
      wordSpans.forEach((span, idx) => {
        const delay = baseDelay + (wordDelays[idx] ?? idx * 120);
        const anim = span.animate(
          [{ transform: 'translateY(112%)' }, { transform: 'translateY(0%)' }],
          {
            delay,
            duration: 720,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards',
          }
        );
        animations.push(anim);
      });

      fadeEls.forEach((el, idx) => {
        const anim = el.animate(
          [
            { opacity: 0, transform: 'translateY(16px)' },
            { opacity: 1, transform: 'translateY(0px)' },
          ],
          {
            delay: baseDelay + 240 + idx * 75,
            duration: 780,
            easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
            fill: 'forwards',
          }
        );
        animations.push(anim);
      });

      if (ruleEl) {
        const ruleAnim = ruleEl.animate(
          [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }],
          {
            delay: baseDelay + 520,
            duration: 900,
            easing: 'cubic-bezier(0.65, 0, 0.35, 1)',
            fill: 'forwards',
          }
        );
        animations.push(ruleAnim);
      }

      const lastAnim = animations[animations.length - 1];
      if (lastAnim) {
        lastAnim.onfinish = () => {
          wordSpans.forEach((el) => {
            el.style.transform = '';
          });
          fadeEls.forEach((el) => {
            el.style.opacity = '';
            el.style.transform = '';
          });
          if (ruleEl) {
            ruleEl.style.transform = '';
          }
        };
      }
    };

    const failsafe = window.setTimeout(start, 2000);
    const fontsPromise =
      document.fonts && typeof document.fonts.ready?.then === 'function'
        ? Promise.race([
            document.fonts.ready,
            new Promise((resolve) => window.setTimeout(resolve, 1100)),
          ])
        : Promise.resolve();
    fontsPromise.then(start);

    return () => {
      window.clearTimeout(failsafe);
      animations.forEach((a) => a.cancel());
    };
  }, []);

  return (
    <>
      {/* Intro Curtain Loader (runs once per session) */}
      {showLoader && (
        <div
          ref={loaderRef}
          className="fixed inset-0 z-50 grid place-items-center bg-[#0d0704]"
          aria-hidden="true"
        >
          <span className="inline-flex h-11 w-11 items-center justify-center overflow-hidden rounded-full ring-1 ring-[#f1b98a]/40 cervi-loader-spin">
            <img
              src={CERVICARE_LOGO_URL}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </span>
          <span
            className="absolute bottom-7 left-1/2 -translate-x-1/2 text-[13px] font-medium tracking-[0.04em] text-[#fbeee3]"
            style={{ fontFamily: 'var(--font-hero-tight)' }}
          >
            cervicare
          </span>
        </div>
      )}

      {/* Full-Viewport Dark-Mode 3D Editorial Hero */}
      <section
        ref={heroRef}
        className="cervi-hero-stage relative flex min-h-[100svh] w-full flex-col justify-between overflow-hidden pt-[86px] pb-7 sm:pt-[96px] sm:pb-10 lg:pb-12"
      >
        {/* z-0: Real-Time 3D Sculpted Relief Background using the user's attached image */}
        <CerviCareHero3D imageSrc={ANATOMY_IMAGE_URL} />

        {/* z-1: Measured Atmospheric Shade preserving legibility across dark & pearl cycles */}
        <div
          className="pointer-events-none absolute inset-0 z-[1]"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(180deg, rgba(21,10,5,0.42) 0%, rgba(21,10,5,0.12) 26%, rgba(21,10,5,0.16) 54%, rgba(21,10,5,0.74) 84%, rgba(21,10,5,0.92) 100%)',
          }}
        />
        {/* Extra mobile readability vignette */}
        <div
          className="pointer-events-none absolute inset-0 z-[1] lg:hidden"
          aria-hidden="true"
          style={{
            background:
              'radial-gradient(ellipse 90% 60% at 50% 42%, rgba(21,10,5,0.18) 0%, rgba(21,10,5,0.58) 100%)',
          }}
        />

        {/* Upper Breathing Spacer (pushes editorial composition gracefully into view) */}
        <div className="relative z-[3] flex-1" aria-hidden="true" />

        {/* Middle Editorial Headline + Inline Reference Card */}
        <div className="relative z-[3] mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-11">
          <div className="relative">
            <h1
              aria-label="Advancing Women's Health Closer To Home."
              className="select-none font-medium tracking-[-0.036em] leading-[0.98] mix-blend-difference"
              style={{
                fontFamily: 'var(--font-hero)',
                fontSize: 'clamp(2.55rem, 6.7vw, 6.35rem)',
              }}
            >
              {HEADLINE_LINES.map((line, lineIdx) => (
                <span
                  key={lineIdx}
                  className={`block ${line.color} ${
                    line.indent ? 'lg:pl-[11.5%]' : ''
                  } ${lineIdx === 2 ? 'lg:pr-[340px]' : ''}`}
                >
                  {line.words.map((word, wordIdx) => (
                    <span key={`${lineIdx}-${wordIdx}`} className="inline-flex items-baseline">
                      <span className="cervi-hero-w">
                        <span>{word}</span>
                      </span>
                      {wordIdx < line.words.length - 1 && (
                        <span className="inline-block w-[0.23em]" aria-hidden="true" />
                      )}
                    </span>
                  ))}
                </span>
              ))}
            </h1>

            {/* Inline Anatomy Reference Card (right of line 3 on desktop, clean row on mobile) */}
            <button
              type="button"
              onClick={onOpenDiagram}
              className="cervi-hero-fade group mt-6 flex w-full max-w-[328px] items-center overflow-hidden rounded-[12px] border border-[#fbeee3]/22 bg-[#150a05]/74 text-left cursor-pointer transition-colors hover:border-[#f1b98a]/65 lg:absolute lg:right-auto lg:left-[clamp(440px,43vw,615px)] lg:bottom-[0.12em] lg:mt-0 lg:w-[324px] lg:h-[78px] h-[68px]"
              aria-label="Open full cervical anatomy guide"
            >
              <span className="relative h-full w-[94px] shrink-0 overflow-hidden bg-white sm:w-[106px]">
                <img
                  src={ANATOMY_IMAGE_URL}
                  alt="Cervical anatomy diagram thumbnail"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover object-center transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute inset-0 bg-[#150a05]/12" aria-hidden="true" />
              </span>
              <span
                className="flex-1 px-3.5 text-[13.5px] leading-[1.38] text-[#fbeee3] sm:text-[14.5px]"
                style={{ fontFamily: 'var(--font-hero)' }}
              >
                From anatomy to
                <br />
                preventive care.
              </span>
              <span className="mr-3 grid h-[44px] w-[44px] shrink-0 place-items-center rounded-[8px] border border-[#fbeee3]/22 bg-[#150a05]/80 text-[#fbeee3] transition-colors group-hover:border-[#f1b98a] group-hover:text-[#f1b98a] sm:h-[48px] sm:w-[48px]">
                <ArrowUpRight className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </button>
          </div>
        </div>

        {/* Hairline Divider + Bottom Editorial Grid */}
        <div className="relative z-[4] mx-auto mt-8 w-full max-w-[1440px] px-5 sm:mt-10 sm:px-8 lg:mt-12 lg:px-11">
          <div
            ref={ruleRef}
            className="h-px w-full origin-left bg-[#fbeee3]/22"
            aria-hidden="true"
          />

          <div className="mt-7 grid grid-cols-1 gap-7 md:grid-cols-12 md:items-end lg:mt-9 lg:gap-6">
            {/* Left Emblem Tile + Factual Stats */}
            <div className="flex flex-wrap items-center justify-between gap-6 md:col-span-6 lg:col-span-6 lg:flex-nowrap lg:justify-start lg:gap-8">
              {/* Brand Emblem Tile */}
              <button
                type="button"
                onClick={() => onNavigate('/about')}
                className="cervi-hero-fade group relative h-[88px] w-[88px] shrink-0 overflow-hidden rounded-[12px] border border-[#fbeee3]/20 bg-[#082542] cursor-pointer sm:h-[112px] sm:w-[112px] lg:h-[142px] lg:w-[142px]"
                aria-label="About CerviCare"
              >
                <img
                  src={CERVICARE_LOGO_URL}
                  alt="CerviCare – Visionary Care for Women's Health"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </button>

              {/* Fact Blocks (100% honest platform facts, zero fabricated claims) */}
              <div className="flex flex-1 items-start gap-5 sm:gap-7 lg:flex-none lg:gap-8">
                <div className="cervi-hero-fade flex min-w-[112px] flex-col">
                  <span
                    className="text-[32px] font-light leading-none tracking-[-0.025em] text-[#fbeee3] tabular-nums sm:text-[38px] lg:text-[42px]"
                    style={{ fontFamily: 'var(--font-hero-tight)' }}
                  >
                    08
                  </span>
                  <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#fbeee3]/55 sm:text-[12px]">
                    Guided Steps
                  </span>
                  <p className="mt-2.5 hidden text-[13.5px] leading-[1.45] text-[#fbeee3]/85 sm:block">
                    From request to
                    <br />
                    clinical follow-up.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/how-it-works')}
                    aria-label="Explore the 8 screening steps"
                    className="mt-3 grid h-[32px] w-[32px] place-items-center rounded-[7px] border border-[#fbeee3]/22 bg-[#150a05]/70 text-[#fbeee3] cursor-pointer transition-colors hover:border-[#f1b98a] hover:text-[#f1b98a]"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div
                  className="cervi-hero-fade hidden h-[96px] w-px self-center bg-[#fbeee3]/20 sm:block"
                  aria-hidden="true"
                />

                <div className="cervi-hero-fade flex min-w-[112px] flex-col">
                  <span
                    className="text-[32px] font-light leading-none tracking-[-0.025em] text-[#fbeee3] tabular-nums sm:text-[38px] lg:text-[42px]"
                    style={{ fontFamily: 'var(--font-hero-tight)' }}
                  >
                    1:1
                  </span>
                  <span className="mt-2 text-[11px] font-medium uppercase tracking-[0.06em] text-[#fbeee3]/55 sm:text-[12px]">
                    Female Care
                  </span>
                  <p className="mt-2.5 hidden text-[13.5px] leading-[1.45] text-[#fbeee3]/85 sm:block">
                    Private home visits
                    <br />
                    by trained staff.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/cervical-screening')}
                    aria-label="Learn about cervical health screening"
                    className="mt-3 grid h-[32px] w-[32px] place-items-center rounded-[7px] border border-[#fbeee3]/22 bg-[#150a05]/70 text-[#fbeee3] cursor-pointer transition-colors hover:border-[#f1b98a] hover:text-[#f1b98a]"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Body Copy */}
            <p
              className="cervi-hero-fade max-w-[360px] text-[15px] leading-[1.6] text-[#fbeee3]/90 md:col-span-6 lg:col-span-3 lg:pb-3 lg:text-[16px]"
              style={{ fontFamily: 'var(--font-hero)' }}
            >
              <u className="decoration-1 underline-offset-4">Your health, comfort &amp; privacy</u>{' '}
              — connecting women with trained professionals, labs, and doctors closer to home.
            </p>

            {/* Primary Cream CTA */}
            <div className="cervi-hero-fade flex flex-wrap items-center gap-3 md:col-span-12 lg:col-span-3 lg:justify-end lg:pb-3">
              <button
                type="button"
                onClick={() => onNavigate('/book')}
                className="group inline-flex h-[52px] items-center gap-5 rounded-[14px] bg-[#f6ece2] pl-6 pr-1.5 text-[15px] font-medium text-[#1d110a] cursor-pointer transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 sm:text-[16px]"
                style={{ fontFamily: 'var(--font-hero)' }}
              >
                <span>Book Home Screening</span>
                <span className="grid h-[42px] w-[46px] place-items-center rounded-[10px] bg-white text-[#1d110a]">
                  <ArrowUpRight className="h-4.5 w-4.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
