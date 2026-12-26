import 'dotenv/config';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const isDatabaseConfigured = Boolean(
  process.env['SQL_HOST'] && process.env['SQL_DB_NAME'] && process.env['SQL_USER'],
);

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env['SQL_HOST'],
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

type DbInstance = ReturnType<typeof drizzle<typeof schema>>;

let dbInstance: DbInstance;
if (isDatabaseConfigured) {
  try {
    const pool = createPool();
    dbInstance = drizzle(pool, { schema });
  } catch {
    console.warn('[AI Studio] Database connection failed — using in-memory mock');
    dbInstance = createMockDb();
  }
} else {
  console.warn('[AI Studio] Database not configured (SQL_HOST missing) — using in-memory fallback');
  dbInstance = createMockDb();
}

function createMockDb(): DbInstance {
  const noOp = {
    findMany: async () => [],
    findFirst: async () => null,
    findUnique: async () => null,
    create: async (d: { data?: unknown }) => d?.data ?? {},
    update: async (d: { data?: unknown }) => d?.data ?? {},
    delete: async () => ({}),
  };
  return new Proxy(
    {},
    {
      get: (_, prop) =>
        prop === 'query'
          ? new Proxy({}, { get: () => noOp })
          : () => Promise.resolve([]),
    },
  ) as unknown as DbInstance;
}

export const db = dbInstance;
