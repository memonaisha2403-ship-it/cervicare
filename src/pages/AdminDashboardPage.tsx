import React, { useCallback, useEffect, useState } from 'react';
import {
  Building2,
  CalendarCheck2,
  Download,
  Globe,
  HeartHandshake,
  Layers,
  LayoutDashboard,
  Loader2,
  LogOut,
  Plus,
  ShieldCheck,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { CerviCareLogo } from '../components/CerviCareLogo.tsx';
import { FileUploadField } from '../components/MotionPrimitives.tsx';
import type { FaqItem, ServiceItem, TestimonialItem } from '../types.ts';

type AdminTab = 'overview' | 'patients' | 'doctors' | 'nurses' | 'services' | 'website' | 'leads';

interface Metrics {
  totalEnquiries: number;
  screeningRequests: number;
  pendingAppointments: number;
  confirmedAppointments: number;
  completedAppointments: number;
  doctorApplications: number;
  nurseApplications: number;
  partnerEnquiries: number;
  contactEnquiries: number;
}

interface ScreeningRow {
  id: number;
  referenceCode: string;
  fullName: string;
  age: number | null;
  phone: string;
  email: string;
  city: string;
  addressArea: string;
  preferredDate: string;
  preferredSlot: string;
  screeningType: string;
  status: string;
  assignedNurseId: number | null;
  assignedDoctorId: number | null;
  followUpDate: string | null;
  internalCoordinationNote: string | null;
  createdAt: string;
}

interface DoctorRow {
  id: number;
  fullName: string;
  specialization: string;
  registrationNumber: string;
  qualification: string;
  yearsExperience: number;
  clinicHospitalName: string;
  city: string;
  phone: string;
  email: string;
  partnershipType: string;
  credentialFileId: number | null;
  verificationStatus: string;
  internalNotes: string | null;
}

interface NurseRow {
  id: number;
  fullName: string;
  gender: string;
  qualification: string;
  registrationNumber: string | null;
  yearsExperience: number;
  city: string;
  serviceArea: string;
  phone: string;
  email: string;
  availability: string;
  resumeFileId: number | null;
  certificateFileId: number | null;
  verificationStatus: string;
  onboardingStep: string;
  internalNotes: string | null;
}

interface PartnerLead {
  id: number;
  organizationName: string;
  organizationType: string;
  contactName: string;
  city: string;
  phone: string;
  email: string;
  collaborationAreas: string;
  leadStatus: string;
  internalNotes: string | null;
  createdAt: string;
}

interface ContactLead {
  id: number;
  fullName: string;
  phone: string | null;
  email: string;
  subject: string;
  category: string;
  message: string;
  leadStatus: string;
  internalNotes: string | null;
  createdAt: string;
}

interface AuditRow {
  id: number;
  actorEmail: string | null;
  action: string;
  entityType: string;
  details: string | null;
  createdAt: string;
}

export function AdminDashboardPage() {
  const { profile, authLoading, loginWithGoogle, logout, navigate, settings, refreshContent } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [metrics, setMetrics] = useState<Metrics | null>(null);
  const [audit, setAudit] = useState<AuditRow[]>([]);
  const [screenings, setScreenings] = useState<ScreeningRow[]>([]);
  const [doctors, setDoctors] = useState<DoctorRow[]>([]);
  const [nurses, setNurses] = useState<NurseRow[]>([]);
  const [adminServices, setAdminServices] = useState<ServiceItem[]>([]);
  const [adminFaqs, setAdminFaqs] = useState<FaqItem[]>([]);
  const [adminTestimonials, setAdminTestimonials] = useState<TestimonialItem[]>([]);
  const [partnerLeads, setPartnerLeads] = useState<PartnerLead[]>([]);
  const [contactLeads, setContactLeads] = useState<ContactLead[]>([]);
  const [leadFilter, setLeadFilter] = useState<'all' | 'partners' | 'contacts'>('all');

  // New Service form
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [newService, setNewService] = useState({
    slug: '',
    title: '',
    shortSummary: '',
    description: '',
    featuresText: '',
    status: 'upcoming' as 'active' | 'upcoming' | 'disabled',
    phaseLabel: '',
    imageUrl: '',
  });

  // Website content editors
  const [heroForm, setHeroForm] = useState({
    headline: '',
    subheadline: '',
    primaryCta: '',
    secondaryCta: '',
    trustStatement: '',
    announcementText: '',
  });
  const [contactForm, setContactForm] = useState({
    phone: '',
    whatsapp: '',
    email: '',
    address: '',
    mapEmbedQuery: '',
    operatingHours: '',
  });
  const [socialForm, setSocialForm] = useState({
    instagram: '',
    linkedin: '',
    facebook: '',
    youtube: '',
    twitter: '',
  });
  const [newFaq, setNewFaq] = useState({ question: '', answer: '', category: 'Screening' });
  const [newTestimonial, setNewTestimonial] = useState({
    authorName: '',
    authorRole: '',
    organization: '',
    quote: '',
    consentVerified: false,
    isPublished: false,
  });

  useEffect(() => {
    setHeroForm({
      headline: settings.hero_content?.headline || "Women's Healthcare, Reimagined Around You.",
      subheadline: settings.hero_content?.subheadline || '',
      primaryCta: settings.hero_content?.primaryCta || 'Book a Home Screening',
      secondaryCta: settings.hero_content?.secondaryCta || 'Become a Medical Partner',
      trustStatement: settings.hero_content?.trustStatement || 'Built Around Comfort, Confidentiality & Professional Care.',
      announcementText: settings.hero_content?.announcementText || '',
    });
    setContactForm({
      phone: settings.contact_info?.phone || '[Contact Number]',
      whatsapp: settings.contact_info?.whatsapp || '[WhatsApp Number]',
      email: settings.contact_info?.email || '[Official Email]',
      address: settings.contact_info?.address || '[Office Address]',
      mapEmbedQuery: settings.contact_info?.mapEmbedQuery || '',
      operatingHours: settings.contact_info?.operatingHours || '',
    });
    setSocialForm({
      instagram: settings.social_links?.instagram || '',
      linkedin: settings.social_links?.linkedin || '',
      facebook: settings.social_links?.facebook || '',
      youtube: settings.social_links?.youtube || '',
      twitter: settings.social_links?.twitter || '',
    });
  }, [settings]);

  const loadAll = useCallback(async () => {
    if (!profile || profile.role !== 'super_admin') return;
    setLoading(true);
    setError(null);
    try {
      const [ovRes, scRes, drRes, nrRes, svRes, fqRes, tmRes, ldRes] = await Promise.all([
        authFetch('/api/admin/overview'),
        authFetch('/api/admin/screenings'),
        authFetch('/api/admin/doctors'),
        authFetch('/api/admin/nurses'),
        authFetch('/api/admin/services'),
        authFetch('/api/admin/faqs'),
        authFetch('/api/admin/testimonials'),
        authFetch('/api/admin/leads'),
      ]);
      if (ovRes.ok) {
        const d = await ovRes.json();
        setMetrics(d.metrics);
        setAudit(d.recentAudit || []);
      }
      if (scRes.ok) setScreenings((await scRes.json()).screenings || []);
      if (drRes.ok) setDoctors((await drRes.json()).doctors || []);
      if (nrRes.ok) setNurses((await nrRes.json()).nurses || []);
      if (svRes.ok) setAdminServices((await svRes.json()).services || []);
      if (fqRes.ok) setAdminFaqs((await fqRes.json()).faqs || []);
      if (tmRes.ok) setAdminTestimonials((await tmRes.json()).testimonials || []);
      if (ldRes.ok) {
        const l = await ldRes.json();
        setPartnerLeads(l.partnerEnquiries || []);
        setContactLeads(l.contactEnquiries || []);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin dashboard.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const flash = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 3500);
  };

  const downloadFile = async (fileId: number, filename: string) => {
    try {
      const res = await authFetch(`/api/files/${fileId}/download`);
      if (!res.ok) throw new Error('Unable to download document.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  const exportCsv = async () => {
    try {
      const res = await authFetch('/api/admin/leads/export.csv');
      if (!res.ok) throw new Error('Export failed.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cervicare-business-enquiries.csv';
      a.click();
      URL.revokeObjectURL(url);
      flash('Permitted business enquiries exported.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'CSV export failed.');
    }
  };

  const updateScreening = async (id: number, patch: Record<string, unknown>) => {
    const res = await authFetch(`/api/admin/screenings/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      flash('Appointment updated.');
      loadAll();
    } else {
      setError('Failed to update appointment.');
    }
  };

  const updateDoctor = async (id: number, patch: Record<string, unknown>) => {
    const res = await authFetch(`/api/admin/doctors/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      flash('Doctor status updated.');
      loadAll();
    }
  };

  const updateNurse = async (id: number, patch: Record<string, unknown>) => {
    const res = await authFetch(`/api/admin/nurses/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      flash('Nurse onboarding updated.');
      loadAll();
    }
  };

  const saveSetting = async (key: string, value: Record<string, unknown>) => {
    const res = await authFetch(`/api/admin/settings/${key}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value }),
    });
    if (res.ok) {
      await refreshContent();
      flash('Website settings saved.');
    } else {
      const d = await res.json();
      setError(d.error || 'Could not save settings.');
    }
  };

  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        slug: newService.slug,
        title: newService.title,
        shortSummary: newService.shortSummary,
        description: newService.description,
        features: newService.featuresText.split('\n').map((s) => s.trim()).filter(Boolean),
        status: newService.status,
        phaseLabel: newService.phaseLabel || null,
        imageUrl: newService.imageUrl || null,
        displayOrder: adminServices.length + 1,
      }),
    });
    if (res.ok) {
      setShowServiceForm(false);
      setNewService({ slug: '', title: '', shortSummary: '', description: '', featuresText: '', status: 'upcoming', phaseLabel: '', imageUrl: '' });
      await refreshContent();
      loadAll();
      flash('Service created.');
    } else {
      const d = await res.json();
      setError(d.error || 'Failed to create service.');
    }
  };

  // Auth Gate
  if (authLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F9FC]">
        <Loader2 className="h-6 w-6 animate-spin text-[#13A89E]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F9FC] p-5">
        <div className="w-full max-w-md rounded-[2rem] border border-[#102C46]/10 bg-white p-9 text-center shadow-[0_24px_60px_rgba(16,44,70,0.08)]">
          <div className="flex justify-center">
            <CerviCareLogo size="md" />
          </div>
          <h1 className="mt-6 font-display text-2xl font-bold text-[#102C46]">Protected Admin Login</h1>
          <p className="mt-2 text-sm text-[#233746]/80">
            Authorized Super Admin sign-in required to manage appointments, credential verifications, services, and enquiries.
          </p>
          <button
            type="button"
            onClick={() => loginWithGoogle()}
            className="mt-7 w-full rounded-full bg-[#102C46] px-6 py-3 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] transition-colors"
          >
            Sign in with Google
          </button>
          <button
            type="button"
            onClick={() => navigate('/')}
            className="mt-4 text-xs font-semibold text-[#0E877F] hover:underline cursor-pointer"
          >
            ← Return to CerviCare website
          </button>
        </div>
      </div>
    );
  }

  if (profile.role !== 'super_admin') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F9FC] p-5">
        <div className="w-full max-w-md rounded-[2rem] border border-[#102C46]/10 bg-white p-9 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#102C46]/40" />
          <h1 className="mt-4 font-display text-xl font-bold text-[#102C46]">Admin Access Restricted</h1>
          <p className="mt-2 text-sm text-[#233746]/80">
            Signed in as <strong>{profile.email}</strong> ({profile.role}). This account does not have Super Admin privileges.
          </p>
          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={() => navigate('/portal')}
              className="rounded-full bg-[#102C46] px-6 py-2.5 text-sm font-semibold text-white cursor-pointer"
            >
              Go to Patient Portal
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="rounded-full border border-[#102C46]/20 px-6 py-2.5 text-sm font-semibold text-[#102C46] cursor-pointer"
            >
              Sign out & switch account
            </button>
          </div>
        </div>
      </div>
    );
  }

  const verifiedDoctors = doctors.filter((d) => d.verificationStatus === 'verified');
  const authorizedNurses = nurses.filter((n) => n.verificationStatus === 'authorized' || n.verificationStatus === 'verified');

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'patients', label: 'Appointments', icon: CalendarCheck2 },
    { id: 'doctors', label: 'Doctors', icon: Stethoscope },
    { id: 'nurses', label: 'Nurses', icon: HeartHandshake },
    { id: 'services', label: 'Services', icon: Layers },
    { id: 'website', label: 'Website Content', icon: Globe },
    { id: 'leads', label: 'Business Leads', icon: Building2 },
  ];

  return (
    <div className="min-h-screen bg-[#F5F9FC] flex flex-col lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full lg:w-[260px] shrink-0 bg-[#102C46] text-white flex flex-col">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-5">
          <button type="button" onClick={() => navigate('/')} className="cursor-pointer">
            <CerviCareLogo variant="light" size="sm" />
          </button>
        </div>

        <nav className="flex gap-1 overflow-x-auto p-3 lg:flex-col lg:p-4 lg:flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  active ? 'bg-[#13A89E] text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="hidden lg:block border-t border-white/10 p-4 space-y-2 text-xs">
          <p className="truncate font-semibold text-white/90">{profile.email}</p>
          <p className="text-white/55">Super Admin</p>
          <div className="flex gap-2 pt-2">
            <button type="button" onClick={() => navigate('/')} className="flex-1 rounded-lg bg-white/10 py-2 text-white hover:bg-white/20 cursor-pointer">
              View Site
            </button>
            <button type="button" onClick={() => logout()} className="inline-flex items-center justify-center rounded-lg bg-white/10 px-3 py-2 text-white hover:bg-white/20 cursor-pointer" aria-label="Sign out">
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#102C46]/10 bg-white px-6 py-4">
          <div>
            <p className="text-xs font-medium text-[#233746]/60">CerviCare Admin Console</p>
            <h1 className="font-display text-lg font-bold text-[#102C46] capitalize">
              {navItems.find((i) => i.id === tab)?.label}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            {loading && <Loader2 className="h-4 w-4 animate-spin text-[#13A89E]" />}
            <button
              type="button"
              onClick={loadAll}
              className="rounded-lg border border-[#102C46]/15 px-3.5 py-1.5 text-xs font-semibold text-[#102C46] cursor-pointer hover:bg-[#F5F9FC]"
            >
              Refresh Data
            </button>
          </div>
        </header>

        <div className="p-6 max-w-[1280px] space-y-6">
          {notice && <div className="rounded-xl border border-[#13A89E]/40 bg-[#DDF5F1]/60 px-4 py-3 text-sm font-medium text-[#102C46]">{notice}</div>}
          {error && <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800 flex justify-between"><span>{error}</span><button type="button" onClick={() => setError(null)} className="text-xs underline cursor-pointer">Dismiss</button></div>}

          {/* OVERVIEW */}
          {tab === 'overview' && metrics && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  ['Total Enquiries', metrics.totalEnquiries],
                  ['Screening Requests', metrics.screeningRequests],
                  ['Pending Appointments', metrics.pendingAppointments],
                  ['Confirmed / Active', metrics.confirmedAppointments],
                  ['Doctor Applications', metrics.doctorApplications],
                  ['Nurse Applications', metrics.nurseApplications],
                  ['Partner Enquiries', metrics.partnerEnquiries],
                  ['Contact Enquiries', metrics.contactEnquiries],
                ].map(([label, val]) => (
                  <div key={label as string} className="rounded-2xl border border-[#102C46]/10 bg-white p-5">
                    <p className="text-xs font-medium text-[#233746]/65">{label}</p>
                    <p className="mt-2 font-display text-3xl font-bold tabular-nums text-[#102C46]">{val}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-2xl border border-[#102C46]/10 bg-white overflow-hidden">
                <div className="border-b border-[#102C46]/10 px-6 py-4">
                  <h2 className="font-display text-base font-bold text-[#102C46]">Recent Activity Log</h2>
                </div>
                {audit.length === 0 ? (
                  <p className="p-6 text-sm text-[#233746]/65">No activity recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[#102C46]/8 text-sm">
                    {audit.map((a) => (
                      <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 px-6 py-3">
                        <div>
                          <span className="font-semibold text-[#102C46]">{a.action.replace(/_/g, ' ')}</span>
                          <span className="ml-2 text-xs text-[#233746]/70">{a.details}</span>
                        </div>
                        <span className="font-mono text-xs text-[#233746]/55 tabular-nums">
                          {new Date(a.createdAt).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* PATIENTS / SCREENINGS */}
          {tab === 'patients' && (
            <div className="rounded-2xl border border-[#102C46]/10 bg-white overflow-x-auto">
              {screenings.length === 0 ? (
                <p className="p-8 text-sm text-[#233746]/70">No patient screening requests submitted yet.</p>
              ) : (
                <table className="w-full min-w-[920px] text-left text-xs">
                  <thead className="border-b border-[#102C46]/10 bg-[#F5F9FC] font-semibold text-[#102C46]">
                    <tr>
                      <th className="px-4 py-3.5">Ref / Date</th>
                      <th className="px-4 py-3.5">Patient</th>
                      <th className="px-4 py-3.5">Area & Slot</th>
                      <th className="px-4 py-3.5">Status</th>
                      <th className="px-4 py-3.5">Assign Staff</th>
                      <th className="px-4 py-3.5">Follow-up</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#102C46]/8">
                    {screenings.map((s) => (
                      <tr key={s.id} className="align-top">
                        <td className="px-4 py-3">
                          <p className="font-mono font-semibold text-[#102C46] tabular-nums">{s.referenceCode}</p>
                          <p className="text-[#233746]/65 tabular-nums">{s.preferredDate}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#102C46]">{s.fullName}{s.age ? ` (${s.age})` : ''}</p>
                          <p className="text-[#233746]/70">{s.phone}</p>
                          <p className="text-[#233746]/60">{s.email}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p>{s.city} · {s.addressArea}</p>
                          <p className="text-[#233746]/65">{s.preferredSlot.split('·')[0]}</p>
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={s.status}
                            onChange={(e) => updateScreening(s.id, { status: e.target.value })}
                            className="rounded-lg border border-[#102C46]/20 bg-white px-2.5 py-1.5 text-xs"
                          >
                            {['pending', 'confirmed', 'assigned', 'sample_collected', 'lab_processing', 'doctor_review', 'completed', 'follow_up_scheduled', 'cancelled'].map((st) => (
                              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3 space-y-1.5">
                          <select
                            value={s.assignedNurseId ?? ''}
                            onChange={(e) => updateScreening(s.id, { assignedNurseId: e.target.value || null })}
                            className="block w-full rounded-lg border border-[#102C46]/15 px-2 py-1 text-xs"
                          >
                            <option value="">Nurse: Unassigned</option>
                            {authorizedNurses.map((n) => (
                              <option key={n.id} value={n.id}>{n.fullName}</option>
                            ))}
                          </select>
                          <select
                            value={s.assignedDoctorId ?? ''}
                            onChange={(e) => updateScreening(s.id, { assignedDoctorId: e.target.value || null })}
                            className="block w-full rounded-lg border border-[#102C46]/15 px-2 py-1 text-xs"
                          >
                            <option value="">Doctor: Unassigned</option>
                            {verifiedDoctors.map((d) => (
                              <option key={d.id} value={d.id}>{d.fullName}</option>
                            ))}
                          </select>
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="date"
                            defaultValue={s.followUpDate || ''}
                            onBlur={(e) => updateScreening(s.id, { followUpDate: e.target.value })}
                            className="rounded-lg border border-[#102C46]/15 px-2 py-1 text-xs tabular-nums"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* DOCTORS */}
          {tab === 'doctors' && (
            <div className="rounded-2xl border border-[#102C46]/10 bg-white overflow-x-auto">
              {doctors.length === 0 ? (
                <p className="p-8 text-sm text-[#233746]/70">No doctor partnership applications received yet.</p>
              ) : (
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-[#102C46]/10 bg-[#F5F9FC] font-semibold text-[#102C46]">
                    <tr>
                      <th className="px-4 py-3.5">Doctor</th>
                      <th className="px-4 py-3.5">Registration & Exp</th>
                      <th className="px-4 py-3.5">Clinic & City</th>
                      <th className="px-4 py-3.5">Credentials</th>
                      <th className="px-4 py-3.5">Verification Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#102C46]/8">
                    {doctors.map((d) => (
                      <tr key={d.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#102C46]">{d.fullName}</p>
                          <p className="text-[#233746]/70">{d.specialization}</p>
                          <p className="text-[#233746]/60">{d.email} · {d.phone}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <p className="font-mono">{d.registrationNumber}</p>
                          <p className="text-[#233746]/70">{d.qualification} · {d.yearsExperience} yrs</p>
                        </td>
                        <td className="px-4 py-3">
                          <p>{d.clinicHospitalName}</p>
                          <p className="text-[#233746]/65">{d.city}</p>
                        </td>
                        <td className="px-4 py-3">
                          {d.credentialFileId ? (
                            <button
                              type="button"
                              onClick={() => downloadFile(d.credentialFileId!, `doctor-${d.id}-credentials`)}
                              className="inline-flex items-center gap-1 font-semibold text-[#0E877F] hover:underline cursor-pointer"
                            >
                              <Download className="h-3.5 w-3.5" /> View file
                            </button>
                          ) : (
                            <span className="text-[#233746]/45">Not uploaded</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={d.verificationStatus}
                            onChange={(e) => updateDoctor(d.id, { verificationStatus: e.target.value })}
                            className="rounded-lg border border-[#102C46]/20 px-2.5 py-1.5 text-xs bg-white"
                          >
                            {['applicant', 'under_review', 'verified', 'rejected', 'inactive'].map((st) => (
                              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* NURSES */}
          {tab === 'nurses' && (
            <div className="rounded-2xl border border-[#102C46]/10 bg-white overflow-x-auto">
              {nurses.length === 0 ? (
                <p className="p-8 text-sm text-[#233746]/70">No nurse applications received yet.</p>
              ) : (
                <table className="w-full min-w-[880px] text-left text-xs">
                  <thead className="border-b border-[#102C46]/10 bg-[#F5F9FC] font-semibold text-[#102C46]">
                    <tr>
                      <th className="px-4 py-3.5">Applicant</th>
                      <th className="px-4 py-3.5">Qualification</th>
                      <th className="px-4 py-3.5">Area & Availability</th>
                      <th className="px-4 py-3.5">Documents</th>
                      <th className="px-4 py-3.5">Status / Onboarding</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#102C46]/8">
                    {nurses.map((n) => (
                      <tr key={n.id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-[#102C46]">{n.fullName} ({n.gender})</p>
                          <p className="text-[#233746]/65">{n.email} · {n.phone}</p>
                        </td>
                        <td className="px-4 py-3 tabular-nums">
                          <p>{n.qualification} · {n.yearsExperience} yrs</p>
                          <p className="font-mono text-[#233746]/65">{n.registrationNumber || 'No reg # listed'}</p>
                        </td>
                        <td className="px-4 py-3">
                          <p>{n.city} · {n.serviceArea}</p>
                          <p className="text-[#233746]/65">{n.availability}</p>
                        </td>
                        <td className="px-4 py-3 space-y-1">
                          {n.resumeFileId && (
                            <button type="button" onClick={() => downloadFile(n.resumeFileId!, `nurse-${n.id}-resume`)} className="block text-[#0E877F] font-semibold hover:underline cursor-pointer">
                              Download Resume
                            </button>
                          )}
                          {n.certificateFileId && (
                            <button type="button" onClick={() => downloadFile(n.certificateFileId!, `nurse-${n.id}-cert`)} className="block text-[#0E877F] font-semibold hover:underline cursor-pointer">
                              Download Cert
                            </button>
                          )}
                          {!n.resumeFileId && !n.certificateFileId && <span className="text-[#233746]/45">None</span>}
                        </td>
                        <td className="px-4 py-3 space-y-1.5">
                          <select
                            value={n.verificationStatus}
                            onChange={(e) => updateNurse(n.id, { verificationStatus: e.target.value })}
                            className="block w-full rounded-lg border border-[#102C46]/20 px-2 py-1 text-xs"
                          >
                            {['applicant', 'under_review', 'verified', 'onboarding', 'authorized', 'rejected', 'inactive'].map((st) => (
                              <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                            ))}
                          </select>
                          <select
                            value={n.onboardingStep}
                            onChange={(e) => updateNurse(n.id, { onboardingStep: e.target.value })}
                            className="block w-full rounded-lg border border-[#102C46]/15 px-2 py-1 text-xs"
                          >
                            {['apply', 'verify_credentials', 'role_training', 'supervised_start', 'authorized'].map((st) => (
                              <option key={st} value={st}>Step: {st.replace(/_/g, ' ')}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* SERVICES */}
          {tab === 'services' && (
            <div className="space-y-5">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowServiceForm((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#102C46] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E]"
                >
                  <Plus className="h-4 w-4" />
                  Add New Service
                </button>
              </div>

              {showServiceForm && (
                <form onSubmit={handleCreateService} className="rounded-2xl border border-[#102C46]/10 bg-white p-6 space-y-4">
                  <h2 className="font-display text-base font-bold text-[#102C46]">Create Service</h2>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <input required placeholder="Slug (e.g. preventive-wellness)" className="cervi-input" value={newService.slug} onChange={(e) => setNewService({ ...newService, slug: e.target.value })} />
                    <input required placeholder="Service Title" className="cervi-input" value={newService.title} onChange={(e) => setNewService({ ...newService, title: e.target.value })} />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <select className="cervi-input" value={newService.status} onChange={(e) => setNewService({ ...newService, status: e.target.value as 'active' | 'upcoming' | 'disabled' })}>
                      <option value="active">Active (Current Focus)</option>
                      <option value="upcoming">Upcoming (Coming Soon)</option>
                      <option value="disabled">Disabled (Hidden)</option>
                    </select>
                    <input placeholder="Phase label (e.g. Phase 2 · Coming Soon)" className="cervi-input" value={newService.phaseLabel} onChange={(e) => setNewService({ ...newService, phaseLabel: e.target.value })} />
                  </div>
                  <input required placeholder="Short summary" className="cervi-input" value={newService.shortSummary} onChange={(e) => setNewService({ ...newService, shortSummary: e.target.value })} />
                  <textarea required rows={3} placeholder="Full description" className="cervi-input" value={newService.description} onChange={(e) => setNewService({ ...newService, description: e.target.value })} />
                  <textarea rows={3} placeholder="Features (one per line)" className="cervi-input" value={newService.featuresText} onChange={(e) => setNewService({ ...newService, featuresText: e.target.value })} />
                  <FileUploadField
                    label="Service Image (Optional)"
                    category="service_image"
                    accept=".jpg,.jpeg,.png,.webp"
                    onUploaded={(r) => setNewService({ ...newService, imageUrl: r.publicUrl || '' })}
                  />
                  <button type="submit" className="rounded-full bg-[#13A89E] px-6 py-2 text-xs font-semibold text-white cursor-pointer">
                    Save Service
                  </button>
                </form>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                {adminServices.map((sv) => (
                  <div key={sv.id} className="rounded-2xl border border-[#102C46]/10 bg-white p-5 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-display font-bold text-[#102C46]">{sv.title}</h3>
                        <p className="text-xs text-[#233746]/65">{sv.phaseLabel || sv.slug}</p>
                      </div>
                      <select
                        value={sv.status}
                        onChange={async (e) => {
                          await authFetch(`/api/admin/services/${sv.id}`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ status: e.target.value }),
                          });
                          await refreshContent();
                          loadAll();
                          flash('Service status updated.');
                        }}
                        className="rounded-lg border border-[#102C46]/20 px-2 py-1 text-xs"
                      >
                        <option value="active">Active</option>
                        <option value="upcoming">Upcoming</option>
                        <option value="disabled">Disabled</option>
                      </select>
                    </div>
                    <p className="text-xs text-[#233746]/80">{sv.shortSummary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* WEBSITE CONTENT */}
          {tab === 'website' && (
            <div className="space-y-6">
              {/* Hero Content */}
              <div className="rounded-2xl border border-[#102C46]/10 bg-white p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-[#102C46]">Homepage Hero Content</h2>
                <input className="cervi-input" placeholder="Hero headline" value={heroForm.headline} onChange={(e) => setHeroForm({ ...heroForm, headline: e.target.value })} />
                <textarea rows={3} className="cervi-input" placeholder="Hero supporting text" value={heroForm.subheadline} onChange={(e) => setHeroForm({ ...heroForm, subheadline: e.target.value })} />
                <div className="grid gap-4 sm:grid-cols-3">
                  <input className="cervi-input" placeholder="Primary CTA" value={heroForm.primaryCta} onChange={(e) => setHeroForm({ ...heroForm, primaryCta: e.target.value })} />
                  <input className="cervi-input" placeholder="Secondary CTA" value={heroForm.secondaryCta} onChange={(e) => setHeroForm({ ...heroForm, secondaryCta: e.target.value })} />
                  <input className="cervi-input" placeholder="Trust statement" value={heroForm.trustStatement} onChange={(e) => setHeroForm({ ...heroForm, trustStatement: e.target.value })} />
                </div>
                <button type="button" onClick={() => saveSetting('hero_content', heroForm)} className="rounded-full bg-[#102C46] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E]">
                  Save Hero Content
                </button>
              </div>

              {/* Contact & Social */}
              <div className="grid gap-6 lg:grid-cols-2">
                <div className="rounded-2xl border border-[#102C46]/10 bg-white p-6 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#102C46]">Contact Information</h2>
                  <input className="cervi-input" placeholder="Phone number" value={contactForm.phone} onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })} />
                  <input className="cervi-input" placeholder="WhatsApp number" value={contactForm.whatsapp} onChange={(e) => setContactForm({ ...contactForm, whatsapp: e.target.value })} />
                  <input className="cervi-input" placeholder="Official email" value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} />
                  <input className="cervi-input" placeholder="Office address" value={contactForm.address} onChange={(e) => setContactForm({ ...contactForm, address: e.target.value })} />
                  <input className="cervi-input" placeholder="Google Maps place query (optional)" value={contactForm.mapEmbedQuery} onChange={(e) => setContactForm({ ...contactForm, mapEmbedQuery: e.target.value })} />
                  <button type="button" onClick={() => saveSetting('contact_info', contactForm)} className="rounded-full bg-[#102C46] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E]">
                    Save Contact Details
                  </button>
                </div>

                <div className="rounded-2xl border border-[#102C46]/10 bg-white p-6 space-y-3">
                  <h2 className="font-display text-base font-bold text-[#102C46]">Social Media Links</h2>
                  <input className="cervi-input" placeholder="Instagram URL (https://...)" value={socialForm.instagram} onChange={(e) => setSocialForm({ ...socialForm, instagram: e.target.value })} />
                  <input className="cervi-input" placeholder="LinkedIn URL" value={socialForm.linkedin} onChange={(e) => setSocialForm({ ...socialForm, linkedin: e.target.value })} />
                  <input className="cervi-input" placeholder="Facebook URL" value={socialForm.facebook} onChange={(e) => setSocialForm({ ...socialForm, facebook: e.target.value })} />
                  <input className="cervi-input" placeholder="YouTube URL" value={socialForm.youtube} onChange={(e) => setSocialForm({ ...socialForm, youtube: e.target.value })} />
                  <button type="button" onClick={() => saveSetting('social_links', socialForm)} className="rounded-full bg-[#102C46] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E]">
                    Save Social Links
                  </button>
                </div>
              </div>

              {/* FAQs */}
              <div className="rounded-2xl border border-[#102C46]/10 bg-white p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-[#102C46]">Manage FAQs ({adminFaqs.length})</h2>
                <div className="grid gap-3 sm:grid-cols-12">
                  <input className="cervi-input sm:col-span-5" placeholder="New question" value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} />
                  <input className="cervi-input sm:col-span-5" placeholder="Reviewed answer" value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} />
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await authFetch('/api/admin/faqs', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ ...newFaq, displayOrder: adminFaqs.length + 1, isPublished: true }),
                      });
                      if (res.ok) {
                        setNewFaq({ question: '', answer: '', category: 'Screening' });
                        await refreshContent();
                        loadAll();
                        flash('FAQ added.');
                      }
                    }}
                    className="rounded-xl bg-[#13A89E] px-4 py-2 text-xs font-semibold text-white cursor-pointer sm:col-span-2"
                  >
                    Add FAQ
                  </button>
                </div>
                <div className="divide-y divide-[#102C46]/8">
                  {adminFaqs.map((f) => (
                    <div key={f.id} className="flex items-start justify-between gap-4 py-3 text-xs">
                      <div>
                        <p className="font-semibold text-[#102C46]">{f.question}</p>
                        <p className="mt-1 text-[#233746]/70 line-clamp-2">{f.answer}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await authFetch(`/api/admin/faqs/${f.id}`, { method: 'DELETE' });
                          await refreshContent();
                          loadAll();
                        }}
                        className="text-red-600 hover:text-red-800 cursor-pointer shrink-0"
                        aria-label="Delete FAQ"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Consent-Verified Testimonials */}
              <div className="rounded-2xl border border-[#102C46]/10 bg-white p-6 space-y-4">
                <h2 className="font-display text-base font-bold text-[#102C46]">Testimonials (Explicit Consent Required)</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <input className="cervi-input" placeholder="Author name" value={newTestimonial.authorName} onChange={(e) => setNewTestimonial({ ...newTestimonial, authorName: e.target.value })} />
                  <input className="cervi-input" placeholder="Role" value={newTestimonial.authorRole} onChange={(e) => setNewTestimonial({ ...newTestimonial, authorRole: e.target.value })} />
                  <input className="cervi-input" placeholder="Organization (optional)" value={newTestimonial.organization} onChange={(e) => setNewTestimonial({ ...newTestimonial, organization: e.target.value })} />
                </div>
                <textarea rows={2} className="cervi-input" placeholder="Quote" value={newTestimonial.quote} onChange={(e) => setNewTestimonial({ ...newTestimonial, quote: e.target.value })} />
                <div className="flex flex-wrap items-center gap-5 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={newTestimonial.consentVerified} onChange={(e) => setNewTestimonial({ ...newTestimonial, consentVerified: e.target.checked })} className="accent-[#13A89E]" />
                    Written consent verified
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={newTestimonial.isPublished} onChange={(e) => setNewTestimonial({ ...newTestimonial, isPublished: e.target.checked })} className="accent-[#13A89E]" />
                    Publish on website
                  </label>
                  <button
                    type="button"
                    onClick={async () => {
                      const res = await authFetch('/api/admin/testimonials', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(newTestimonial),
                      });
                      const d = await res.json();
                      if (res.ok) {
                        setNewTestimonial({ authorName: '', authorRole: '', organization: '', quote: '', consentVerified: false, isPublished: false });
                        await refreshContent();
                        loadAll();
                        flash('Testimonial saved.');
                      } else {
                        setError(d.error || 'Could not save testimonial.');
                      }
                    }}
                    className="rounded-full bg-[#102C46] px-5 py-2 font-semibold text-white cursor-pointer"
                  >
                    Add Testimonial
                  </button>
                </div>
                {adminTestimonials.length > 0 && (
                  <div className="divide-y divide-[#102C46]/8 pt-2">
                    {adminTestimonials.map((t) => (
                      <div key={t.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                        <span><strong>{t.authorName}</strong> — {t.quote.slice(0, 80)}</span>
                        <button type="button" onClick={async () => { await authFetch(`/api/admin/testimonials/${t.id}`, { method: 'DELETE' }); await refreshContent(); loadAll(); }} className="text-red-600 cursor-pointer"><Trash2 className="h-4 w-4" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* BUSINESS LEADS */}
          {tab === 'leads' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="inline-flex rounded-xl bg-white p-1 border border-[#102C46]/10">
                  {(['all', 'partners', 'contacts'] as const).map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setLeadFilter(k)}
                      className={`rounded-lg px-4 py-1.5 text-xs font-semibold capitalize cursor-pointer ${leadFilter === k ? 'bg-[#102C46] text-white' : 'text-[#233746]/70'}`}
                    >
                      {k === 'all' ? 'All Enquiries' : k}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={exportCsv}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#102C46]/20 bg-white px-4 py-2 text-xs font-semibold text-[#102C46] cursor-pointer hover:border-[#13A89E]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Export Business CSV
                </button>
              </div>
              <p className="text-xs text-[#233746]/65">
                Patient medical records are strictly isolated and excluded from lead management views and exports.
              </p>

              {(leadFilter === 'all' || leadFilter === 'partners') && (
                <div className="rounded-2xl border border-[#102C46]/10 bg-white overflow-x-auto">
                  <div className="border-b border-[#102C46]/10 px-5 py-3 text-xs font-bold text-[#102C46]">
                    Healthcare Partner Enquiries ({partnerLeads.length})
                  </div>
                  {partnerLeads.length === 0 ? (
                    <p className="p-6 text-xs text-[#233746]/65">No partner enquiries yet.</p>
                  ) : (
                    <table className="w-full min-w-[740px] text-left text-xs">
                      <tbody className="divide-y divide-[#102C46]/8">
                        {partnerLeads.map((p) => (
                          <tr key={p.id}>
                            <td className="px-5 py-3">
                              <p className="font-semibold text-[#102C46]">{p.organizationName}</p>
                              <p className="text-[#233746]/65">{p.organizationType} · {p.city}</p>
                            </td>
                            <td className="px-5 py-3">
                              <p>{p.contactName}</p>
                              <p className="text-[#233746]/65">{p.email} · {p.phone}</p>
                            </td>
                            <td className="px-5 py-3">{p.collaborationAreas}</td>
                            <td className="px-5 py-3">
                              <select
                                value={p.leadStatus}
                                onChange={async (e) => {
                                  await authFetch(`/api/admin/leads/partner/${p.id}`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ leadStatus: e.target.value }),
                                  });
                                  loadAll();
                                }}
                                className="rounded-lg border border-[#102C46]/20 px-2 py-1 text-xs"
                              >
                                {['new', 'contacted', 'in_discussion', 'approved', 'closed'].map((st) => (
                                  <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {(leadFilter === 'all' || leadFilter === 'contacts') && (
                <div className="rounded-2xl border border-[#102C46]/10 bg-white overflow-x-auto">
                  <div className="border-b border-[#102C46]/10 px-5 py-3 text-xs font-bold text-[#102C46]">
                    Contact Enquiries ({contactLeads.length})
                  </div>
                  {contactLeads.length === 0 ? (
                    <p className="p-6 text-xs text-[#233746]/65">No contact enquiries yet.</p>
                  ) : (
                    <table className="w-full min-w-[740px] text-left text-xs">
                      <tbody className="divide-y divide-[#102C46]/8">
                        {contactLeads.map((c) => (
                          <tr key={c.id}>
                            <td className="px-5 py-3">
                              <p className="font-semibold text-[#102C46]">{c.fullName}</p>
                              <p className="text-[#233746]/65">{c.email}{c.phone ? ` · ${c.phone}` : ''}</p>
                            </td>
                            <td className="px-5 py-3">
                              <p className="font-medium text-[#102C46]">{c.subject}</p>
                              <p className="text-[#233746]/65">{c.category}</p>
                            </td>
                            <td className="px-5 py-3 max-w-xs truncate">{c.message}</td>
                            <td className="px-5 py-3">
                              <select
                                value={c.leadStatus}
                                onChange={async (e) => {
                                  await authFetch(`/api/admin/leads/contact/${c.id}`, {
                                    method: 'PATCH',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ leadStatus: e.target.value }),
                                  });
                                  loadAll();
                                }}
                                className="rounded-lg border border-[#102C46]/20 px-2 py-1 text-xs"
                              >
                                {['new', 'in_progress', 'resolved', 'closed'].map((st) => (
                                  <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                                ))}
                              </select>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
