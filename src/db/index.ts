import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export function getDatabaseConnectionString(): string | null {
  const url =
    process.env['DATABASE_URL_POOLED'] ||
    process.env['DATABASE_URL'] ||
    process.env['POSTGRES_URL'] ||
    '';
  return url.trim() || null;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    getDatabaseConnectionString() ||
      (process.env['SQL_HOST'] && process.env['SQL_DB_NAME']),
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    const connectionString = getDatabaseConnectionString();
    if (connectionString) {
      global._postgresPool = new Pool({
        connectionString,
        ssl: connectionString.includes('localhost')
          ? false
          : { rejectUnauthorized: false },
        max: 5,
        idleTimeoutMillis: 20000,
        connectionTimeoutMillis: 15000,
      });
    } else {
      global._postgresPool = new Pool({
        host: process.env['SQL_HOST'],
        user: process.env['SQL_USER'],
        password: process.env['SQL_PASSWORD'],
        database: process.env['SQL_DB_NAME'],
        max: 10,
        connectionTimeoutMillis: 15000,
      });
    }

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
