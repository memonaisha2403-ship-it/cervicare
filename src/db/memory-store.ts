import { DEFAULT_FAQS, DEFAULT_SERVICES, DEFAULT_SETTINGS } from './defaults.ts';

export interface MemoryUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  phone: string | null;
  city: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryService {
  id: number;
  slug: string;
  title: string;
  shortSummary: string;
  description: string;
  features: string[];
  status: string;
  phaseLabel: string | null;
  imageUrl: string | null;
  displayOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryFaq {
  id: number;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isPublished: boolean;
  updatedAt: Date;
}

export interface MemorySiteSetting {
  id: number;
  key: string;
  value: Record<string, unknown>;
  updatedAt: Date;
}

export interface MemoryUploadedFile {
  id: number;
  storedName: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  ownerUid: string | null;
  category: string;
  isPublic: boolean;
  createdAt: Date;
}

export interface MemoryDoctorApplication {
  id: number;
  userId: number | null;
  fullName: string;
  specialization: string;
  registrationNumber: string;
  registeringCouncil: string | null;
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
  consentGiven: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryNurseApplication {
  id: number;
  userId: number | null;
  fullName: string;
  gender: string;
  qualification: string;
  registrationNumber: string | null;
  yearsExperience: number;
  city: string;
  serviceArea: string;
  languages: string | null;
  phone: string;
  email: string;
  availability: string;
  resumeFileId: number | null;
  certificateFileId: number | null;
  verificationStatus: string;
  onboardingStep: string;
  internalNotes: string | null;
  consentGiven: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryScreeningRequest {
  id: number;
  referenceCode: string;
  patientUserId: number | null;
  fullName: string;
  age: number | null;
  phone: string;
  email: string;
  city: string;
  addressArea: string;
  preferredDate: string;
  preferredSlot: string;
  screeningType: string;
  consentGiven: boolean;
  consentTimestamp: Date;
  notes: string | null;
  status: string;
  assignedNurseId: number | null;
  assignedDoctorId: number | null;
  followUpDate: string | null;
  internalCoordinationNote: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryPatientReport {
  id: number;
  appointmentId: number;
  patientUserId: number;
  fileId: number | null;
  summaryTitle: string;
  clinicalGuidance: string | null;
  reviewedByDoctor: string | null;
  followUpRequired: boolean;
  followUpNote: string | null;
  releasedAt: Date;
}

export interface MemoryPartnerEnquiry {
  id: number;
  organizationName: string;
  organizationType: string;
  contactName: string;
  designation: string | null;
  city: string;
  phone: string;
  email: string;
  collaborationAreas: string;
  message: string | null;
  leadStatus: string;
  internalNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryContactEnquiry {
  id: number;
  fullName: string;
  phone: string | null;
  email: string;
  subject: string;
  category: string;
  message: string;
  leadStatus: string;
  internalNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemoryTestimonial {
  id: number;
  authorName: string;
  authorRole: string;
  organization: string | null;
  quote: string;
  consentVerified: boolean;
  isPublished: boolean;
  createdAt: Date;
}

export interface MemoryAuditLog {
  id: number;
  actorUid: string | null;
  actorEmail: string | null;
  actorRole: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  createdAt: Date;
}

const now = () => new Date();

let seq = {
  users: 1,
  services: DEFAULT_SERVICES.length + 1,
  faqs: DEFAULT_FAQS.length + 1,
  settings: DEFAULT_SETTINGS.length + 1,
  files: 1,
  doctors: 1,
  nurses: 1,
  screenings: 1,
  reports: 1,
  partners: 1,
  contacts: 1,
  testimonials: 1,
  audit: 1,
};

export const memoryStore = {
  users: [] as MemoryUser[],
  services: DEFAULT_SERVICES.map((s, idx) => ({
    ...s,
    id: idx + 1,
    features: [...s.features],
    createdAt: now(),
    updatedAt: now(),
  })) as MemoryService[],
  faqs: DEFAULT_FAQS.map((f, idx) => ({
    ...f,
    id: idx + 1,
    isPublished: true,
    updatedAt: now(),
  })) as MemoryFaq[],
  siteSettings: DEFAULT_SETTINGS.map((s, idx) => ({
    id: idx + 1,
    key: s.key,
    value: { ...s.value },
    updatedAt: now(),
  })) as MemorySiteSetting[],
  uploadedFiles: [] as MemoryUploadedFile[],
  doctorApplications: [] as MemoryDoctorApplication[],
  nurseApplications: [] as MemoryNurseApplication[],
  screeningRequests: [] as MemoryScreeningRequest[],
  patientReports: [] as MemoryPatientReport[],
  partnerEnquiries: [] as MemoryPartnerEnquiry[],
  contactEnquiries: [] as MemoryContactEnquiry[],
  testimonials: [] as MemoryTestimonial[],
  auditLogs: [] as MemoryAuditLog[],

  nextId(table: keyof typeof seq): number {
    return seq[table]++;
  },

  upsertUser(uid: string, email: string, displayName?: string | null, forceRole?: string): MemoryUser {
    const existing = this.users.find((u) => u.uid === uid);
    if (existing) {
      existing.email = email;
      if (displayName) existing.displayName = displayName;
      if (forceRole === 'super_admin') existing.role = 'super_admin';
      existing.updatedAt = now();
      return existing;
    }
    const created: MemoryUser = {
      id: this.nextId('users'),
      uid,
      email,
      displayName: displayName ?? null,
      role: forceRole ?? 'patient',
      phone: null,
      city: null,
      createdAt: now(),
      updatedAt: now(),
    };
    this.users.push(created);
    return created;
  },

  addAudit(params: {
    actorUid?: string | null;
    actorEmail?: string | null;
    actorRole?: string | null;
    action: string;
    entityType: string;
    entityId?: string | number | null;
    details?: string;
  }) {
    this.auditLogs.push({
      id: this.nextId('audit'),
      actorUid: params.actorUid ?? null,
      actorEmail: params.actorEmail ?? null,
      actorRole: params.actorRole ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId !== undefined && params.entityId !== null ? String(params.entityId) : null,
      details: params.details ?? null,
      createdAt: now(),
    });
  },
};
