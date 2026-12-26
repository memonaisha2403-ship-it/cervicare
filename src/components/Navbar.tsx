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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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
      className={`sticky top-0 z-40 transition-all duration-200 ${
        scrolled
          ? 'bg-white/95 backdrop-blur-md border-b border-[#102C46]/10 shadow-[0_6px_28px_rgba(16,44,70,0.06)]'
          : 'bg-white/70 backdrop-blur-sm border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-[72px] max-w-[1380px] items-center justify-between gap-4 px-5 lg:px-8">
        {/* Brand */}
        <button
          type="button"
          onClick={() => go('/')}
          className="cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13A89E] rounded-lg"
          aria-label="CerviCare home"
        >
          <CerviCareLogo size="sm" />
        </button>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-5" aria-label="Main navigation">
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
                className={`relative py-1 text-[13.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#13A89E] rounded ${
                  active ? 'text-[#102C46] font-semibold' : 'text-[#233746]/80 hover:text-[#102C46]'
                }`}
              >
                {item.label}
                {active && (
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
              className="inline-flex items-center gap-1 rounded-full border border-[#102C46]/18 bg-white px-4 py-2 text-[13px] font-semibold text-[#102C46] whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:border-[#13A89E] hover:text-[#0E877F]"
              aria-expanded={networkOpen}
            >
              Join Our Network
              <ChevronDown className={`h-3.5 w-3.5 transition-transform ${networkOpen ? 'rotate-180' : ''}`} />
            </button>
            {networkOpen && (
              <div className="absolute right-0 mt-2 w-60 rounded-2xl border border-[#102C46]/10 bg-white p-2 shadow-[0_18px_45px_rgba(16,44,70,0.12)]">
                <button
                  type="button"
                  onClick={() => go('/for-doctors')}
                  className="flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5F9FC] cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-[#102C46]">For Doctors & Gynecologists</span>
                  <span className="text-[12px] text-[#233746]/70">Apply as a medical partner</span>
                </button>
                <button
                  type="button"
                  onClick={() => go('/for-nurses')}
                  className="flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5F9FC] cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-[#102C46]">For Nurses</span>
                  <span className="text-[12px] text-[#233746]/70">Join home healthcare team</span>
                </button>
                <button
                  type="button"
                  onClick={() => go('/partners')}
                  className="flex w-full flex-col rounded-xl px-3.5 py-2.5 text-left transition-colors hover:bg-[#F5F9FC] cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-[#102C46]">Healthcare Partners</span>
                  <span className="text-[12px] text-[#233746]/70">Labs, hospitals & clinics</span>
                </button>
                <div className="my-1.5 border-t border-[#102C46]/10" />
                <button
                  type="button"
                  onClick={() => go('/portal')}
                  className="flex w-full items-center justify-between rounded-xl px-3.5 py-2 text-left text-[13px] font-medium text-[#0E877F] transition-colors hover:bg-[#DDF5F1]/60 cursor-pointer"
                >
                  <span>{profile ? 'Open My Portal' : 'Patient Portal'}</span>
                </button>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => go('/book')}
            className="rounded-full bg-[#102C46] px-4.5 py-2 text-[13px] font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer transition-all hover:bg-[#13A89E] shadow-[0_6px_18px_rgba(16,44,70,0.16)]"
          >
            Book a Screening
          </button>
        </div>

        {/* Tablet / Mobile Controls */}
        <div className="flex xl:hidden items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => go('/book')}
            className="hidden sm:inline-flex rounded-full bg-[#102C46] px-4 py-2 text-[13px] font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer hover:bg-[#13A89E] transition-colors"
          >
            Book Screening
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#102C46]/15 bg-white text-[#102C46] cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="xl:hidden border-t border-[#102C46]/10 bg-white px-5 pb-6 pt-3 shadow-[0_20px_40px_rgba(16,44,70,0.12)]">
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
