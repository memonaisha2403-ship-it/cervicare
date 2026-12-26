import { z } from 'zod';

export function isSafeUrl(value?: string | null): boolean {
  if (!value) return true;
  if (value.startsWith('/')) return true;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const screeningRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Please enter your full name').max(120),
  age: z.coerce.number().int().min(18, 'Patients must be at least 18 years old').max(110).optional().nullable(),
  phone: z.string().trim().min(8, 'Please enter a valid contact number').max(25),
  email: z.string().trim().email('Please enter a valid email address').max(160),
  city: z.string().trim().min(2, 'Please enter your city').max(100),
  addressArea: z.string().trim().min(4, 'Please enter your locality or address area').max(250),
  preferredDate: z.string().trim().min(8, 'Please select a preferred date').max(20),
  preferredSlot: z.string().trim().min(2, 'Please select a time slot').max(60),
  screeningType: z.string().trim().min(2).max(120).default('HPV / Cervical Health Screening Coordination'),
  consentGiven: z.literal(true, {
    message: 'Informed consent acknowledgement is required to submit a request.',
  }),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const doctorApplicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  specialization: z.string().trim().min(2, 'Specialization is required').max(120),
  registrationNumber: z.string().trim().min(2, 'Medical registration number is required').max(80),
  registeringCouncil: z.string().trim().max(120).optional().nullable(),
  qualification: z.string().trim().min(2, 'Qualification is required').max(160),
  yearsExperience: z.coerce.number().int().min(0).max(70),
  clinicHospitalName: z.string().trim().min(2, 'Clinic or hospital name is required').max(160),
  city: z.string().trim().min(2, 'City is required').max(100),
  phone: z.string().trim().min(8, 'Valid phone number is required').max(25),
  email: z.string().trim().email('Valid email address is required').max(160),
  partnershipType: z.string().trim().min(2, 'Select preferred partnership type').max(140),
  credentialFileId: z.coerce.number().int().positive().optional().nullable(),
  consentGiven: z.literal(true, {
    message: 'Please acknowledge the verification terms to apply.',
  }),
});

export const nurseApplicationSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  gender: z.string().trim().min(2, 'Gender is required').max(40),
  qualification: z.string().trim().min(2, 'Qualification is required').max(160),
  registrationNumber: z.string().trim().max(80).optional().nullable(),
  yearsExperience: z.coerce.number().int().min(0).max(60),
  city: z.string().trim().min(2, 'Current city is required').max(100),
  serviceArea: z.string().trim().min(2, 'Service area is required').max(200),
  languages: z.string().trim().max(160).optional().nullable(),
  phone: z.string().trim().min(8, 'Valid contact number is required').max(25),
  email: z.string().trim().email('Valid email address is required').max(160),
  availability: z.string().trim().min(2, 'Availability is required').max(160),
  resumeFileId: z.coerce.number().int().positive().optional().nullable(),
  certificateFileId: z.coerce.number().int().positive().optional().nullable(),
  consentGiven: z.literal(true, {
    message: 'Please acknowledge credential verification and onboarding terms.',
  }),
});

export const partnerEnquirySchema = z.object({
  organizationName: z.string().trim().min(2, 'Organization name is required').max(160),
  organizationType: z.string().trim().min(2, 'Select organization type').max(80),
  contactName: z.string().trim().min(2, 'Contact person name is required').max(120),
  designation: z.string().trim().max(100).optional().nullable(),
  city: z.string().trim().min(2, 'City is required').max(100),
  phone: z.string().trim().min(8, 'Valid phone number is required').max(25),
  email: z.string().trim().email('Valid email address is required').max(160),
  collaborationAreas: z.string().trim().min(2, 'Please describe areas of collaboration').max(250),
  message: z.string().trim().max(1500).optional().nullable(),
});

export const contactEnquirySchema = z.object({
  fullName: z.string().trim().min(2, 'Name is required').max(120),
  phone: z.string().trim().max(25).optional().nullable(),
  email: z.string().trim().email('Valid email address is required').max(160),
  subject: z.string().trim().min(2, 'Subject is required').max(160),
  category: z.string().trim().min(2).max(60).default('General'),
  message: z.string().trim().min(5, 'Please include a short message').max(2000),
});

export const serviceUpsertSchema = z.object({
  slug: z.string().trim().min(2).max(80).regex(/^[a-z0-9-]+$/, 'Slug must be lowercase letters, numbers, and hyphens'),
  title: z.string().trim().min(2).max(140),
  shortSummary: z.string().trim().min(5).max(300),
  description: z.string().trim().min(10).max(2500),
  features: z.array(z.string().trim().min(1).max(160)).default([]),
  status: z.enum(['active', 'upcoming', 'disabled']),
  phaseLabel: z.string().trim().max(80).optional().nullable(),
  imageUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine((v) => isSafeUrl(v), 'Image URL must use https, http, or a relative path'),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
});

export const faqUpsertSchema = z.object({
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(10).max(2000),
  category: z.string().trim().min(2).max(60).default('Screening'),
  displayOrder: z.coerce.number().int().min(0).max(999).default(0),
  isPublished: z.boolean().default(true),
});

export const testimonialUpsertSchema = z.object({
  authorName: z.string().trim().min(2).max(120),
  authorRole: z.string().trim().min(2).max(120),
  organization: z.string().trim().max(140).optional().nullable(),
  quote: z.string().trim().min(10).max(1000),
  consentVerified: z.boolean(),
  isPublished: z.boolean(),
});

export function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  const sanitized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  return `"${sanitized.replace(/"/g, '""')}"`;
}
