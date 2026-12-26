import { sql } from 'drizzle-orm';
import { db } from './index.ts';
import { auditLogs, faqs, services, siteSettings, users } from './schema.ts';

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  forceRole?: string,
) {
  try {
    const [existing] = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName: displayName ?? null,
        role: forceRole ?? 'patient',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email,
          ...(displayName ? { displayName } : {}),
          ...(forceRole === 'super_admin' ? { role: 'super_admin' } : {}),
          updatedAt: new Date(),
        },
      })
      .returning();
    return existing;
  } catch (error) {
    console.error('Database user upsert failed:', error);
    throw new Error('Unable to sync user profile.', { cause: error });
  }
}

export async function logAuditEvent(params: {
  actorUid?: string | null;
  actorEmail?: string | null;
  actorRole?: string | null;
  action: string;
  entityType: string;
  entityId?: string | number | null;
  details?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      actorUid: params.actorUid ?? null,
      actorEmail: params.actorEmail ?? null,
      actorRole: params.actorRole ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId !== undefined && params.entityId !== null ? String(params.entityId) : null,
      details: params.details ?? null,
    });
  } catch (error) {
    console.error('Audit log write failed:', error);
  }
}

const DEFAULT_SERVICES = [
  {
    slug: 'cervical-health-screening',
    title: "Women's Cervical Health Screening",
    shortSummary: 'Home-based appointment coordination with trained female healthcare professionals and qualified diagnostic partners.',
    description:
      'Our flagship preventive care initiative coordinates convenient, confidential home visits by appropriately trained female healthcare professionals. Samples are collected with informed consent under applicable clinical protocols, processed by authorized diagnostic laboratories, and made available for review by qualified doctors such as gynecologists.',
    features: [
      'Home-based appointment coordination',
      'Female healthcare professional network',
      'Informed consent and protocol-based sample collection',
      'Authorized diagnostic laboratory coordination',
      'Gynecologist consultation and review partnerships',
      'Patient follow-up and referral coordination',
    ],
    status: 'active',
    phaseLabel: 'Phase 1 · Current Focus',
    imageUrl: null,
    displayOrder: 1,
  },
  {
    slug: 'home-blood-sample-collection',
    title: 'Home Blood Sample Collection',
    shortSummary: 'Planned home phlebotomy and routine diagnostic blood test coordination with partner laboratories.',
    description:
      'Planned expansion enabling women and families to request routine blood testing from home through qualified diagnostic laboratory partners. Availability will be announced after partner agreements and operational readiness are completed.',
    features: [
      'Routine blood testing coordination',
      'Authorized diagnostic laboratory partnerships',
      'Scheduled home sample collection',
      'Digital report delivery and care guidance',
    ],
    status: 'upcoming',
    phaseLabel: 'Phase 2 · Coming Soon',
    imageUrl: null,
    displayOrder: 2,
  },
  {
    slug: 'diagnostic-imaging',
    title: 'Diagnostic Imaging',
    shortSummary: 'Planned X-ray and imaging coordination through equipped, authorized diagnostic centres.',
    description:
      'Planned coordination service connecting patients with appropriately licensed diagnostic imaging centres for X-rays and additional diagnostic tests where clinically advised.',
    features: [
      'X-ray coordination via equipped centres',
      'Licensed diagnostic centre partnerships',
      'Simplified appointment booking',
      'Integrated report access once launched',
    ],
    status: 'upcoming',
    phaseLabel: 'Phase 3 · Coming Soon',
    imageUrl: null,
    displayOrder: 3,
  },
  {
    slug: 'general-doctor-consultation',
    title: 'General Doctor Consultation',
    shortSummary: 'Planned general physician consultations, preventive guidance, and coordinated follow-up appointments.',
    description:
      'Planned consultation network connecting patients with registered general physicians for preventive healthcare guidance, symptom triage, and follow-up appointment coordination.',
    features: [
      'General physician consultation coordination',
      'Preventive healthcare guidance',
      'Structured follow-up appointments',
      'Seamless referral to specialists when needed',
    ],
    status: 'upcoming',
    phaseLabel: 'Phase 4 · Coming Soon',
    imageUrl: null,
    displayOrder: 4,
  },
  {
    slug: 'expanded-specialist-network',
    title: 'Expanded Specialist Network',
    shortSummary: 'Planned multi-specialty ecosystem spanning gynecologists, general physicians, and other specialists.',
    description:
      'Long-term ecosystem expansion connecting women and households with a wider verified network of gynecologists, general physicians, and relevant medical specialists through one trusted platform.',
    features: [
      'Gynecologist specialist consultations',
      'General physician continuity of care',
      'Additional medical specialties over time',
      'Unified digital profile and follow-up tracking',
    ],
    status: 'upcoming',
    phaseLabel: 'Phase 4–5 · Coming Soon',
    imageUrl: null,
    displayOrder: 5,
  },
];

