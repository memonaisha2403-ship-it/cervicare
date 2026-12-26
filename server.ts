import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type Request, type Response, type NextFunction } from 'express';
import dotenv from 'dotenv';
import multer from 'multer';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { db, isDatabaseConfigured } from './src/db/index.ts';
import { memoryStore } from './src/db/memory-store.ts';
import { mountMemoryApiRoutes } from './src/db/memory-routes.ts';
import {
  auditLogs,
  contactEnquiries,
  doctorApplications,
  faqs,
  nurseApplications,
  partnerEnquiries,
  patientReports,
  screeningRequests,
  services,
  siteSettings,
  testimonials,
  uploadedFiles,
  users,
} from './src/db/schema.ts';
import { ensureDefaultsSeeded, logAuditEvent } from './src/db/queries.ts';
import {
  optionalAuth,
  requireAuth,
  requireRole,
  type AuthRequest,
} from './src/middleware/auth.ts';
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
} from './src/lib/validation.ts';
import { z } from 'zod';
import {
  buildCerviCareSystemInstruction,
  CHAT_MODEL,
  getGeminiClient,
} from './src/lib/gemini.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env['NODE_ENV'] === 'production';
const PORT = Number(process.env['PORT'] || 3000);

const UPLOAD_DIR = path.resolve(__dirname, 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const PUBLIC_IMAGE_MIMES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES[file.mimetype] || '';
    const uniqueName = `${crypto.randomUUID()}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES[file.mimetype]) {
      cb(new Error('Unsupported file type. Allowed: PDF, JPG, PNG, WebP, DOC, DOCX.'));
      return;
    }
    cb(null, true);
  },
});

function parseId(raw: string): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function generateReferenceCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `CC-${year}-${suffix}`;
}

function sanitizeBaseUrl(req: Request): string {
  const configured = process.env['APP_URL'];
  if (configured && configured.startsWith('http')) {
    return configured.replace(/\/$/, '');
  }
  const host = req.get('x-forwarded-host') || req.get('host') || 'localhost:3000';
  const proto = req.get('x-forwarded-proto') || req.protocol || 'http';
  return `${proto}://${host}`;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers suitable for preview iframe & production
app.use((_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// ---------------------------------------------------------------------------
// SEO: robots.txt & sitemap.xml
// ---------------------------------------------------------------------------
app.get('/robots.txt', (req: Request, res: Response) => {
  const base = sanitizeBaseUrl(req);
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /portal',
      'Disallow: /api/',
      `Sitemap: ${base}/sitemap.xml`,
    ].join('\n'),
  );
});

app.get('/sitemap.xml', (req: Request, res: Response) => {
  const base = sanitizeBaseUrl(req);
  const paths = [
    '/',
    '/about',
    '/cervical-screening',
    '/services',
    '/how-it-works',
    '/for-doctors',
    '/for-nurses',
    '/partners',
    '/book',
    '/contact',
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${base}${p}</loc><changefreq>weekly</changefreq></url>`).join('\n')}
</urlset>`;
  res.type('application/xml').send(xml);
});

// ---------------------------------------------------------------------------
// Public Content & Configuration Endpoints
// ---------------------------------------------------------------------------
if (!isDatabaseConfigured) {
  mountMemoryApiRoutes(app, {
    upload,
    UPLOAD_DIR,
    PUBLIC_IMAGE_MIMES,
    parseId,
    generateReferenceCode,
  });
}

app.get('/api/public/bootstrap', async (_req: Request, res: Response) => {
  try {
    await ensureDefaultsSeeded();
    const [serviceRows, faqRows, settingsRows, testimonialRows] = await Promise.all([
      db
        .select()
        .from(services)
        .where(sql`${services.status} != 'disabled'`)
        .orderBy(asc(services.displayOrder), asc(services.id)),
      db
        .select()
        .from(faqs)
        .where(eq(faqs.isPublished, true))
        .orderBy(asc(faqs.displayOrder), asc(faqs.id)),
      db.select().from(siteSettings),
      db
        .select({
          id: testimonials.id,
          authorName: testimonials.authorName,
          authorRole: testimonials.authorRole,
          organization: testimonials.organization,
          quote: testimonials.quote,
          createdAt: testimonials.createdAt,
        })
        .from(testimonials)
        .where(and(eq(testimonials.isPublished, true), eq(testimonials.consentVerified, true)))
        .orderBy(desc(testimonials.createdAt)),
    ]);

    const settings: Record<string, Record<string, unknown>> = {};
    for (const row of settingsRows) {
      settings[row.key] = row.value;
    }

    res.json({
      services: serviceRows,
      faqs: faqRows,
      settings,
      testimonials: testimonialRows,
    });
  } catch (error) {
    console.error('Failed to load bootstrap content:', error);
    res.status(500).json({ error: 'Unable to load platform content right now.' });
  }
});

// ---------------------------------------------------------------------------
// Secure File Upload & Download
// ---------------------------------------------------------------------------
const PUBLIC_UPLOAD_CATEGORIES = new Set(['doctor_credential', 'nurse_resume', 'nurse_certificate']);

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
  async (req: AuthRequest, res: Response) => {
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

    try {
      const safeOriginal = path.basename(file.originalname).slice(0, 180);
      const [record] = await db
        .insert(uploadedFiles)
        .values({
          storedName: file.filename,
          originalName: safeOriginal,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          ownerUid: req.dbUser?.uid ?? null,
          category,
          isPublic,
        })
        .returning({
          id: uploadedFiles.id,
          originalName: uploadedFiles.originalName,
          mimeType: uploadedFiles.mimeType,
          sizeBytes: uploadedFiles.sizeBytes,
          category: uploadedFiles.category,
          isPublic: uploadedFiles.isPublic,
        });

      res.status(201).json({
        file: record,
        publicUrl: isPublic ? `/api/files/${record.id}/public` : null,
      });
    } catch (error) {
      fs.unlink(file.path, () => {});
      console.error('Upload metadata save failed:', error);
      res.status(500).json({ error: 'Unable to save uploaded file.' });
    }
  },
);

app.get('/api/files/:id/public', async (req: Request, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid file ID.' });
    return;
  }
  try {
    const [file] = await db
      .select()
      .from(uploadedFiles)
      .where(and(eq(uploadedFiles.id, id), eq(uploadedFiles.isPublic, true)))
      .limit(1);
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
  } catch (error) {
    console.error('Public file serve failed:', error);
    res.status(500).json({ error: 'Unable to serve file.' });
  }
});

