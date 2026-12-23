/* The PostgreSQL 17 server kept inside the project for work on this PC (DB_EMBEDDED=true).
   npm downloads it with the other packages; nothing is installed in Windows. Its files are in .data/postgres.
   On AWS this is not used: DATABASE_URL points at Amazon RDS and DB_EMBEDDED=false. */
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import pg from 'pg';

export async function startLocalDb(env) {
  const url = new URL(env.DATABASE_URL);
  const dir = path.resolve(env.DB_EMBEDDED_DIR || '.data/postgres');
  const fresh = !existsSync(path.join(dir, 'PG_VERSION'));
  mkdirSync(path.dirname(dir), { recursive: true });
  const server = new EmbeddedPostgres({
    databaseDir: dir,
    user: decodeURIComponent(url.username),
    password: decodeURIComponent(url.password),
    port: +url.port || 5432,
    persistent: true,
    initdbFlags: ['--encoding=UTF8', '--locale=C'],
    onLog: () => {},
    onError: e => console.error('[database]', String(e).trim())
  });
  if (fresh) { console.log('[database] first run: preparing the database files in', dir); await server.initialise(); }
  await server.start();
  const name = url.pathname.replace(/^\//, '') || 'sgms';
  const admin = new pg.Client({ connectionString: env.DATABASE_URL.replace(/\/[^/?]*(\?|$)/, '/postgres$1') });
  await admin.connect();
  const has = await admin.query('select 1 from pg_database where datname = $1', [name]);
  if (!has.rowCount) { await admin.query(`create database "${name.replace(/"/g, '')}"`); console.log('[database] created database', name); }
  await admin.end();
  return server;
}
