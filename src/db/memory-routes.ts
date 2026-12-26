import fs from 'node:fs';
import path from 'node:path';
import type { Express, NextFunction, Request, Response } from 'express';
import type multer from 'multer';
import { memoryStore } from './memory-store.ts';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  type AuthRequest,
} from '../middleware/auth.ts';
import {
  contactEnquirySchema,
  csvEscape,
  doctorApplicationSchema,
  faqUpsertSchema,
  isSafeUrl,
  nurseApplicationSchema,
  partnerEnquirySchema,
  screeningRequestSchema,
  serviceUpsertSchema,
  testimonialUpsertSchema,
} from '../lib/validation.ts';

interface MemoryRouteDeps {
  upload: multer.Multer;
  UPLOAD_DIR: string;
  PUBLIC_IMAGE_MIMES: Set<string>;
  parseId: (raw: string) => number | null;
  generateReferenceCode: () => string;
}

const PUBLIC_UPLOAD_CATEGORIES = new Set(['doctor_credential', 'nurse_resume', 'nurse_certificate']);

export function mountMemoryApiRoutes(app: Express, deps: MemoryRouteDeps): void {
  const { upload, UPLOAD_DIR, PUBLIC_IMAGE_MIMES, parseId, generateReferenceCode } = deps;
  const adminOnly = [requireAuth, requireRole('super_admin')] as const;

  app.get('/api/public/bootstrap', (_req: Request, res: Response) => {
    const settings: Record<string, Record<string, unknown>> = {};
    for (const row of memoryStore.siteSettings) {
      settings[row.key] = row.value;
    }

    res.json({
      services: memoryStore.services
        .filter((s) => s.status !== 'disabled')
        .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
      faqs: memoryStore.faqs
        .filter((f) => f.isPublished)
        .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
      settings,
      testimonials: memoryStore.testimonials
        .filter((t) => t.isPublished && t.consentVerified)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .map(({ id, authorName, authorRole, organization, quote, createdAt }) => ({
          id,
          authorName,
          authorRole,
          organization,
          quote,
          createdAt,
        })),
    });
  });

  app.post(
    '/api/uploads',
    optionalAuth,
    (req: AuthRequest, res: Response, next: NextFunction) => {
      upload.single('file')(req, res, (err: unknown) => {
        if (err) {
          const message = err instanceof Error ? err.message : 'File upload failed.';
          res.status(400).json({ error: message });
          return;
        }
        next();
      });
    },
    (req: AuthRequest, res: Response) => {
      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'No file selected.' });
        return;
      }
      const category = String(req.body?.category || '');
      const isAdmin = req.dbUser?.role === 'super_admin';
      const allowedForAdmin = new Set([
        'doctor_credential',
        'nurse_resume',
        'nurse_certificate',
        'service_image',
        'patient_report',
        'site_media',
      ]);

      if (isAdmin ? !allowedForAdmin.has(category) : !PUBLIC_UPLOAD_CATEGORIES.has(category)) {
        fs.unlink(file.path, () => {});
        res.status(403).json({ error: 'Upload category is not permitted.' });
        return;
      }

      const isPublic = isAdmin && (category === 'service_image' || category === 'site_media');
      if (isPublic && !PUBLIC_IMAGE_MIMES.has(file.mimetype)) {
        fs.unlink(file.path, () => {});
        res.status(400).json({ error: 'Public media uploads must be JPG, PNG, or WebP images.' });
        return;
      }

      const record = {
        id: memoryStore.nextId('files'),
        storedName: file.filename,
        originalName: path.basename(file.originalname).slice(0, 180),
        mimeType: file.mimetype,
        sizeBytes: file.size,
        ownerUid: req.dbUser?.uid ?? null,
        category,
        isPublic,
        createdAt: new Date(),
      };
      memoryStore.uploadedFiles.push(record);

      res.status(201).json({
        file: {
          id: record.id,
          originalName: record.originalName,
          mimeType: record.mimeType,
          sizeBytes: record.sizeBytes,
          category: record.category,
          isPublic: record.isPublic,
        },
        publicUrl: isPublic ? `/api/files/${record.id}/public` : null,
      });
    },
  );

  app.get('/api/files/:id/public', (req: Request, res: Response) => {
    const id = parseId(req.params['id'] || '');
    if (!id) {
      res.status(400).json({ error: 'Invalid file ID.' });
      return;
    }
    const file = memoryStore.uploadedFiles.find((f) => f.id === id && f.isPublic);
    if (!file) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, file.storedName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.sendFile(resolved);
  });

  app.get('/api/files/:id/download', requireAuth, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    if (!id) {
      res.status(400).json({ error: 'Invalid file ID.' });
      return;
    }
    const file = memoryStore.uploadedFiles.find((f) => f.id === id);
    if (!file) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }
    const dbUser = req.dbUser!;
    let authorized = file.isPublic || dbUser.role === 'super_admin' || file.ownerUid === dbUser.uid;
    if (!authorized && file.category === 'patient_report') {
      const report = memoryStore.patientReports.find((r) => r.fileId === file.id);
      if (report && report.patientUserId === dbUser.id) authorized = true;
    }
    if (!authorized) {
      res.status(403).json({ error: 'You are not authorized to access this document.' });
      return;
    }
    const resolved = path.resolve(UPLOAD_DIR, file.storedName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).json({ error: 'Document unavailable.' });
      return;
    }
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${file.originalName.replace(/["\\\r\n]/g, '_')}"`,
    );
    res.sendFile(resolved);
  });

  app.post('/api/screening-requests', optionalAuth, (req: AuthRequest, res: Response) => {
    const parsed = screeningRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check all required fields.',
        issues: parsed.error.issues,
      });
      return;
    }
    const d = parsed.data;
    const now = new Date();
    const created = {
      id: memoryStore.nextId('screenings'),
      referenceCode: generateReferenceCode(),
      patientUserId: req.dbUser?.id ?? null,
      fullName: d.fullName,
      age: d.age ?? null,
      phone: d.phone,
      email: d.email,
      city: d.city,
      addressArea: d.addressArea,
      preferredDate: d.preferredDate,
      preferredSlot: d.preferredSlot,
      screeningType: d.screeningType,
      consentGiven: true,
      consentTimestamp: now,
      notes: d.notes || null,
      status: 'pending',
      assignedNurseId: null,
      assignedDoctorId: null,
      followUpDate: null,
      internalCoordinationNote: null,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.screeningRequests.push(created);
    memoryStore.addAudit({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'guest_patient',
      action: 'screening_request_created',
      entityType: 'screening_request',
      entityId: created.id,
      details: `Screening request ${created.referenceCode} submitted for ${d.city}`,
    });
    res.status(201).json({
      request: {
        id: created.id,
        referenceCode: created.referenceCode,
        preferredDate: created.preferredDate,
        preferredSlot: created.preferredSlot,
        status: created.status,
      },
    });
  });

  app.post('/api/doctor-applications', optionalAuth, (req: AuthRequest, res: Response) => {
    const parsed = doctorApplicationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check all required fields.',
        issues: parsed.error.issues,
      });
      return;
    }
    const d = parsed.data;
    const now = new Date();
    const created = {
      id: memoryStore.nextId('doctors'),
      userId: req.dbUser?.id ?? null,
      fullName: d.fullName,
      specialization: d.specialization,
      registrationNumber: d.registrationNumber,
      registeringCouncil: d.registeringCouncil || null,
      qualification: d.qualification,
      yearsExperience: d.yearsExperience,
      clinicHospitalName: d.clinicHospitalName,
      city: d.city,
      phone: d.phone,
      email: d.email,
      partnershipType: d.partnershipType,
      credentialFileId: d.credentialFileId ?? null,
      verificationStatus: 'applicant',
      internalNotes: null,
      consentGiven: true,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.doctorApplications.push(created);
    memoryStore.addAudit({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'applicant_doctor',
      action: 'doctor_application_submitted',
      entityType: 'doctor_application',
      entityId: created.id,
      details: `Medical partner application received (${d.specialization}, ${d.city})`,
    });
    res.status(201).json({
      application: {
        id: created.id,
        fullName: created.fullName,
        verificationStatus: created.verificationStatus,
      },
    });
  });

  app.post('/api/nurse-applications', optionalAuth, (req: AuthRequest, res: Response) => {
    const parsed = nurseApplicationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check all required fields.',
        issues: parsed.error.issues,
      });
      return;
    }
    const d = parsed.data;
    const now = new Date();
    const created = {
      id: memoryStore.nextId('nurses'),
      userId: req.dbUser?.id ?? null,
      fullName: d.fullName,
      gender: d.gender,
      qualification: d.qualification,
      registrationNumber: d.registrationNumber || null,
      yearsExperience: d.yearsExperience,
      city: d.city,
      serviceArea: d.serviceArea,
      languages: d.languages || null,
      phone: d.phone,
      email: d.email,
      availability: d.availability,
      resumeFileId: d.resumeFileId ?? null,
      certificateFileId: d.certificateFileId ?? null,
      verificationStatus: 'applicant',
      onboardingStep: 'apply',
      internalNotes: null,
      consentGiven: true,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.nurseApplications.push(created);
    memoryStore.addAudit({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'applicant_nurse',
      action: 'nurse_application_submitted',
      entityType: 'nurse_application',
      entityId: created.id,
      details: `Nurse recruitment application received (${d.city})`,
    });
    res.status(201).json({
      application: {
        id: created.id,
        fullName: created.fullName,
        verificationStatus: created.verificationStatus,
        onboardingStep: created.onboardingStep,
      },
    });
  });

  app.post('/api/partner-enquiries', optionalAuth, (req: AuthRequest, res: Response) => {
    const parsed = partnerEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check all required fields.',
        issues: parsed.error.issues,
      });
      return;
    }
    const d = parsed.data;
    const now = new Date();
    const created = {
      id: memoryStore.nextId('partners'),
      organizationName: d.organizationName,
      organizationType: d.organizationType,
      contactName: d.contactName,
      designation: d.designation || null,
      city: d.city,
      phone: d.phone,
      email: d.email,
      collaborationAreas: d.collaborationAreas,
      message: d.message || null,
      leadStatus: 'new',
      internalNotes: null,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.partnerEnquiries.push(created);
    memoryStore.addAudit({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'guest_partner',
      action: 'partner_enquiry_submitted',
      entityType: 'partner_enquiry',
      entityId: created.id,
      details: `Partnership enquiry from ${d.organizationType} in ${d.city}`,
    });
    res.status(201).json({
      enquiry: {
        id: created.id,
        organizationName: created.organizationName,
      },
    });
  });

  app.post('/api/contact-enquiries', optionalAuth, (req: AuthRequest, res: Response) => {
    const parsed = contactEnquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check all required fields.',
        issues: parsed.error.issues,
      });
      return;
    }
    const d = parsed.data;
    const now = new Date();
    const created = {
      id: memoryStore.nextId('contacts'),
      fullName: d.fullName,
      phone: d.phone || null,
      email: d.email,
      subject: d.subject,
      category: d.category,
      message: d.message,
      leadStatus: 'new',
      internalNotes: null,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.contactEnquiries.push(created);
    memoryStore.addAudit({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'guest',
      action: 'contact_enquiry_submitted',
      entityType: 'contact_enquiry',
      entityId: created.id,
      details: `Contact enquiry submitted (${d.category})`,
    });
    res.status(201).json({ enquiry: { id: created.id } });
  });

  app.get('/api/me', requireAuth, (req: AuthRequest, res: Response) => {
    res.json({ user: req.dbUser });
  });

  app.patch('/api/me', requireAuth, (req: AuthRequest, res: Response) => {
    const user = memoryStore.users.find((u) => u.id === req.dbUser!.id);
    if (!user) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    if (typeof req.body?.displayName === 'string') user.displayName = req.body.displayName.trim().slice(0, 120);
    if (typeof req.body?.phone === 'string') user.phone = req.body.phone.trim().slice(0, 25);
    if (typeof req.body?.city === 'string') user.city = req.body.city.trim().slice(0, 100);
    user.updatedAt = new Date();
    res.json({ user });
  });

  app.get('/api/portal/overview', requireAuth, (req: AuthRequest, res: Response) => {
    const dbUser = req.dbUser!;
    const appointments = memoryStore.screeningRequests
      .filter((s) => s.patientUserId === dbUser.id)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
    const reports = memoryStore.patientReports
      .filter((r) => r.patientUserId === dbUser.id)
      .sort((a, b) => b.releasedAt.getTime() - a.releasedAt.getTime());
    const doctorApp = memoryStore.doctorApplications
      .filter((d) => d.userId === dbUser.id)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null;
    const nurseApp = memoryStore.nurseApplications
      .filter((n) => n.userId === dbUser.id)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0] ?? null;
    res.json({ user: dbUser, appointments, reports, doctorApplication: doctorApp, nurseApplication: nurseApp });
  });

  app.get('/api/admin/overview', ...adminOnly, (_req: AuthRequest, res: Response) => {
    const screenings = memoryStore.screeningRequests;
    const pending = screenings.filter((s) => s.status === 'pending').length;
    const confirmed = screenings.filter((s) =>
      ['confirmed', 'assigned', 'sample_collected', 'lab_processing', 'doctor_review', 'follow_up_scheduled'].includes(s.status),
    ).length;
    const completed = screenings.filter((s) => s.status === 'completed').length;
    res.json({
      metrics: {
        totalEnquiries: screenings.length + memoryStore.partnerEnquiries.length + memoryStore.contactEnquiries.length,
        screeningRequests: screenings.length,
        pendingAppointments: pending,
        confirmedAppointments: confirmed,
        completedAppointments: completed,
        doctorApplications: memoryStore.doctorApplications.length,
        nurseApplications: memoryStore.nurseApplications.length,
        partnerEnquiries: memoryStore.partnerEnquiries.length,
        contactEnquiries: memoryStore.contactEnquiries.length,
      },
      recentAudit: [...memoryStore.auditLogs]
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, 15),
    });
  });

  app.get('/api/admin/screenings', ...adminOnly, (_req: AuthRequest, res: Response) => {
    res.json({
      screenings: [...memoryStore.screeningRequests].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    });
  });

  app.patch('/api/admin/screenings/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    const record = id ? memoryStore.screeningRequests.find((s) => s.id === id) : undefined;
    if (!record) {
      res.status(id ? 404 : 400).json({ error: id ? 'Appointment not found.' : 'Invalid appointment ID.' });
      return;
    }
    const allowedStatuses = new Set([
      'pending', 'confirmed', 'assigned', 'sample_collected',
      'lab_processing', 'doctor_review', 'completed', 'follow_up_scheduled', 'cancelled',
    ]);
    if (typeof req.body?.status === 'string') {
      if (!allowedStatuses.has(req.body.status)) {
        res.status(400).json({ error: 'Invalid appointment status.' });
        return;
      }
      record.status = req.body.status;
    }
    if (req.body?.assignedNurseId === null || req.body?.assignedNurseId === '') record.assignedNurseId = null;
    else if (req.body?.assignedNurseId !== undefined) record.assignedNurseId = parseId(String(req.body.assignedNurseId));
    if (req.body?.assignedDoctorId === null || req.body?.assignedDoctorId === '') record.assignedDoctorId = null;
    else if (req.body?.assignedDoctorId !== undefined) record.assignedDoctorId = parseId(String(req.body.assignedDoctorId));
    if (typeof req.body?.followUpDate === 'string') record.followUpDate = req.body.followUpDate.trim().slice(0, 30) || null;
    if (typeof req.body?.internalCoordinationNote === 'string') {
      record.internalCoordinationNote = req.body.internalCoordinationNote.trim().slice(0, 1000) || null;
    }
    record.updatedAt = new Date();
    memoryStore.addAudit({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'screening_updated',
      entityType: 'screening_request',
      entityId: record.id,
      details: `Updated ${record.referenceCode} status=${record.status}`,
    });
    res.json({ screening: record });
  });

  app.get('/api/admin/doctors', ...adminOnly, (_req: AuthRequest, res: Response) => {
    res.json({
      doctors: [...memoryStore.doctorApplications].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    });
  });

  app.patch('/api/admin/doctors/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    const record = id ? memoryStore.doctorApplications.find((d) => d.id === id) : undefined;
    if (!record) {
      res.status(id ? 404 : 400).json({ error: id ? 'Doctor application not found.' : 'Invalid doctor ID.' });
      return;
    }
    const allowed = new Set(['applicant', 'under_review', 'verified', 'rejected', 'inactive']);
    if (typeof req.body?.verificationStatus === 'string') {
      if (!allowed.has(req.body.verificationStatus)) {
        res.status(400).json({ error: 'Invalid verification status.' });
        return;
      }
      record.verificationStatus = req.body.verificationStatus;
    }
    if (typeof req.body?.internalNotes === 'string') {
      record.internalNotes = req.body.internalNotes.trim().slice(0, 1000) || null;
    }
    record.updatedAt = new Date();
    if (record.verificationStatus === 'verified' && record.userId) {
      const user = memoryStore.users.find((u) => u.id === record.userId && u.role !== 'super_admin');
      if (user) {
        user.role = 'doctor';
        user.updatedAt = new Date();
      }
    }
    res.json({ doctor: record });
  });

  app.get('/api/admin/nurses', ...adminOnly, (_req: AuthRequest, res: Response) => {
    res.json({
      nurses: [...memoryStore.nurseApplications].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    });
  });

  app.patch('/api/admin/nurses/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    const record = id ? memoryStore.nurseApplications.find((n) => n.id === id) : undefined;
    if (!record) {
      res.status(id ? 404 : 400).json({ error: id ? 'Nurse application not found.' : 'Invalid nurse ID.' });
      return;
    }
    const allowedStatus = new Set(['applicant', 'under_review', 'verified', 'onboarding', 'authorized', 'rejected', 'inactive']);
    const allowedStep = new Set(['apply', 'verify_credentials', 'role_training', 'supervised_start', 'authorized']);
    if (typeof req.body?.verificationStatus === 'string') {
      if (!allowedStatus.has(req.body.verificationStatus)) {
        res.status(400).json({ error: 'Invalid verification status.' });
        return;
      }
      record.verificationStatus = req.body.verificationStatus;
    }
    if (typeof req.body?.onboardingStep === 'string') {
      if (!allowedStep.has(req.body.onboardingStep)) {
        res.status(400).json({ error: 'Invalid onboarding step.' });
        return;
      }
      record.onboardingStep = req.body.onboardingStep;
    }
    if (typeof req.body?.serviceArea === 'string') record.serviceArea = req.body.serviceArea.trim().slice(0, 200);
    if (typeof req.body?.availability === 'string') record.availability = req.body.availability.trim().slice(0, 160);
    if (typeof req.body?.internalNotes === 'string') record.internalNotes = req.body.internalNotes.trim().slice(0, 1000) || null;
    record.updatedAt = new Date();
    res.json({ nurse: record });
  });

  app.get('/api/admin/services', ...adminOnly, (_req: AuthRequest, res: Response) => {
    res.json({
      services: [...memoryStore.services].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
    });
  });

  app.post('/api/admin/services', ...adminOnly, (req: AuthRequest, res: Response) => {
    const parsed = serviceUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data.' });
      return;
    }
    const d = parsed.data;
    if (memoryStore.services.some((s) => s.slug === d.slug)) {
      res.status(500).json({ error: 'Unable to create service. Ensure slug is unique.' });
      return;
    }
    const now = new Date();
    const created = {
      id: memoryStore.nextId('services'),
      slug: d.slug,
      title: d.title,
      shortSummary: d.shortSummary,
      description: d.description,
      features: d.features,
      status: d.status,
      phaseLabel: d.phaseLabel || null,
      imageUrl: d.imageUrl || null,
      displayOrder: d.displayOrder,
      createdAt: now,
      updatedAt: now,
    };
    memoryStore.services.push(created);
    res.status(201).json({ service: created });
  });

  app.patch('/api/admin/services/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    const record = id ? memoryStore.services.find((s) => s.id === id) : undefined;
    if (!record) {
      res.status(id ? 404 : 400).json({ error: id ? 'Service not found.' : 'Invalid service ID.' });
      return;
    }
    const parsed = serviceUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service update.' });
      return;
    }
    Object.assign(record, parsed.data, { updatedAt: new Date() });
    res.json({ service: record });
  });

  app.get('/api/admin/leads', ...adminOnly, (_req: AuthRequest, res: Response) => {
    res.json({
      partnerEnquiries: [...memoryStore.partnerEnquiries].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
      contactEnquiries: [...memoryStore.contactEnquiries].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    });
  });

  app.patch('/api/admin/leads/partner/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    const record = id ? memoryStore.partnerEnquiries.find((p) => p.id === id) : undefined;
    if (!record) {
      res.status(id ? 404 : 400).json({ error: id ? 'Enquiry not found.' : 'Invalid enquiry ID.' });
      return;
    }
    if (typeof req.body?.leadStatus === 'string') record.leadStatus = req.body.leadStatus;
    if (typeof req.body?.internalNotes === 'string') record.internalNotes = req.body.internalNotes.trim().slice(0, 1000) || null;
    record.updatedAt = new Date();
    res.json({ enquiry: record });
  });

  app.patch('/api/admin/leads/contact/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    const record = id ? memoryStore.contactEnquiries.find((c) => c.id === id) : undefined;
    if (!record) {
      res.status(id ? 404 : 400).json({ error: id ? 'Enquiry not found.' : 'Invalid enquiry ID.' });
      return;
    }
    if (typeof req.body?.leadStatus === 'string') record.leadStatus = req.body.leadStatus;
    if (typeof req.body?.internalNotes === 'string') record.internalNotes = req.body.internalNotes.trim().slice(0, 1000) || null;
    record.updatedAt = new Date();
    res.json({ enquiry: record });
  });

  app.get('/api/admin/leads/export.csv', ...adminOnly, (_req: AuthRequest, res: Response) => {
    const lines = [
      ['Type', 'Name / Organization', 'Category', 'City', 'Email', 'Phone', 'Status', 'Created At'].map(csvEscape).join(','),
      ...memoryStore.partnerEnquiries.map((p) =>
        ['Partner Enquiry', p.organizationName, p.organizationType, p.city, p.email, p.phone, p.leadStatus, p.createdAt.toISOString()]
          .map(csvEscape)
          .join(','),
      ),
      ...memoryStore.contactEnquiries.map((c) =>
        ['Contact Enquiry', c.fullName, c.category, '', c.email, c.phone ?? '', c.leadStatus, c.createdAt.toISOString()]
          .map(csvEscape)
          .join(','),
      ),
    ];
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cervicare-business-enquiries.csv"');
    res.send(lines.join('\n'));
  });

  app.put('/api/admin/settings/:key', ...adminOnly, (req: AuthRequest, res: Response) => {
    const key = req.params['key'] || '';
    if (!['contact_info', 'social_links', 'hero_content'].includes(key)) {
      res.status(400).json({ error: 'Unsupported settings key.' });
      return;
    }
    const value = req.body?.value;
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
      res.status(400).json({ error: 'Settings value must be an object.' });
      return;
    }
    if (key === 'social_links') {
      for (const v of Object.values(value as Record<string, unknown>)) {
        if (typeof v === 'string' && v.trim() && !isSafeUrl(v.trim())) {
          res.status(400).json({ error: 'Social links must use https:// or http:// URLs.' });
          return;
        }
      }
    }
    let row = memoryStore.siteSettings.find((s) => s.key === key);
    if (row) {
      row.value = value as Record<string, unknown>;
      row.updatedAt = new Date();
    } else {
      row = {
        id: memoryStore.nextId('settings'),
        key,
        value: value as Record<string, unknown>,
        updatedAt: new Date(),
      };
      memoryStore.siteSettings.push(row);
    }
    res.json({ setting: row });
  });

  app.get('/api/admin/faqs', ...adminOnly, (_req: AuthRequest, res: Response) => {
    res.json({
      faqs: [...memoryStore.faqs].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id),
    });
  });

  app.post('/api/admin/faqs', ...adminOnly, (req: AuthRequest, res: Response) => {
    const parsed = faqUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ entry.' });
      return;
    }
    const created = {
      id: memoryStore.nextId('faqs'),
      ...parsed.data,
      updatedAt: new Date(),
    };
    memoryStore.faqs.push(created);
    res.status(201).json({ faq: created });
  });

  app.patch('/api/admin/faqs/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    const record = id ? memoryStore.faqs.find((f) => f.id === id) : undefined;
    if (!record) {
      res.status(id ? 404 : 400).json({ error: id ? 'FAQ not found.' : 'Invalid FAQ ID.' });
      return;
    }
    const parsed = faqUpsertSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ update.' });
      return;
    }
    Object.assign(record, parsed.data, { updatedAt: new Date() });
    res.json({ faq: record });
  });

  app.delete('/api/admin/faqs/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    if (!id) {
      res.status(400).json({ error: 'Invalid FAQ ID.' });
      return;
    }
    memoryStore.faqs = memoryStore.faqs.filter((f) => f.id !== id);
    res.json({ deleted: true });
  });

  app.get('/api/admin/testimonials', ...adminOnly, (_req: AuthRequest, res: Response) => {
    res.json({
      testimonials: [...memoryStore.testimonials].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()),
    });
  });

  app.post('/api/admin/testimonials', ...adminOnly, (req: AuthRequest, res: Response) => {
    const parsed = testimonialUpsertSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial.' });
      return;
    }
    if (parsed.data.isPublished && !parsed.data.consentVerified) {
      res.status(400).json({ error: 'Testimonials can only be published after consent is verified.' });
      return;
    }
    const created = {
      id: memoryStore.nextId('testimonials'),
      ...parsed.data,
      organization: parsed.data.organization ?? null,
      createdAt: new Date(),
    };
    memoryStore.testimonials.push(created);
    res.status(201).json({ testimonial: created });
  });

  app.delete('/api/admin/testimonials/:id', ...adminOnly, (req: AuthRequest, res: Response) => {
    const id = parseId(req.params['id'] || '');
    if (!id) {
      res.status(400).json({ error: 'Invalid testimonial ID.' });
      return;
    }
    memoryStore.testimonials = memoryStore.testimonials.filter((t) => t.id !== id);
    res.json({ deleted: true });
  });
}