app.get('/api/files/:id/download', requireAuth, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid file ID.' });
    return;
  }
  try {
    const [file] = await db
      .select()
      .from(uploadedFiles)
      .where(eq(uploadedFiles.id, id))
      .limit(1);
    if (!file) {
      res.status(404).json({ error: 'File not found.' });
      return;
    }

    const dbUser = req.dbUser!;
    let authorized = file.isPublic || dbUser.role === 'super_admin' || file.ownerUid === dbUser.uid;

    if (!authorized && file.category === 'patient_report') {
      const [report] = await db
        .select({ patientUserId: patientReports.patientUserId })
        .from(patientReports)
        .where(eq(patientReports.fileId, file.id))
        .limit(1);
      if (report && report.patientUserId === dbUser.id) {
        authorized = true;
      }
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
  } catch (error) {
    console.error('Authorized file download failed:', error);
    res.status(500).json({ error: 'Unable to download document.' });
  }
});

// ---------------------------------------------------------------------------
// Public Form Submissions
// ---------------------------------------------------------------------------
app.post('/api/screening-requests', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = screeningRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check all required fields.',
      issues: parsed.error.issues,
    });
    return;
  }
  const d = parsed.data;
  try {
    const referenceCode = generateReferenceCode();
    const [created] = await db
      .insert(screeningRequests)
      .values({
        referenceCode,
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
        consentTimestamp: new Date(),
        notes: d.notes || null,
        status: 'pending',
      })
      .returning({
        id: screeningRequests.id,
        referenceCode: screeningRequests.referenceCode,
        preferredDate: screeningRequests.preferredDate,
        preferredSlot: screeningRequests.preferredSlot,
        status: screeningRequests.status,
      });

    await logAuditEvent({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'guest_patient',
      action: 'screening_request_created',
      entityType: 'screening_request',
      entityId: created.id,
      details: `Screening request ${created.referenceCode} submitted for ${d.city}`,
    });

    res.status(201).json({ request: created });
  } catch (error) {
    console.error('Failed to create screening request:', error);
    res.status(500).json({ error: 'Unable to submit your screening request right now.' });
  }
});

app.post('/api/doctor-applications', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = doctorApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check all required fields.',
      issues: parsed.error.issues,
    });
    return;
  }
  const d = parsed.data;
  try {
    const [created] = await db
      .insert(doctorApplications)
      .values({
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
        consentGiven: true,
      })
      .returning({
        id: doctorApplications.id,
        fullName: doctorApplications.fullName,
        verificationStatus: doctorApplications.verificationStatus,
      });

    await logAuditEvent({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'applicant_doctor',
      action: 'doctor_application_submitted',
      entityType: 'doctor_application',
      entityId: created.id,
      details: `Medical partner application received (${d.specialization}, ${d.city})`,
    });

    res.status(201).json({ application: created });
  } catch (error) {
    console.error('Failed to submit doctor application:', error);
    res.status(500).json({ error: 'Unable to submit your application right now.' });
  }
});

app.post('/api/nurse-applications', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = nurseApplicationSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check all required fields.',
      issues: parsed.error.issues,
    });
    return;
  }
  const d = parsed.data;
  try {
    const [created] = await db
      .insert(nurseApplications)
      .values({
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
        consentGiven: true,
      })
      .returning({
        id: nurseApplications.id,
        fullName: nurseApplications.fullName,
        verificationStatus: nurseApplications.verificationStatus,
        onboardingStep: nurseApplications.onboardingStep,
      });

    await logAuditEvent({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'applicant_nurse',
      action: 'nurse_application_submitted',
      entityType: 'nurse_application',
      entityId: created.id,
      details: `Nurse recruitment application received (${d.city})`,
    });

    res.status(201).json({ application: created });
  } catch (error) {
    console.error('Failed to submit nurse application:', error);
    res.status(500).json({ error: 'Unable to submit your application right now.' });
  }
});

