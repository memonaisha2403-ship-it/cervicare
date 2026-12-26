import { ArrowUpRight, FileText, Mail, MapPin, Phone } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { CerviCareLogo } from './CerviCareLogo.tsx';

export function Footer() {
  const { navigate, settings } = useApp();
  const contact = settings.contact_info;
  const social = settings.social_links;

  const activeSocials = [
    { label: 'Instagram', url: social?.instagram },
    { label: 'LinkedIn', url: social?.linkedin },
    { label: 'Facebook', url: social?.facebook },
    { label: 'YouTube', url: social?.youtube },
    { label: 'X / Twitter', url: social?.twitter },
  ].filter((s) => Boolean(s.url && s.url.startsWith('http')));

  return (
    <footer className="cervi-navy-mesh text-white/85">
      <div className="mx-auto max-w-[1320px] px-5 py-16 lg:px-8 lg:py-20">
        <div className="grid gap-12 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-5">
            <CerviCareLogo variant="light" size="md" />
            <p className="font-display text-lg font-semibold text-white">
              Your Health. Your Comfort. Our Care.
            </p>
            <p className="max-w-sm text-sm leading-relaxed text-white/75">
              Bringing professional women&apos;s preventive healthcare closer to home through coordinated screening, trained female healthcare professionals, diagnostic partners, and qualified doctors.
            </p>
            <a
              href="/assets/aistudio/CerviCare_Partnership_Catalogue_18a6ec35.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/8 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-white/16"
            >
              <FileText className="h-3.5 w-3.5 text-[#5EE3D8]" />
              View Partnership Catalogue (PDF)
              <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
            </a>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2 space-y-4">
            <h3 className="font-display text-sm font-semibold text-white">Explore</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              {[
                { label: 'Home', to: '/' },
                { label: 'About Us', to: '/about' },
                { label: 'Cervical Screening', to: '/cervical-screening' },
                { label: 'Our Services', to: '/services' },
                { label: 'How It Works', to: '/how-it-works' },
              ].map((link) => (
                <li key={link.to}>
                  <button
                    type="button"
                    onClick={() => navigate(link.to)}
                    className="hover:text-[#5EE3D8] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Network & Portals */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-display text-sm font-semibold text-white">Network & Portals</h3>
            <ul className="space-y-2.5 text-sm text-white/75">
              {[
                { label: 'Book a Home Screening', to: '/book' },
                { label: 'For Doctors & Gynecologists', to: '/for-doctors' },
                { label: 'For Nurses', to: '/for-nurses' },
                { label: 'Healthcare Partners', to: '/partners' },
                { label: 'Patient Portal', to: '/portal' },
                { label: 'Admin Dashboard', to: '/admin' },
              ].map((link) => (
                <li key={link.to}>
                  <button
                    type="button"
                    onClick={() => navigate(link.to)}
                    className="hover:text-[#5EE3D8] transition-colors cursor-pointer"
                  >
                    {link.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact */}
          <div className="lg:col-span-3 space-y-4">
            <h3 className="font-display text-sm font-semibold text-white">Contact</h3>
            <ul className="space-y-3 text-sm text-white/75">
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#5EE3D8]" />
                <span>{contact?.phone || '[Contact Number]'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#5EE3D8]" />
                <span>{contact?.email || '[Official Email]'}</span>
              </li>
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#5EE3D8]" />
                <span>{contact?.address || '[Office Address]'}</span>
              </li>
            </ul>
            <button
              type="button"
              onClick={() => navigate('/contact')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5EE3D8] hover:underline underline-offset-4 cursor-pointer"
            >
              Send an enquiry
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            {activeSocials.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-2 text-xs text-white/70">
                {activeSocials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-white underline underline-offset-4"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Clinical Accuracy Notice */}
        <div className="mt-14 border-t border-white/12 pt-8 text-xs leading-relaxed text-white/60 space-y-3">
          <p>
            <strong className="font-semibold text-white/85">Important healthcare notice:</strong>{' '}
            CerviCare is a healthcare coordination platform, not a hospital, laboratory, or emergency medical facility. Cervical screening checks for HPV infection or early cellular changes and does not independently diagnose cancer or establish a cancer stage. All clinical work is performed by appropriately qualified and authorized professionals. If you experience symptoms such as unusual bleeding or pain, please consult a qualified doctor promptly.
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <span>© {new Date().getFullYear()} CerviCare. All rights reserved.</span>
            <span>Bringing Professional Healthcare Closer to Home.</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
