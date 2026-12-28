import { execSync } from 'node:child_process';

const hasDb = Boolean(
  process.env.DATABASE_URL_UNPOOLED ||
    process.env.POSTGRES_URL_NON_POOLING ||
    process.env.DATABASE_URL ||
    process.env.POSTGRES_URL,
);

if (!hasDb) {
  console.log('[db-push] No DATABASE_URL detected — skipping drizzle-kit push.');
  process.exit(0);
}

console.log('[db-push] DATABASE_URL detected — pushing Drizzle schema to PostgreSQL...');
execSync('npx drizzle-kit push --config=src/db/drizzle.config.ts --force', {
  stdio: 'inherit',
  env: process.env,
});
console.log('[db-push] PostgreSQL schema push completed successfully.');