app.post('/api/partner-enquiries', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = partnerEnquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check all required fields.',
      issues: parsed.error.issues,
    });
    return;
  }
  const d = parsed.data;
  try {
    const [created] = await db
      .insert(partnerEnquiries)
      .values({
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
      })
      .returning({
        id: partnerEnquiries.id,
        organizationName: partnerEnquiries.organizationName,
      });

    await logAuditEvent({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'guest_partner',
      action: 'partner_enquiry_submitted',
      entityType: 'partner_enquiry',
      entityId: created.id,
      details: `Partnership enquiry from ${d.organizationType} in ${d.city}`,
    });

    res.status(201).json({ enquiry: created });
  } catch (error) {
    console.error('Failed to submit partner enquiry:', error);
    res.status(500).json({ error: 'Unable to submit your enquiry right now.' });
  }
});

app.post('/api/contact-enquiries', optionalAuth, async (req: AuthRequest, res: Response) => {
  const parsed = contactEnquirySchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Please check all required fields.',
      issues: parsed.error.issues,
    });
    return;
  }
  const d = parsed.data;
  try {
    const [created] = await db
      .insert(contactEnquiries)
      .values({
        fullName: d.fullName,
        phone: d.phone || null,
        email: d.email,
        subject: d.subject,
        category: d.category,
        message: d.message,
        leadStatus: 'new',
      })
      .returning({ id: contactEnquiries.id });

    await logAuditEvent({
      actorUid: req.dbUser?.uid ?? null,
      actorEmail: req.dbUser?.email ?? d.email,
      actorRole: req.dbUser?.role ?? 'guest',
      action: 'contact_enquiry_submitted',
      entityType: 'contact_enquiry',
      entityId: created.id,
      details: `Contact enquiry submitted (${d.category})`,
    });

    res.status(201).json({ enquiry: created });
  } catch (error) {
    console.error('Failed to submit contact enquiry:', error);
    res.status(500).json({ error: 'Unable to send your message right now.' });
  }
});

// ---------------------------------------------------------------------------
// Authenticated User / Patient Portal Routes
// ---------------------------------------------------------------------------
app.get('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  res.json({ user: req.dbUser });
});

app.patch('/api/me', requireAuth, async (req: AuthRequest, res: Response) => {
  const displayName = typeof req.body?.displayName === 'string' ? req.body.displayName.trim().slice(0, 120) : undefined;
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 25) : undefined;
  const city = typeof req.body?.city === 'string' ? req.body.city.trim().slice(0, 100) : undefined;
  try {
    const [updated] = await db
      .update(users)
      .set({
        ...(displayName !== undefined ? { displayName } : {}),
        ...(phone !== undefined ? { phone } : {}),
        ...(city !== undefined ? { city } : {}),
        updatedAt: new Date(),
      })
      .where(eq(users.id, req.dbUser!.id))
      .returning();
    res.json({ user: updated });
  } catch (error) {
    console.error('Failed to update profile:', error);
    res.status(500).json({ error: 'Unable to update profile.' });
  }
});

app.get('/api/portal/overview', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const dbUser = req.dbUser!;
    const [appointments, reports, doctorApp, nurseApp] = await Promise.all([
      db
        .select({
          id: screeningRequests.id,
          referenceCode: screeningRequests.referenceCode,
          preferredDate: screeningRequests.preferredDate,
          preferredSlot: screeningRequests.preferredSlot,
          screeningType: screeningRequests.screeningType,
          city: screeningRequests.city,
          addressArea: screeningRequests.addressArea,
          status: screeningRequests.status,
          followUpDate: screeningRequests.followUpDate,
          assignedDoctorId: screeningRequests.assignedDoctorId,
          assignedNurseId: screeningRequests.assignedNurseId,
          createdAt: screeningRequests.createdAt,
        })
        .from(screeningRequests)
        .where(eq(screeningRequests.patientUserId, dbUser.id))
        .orderBy(desc(screeningRequests.createdAt)),
      db
        .select({
          id: patientReports.id,
          appointmentId: patientReports.appointmentId,
          fileId: patientReports.fileId,
          summaryTitle: patientReports.summaryTitle,
          clinicalGuidance: patientReports.clinicalGuidance,
          reviewedByDoctor: patientReports.reviewedByDoctor,
          followUpRequired: patientReports.followUpRequired,
          followUpNote: patientReports.followUpNote,
          releasedAt: patientReports.releasedAt,
        })
        .from(patientReports)
        .where(eq(patientReports.patientUserId, dbUser.id))
        .orderBy(desc(patientReports.releasedAt)),
      db
        .select({
          id: doctorApplications.id,
          fullName: doctorApplications.fullName,
          specialization: doctorApplications.specialization,
          verificationStatus: doctorApplications.verificationStatus,
          createdAt: doctorApplications.createdAt,
        })
        .from(doctorApplications)
        .where(eq(doctorApplications.userId, dbUser.id))
        .orderBy(desc(doctorApplications.createdAt))
        .limit(1),
      db
        .select({
          id: nurseApplications.id,
          fullName: nurseApplications.fullName,
          verificationStatus: nurseApplications.verificationStatus,
          onboardingStep: nurseApplications.onboardingStep,
          serviceArea: nurseApplications.serviceArea,
          createdAt: nurseApplications.createdAt,
        })
        .from(nurseApplications)
        .where(eq(nurseApplications.userId, dbUser.id))
        .orderBy(desc(nurseApplications.createdAt))
        .limit(1),
    ]);

    res.json({
      user: dbUser,
      appointments,
      reports,
      doctorApplication: doctorApp[0] ?? null,
      nurseApplication: nurseApp[0] ?? null,
    });
  } catch (error) {
    console.error('Failed to load portal overview:', error);
    res.status(500).json({ error: 'Unable to load portal data.' });
  }
});

