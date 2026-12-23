/* Starts the PostgreSQL kept inside the project and leaves it running until Ctrl+C.
   Needed with npm start (the built app); npm run dev starts it by itself. */
import { loadEnv, embedded } from './env.mjs';
import { startLocalDb } from './pg-local.mjs';
import { runMigrations } from './migrate.mjs';

const env = loadEnv();
if (!embedded(env)) { console.log('DB_EMBEDDED is not true: the database runs elsewhere (', env.DATABASE_URL.replace(/\/\/[^@]*@/, '//***@'), ').'); process.exit(0); }
const server = await startLocalDb(env);
await runMigrations(env);
console.log('[database] running on port', new URL(env.DATABASE_URL).port, '. Press Ctrl+C to stop.');
const stop = async () => { try { await server.stop(); } catch {} process.exit(0); };
process.on('SIGINT', stop); process.on('SIGTERM', stop);
setInterval(() => {}, 1 << 30);
