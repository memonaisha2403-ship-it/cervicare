import {
  boolean,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name'),
  role: text('role').notNull().default('patient'), // super_admin | doctor | nurse | patient | partner
  phone: text('phone'),
  city: text('city'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  shortSummary: text('short_summary').notNull(),
  description: text('description').notNull(),
  features: jsonb('features').$type<string[]>().notNull().default([]),
  status: text('status').notNull().default('upcoming'), // active | upcoming | disabled
  phaseLabel: text('phase_label'),
  imageUrl: text('image_url'),
  displayOrder: integer('display_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const faqs = pgTable('faqs', {
  id: serial('id').primaryKey(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  category: text('category').notNull().default('Screening'),
  displayOrder: integer('display_order').notNull().default(0),
  isPublished: boolean('is_published').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  key: text('key').notNull().unique(),
  value: jsonb('value').$type<Record<string, unknown>>().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const uploadedFiles = pgTable('uploaded_files', {
  id: serial('id').primaryKey(),
  storedName: text('stored_name').notNull().unique(),
  originalName: text('original_name').notNull(),
  mimeType: text('mime_type').notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  ownerUid: text('owner_uid'),
  category: text('category').notNull(), // doctor_credential | nurse_resume | nurse_certificate | service_image | patient_report | site_media
  isPublic: boolean('is_public').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const doctorApplications = pgTable('doctor_applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  fullName: text('full_name').notNull(),
  specialization: text('specialization').notNull(),
  registrationNumber: text('registration_number').notNull(),
  registeringCouncil: text('registering_council'),
  qualification: text('qualification').notNull(),
  yearsExperience: integer('years_experience').notNull(),
  clinicHospitalName: text('clinic_hospital_name').notNull(),
  city: text('city').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  partnershipType: text('partnership_type').notNull(),
  credentialFileId: integer('credential_file_id').references(() => uploadedFiles.id, { onDelete: 'set null' }),
  verificationStatus: text('verification_status').notNull().default('applicant'), // applicant | under_review | verified | rejected | inactive
  internalNotes: text('internal_notes'),
  consentGiven: boolean('consent_given').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const nurseApplications = pgTable('nurse_applications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id, { onDelete: 'set null' }),
  fullName: text('full_name').notNull(),
  gender: text('gender').notNull(),
  qualification: text('qualification').notNull(),
  registrationNumber: text('registration_number'),
  yearsExperience: integer('years_experience').notNull(),
  city: text('city').notNull(),
  serviceArea: text('service_area').notNull(),
  languages: text('languages'),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  availability: text('availability').notNull(),
  resumeFileId: integer('resume_file_id').references(() => uploadedFiles.id, { onDelete: 'set null' }),
  certificateFileId: integer('certificate_file_id').references(() => uploadedFiles.id, { onDelete: 'set null' }),
  verificationStatus: text('verification_status').notNull().default('applicant'), // applicant | under_review | verified | onboarding | authorized | rejected | inactive
  onboardingStep: text('onboarding_step').notNull().default('apply'), // apply | verify_credentials | role_training | supervised_start | authorized
  internalNotes: text('internal_notes'),
  consentGiven: boolean('consent_given').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const screeningRequests = pgTable('screening_requests', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  patientUserId: integer('patient_user_id').references(() => users.id, { onDelete: 'set null' }),
  fullName: text('full_name').notNull(),
  age: integer('age'),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  city: text('city').notNull(),
  addressArea: text('address_area').notNull(),
  preferredDate: text('preferred_date').notNull(),
  preferredSlot: text('preferred_slot').notNull(),
  screeningType: text('screening_type').notNull(),
  consentGiven: boolean('consent_given').notNull().default(false),
  consentTimestamp: timestamp('consent_timestamp').defaultNow().notNull(),
  notes: text('notes'),
  status: text('status').notNull().default('pending'), // pending | confirmed | assigned | sample_collected | lab_processing | doctor_review | completed | follow_up_scheduled | cancelled
  assignedNurseId: integer('assigned_nurse_id').references(() => nurseApplications.id, { onDelete: 'set null' }),
  assignedDoctorId: integer('assigned_doctor_id').references(() => doctorApplications.id, { onDelete: 'set null' }),
  followUpDate: text('follow_up_date'),
  internalCoordinationNote: text('internal_coordination_note'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const patientReports = pgTable('patient_reports', {
  id: serial('id').primaryKey(),
  appointmentId: integer('appointment_id')
    .references(() => screeningRequests.id, { onDelete: 'cascade' })
    .notNull(),
  patientUserId: integer('patient_user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull(),
  fileId: integer('file_id').references(() => uploadedFiles.id, { onDelete: 'set null' }),
  summaryTitle: text('summary_title').notNull(),
  clinicalGuidance: text('clinical_guidance'),
  reviewedByDoctor: text('reviewed_by_doctor'),
  followUpRequired: boolean('follow_up_required').notNull().default(false),
  followUpNote: text('follow_up_note'),
  releasedAt: timestamp('released_at').defaultNow().notNull(),
});

export const partnerEnquiries = pgTable('partner_enquiries', {
  id: serial('id').primaryKey(),
  organizationName: text('organization_name').notNull(),
  organizationType: text('organization_type').notNull(),
  contactName: text('contact_name').notNull(),
  designation: text('designation'),
  city: text('city').notNull(),
  phone: text('phone').notNull(),
  email: text('email').notNull(),
  collaborationAreas: text('collaboration_areas').notNull(),
  message: text('message'),
  leadStatus: text('lead_status').notNull().default('new'), // new | contacted | in_discussion | approved | closed
  internalNotes: text('internal_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const contactEnquiries = pgTable('contact_enquiries', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  phone: text('phone'),
  email: text('email').notNull(),
  subject: text('subject').notNull(),
  category: text('category').notNull().default('General'),
  message: text('message').notNull(),
  leadStatus: text('lead_status').notNull().default('new'), // new | in_progress | resolved | closed
  internalNotes: text('internal_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  authorName: text('author_name').notNull(),
  authorRole: text('author_role').notNull(),
  organization: text('organization'),
  quote: text('quote').notNull(),
  consentVerified: boolean('consent_verified').notNull().default(false),
  isPublished: boolean('is_published').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: serial('id').primaryKey(),
  actorUid: text('actor_uid'),
  actorEmail: text('actor_email'),
  actorRole: text('actor_role'),
  action: text('action').notNull(),
  entityType: text('entity_type').notNull(),
  entityId: text('entity_id'),
  details: text('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