// ---------------------------------------------------------------------------
// Protected Super Admin Dashboard Routes
// ---------------------------------------------------------------------------
const adminOnly = [requireAuth, requireRole('super_admin')] as const;

app.get('/api/admin/overview', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    const [
      screeningCounts,
      doctorCount,
      nurseCount,
      partnerCount,
      contactCount,
      recentAudit,
    ] = await Promise.all([
      db
        .select({
          total: sql<number>`count(*)::int`,
          pending: sql<number>`count(*) filter (where ${screeningRequests.status} = 'pending')::int`,
          confirmed: sql<number>`count(*) filter (where ${screeningRequests.status} in ('confirmed','assigned','sample_collected','lab_processing','doctor_review','follow_up_scheduled'))::int`,
          completed: sql<number>`count(*) filter (where ${screeningRequests.status} = 'completed')::int`,
        })
        .from(screeningRequests),
      db.select({ count: sql<number>`count(*)::int` }).from(doctorApplications),
      db.select({ count: sql<number>`count(*)::int` }).from(nurseApplications),
      db.select({ count: sql<number>`count(*)::int` }).from(partnerEnquiries),
      db.select({ count: sql<number>`count(*)::int` }).from(contactEnquiries),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(15),
    ]);

    const sc = screeningCounts[0] || { total: 0, pending: 0, confirmed: 0, completed: 0 };
    const totalEnquiries = Number(sc.total) + Number(partnerCount[0]?.count || 0) + Number(contactCount[0]?.count || 0);

    res.json({
      metrics: {
        totalEnquiries,
        screeningRequests: Number(sc.total),
        pendingAppointments: Number(sc.pending),
        confirmedAppointments: Number(sc.confirmed),
        completedAppointments: Number(sc.completed),
        doctorApplications: Number(doctorCount[0]?.count || 0),
        nurseApplications: Number(nurseCount[0]?.count || 0),
        partnerEnquiries: Number(partnerCount[0]?.count || 0),
        contactEnquiries: Number(contactCount[0]?.count || 0),
      },
      recentAudit,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load dashboard metrics.' });
  }
});

// Patient / Screening Appointments Management
app.get('/api/admin/screenings', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(screeningRequests)
      .orderBy(desc(screeningRequests.createdAt));
    res.json({ screenings: rows });
  } catch (error) {
    console.error('Failed to list screening requests:', error);
    res.status(500).json({ error: 'Unable to load screening requests.' });
  }
});

