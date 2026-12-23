/* Adds an official account, or sets a new password for one. The password is read from the terminal, not typed in the
   command, and kept only as a scrambled (scrypt) value.
     npm run official:add -- --email officer@example.gov.in --name "Officer Name" --office pma
     npm run official:add -- --email officer@example.gov.in --name "Officer Name" --office department --desks decision,letters
   Offices: pma (desks scrutiny, appraisal, verify) and department (desks decision, letters). */
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { sql } from 'drizzle-orm';

const arg = (k: string) => { const i = process.argv.indexOf('--' + k); return i > 0 ? process.argv[i + 1] : undefined; };

async function main() {
  const { loadEnv, embedded } = await import('./env.mjs' as any);
  const env = loadEnv();
  const email = (arg('email') || '').trim(), name = (arg('name') || '').trim(), office = arg('office') || '';
  const DESKS: Record<string, string[]> = { pma: ['scrutiny', 'appraisal', 'verify'], department: ['decision', 'letters'] };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || name.length < 3 || !DESKS[office]) {
    console.error('Give --email, --name (3 letters or more) and --office (pma or department).'); process.exit(1);
  }
  const desks = (arg('desks') || DESKS[office].join(',')).split(',').map(s => s.trim()).filter(Boolean);
  if (desks.some(d => !DESKS[office].includes(d))) { console.error(`Desks of ${office}: ${DESKS[office].join(', ')}.`); process.exit(1); }

  let p1 = '', p2 = '';
  if (process.stdin.isTTY) {
    /* typed in the terminal: the letters are not shown */
    let muted = false;
    const out = new Writable({ write(c, e, cb) { if (!muted) process.stdout.write(c, e); cb(); } });
    const rl = createInterface({ input: process.stdin, output: out, terminal: true });
    const ask = (q: string) => new Promise<string>(res => { process.stdout.write(q); muted = true; rl.question('', a => { muted = false; process.stdout.write('\n'); res(a); }); });
    p1 = await ask('Password (12 characters or more): '); p2 = await ask('The same password again: ');
    rl.close();
  } else {
    /* given on the input by another program: the password on the first line, again on the second */
    let all = ''; for await (const c of process.stdin) all += c;
    [p1 = '', p2 = ''] = all.split(/\r?\n/);
  }
  if (p1 !== p2) { console.error('The two passwords are not the same.'); process.exit(1); }
  if (p1.length < 12) { console.error('The password must have 12 characters or more.'); process.exit(1); }

  /* the database: the one already running (npm run dev), or the local one started for this */
  let stop: (() => Promise<void>) | null = null;
  const { db, schema, pool } = await import('../src/lib/db/index');
  try { await pool.query('select 1'); }
  catch (e) {
    if (!embedded(env)) throw e;
    const { startLocalDb } = await import('./pg-local.mjs' as any);
    const server = await startLocalDb(env); stop = () => server.stop();
  }
  const { hashPassword } = await import('../src/lib/password');
  const passwordHash = await hashPassword(p1);
  const [have] = await db.select().from(schema.accounts).where(sql`lower(${schema.accounts.email}) = ${email.toLowerCase()}`);
  if (have && have.kind !== 'official') { console.error('This email belongs to an applicant account.'); process.exit(1); }
  if (have) await db.update(schema.accounts).set({ name, office, desks, passwordHash, active: true, demo: false }).where(sql`${schema.accounts.id} = ${have.id}`);
  else await db.insert(schema.accounts).values({ kind: 'official', name, email, office, desks, passwordHash });
  console.log(`${have ? 'Updated' : 'Added'}: ${name}, ${office} (${desks.join(', ')}).`);
  await pool.end();
  if (stop) await stop();
}
main().catch(e => { console.error(e); process.exit(1); });
