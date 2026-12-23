/* Makes the Hyperdrive link between the Cloudflare Worker and the cloud database (once), from the address in
   .env.cloudflare, and writes its id into wrangler.jsonc. Query caching is off: every read sees the latest data.
   npm run cf:hyperdrive */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { ROOT } from './env.mjs';

process.chdir(ROOT);
if (!existsSync('.env.cloudflare')) { console.error('.env.cloudflare is missing: put DATABASE_URL=<the Neon connection string> in it'); process.exit(1); }
const m = readFileSync('.env.cloudflare', 'utf8').match(/^\s*DATABASE_URL\s*=\s*"?([^"\s]+)"?\s*$/m);
if (!m || !/^postgres(ql)?:\/\//.test(m[1])) { console.error('.env.cloudflare has no DATABASE_URL=postgresql://... line'); process.exit(1); }
const conf = readFileSync('wrangler.jsonc', 'utf8');
if (!conf.includes('"HYPERDRIVE_ID"')) { console.log('wrangler.jsonc already has a Hyperdrive id: nothing to do'); process.exit(0); }
/* wrangler is run directly, not through a shell: the address has & in it, which a Windows shell would cut */
const bin = new URL('../node_modules/wrangler/bin/wrangler.js', import.meta.url);
const r = spawnSync(process.execPath, [fileURLToPath(bin), 'hyperdrive', 'create', 'india-sgms-next-db', '--connection-string=' + m[1], '--caching-disabled'], { encoding: 'utf8' });
const out = (r.stdout || '') + (r.stderr || '');
const id = (out.match(/"id":\s*"([0-9a-f]{32})"/) || out.match(/\b([0-9a-f]{32})\b/) || [])[1];
if (r.status !== 0 || !id) { console.error(out.split(m[1]).join('<the connection string>')); process.exit(1); }
writeFileSync('wrangler.jsonc', conf.replace('"HYPERDRIVE_ID"', `"${id}"`));
console.log('Hyperdrive india-sgms-next-db made; its id is in wrangler.jsonc');