app.patch('/api/admin/screenings/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid appointment ID.' });
    return;
  }
  const allowedStatuses = new Set([
    'pending',
    'confirmed',
    'assigned',
    'sample_collected',
    'lab_processing',
    'doctor_review',
    'completed',
    'follow_up_scheduled',
    'cancelled',
  ]);
  const status = typeof req.body?.status === 'string' ? req.body.status : undefined;
  if (status && !allowedStatuses.has(status)) {
    res.status(400).json({ error: 'Invalid appointment status.' });
    return;
  }
  const assignedNurseId =
    req.body?.assignedNurseId === null || req.body?.assignedNurseId === ''
      ? null
      : req.body?.assignedNurseId !== undefined
        ? parseId(String(req.body.assignedNurseId))
        : undefined;
  const assignedDoctorId =
    req.body?.assignedDoctorId === null || req.body?.assignedDoctorId === ''
      ? null
      : req.body?.assignedDoctorId !== undefined
        ? parseId(String(req.body.assignedDoctorId))
        : undefined;
  const followUpDate = typeof req.body?.followUpDate === 'string' ? req.body.followUpDate.trim().slice(0, 30) : undefined;
  const internalCoordinationNote =
    typeof req.body?.internalCoordinationNote === 'string'
      ? req.body.internalCoordinationNote.trim().slice(0, 1000)
      : undefined;

  try {
    const [updated] = await db
      .update(screeningRequests)
      .set({
        ...(status ? { status } : {}),
        ...(assignedNurseId !== undefined ? { assignedNurseId } : {}),
        ...(assignedDoctorId !== undefined ? { assignedDoctorId } : {}),
        ...(followUpDate !== undefined ? { followUpDate: followUpDate || null } : {}),
        ...(internalCoordinationNote !== undefined ? { internalCoordinationNote: internalCoordinationNote || null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(screeningRequests.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    await logAuditEvent({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'screening_updated',
      entityType: 'screening_request',
      entityId: id,
      details: `Updated ${updated.referenceCode} status=${updated.status}`,
    });

    res.json({ screening: updated });
  } catch (error) {
    console.error('Failed to update screening request:', error);
    res.status(500).json({ error: 'Unable to update appointment.' });
  }
});

// Doctor Applications Management
app.get('/api/admin/doctors', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(doctorApplications)
      .orderBy(desc(doctorApplications.createdAt));
    res.json({ doctors: rows });
  } catch (error) {
    console.error('Failed to list doctor applications:', error);
    res.status(500).json({ error: 'Unable to load doctor applications.' });
  }
});

app.patch('/api/admin/doctors/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid doctor ID.' });
    return;
  }
  const allowed = new Set(['applicant', 'under_review', 'verified', 'rejected', 'inactive']);
  const verificationStatus = typeof req.body?.verificationStatus === 'string' ? req.body.verificationStatus : undefined;
  if (verificationStatus && !allowed.has(verificationStatus)) {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }
  const internalNotes =
    typeof req.body?.internalNotes === 'string' ? req.body.internalNotes.trim().slice(0, 1000) : undefined;

  try {
    const [updated] = await db
      .update(doctorApplications)
      .set({
        ...(verificationStatus ? { verificationStatus } : {}),
        ...(internalNotes !== undefined ? { internalNotes: internalNotes || null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(doctorApplications.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Doctor application not found.' });
      return;
    }

    if (verificationStatus === 'verified' && updated.userId) {
      await db
        .update(users)
        .set({ role: 'doctor', updatedAt: new Date() })
        .where(and(eq(users.id, updated.userId), sql`${users.role} != 'super_admin'`));
    }

    await logAuditEvent({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'doctor_verification_updated',
      entityType: 'doctor_application',
      entityId: id,
      details: `Doctor status changed to ${updated.verificationStatus}`,
    });

    res.json({ doctor: updated });
  } catch (error) {
    console.error('Failed to update doctor application:', error);
    res.status(500).json({ error: 'Unable to update doctor record.' });
  }
});

// Nurse Applications Management
app.get('/api/admin/nurses', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db
      .select()
      .from(nurseApplications)
      .orderBy(desc(nurseApplications.createdAt));
    res.json({ nurses: rows });
  } catch (error) {
    console.error('Failed to list nurse applications:', error);
    res.status(500).json({ error: 'Unable to load nurse applications.' });
  }
});

app.patch('/api/admin/nurses/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid nurse ID.' });
    return;
  }
  const allowedStatus = new Set(['applicant', 'under_review', 'verified', 'onboarding', 'authorized', 'rejected', 'inactive']);
  const allowedStep = new Set(['apply', 'verify_credentials', 'role_training', 'supervised_start', 'authorized']);
  const verificationStatus = typeof req.body?.verificationStatus === 'string' ? req.body.verificationStatus : undefined;
  const onboardingStep = typeof req.body?.onboardingStep === 'string' ? req.body.onboardingStep : undefined;
  const serviceArea = typeof req.body?.serviceArea === 'string' ? req.body.serviceArea.trim().slice(0, 200) : undefined;
  const availability = typeof req.body?.availability === 'string' ? req.body.availability.trim().slice(0, 160) : undefined;
  const internalNotes =
    typeof req.body?.internalNotes === 'string' ? req.body.internalNotes.trim().slice(0, 1000) : undefined;

  if (verificationStatus && !allowedStatus.has(verificationStatus)) {
    res.status(400).json({ error: 'Invalid verification status.' });
    return;
  }
  if (onboardingStep && !allowedStep.has(onboardingStep)) {
    res.status(400).json({ error: 'Invalid onboarding step.' });
    return;
  }

  try {
    const [updated] = await db
      .update(nurseApplications)
      .set({
        ...(verificationStatus ? { verificationStatus } : {}),
        ...(onboardingStep ? { onboardingStep } : {}),
        ...(serviceArea ? { serviceArea } : {}),
        ...(availability ? { availability } : {}),
        ...(internalNotes !== undefined ? { internalNotes: internalNotes || null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(nurseApplications.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Nurse application not found.' });
      return;
    }

    if (verificationStatus === 'authorized' && updated.userId) {
      await db
        .update(users)
        .set({ role: 'nurse', updatedAt: new Date() })
        .where(and(eq(users.id, updated.userId), sql`${users.role} != 'super_admin'`));
    }

    await logAuditEvent({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'nurse_verification_updated',
      entityType: 'nurse_application',
      entityId: id,
      details: `Nurse status=${updated.verificationStatus} onboarding=${updated.onboardingStep}`,
    });

    res.json({ nurse: updated });
  } catch (error) {
    console.error('Failed to update nurse application:', error);
    res.status(500).json({ error: 'Unable to update nurse record.' });
  }
});

// Services Management
app.get('/api/admin/services', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureDefaultsSeeded();
    const rows = await db
      .select()
      .from(services)
      .orderBy(asc(services.displayOrder), asc(services.id));
    res.json({ services: rows });
  } catch (error) {
    console.error('Failed to list services:', error);
    res.status(500).json({ error: 'Unable to load services.' });
  }
});

