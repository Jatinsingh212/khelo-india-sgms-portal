import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema';
import { env } from '../env';
import { onCloudflare, cloudflare } from '../cf';

/* On this PC (and on AWS): one pool per server process, kept across reloads while developing.
   On Cloudflare: a Worker may not use a connection opened by another request, so each request opens its own small pool
   through Hyperdrive (which keeps the real connections to the database) and closes it when the request is done. */
const make = (connectionString: string, ssl: boolean, max: number) => {
  const pool = new pg.Pool({ connectionString, ssl: ssl ? { rejectUnauthorized: true } : undefined, max });
  /* a connection dropped while idle (on Cloudflare, when the request ends) is not an error of the request */
  pool.on('error', () => {});
  return { pool, db: drizzle(pool, { schema }) };
};
type Conn = ReturnType<typeof make>;

const g = globalThis as unknown as { __sgmsConn?: Conn };
const perRequest = new WeakMap<object, Conn>();

function current(): Conn {
  const cf = onCloudflare() ? cloudflare() : null;
  if (!cf) return g.__sgmsConn || (g.__sgmsConn = make(env.databaseUrl, env.dbSsl, 10));
  let c = perRequest.get(cf.ctx);
  if (!c) { c = make(cf.env.HYPERDRIVE.connectionString, false, 3); perRequest.set(cf.ctx, c); }
  return c;
}

/* the request is answered: on Cloudflare its pool is closed (after the answer is sent) */
export function endRequestDb() {
  const cf = onCloudflare() ? cloudflare() : null;
  if (!cf) return;
  const c = perRequest.get(cf.ctx);
  if (!c) return;
  perRequest.delete(cf.ctx);
  cf.ctx.waitUntil(c.pool.end().catch(() => {}));
}

const forward = <T extends object>(pick: (c: Conn) => T) => new Proxy({} as T, {
  get(_, k) { const o = pick(current()) as any, v = o[k]; return typeof v === 'function' ? v.bind(o) : v; }
});
export const db = forward(c => c.db);
export const pool = forward(c => c.pool);
export type Db = Conn['db'];
export type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];
export { schema };
