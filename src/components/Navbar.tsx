import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CerviCareLogo } from './CerviCareLogo.tsx';

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Services', to: '/services' },
  { label: 'How It Works', to: '/how-it-works' },
  { label: 'For Doctors', to: '/for-doctors' },
  { label: 'For Nurses', to: '/for-nurses' },
  { label: 'Partners', to: '/partners' },
  { label: 'Contact', to: '/contact' },
];

export function Navbar() {
  const { path, navigate, profile } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [networkOpen, setNetworkOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isHome = path === '/';
  const darkMode = isHome && !scrolled && !mobileOpen;

  useEffect(() => {
    const onScroll = () => {
      const threshold = isHome ? Math.max(240, window.innerHeight * 0.72) : 18;
      setScrolled(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [isHome]);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setNetworkOpen(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  const go = (to: string) => {
    setMobileOpen(false);
    setNetworkOpen(false);
    navigate(to);
  };

  return (
    <header
      className={`${isHome ? 'fixed inset-x-0 top-0' : 'sticky top-0'} z-40 transition-colors duration-300 ${
        darkMode
          ? 'bg-transparent border-b border-transparent'
          : scrolled
            ? 'bg-white/95 backdrop-blur-md border-b border-[#102C46]/10 shadow-[0_6px_28px_rgba(16,44,70,0.06)]'
            : 'bg-white/85 backdrop-blur-sm border-b border-[#102C46]/8'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1440px] items-center justify-between gap-4 px-5 lg:px-11">
        {/* Brand */}
        <button
          type="button"
          onClick={() => go('/')}
          className={`cursor-pointer focus-visible:outline-none focus-visible:ring-2 rounded-lg transition-opacity ${
            darkMode ? 'focus-visible:ring-[#f1b98a] hover:opacity-90' : 'focus-visible:ring-[#13A89E]'
          }`}
          aria-label="CerviCare home"
        >
          <CerviCareLogo size="sm" variant={darkMode ? 'light' : 'horizontal'} />
        </button>

        {/* Desktop Nav Pill on dark hero, clean bar on light pages */}
        <nav
          className={`hidden xl:flex items-center gap-6 ${
            darkMode
              ? 'h-[46px] rounded-2xl border border-[#fbeee3]/22 bg-[#150a05]/68 px-5'
              : ''
          }`}
          aria-label="Main navigation"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              item.to === '/'
                ? path === '/'
                : path === item.to || (item.to === '/services' && path === '/cervical-screening');
            return (
              <button
                key={item.to}
                type="button"
                onClick={() => go(item.to)}
                className={`relative py-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 rounded ${
                  darkMode
                    ? active
                      ? 'text-[#f1b98a] font-semibold focus-visible:ring-[#f1b98a]'
                      : 'text-[#fbeee3]/88 hover:text-[#fbeee3] focus-visible:ring-[#f1b98a]'
                    : active
                      ? 'text-[#102C46] font-semibold focus-visible:ring-[#13A89E]'
                      : 'text-[#233746]/80 hover:text-[#102C46] focus-visible:ring-[#13A89E]'
                }`}
              >
                {item.label}
                {active && !darkMode && (
                  <span className="absolute inset-x-0 -bottom-0.5 h-[2px] rounded-full bg-[#13A89E]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden xl:flex items-center gap-2.5 shrink-0">
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={() => setNetworkOpen((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                darkMode
                  ? 'border border-[#fbeee3]/25 bg-[#150a05]/68 text-[#fbeee3] hover:border-[#f1b98a]/70 hover:text-[#f1b98a]'
                  : 'border border-[#102C46]/18 bg-white text-[#102C46] hover:border-[#13A89E] hover:text-[#0E877F]'
              }`}
              aria-expanded={networkOpen}
            >
              Join Our Network
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${networkOpen ? 'rotate-180' : ''}`} />
            </button>
            {networkOpen && (
              <div
                className={`absolute right-0 mt-2 w-60 rounded-2xl p-2 shadow-[0_18px_45px_rgba(16,44,70,0.18)] ${
                  darkMode
                    ? 'border border-[#fbeee3]/18 bg-[#180d07]/96 text-[#fbeee3]'
                    : 'border border-[#102C46]/10 bg-white'
                }`}
              >
                <button
                  type="button"
                  onClick={() => go('/for-doctors')}
                  className={`flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    darkMode ? 'hover:bg-[#fbeee3]/10' : 'hover:bg-[#F5F9FC]'
                  }`}
                >
                  <span className={`text-[13px] font-semibold ${darkMode ? 'text-[#fbeee3]' : 'text-[#102C46]'}`}>
                    For Doctors & Gynecologists
                  </span>
                  <span className={`text-[12px] ${darkMode ? 'text-[#fbeee3]/65' : 'text-[#233746]/70'}`}>
                    Apply as a medical partner
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => go('/for-nurses')}
                  className={`flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    darkMode ? 'hover:bg-[#fbeee3]/10' : 'hover:bg-[#F5F9FC]'
                  }`}
                >
                  <span className={`text-[13px] font-semibold ${darkMode ? 'text-[#fbeee3]' : 'text-[#102C46]'}`}>
                    For Nurses
                  </span>
                  <span className={`text-[12px] ${darkMode ? 'text-[#fbeee3]/65' : 'text-[#233746]/70'}`}>
                    Join home healthcare team
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => go('/partners')}
                  className={`flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    darkMode ? 'hover:bg-[#fbeee3]/10' : 'hover:bg-[#F5F9FC]'
                  }`}
                >
                  <span className={`text-[13px] font-semibold ${darkMode ? 'text-[#fbeee3]' : 'text-[#102C46]'}`}>
                    Healthcare Partners
                  </span>
                  <span className={`text-[12px] ${darkMode ? 'text-[#fbeee3]/65' : 'text-[#233746]/70'}`}>
                    Labs, hospitals & clinics
                  </span>
                </button>
                <div className={`my-1.5 border-t ${darkMode ? 'border-[#fbeee3]/14' : 'border-[#102C46]/10'}`} />
                <button
                  type="button"
                  onClick={() => go('/portal')}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-[13px] font-medium cursor-pointer transition-colors ${
                    darkMode
                      ? 'text-[#f1b98a] hover:bg-[#fbeee3]/10'
                      : 'text-[#0E877F] hover:bg-[#DDF5F1]/60'
                  }`}
                >
                  <span>{profile ? 'Open My Portal' : 'Patient Portal'}</span>
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => go('/book')}
            className={`rounded-full px-4.5 py-2 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-all ${
              darkMode
                ? 'bg-[#f6ece2] text-[#1d110a] hover:bg-[#f1b98a]'
                : 'bg-[#102C46] text-white hover:bg-[#13A89E] shadow-[0_6px_18px_rgba(16,44,70,0.16)]'
            }`}
          >
            Book a Screening
          </button>
        </div>

        {/* Tablet / Mobile Controls */}
        <div className="flex xl:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => go('/book')}
            className={`hidden sm:inline-flex rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              darkMode
                ? 'bg-[#f6ece2] text-[#1d110a] hover:bg-[#f1b98a]'
                : 'bg-[#102C46] text-white hover:bg-[#13A89E]'
            }`}
          >
            Book Screening
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`inline-flex h-10 w-10 items-center justify-center rounded-xl cursor-pointer transition-colors ${
              darkMode
                ? 'border border-[#fbeee3]/25 bg-[#150a05]/72 text-[#fbeee3]'
                : 'border border-[#102C46]/15 bg-white text-[#102C46]'
            }`}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#102C46]/10 bg-white px-5 pb-6 pt-3 shadow-[0_20px_40px_rgba(16,44,70,0.12)] max-h-[calc(100svh-72px)] overflow-y-auto">
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.to}
                type="button"
                onClick={() => go(item.to)}
                className={`rounded-xl px-3.5 py-3 text-left text-[15px] font-medium transition-colors cursor-pointer ${
                  path === item.to
                    ? 'bg-[#DDF5F1]/60 text-[#102C46] font-semibold'
                    : 'text-[#233746] hover:bg-[#F5F9FC]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => go('/cervical-screening')}
              className="rounded-xl px-3.5 py-3 text-left text-[15px] font-medium text-[#233746] hover:bg-[#F5F9FC] cursor-pointer"
            >
              Cervical Screening Guide
            </button>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-2.5 border-t border-[#102C46]/10 pt-4 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => go('/book')}
              className="rounded-full bg-[#102C46] px-5 py-3 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E]"
            >
              Book a Screening
            </button>
            <button
              type="button"
              onClick={() => go('/portal')}
              className="rounded-full border border-[#102C46]/20 px-5 py-3 text-sm font-semibold text-[#102C46] cursor-pointer hover:bg-[#F5F9FC]"
            >
              Patient Portal
            </button>
          </div>
          <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#233746]/70">
            <button type="button" onClick={() => go('/admin')} className="hover:text-[#102C46] underline underline-offset-4 cursor-pointer">
              Admin Sign In
            </button>
            <a
              href="/assets/aistudio/CerviCare_Partnership_Catalogue_18a6ec35.pdf"
              target="_blank"
              rel="noreferrer"
              className="hover:text-[#0E877F] underline underline-offset-4"
            >
              Partnership Catalogue PDF
            </a>
          </div>
        </div>
      )}
    </header>
  );
}