app.post('/api/admin/services', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = serviceUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data.' });
    return;
  }
  const d = parsed.data;
  try {
    const [created] = await db
      .insert(services)
      .values({
        slug: d.slug,
        title: d.title,
        shortSummary: d.shortSummary,
        description: d.description,
        features: d.features,
        status: d.status,
        phaseLabel: d.phaseLabel || null,
        imageUrl: d.imageUrl || null,
        displayOrder: d.displayOrder,
      })
      .returning();

    await logAuditEvent({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'service_created',
      entityType: 'service',
      entityId: created.id,
      details: `Created service ${created.title} (${created.status})`,
    });

    res.status(201).json({ service: created });
  } catch (error) {
    console.error('Failed to create service:', error);
    res.status(500).json({ error: 'Unable to create service. Ensure slug is unique.' });
  }
});

app.patch('/api/admin/services/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid service ID.' });
    return;
  }
  const parsed = serviceUpsertSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service update.' });
    return;
  }
  try {
    const [updated] = await db
      .update(services)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(services.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Service not found.' });
      return;
    }
    res.json({ service: updated });
  } catch (error) {
    console.error('Failed to update service:', error);
    res.status(500).json({ error: 'Unable to update service.' });
  }
});

// Lead Management (Strictly non-clinical business enquiries!)
app.get('/api/admin/leads', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    const [partners, contacts] = await Promise.all([
      db.select().from(partnerEnquiries).orderBy(desc(partnerEnquiries.createdAt)),
      db.select().from(contactEnquiries).orderBy(desc(contactEnquiries.createdAt)),
    ]);
    res.json({ partnerEnquiries: partners, contactEnquiries: contacts });
  } catch (error) {
    console.error('Failed to list leads:', error);
    res.status(500).json({ error: 'Unable to load business enquiries.' });
  }
});

app.patch('/api/admin/leads/partner/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid enquiry ID.' });
    return;
  }
  const allowed = new Set(['new', 'contacted', 'in_discussion', 'approved', 'closed']);
  const leadStatus = typeof req.body?.leadStatus === 'string' ? req.body.leadStatus : undefined;
  const internalNotes = typeof req.body?.internalNotes === 'string' ? req.body.internalNotes.trim().slice(0, 1000) : undefined;
  if (leadStatus && !allowed.has(leadStatus)) {
    res.status(400).json({ error: 'Invalid lead status.' });
    return;
  }
  try {
    const [updated] = await db
      .update(partnerEnquiries)
      .set({
        ...(leadStatus ? { leadStatus } : {}),
        ...(internalNotes !== undefined ? { internalNotes: internalNotes || null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(partnerEnquiries.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    res.json({ enquiry: updated });
  } catch (error) {
    console.error('Failed to update partner enquiry:', error);
    res.status(500).json({ error: 'Unable to update enquiry.' });
  }
});

app.patch('/api/admin/leads/contact/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid enquiry ID.' });
    return;
  }
  const allowed = new Set(['new', 'in_progress', 'resolved', 'closed']);
  const leadStatus = typeof req.body?.leadStatus === 'string' ? req.body.leadStatus : undefined;
  const internalNotes = typeof req.body?.internalNotes === 'string' ? req.body.internalNotes.trim().slice(0, 1000) : undefined;
  if (leadStatus && !allowed.has(leadStatus)) {
    res.status(400).json({ error: 'Invalid lead status.' });
    return;
  }
  try {
    const [updated] = await db
      .update(contactEnquiries)
      .set({
        ...(leadStatus ? { leadStatus } : {}),
        ...(internalNotes !== undefined ? { internalNotes: internalNotes || null } : {}),
        updatedAt: new Date(),
      })
      .where(eq(contactEnquiries.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    res.json({ enquiry: updated });
  } catch (error) {
    console.error('Failed to update contact enquiry:', error);
    res.status(500).json({ error: 'Unable to update enquiry.' });
  }
});

app.get('/api/admin/leads/export.csv', ...adminOnly, async (req: AuthRequest, res: Response) => {
  try {
    const [partners, contacts] = await Promise.all([
      db.select().from(partnerEnquiries).orderBy(desc(partnerEnquiries.createdAt)),
      db.select().from(contactEnquiries).orderBy(desc(contactEnquiries.createdAt)),
    ]);

    const lines = [
      ['Type', 'Name / Organization', 'Category', 'City', 'Email', 'Phone', 'Status', 'Created At'].map(csvEscape).join(','),
      ...partners.map((p) =>
        ['Partner Enquiry', p.organizationName, p.organizationType, p.city, p.email, p.phone, p.leadStatus, p.createdAt.toISOString()]
          .map(csvEscape)
          .join(','),
      ),
      ...contacts.map((c) =>
        ['Contact Enquiry', c.fullName, c.category, '', c.email, c.phone ?? '', c.leadStatus, c.createdAt.toISOString()]
          .map(csvEscape)
          .join(','),
      ),
    ];

    await logAuditEvent({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'business_leads_exported',
      entityType: 'export',
      details: `Exported ${partners.length + contacts.length} non-clinical business enquiries`,
    });

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="cervicare-business-enquiries.csv"');
    res.send(lines.join('\n'));
  } catch (error) {
    console.error('CSV export failed:', error);
    res.status(500).json({ error: 'Unable to export enquiries.' });
  }
});

// Website Content Management: Settings, FAQs, Testimonials
app.put('/api/admin/settings/:key', ...adminOnly, async (req: AuthRequest, res: Response) => {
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
  try {
    const [saved] = await db
      .insert(siteSettings)
      .values({ key, value: value as Record<string, unknown>, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: siteSettings.key,
        set: { value: value as Record<string, unknown>, updatedAt: new Date() },
      })
      .returning();

    await logAuditEvent({
      actorUid: req.dbUser!.uid,
      actorEmail: req.dbUser!.email,
      actorRole: req.dbUser!.role,
      action: 'site_settings_updated',
      entityType: 'site_settings',
      entityId: key,
      details: `Updated website setting ${key}`,
    });

    res.json({ setting: saved });
  } catch (error) {
    console.error('Failed to save site settings:', error);
    res.status(500).json({ error: 'Unable to save website settings.' });
  }
});

app.get('/api/admin/faqs', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    await ensureDefaultsSeeded();
    const rows = await db.select().from(faqs).orderBy(asc(faqs.displayOrder), asc(faqs.id));
    res.json({ faqs: rows });
  } catch (error) {
    console.error('Failed to fetch FAQs:', error);
    res.status(500).json({ error: 'Unable to load FAQs.' });
  }
});

