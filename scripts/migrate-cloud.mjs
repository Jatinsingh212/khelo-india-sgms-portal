/* Brings the cloud database (PostgreSQL on Neon, used by the Cloudflare Worker) up to date with the migrations in
   ./drizzle (npm run cf:migrate). Its address is read from .env.cloudflare, one line:
     DATABASE_URL=postgresql://...   (Neon's "direct" connection string, not the pooled one)
   That file stays on this PC: it is never sent with the Worker and never put in version control. */
import { existsSync } from 'node:fs';
import { ROOT } from './env.mjs';
import { runMigrations } from './migrate.mjs';

process.chdir(ROOT);
if (!existsSync('.env.cloudflare')) { console.error('[database] .env.cloudflare is missing: put DATABASE_URL=<the Neon connection string> in it'); process.exit(1); }
const env = {};
for (const line of (await import('node:fs')).readFileSync('.env.cloudflare', 'utf8').split(/\r?\n/)) {
  const m = line.match(/^\s*DATABASE_URL\s*=\s*"?([^"\s]+)"?\s*$/); if (m) env.DATABASE_URL = m[1];
}
if (!/^postgres(ql)?:\/\//.test(env.DATABASE_URL || '')) { console.error('[database] .env.cloudflare has no DATABASE_URL=postgresql://... line'); process.exit(1); }
env.DB_SSL = 'true';
console.log('[database] migrating the cloud database at ' + new URL(env.DATABASE_URL).hostname);
await runMigrations(env);
