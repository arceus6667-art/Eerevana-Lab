import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });
dotenv.config();

const databaseUrl =
  process.env['DATABASE_URL_UNPOOLED'] ||
  process.env['POSTGRES_URL_NON_POOLING'] ||
  process.env['DATABASE_URL'] ||
  process.env['POSTGRES_URL'] ||
  '';

const dbCredentials = databaseUrl
  ? { url: databaseUrl }
  : (() => {
      const sqlHost = process.env['SQL_HOST'];
      const sqlDbName = process.env['SQL_DB_NAME'];
      const user = process.env['SQL_ADMIN_USER'] || process.env['SQL_USER'];
      const password =
        process.env['SQL_ADMIN_PASSWORD'] || process.env['SQL_PASSWORD'];
      if (!sqlHost || !sqlDbName || !user || !password) {
        throw new Error(
          'Set DATABASE_URL (or SQL_HOST, SQL_DB_NAME, SQL_ADMIN_USER, SQL_ADMIN_PASSWORD) before running drizzle-kit.',
        );
      }
      return {
        host: sqlHost,
        user,
        password,
        database: sqlDbName,
        ssl: false as const,
      };
    })();

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials,
  verbose: true,
});