app.post('/api/admin/faqs', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = faqUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ entry.' });
    return;
  }
  try {
    const [created] = await db.insert(faqs).values(parsed.data).returning();
    res.status(201).json({ faq: created });
  } catch (error) {
    console.error('Failed to create FAQ:', error);
    res.status(500).json({ error: 'Unable to create FAQ.' });
  }
});

app.patch('/api/admin/faqs/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid FAQ ID.' });
    return;
  }
  const parsed = faqUpsertSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ update.' });
    return;
  }
  try {
    const [updated] = await db
      .update(faqs)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(faqs.id, id))
      .returning();
    if (!updated) {
      res.status(404).json({ error: 'FAQ not found.' });
      return;
    }
    res.json({ faq: updated });
  } catch (error) {
    console.error('Failed to update FAQ:', error);
    res.status(500).json({ error: 'Unable to update FAQ.' });
  }
});

app.delete('/api/admin/faqs/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid FAQ ID.' });
    return;
  }
  try {
    await db.delete(faqs).where(eq(faqs.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Failed to delete FAQ:', error);
    res.status(500).json({ error: 'Unable to delete FAQ.' });
  }
});

app.get('/api/admin/testimonials', ...adminOnly, async (_req: AuthRequest, res: Response) => {
  try {
    const rows = await db.select().from(testimonials).orderBy(desc(testimonials.createdAt));
    res.json({ testimonials: rows });
  } catch (error) {
    console.error('Failed to fetch testimonials:', error);
    res.status(500).json({ error: 'Unable to load testimonials.' });
  }
});

app.post('/api/admin/testimonials', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const parsed = testimonialUpsertSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid testimonial.' });
    return;
  }
  if (parsed.data.isPublished && !parsed.data.consentVerified) {
    res.status(400).json({ error: 'Testimonials can only be published after consent is verified.' });
    return;
  }
  try {
    const [created] = await db.insert(testimonials).values(parsed.data).returning();
    res.status(201).json({ testimonial: created });
  } catch (error) {
    console.error('Failed to create testimonial:', error);
    res.status(500).json({ error: 'Unable to save testimonial.' });
  }
});

app.delete('/api/admin/testimonials/:id', ...adminOnly, async (req: AuthRequest, res: Response) => {
  const id = parseId(req.params['id'] || '');
  if (!id) {
    res.status(400).json({ error: 'Invalid testimonial ID.' });
    return;
  }
  try {
    await db.delete(testimonials).where(eq(testimonials.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Failed to delete testimonial:', error);
    res.status(500).json({ error: 'Unable to delete testimonial.' });
  }
});

// ---------------------------------------------------------------------------
// Multilingual AI Guide Chatbot (Server-Side Gemini Interactions API)
// ---------------------------------------------------------------------------
const chatRequestSchema = z.object({
  language: z.string().trim().max(80).default('auto'),
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1).max(2000),
      }),
    )
    .min(1)
    .max(20),
});

