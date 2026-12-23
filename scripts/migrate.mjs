/* Brings the database up to date with the migrations in ./drizzle. Run as its own step (npm run db:migrate);
   npm run dev runs it too. On AWS, run it once per release before the new version takes traffic. */
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import { fileURLToPath } from 'node:url';
import { loadEnv, embedded } from './env.mjs';
import { startLocalDb } from './pg-local.mjs';

export async function runMigrations(env) {
  const pool = new pg.Pool({ connectionString: env.DATABASE_URL, ssl: String(env.DB_SSL).toLowerCase() === 'true' ? { rejectUnauthorized: true } : undefined });
  try { await migrate(drizzle(pool), { migrationsFolder: 'drizzle' }); } finally { await pool.end(); }
  console.log('[database] up to date');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const env = loadEnv();
  const local = embedded(env) ? await startLocalDb(env) : null;
  try { await runMigrations(env); } finally { if (local) await local.stop(); }
}
