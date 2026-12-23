/* npm run dev: starts the database kept inside the project (when DB_EMBEDDED=true), brings it up to date,
   then starts Next.js. Ctrl+C stops both. */
import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { loadEnv, embedded, ROOT } from './env.mjs';
import { startLocalDb } from './pg-local.mjs';
import { runMigrations } from './migrate.mjs';

const env = loadEnv();
/* the Version 3 page is brought in once (npm run import:v3 brings it in again after a change to Version 3) */
if (!existsSync(path.join(ROOT, 'legacy', 'page.html'))) {
  const r = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'import-v3.mjs')], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
}
const local = embedded(env) ? await startLocalDb(env) : null;
await runMigrations(env);
const port = env.PORT || '3000';
const next = spawn(process.execPath, [path.join(ROOT, 'node_modules', 'next', 'dist', 'bin', 'next'), 'dev', '-p', port, ...process.argv.slice(2)], { stdio: 'inherit', env });
let stopping = false;
const stop = async code => {
  if (stopping) return; stopping = true;
  try { next.kill(); } catch {}
  if (local) { try { await local.stop(); console.log('[database] stopped'); } catch {} }
  process.exit(code || 0);
};
next.on('exit', c => stop(c));
process.on('SIGINT', () => stop(0)); process.on('SIGTERM', () => stop(0));