let knowledgeCache: {
  expiresAt: number;
  services: Array<{
    title: string;
    status: string;
    phaseLabel: string | null;
    shortSummary: string;
    features: string[];
  }>;
  faqs: Array<{ question: string; answer: string; category: string }>;
  contactInfo?: Record<string, unknown>;
} | null = null;

async function getChatKnowledge() {
  const now = Date.now();
  if (knowledgeCache && knowledgeCache.expiresAt > now) {
    return knowledgeCache;
  }
  if (!isDatabaseConfigured) {
    knowledgeCache = {
      expiresAt: now + 30_000,
      services: memoryStore.services
        .filter((s) => s.status !== 'disabled')
        .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
        .map(({ title, status, phaseLabel, shortSummary, features }) => ({
          title,
          status,
          phaseLabel,
          shortSummary,
          features,
        })),
      faqs: memoryStore.faqs
        .filter((f) => f.isPublished)
        .sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id)
        .map(({ question, answer, category }) => ({ question, answer, category })),
      contactInfo: memoryStore.siteSettings.find((s) => s.key === 'contact_info')?.value,
    };
    return knowledgeCache;
  }
  await ensureDefaultsSeeded();
  const [serviceRows, faqRows, contactSettingRows] = await Promise.all([
    db
      .select({
        title: services.title,
        status: services.status,
        phaseLabel: services.phaseLabel,
        shortSummary: services.shortSummary,
        features: services.features,
      })
      .from(services)
      .where(sql`${services.status} != 'disabled'`)
      .orderBy(asc(services.displayOrder), asc(services.id)),
    db
      .select({
        question: faqs.question,
        answer: faqs.answer,
        category: faqs.category,
      })
      .from(faqs)
      .where(eq(faqs.isPublished, true))
      .orderBy(asc(faqs.displayOrder), asc(faqs.id)),
    db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, 'contact_info'))
      .limit(1),
  ]);

  knowledgeCache = {
    expiresAt: now + 30_000,
    services: serviceRows,
    faqs: faqRows,
    contactInfo: contactSettingRows[0]?.value,
  };
  return knowledgeCache;
}

app.post('/api/chat', async (req: Request, res: Response) => {
  const parsed = chatRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please enter a valid message.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'The AI assistant is currently unavailable. Please configure GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const { language, messages } = parsed.data;
  const recentMessages = messages.slice(-10);

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  try {
    const knowledge = await getChatKnowledge();
    const systemInstruction = buildCerviCareSystemInstruction(knowledge, language);

    const latestMessage = recentMessages[recentMessages.length - 1];
    const priorHistory = recentMessages.slice(0, -1);

    const promptInput =
      priorHistory.length > 0
        ? [
            'Conversation so far:',
            ...priorHistory.map((m) => `${m.role === 'user' ? 'User' : 'CerviCare Guide'}: ${m.content}`),
            '',
            `Latest user message: ${latestMessage.content}`,
          ].join('\n')
        : latestMessage.content;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders();
    res.write(': connected\n\n');

    const stream = await ai.interactions.create({
      model: CHAT_MODEL,
      input: promptInput,
      system_instruction: systemInstruction,
      generation_config: {
        thinking_level: 'minimal',
      },
      stream: true,
      store: false,
    });

    let emittedAny = false;
    for await (const event of stream) {
      if (clientClosed) break;
      if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
        emittedAny = true;
        res.write(`data: ${JSON.stringify({ text: event.delta.text })}\n\n`);
      }
    }

    if (!clientClosed) {
      if (!emittedAny) {
        const fallback = await ai.interactions.create({
          model: CHAT_MODEL,
          input: promptInput,
          system_instruction: systemInstruction,
          generation_config: { thinking_level: 'minimal' },
          store: false,
        });
        if (fallback.output_text) {
          res.write(`data: ${JSON.stringify({ text: fallback.output_text })}\n\n`);
        }
      }
      res.write('data: [DONE]\n\n');
      res.end();
    }
  } catch (error: unknown) {
    console.error('CerviCare AI chat failed:', error);
    const errObj = error as { status?: number; message?: string };
    const status = typeof errObj?.status === 'number' ? errObj.status : 500;
    let userMessage = 'Unable to reach the CerviCare Guide right now. Please try again in a moment.';
    if (status === 403 || status === 400) {
      userMessage = 'Please check the attached API key in Settings > Secrets.';
    } else if (status === 429) {
      userMessage = 'The assistant is busy right now (quota limit reached). Please try again shortly.';
    }
    if (!res.headersSent) {
      res.status(status >= 400 && status < 600 ? status : 500).json({ error: userMessage });
    } else if (!clientClosed) {
      res.write(`data: ${JSON.stringify({ error: userMessage })}\n\n`);
      res.write('data: [DONE]\n\n');
      res.end();
    }
  }
});

// ---------------------------------------------------------------------------
// Unknown API routes -> 404 JSON
// ---------------------------------------------------------------------------
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'API endpoint not found.' });
});

// ---------------------------------------------------------------------------
// Vite Dev Middleware / Production Static Assets + SPA Fallback
// ---------------------------------------------------------------------------
async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CerviCare server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start CerviCare server:', error);
  process.exit(1);
});