const DEFAULT_FAQS = [
  {
    question: 'What is cervical cancer screening?',
    answer:
      'Cervical cancer screening checks for high-risk HPV infection or early changes in cervical cells before symptoms appear. Because cervical changes usually develop slowly, routine screening helps identify potential risk early so qualified doctors can advise appropriate evaluation. Screening itself does not independently diagnose cancer or establish a stage.',
    category: 'Screening',
    displayOrder: 1,
  },
  {
    question: 'How does home sample collection work?',
    answer:
      'After you submit a screening request and confirm an available appointment slot, an appropriately trained female healthcare professional visits your home. The process, purpose, and limitations of the test are explained first, and collection proceeds only with your informed consent according to the approved protocol for the selected test. The labelled sample is then transported to an authorized diagnostic laboratory.',
    category: 'Home Visit',
    displayOrder: 2,
  },
  {
    question: 'Who collects the sample?',
    answer:
      'Only eligible, trained female healthcare professionals operating within their professional qualifications and verified during CerviCare onboarding coordinate and support home visits. Depending on the specific screening method selected with medical and laboratory partners, sample collection is either performed by a qualified professional or guided where self-sampling is clinically appropriate.',
    category: 'Home Visit',
    displayOrder: 3,
  },
  {
    question: 'Is the process confidential?',
    answer:
      'Yes. Patient dignity, informed consent, and confidentiality are core priorities. Personal contact and appointment details are separated from clinical records, and access to medical reports is restricted strictly to authorized personnel and the patient with appropriate authorization.',
    category: 'Privacy',
    displayOrder: 4,
  },
  {
    question: 'Where is the sample tested?',
    answer:
      'Collected samples are transported under proper identification and handling protocols to appropriately qualified diagnostic laboratory partners that perform validated testing and quality-assured reporting.',
    category: 'Laboratory',
    displayOrder: 5,
  },
  {
    question: 'Who reviews the report?',
    answer:
      'Reports generated by partner laboratories are made available to qualified medical professionals—such as verified gynecologists—where clinically appropriate, so you receive accurate context and guidance about next steps.',
    category: 'Medical Review',
    displayOrder: 6,
  },
  {
    question: 'What happens if a screening result is abnormal?',
    answer:
      'An abnormal or positive screening result does not mean you have cancer. It means further evaluation is recommended by a qualified doctor, which may include repeat testing, triage tests, colposcopy, or diagnostic confirmation when clinically indicated. CerviCare helps coordinate referrals and follow-up appointments.',
    category: 'Follow-up',
    displayOrder: 7,
  },
  {
    question: 'How do I book an appointment?',
    answer:
      'You can request a home screening directly through the Book a Screening page on this website by selecting your preferred date, time slot, and service area, or by reaching out via our official contact channels. Our coordination team reviews availability and confirms your appointment.',
    category: 'Booking',
    displayOrder: 8,
  },
  {
    question: 'What should I prepare before the visit?',
    answer:
      'Keep a quiet, private space ready for the consultation and sample collection. Our coordination team will share any test-specific preparation instructions when confirming your slot, and you may pause, ask questions, or decline at any stage before collection begins.',
    category: 'Home Visit',
    displayOrder: 9,
  },
  {
    question: 'Can I consult a gynecologist?',
    answer:
      'Yes, CerviCare partners with qualified gynecologists for result review, clinical guidance, and referral coordination. If you experience symptoms such as unusual bleeding or pelvic pain, please seek prompt in-person evaluation from a qualified doctor even if a previous screening result was normal.',
    category: 'Medical Review',
    displayOrder: 10,
  },
];

const DEFAULT_SETTINGS: Array<{ key: string; value: Record<string, unknown> }> = [
  {
    key: 'contact_info',
    value: {
      phone: '[Contact Number]',
      whatsapp: '[WhatsApp Number]',
      email: '[Official Email]',
      address: '[Office Address]',
      mapEmbedQuery: '',
      operatingHours: 'Monday – Saturday · By Appointment Coordination',
    },
  },
  {
    key: 'social_links',
    value: {
      instagram: '',
      linkedin: '',
      facebook: '',
      youtube: '',
      twitter: '',
    },
  },
  {
    key: 'hero_content',
    value: {
      headline: "Women's Healthcare, Reimagined Around You.",
      subheadline:
        "Access professional women's healthcare services from the comfort of your home. CerviCare connects women with trained healthcare professionals, diagnostic partners and qualified doctors to make preventive care more accessible.",
      primaryCta: 'Book a Home Screening',
      secondaryCta: 'Become a Medical Partner',
      trustStatement: 'Built Around Comfort, Confidentiality & Professional Care.',
      announcementText: '',
    },
  },
];

let seedPromise: Promise<void> | null = null;

export async function ensureDefaultsSeeded(): Promise<void> {
  if (seedPromise) {
    return seedPromise;
  }
  seedPromise = (async () => {
    try {
      const [{ count: serviceCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(services);
      if (Number(serviceCount) === 0) {
        await db.insert(services).values(DEFAULT_SERVICES).onConflictDoNothing();
      }

      const [{ count: faqCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(faqs);
      if (Number(faqCount) === 0) {
        await db.insert(faqs).values(DEFAULT_FAQS);
      }

      const [{ count: settingsCount }] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(siteSettings);
      if (Number(settingsCount) === 0) {
        await db.insert(siteSettings).values(DEFAULT_SETTINGS).onConflictDoNothing();
      }
    } catch (error) {
      // Allow retry on next request if transient error occurred
      seedPromise = null;
      console.error('Failed to seed default CerviCare catalog content:', error);
    }
  })();
  return seedPromise;
}
