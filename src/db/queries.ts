import { sql } from 'drizzle-orm';
import { db, isDatabaseConfigured } from './index.ts';
import { DEFAULT_FAQS, DEFAULT_SERVICES, DEFAULT_SETTINGS } from './defaults.ts';
import { memoryStore } from './memory-store.ts';
import { auditLogs, faqs, services, siteSettings, users } from './schema.ts';

export { DEFAULT_FAQS, DEFAULT_SERVICES, DEFAULT_SETTINGS };

export async function getOrCreateUser(
  uid: string,
  email: string,
  displayName?: string | null,
  forceRole?: string,
) {
  if (!isDatabaseConfigured) {
    return memoryStore.upsertUser(uid, email, displayName, forceRole);
  }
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
  if (!isDatabaseConfigured) {
    memoryStore.addAudit(params);
    return;
  }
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

let seedPromise: Promise<void> | null = null;

export async function ensureDefaultsSeeded(): Promise<void> {
  if (!isDatabaseConfigured) {
    return;
  }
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
