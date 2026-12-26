import React, { useCallback, useEffect, useState } from 'react';
import { CalendarCheck2, Download, FileText, Loader2, LogOut, ShieldCheck, UserCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { authFetch } from '../lib/firebase.ts';
import { PageHeader } from '../components/PageHeader.tsx';
import { PageWrapper } from '../components/MotionPrimitives.tsx';

interface PortalAppointment {
  id: number;
  referenceCode: string;
  preferredDate: string;
  preferredSlot: string;
  screeningType: string;
  city: string;
  addressArea: string;
  status: string;
  followUpDate: string | null;
}

interface PortalReport {
  id: number;
  appointmentId: number;
  fileId: number | null;
  summaryTitle: string;
  clinicalGuidance: string | null;
  reviewedByDoctor: string | null;
  followUpRequired: boolean;
  followUpNote: string | null;
  releasedAt: string;
}

export function PatientPortalPage() {
  const { profile, authLoading, loginWithGoogle, logout, navigate, refreshProfile } = useApp();
  const [appointments, setAppointments] = useState<PortalAppointment[]>([]);
  const [reports, setReports] = useState<PortalReport[]>([]);
  const [doctorApp, setDoctorApp] = useState<{ fullName: string; specialization: string; verificationStatus: string } | null>(null);
  const [nurseApp, setNurseApp] = useState<{ fullName: string; verificationStatus: string; onboardingStep: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileSaved, setProfileSaved] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch('/api/portal/overview');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not load portal.');
      setAppointments(data.appointments || []);
      setReports(data.reports || []);
      setDoctorApp(data.doctorApplication || null);
      setNurseApp(data.nurseApplication || null);
      setDisplayName(data.user?.displayName || '');
      setPhone(data.user?.phone || '');
      setCity(data.user?.city || '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load portal data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (profile) {
      loadOverview();
    }
  }, [profile, loadOverview]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileSaved(false);
    try {
      const res = await authFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ displayName, phone, city }),
      });
      if (!res.ok) throw new Error('Unable to save profile.');
      await refreshProfile();
      setProfileSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Profile update failed.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSecureDownload = async (fileId: number, fallbackName: string) => {
    try {
      const res = await authFetch(`/api/files/${fileId}/download`);
      if (!res.ok) throw new Error('Document access denied or unavailable.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fallbackName;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Download failed.');
    }
  };

  if (authLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-[#13A89E]" />
      </div>
    );
  }

  if (!profile) {
    return (
      <PageWrapper>
        <PageHeader
          kicker="Secure Patient Portal"
          title="Track Appointments & Authorized Reports."
          description="Sign in with your Google account to view screening appointment history, follow-up dates, profile settings, and medical reports released specifically to you."
        />
        <section className="bg-white py-20">
          <div className="mx-auto max-w-md px-5">
            <div className="rounded-[2rem] border border-[#102C46]/12 bg-[#F5F9FC] p-8 text-center">
              <ShieldCheck className="mx-auto h-10 w-10 text-[#13A89E]" />
              <h2 className="mt-4 font-display text-xl font-bold text-[#102C46]">Sign In to Your Account</h2>
              <p className="mt-2 text-sm text-[#233746]/80">
                Medical reports and appointment records are strictly restricted to verified, authorized users.
              </p>
              <button
                type="button"
                onClick={() => loginWithGoogle()}
                className="mt-6 w-full rounded-full bg-[#102C46] px-6 py-3 text-sm font-semibold text-white cursor-pointer hover:bg-[#13A89E] transition-colors"
              >
                Continue with Google
              </button>
            </div>
          </div>
        </section>
      </PageWrapper>
    );
  }

  return (
    <PageWrapper>
      <section className="cervi-gradient-mesh border-b border-[#102C46]/8">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-4 px-5 py-12 sm:flex-row sm:items-center sm:justify-between lg:px-8">
          <div>
            <p className="text-xs font-semibold tracking-[0.12em] uppercase text-[#0E877F]">
              Patient Portal · {profile.role.replace('_', ' ')}
            </p>
            <h1 className="mt-2 font-display text-3xl font-bold text-[#102C46]">
              Welcome, {profile.displayName || profile.email}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {profile.role === 'super_admin' && (
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="rounded-full bg-[#13A89E] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#0E877F]"
              >
                Open Admin Dashboard
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/book')}
              className="rounded-full bg-[#102C46] px-5 py-2 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E]"
            >
              New Screening Request
            </button>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#102C46]/20 bg-white px-4 py-2 text-xs font-semibold text-[#102C46] cursor-pointer hover:bg-[#F5F9FC]"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </section>

      <section className="bg-white py-14">
        <div className="mx-auto max-w-[1280px] px-5 lg:px-8 space-y-10">
          {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</p>}

          {loading ? (
            <div className="flex items-center gap-2 text-sm text-[#233746]/70">
              <Loader2 className="h-4 w-4 animate-spin text-[#13A89E]" /> Loading your records…
            </div>
          ) : (
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-8 space-y-8">
                {/* Appointments */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <CalendarCheck2 className="h-5 w-5 text-[#13A89E]" />
                    <h2 className="font-display text-xl font-bold text-[#102C46]">Appointment History</h2>
                  </div>
                  {appointments.length === 0 ? (
                    <div className="rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC] p-6 text-sm text-[#233746]/75">
                      No screening requests linked to your account yet. When you submit a request while signed in, status updates and follow-up dates appear here.
                    </div>
                  ) : (
                    <div className="overflow-x-auto rounded-2xl border border-[#102C46]/10">
                      <table className="w-full min-w-[600px] text-left text-sm">
                        <thead className="border-b border-[#102C46]/10 bg-[#F5F9FC] text-xs font-semibold text-[#102C46]">
                          <tr>
                            <th className="px-4 py-3">Reference</th>
                            <th className="px-4 py-3">Preferred Date</th>
                            <th className="px-4 py-3">City / Area</th>
                            <th className="px-4 py-3">Status</th>
                            <th className="px-4 py-3">Follow-up</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#102C46]/8">
                          {appointments.map((apt) => (
                            <tr key={apt.id}>
                              <td className="px-4 py-3 font-mono text-xs font-medium text-[#102C46] tabular-nums">{apt.referenceCode}</td>
                              <td className="px-4 py-3 tabular-nums">{apt.preferredDate}</td>
                              <td className="px-4 py-3">{apt.city} · {apt.addressArea}</td>
                              <td className="px-4 py-3 font-medium capitalize text-[#0E877F]">{apt.status.replace(/_/g, ' ')}</td>
                              <td className="px-4 py-3 tabular-nums text-xs text-[#233746]/70">{apt.followUpDate || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Reports */}
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <FileText className="h-5 w-5 text-[#13A89E]" />
                    <h2 className="font-display text-xl font-bold text-[#102C46]">Authorized Medical Reports</h2>
                  </div>
                  {reports.length === 0 ? (
                    <div className="rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC] p-6 text-sm text-[#233746]/75">
                      No medical reports have been released to your account. Reports are accessible exclusively to authorized patients after qualified medical review.
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {reports.map((rep) => (
                        <div key={rep.id} className="rounded-2xl border border-[#102C46]/10 bg-white p-5">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="font-display text-base font-bold text-[#102C46]">{rep.summaryTitle}</h3>
                              <p className="text-xs text-[#233746]/65">
                                {rep.reviewedByDoctor ? `Reviewed by ${rep.reviewedByDoctor} · ` : ''}
                                Released {new Date(rep.releasedAt).toLocaleDateString()}
                              </p>
                            </div>
                            {rep.fileId && (
                              <button
                                type="button"
                                onClick={() => handleSecureDownload(rep.fileId!, `cervicare-report-${rep.id}.pdf`)}
                                className="inline-flex items-center gap-1.5 rounded-full bg-[#102C46] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E]"
                              >
                                <Download className="h-3.5 w-3.5" />
                                Download Report
                              </button>
                            )}
                          </div>
                          {rep.clinicalGuidance && (
                            <p className="mt-3 text-sm leading-relaxed text-[#233746]/85">{rep.clinicalGuidance}</p>
                          )}
                          {rep.followUpRequired && rep.followUpNote && (
                            <p className="mt-2 text-xs font-semibold text-[#0E877F]">
                              Follow-up guidance: {rep.followUpNote}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Network Application Status if applicable */}
                {(doctorApp || nurseApp) && (
                  <div className="grid gap-4 sm:grid-cols-2">
                    {doctorApp && (
                      <div className="rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC] p-5">
                        <p className="text-xs font-semibold text-[#0E877F]">Medical Partner Application</p>
                        <p className="mt-1 font-display font-bold text-[#102C46]">{doctorApp.fullName}</p>
                        <p className="mt-1 text-xs text-[#233746]/75 capitalize">
                          Status: {doctorApp.verificationStatus.replace(/_/g, ' ')}
                        </p>
                      </div>
                    )}
                    {nurseApp && (
                      <div className="rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC] p-5">
                        <p className="text-xs font-semibold text-[#0E877F]">Nurse Network Application</p>
                        <p className="mt-1 font-display font-bold text-[#102C46]">{nurseApp.fullName}</p>
                        <p className="mt-1 text-xs text-[#233746]/75 capitalize">
                          Status: {nurseApp.verificationStatus.replace(/_/g, ' ')} · Stage: {nurseApp.onboardingStep.replace(/_/g, ' ')}
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Profile Card */}
              <aside className="lg:col-span-4">
                <form onSubmit={handleSaveProfile} className="rounded-2xl border border-[#102C46]/10 bg-[#F5F9FC] p-6 space-y-4">
                  <div className="flex items-center gap-2">
                    <UserCircle2 className="h-5 w-5 text-[#13A89E]" />
                    <h2 className="font-display text-base font-bold text-[#102C46]">Profile Settings</h2>
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pf-email">Email</label>
                    <input id="pf-email" disabled value={profile.email} className="cervi-input opacity-70" />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pf-name">Full Name</label>
                    <input id="pf-name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="cervi-input" />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pf-phone">Phone / WhatsApp</label>
                    <input id="pf-phone" value={phone} onChange={(e) => setPhone(e.target.value)} className="cervi-input tabular-nums" />
                  </div>
                  <div>
                    <label className="cervi-label" htmlFor="pf-city">City</label>
                    <input id="pf-city" value={city} onChange={(e) => setCity(e.target.value)} className="cervi-input" />
                  </div>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="w-full rounded-full bg-[#102C46] px-5 py-2.5 text-xs font-semibold text-white cursor-pointer hover:bg-[#13A89E] disabled:opacity-60"
                  >
                    {savingProfile ? 'Saving…' : 'Save Profile'}
                  </button>
                  {profileSaved && <p className="text-xs font-medium text-[#0E877F]">Profile updated.</p>}
                </form>
              </aside>
            </div>
          )}
        </div>
      </section>
    </PageWrapper>
  );
}
