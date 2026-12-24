/* Registration of an entity (v3-signin.js), checked again on the server: the same rules and the same messages.
   A correction of a returned registration needs the OTP of its mobile number first. */
import { and, eq, sql } from 'drizzle-orm';
import { db, schema } from './db';
import { STATES, REG_TYPES } from './lists';
import { M, fill, type Msg } from './messages';
import { refuse } from './http';
import type { Who } from './auth';
import { audit } from './audit';
import { clean } from './clean';

const T = schema;
const DOCS: [string, string, string][] = [['pan', 'PAN of the entity', 'संस्था का पैन'], ['auth', 'Board Resolution or Authorisation Letter', 'बोर्ड संकल्प या प्राधिकार पत्र'], ['inc', 'Certificate of Incorporation or Registration', 'निगमन या पंजीकरण प्रमाणपत्र']];
const MAXMB = 5, MAXFILES = 10;
const lower = (s: unknown) => String(s || '').trim().toLowerCase();
const fy = () => { const d = new Date(), y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1; return `${y}-${String(y + 1).slice(2)}`; };

async function emailTaken(email: string, regId: string | null) {
  const k = lower(email); if (!k) return false;
  if (/@cips\.test$|\.demo$/.test(k)) return true;
  const regs = await db.select({ id: T.registrations.id }).from(T.registrations).where(sql`lower(${T.registrations.email}) = ${k}`);
  if (regs.some(r => r.id !== regId)) return true;
  const accts = await db.select().from(T.accounts).where(sql`lower(${T.accounts.email}) = ${k}`);
  return accts.some(a => !(a.kind === 'applicant' && regId && a.registrationId === regId));
}

export async function submitRegistration(who: Who, b: any) {
  const f = {
    entity: String(b.entity || '').trim(), type: String(b.type || ''), pan: String(b.pan || '').trim().toUpperCase(), cin: String(b.cin || '').trim().toUpperCase(),
    state: String(b.state || ''), nodal: String(b.nodal || '').trim(), desig: String(b.desig || '').trim(), email: String(b.email || '').trim(), mobile: String(b.mobile || '').trim(), decl: b.decl === true
  };
  const id0: string | null = b.id ? String(b.id) : null;
  let existing: any = null;
  if (id0) {
    [existing] = await db.select().from(T.registrations).where(eq(T.registrations.id, id0));
    if (!existing) refuse(M.regNotReturned[0], M.regNotReturned[1], 404);
    if (!who.session || who.session.pendingMobile !== existing.mobile) refuse(M.regNotYours[0], M.regNotYours[1], 403);
    if (existing.status !== 'returned') refuse(M.regNotReturned[0], M.regNotReturned[1], 409);
  }
  const E: Record<string, Msg> = {};
  if (f.entity.length < 3) E.v3rEntity = M.entity;
  if (!REG_TYPES.some(t => t[1] === f.type)) E.v3rType = M.type;
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(f.pan)) E.v3rPan = M.pan;
  if (f.cin && !/^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/.test(f.cin) && !/^[A-Z]{3}-[0-9]{4}$/.test(f.cin)) E.v3rCin = M.cin;
  if (!STATES.includes(f.state)) E.v3rState = M.state;
  if (f.nodal.length < 3) E.v3rNodal = M.nodal;
  if (!f.desig) E.v3rDesig = M.desig;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) E.v3rEmail = M.email;
  else if (await emailTaken(f.email, id0)) E.v3rEmail = M.emailTaken;
  if (!/^[6-9]\d{9}$/.test(f.mobile)) E.v3rMob = M.regMobile;
  else {
    const same = await db.select().from(T.registrations).where(eq(T.registrations.mobile, f.mobile));
    if (!id0 && same.some(r => r.status === 'returned')) E.v3rMob = M.regReturned;
    else if (same.some(r => r.status !== 'returned' && r.id !== id0)) E.v3rMob = M.regExists;
    else if (id0 && f.mobile !== existing.mobile) E.v3rMob = M.regExists;
  }

  /* the three PDFs: each must have reached the portal from this visitor, be a PDF and at most 5 MB */
  const given: any[] = Array.isArray(b.docs) ? b.docs : [];
  const docs: any[] = [], fileKeys: string[] = [];
  /* a document may be more than one file (the owner, 24 December 2026): the others are in its `more`, checked in the same way */
  for (const d of DOCS) {
    const x0 = given.find(g => g && g.key === d[0]);
    const all: any[] = x0 ? [x0, ...(Array.isArray(x0.more) ? x0.more : [])] : [null];
    if (all.length > MAXFILES) { E['v3d-' + d[0]] = fill([`At most ${MAXFILES} files can be attached for the {0}.`, `{1} के लिए अधिकतम ${MAXFILES} फ़ाइलें संलग्न की जा सकती हैं।`], d[1], d[2]); continue; }
    const kept: any[] = [];
    for (const x of all) {
      if (!x || !x.file) { E['v3d-' + d[0]] = fill(['Upload the {0}.', '{1} अपलोड करें।'], d[1], d[2]); break; }
      const mine = sql`(${T.files.uploadedBySession} = ${who.session?.id ?? null} or ${T.files.uploadedByAccount} = ${who.account?.id ?? null})`;
      const [file] = x.fileKey
        ? await db.select().from(T.files).where(and(eq(T.files.key, String(x.fileKey)), mine))
        : await db.select().from(T.files).where(and(eq(T.files.name, String(x.file)), eq(T.files.size, +x.size || -1), mine)).orderBy(sql`${T.files.createdAt} desc`).limit(1);
      const old = existing && (existing.record as any).docs?.filter((o: any) => o.key === d[0]).flatMap((o: any) => [o, ...(o.more || [])]).find((o: any) => o.file === x.file && o.size === x.size);
      if (!file && !old) { E['v3d-' + d[0]] = fill(M.fileMissing, d[1], d[2]); break; }
      if (file && file.type !== 'application/pdf') { E['v3d-' + d[0]] = fill(['The {0} must be a PDF file.', '{1} पीडीएफ फ़ाइल होनी चाहिए।'], d[1], d[2]); break; }
      if (file && file.size > MAXMB * 1048576) { E['v3d-' + d[0]] = fill([`The {0} is larger than ${MAXMB} MB.`, `{1} ${MAXMB} एमबी से बड़ा है।`], d[1], d[2]); break; }
      kept.push({ file: file ? file.name : old.file, size: file ? file.size : old.size, ...(file ? { fileKey: file.key } : old.fileKey ? { fileKey: old.fileKey } : {}) });
      if (file) fileKeys.push(file.key);
    }
    if (E['v3d-' + d[0]] || !kept.length) continue;
    const [one, ...more] = kept;
    docs.push({ key: d[0], name: d[1], ...one, ...(more.length ? { more } : {}) });
  }
  if (!f.decl) E.v3rDecl = M.decl;
  if (Object.keys(E).length) { await audit(who, 'registration', id0, 'refused', { fields: Object.keys(E) }); return { ok: false as const, errors: E }; }

  const now = new Date().toISOString();
  let version = 1;
  const reg = await db.transaction(async tx => {
    let rec: any;
    if (existing) {
      const [row] = await tx.select().from(T.registrations).where(eq(T.registrations.id, existing.id)).for('update');
      rec = { ...(row.record as any), entity: f.entity, type: f.type, pan: f.pan, cin: f.cin, state: f.state, nodal: f.nodal, desig: f.desig, email: f.email, mobile: f.mobile, docs, status: 'pending', remarks: '' };
      rec.history = [...((row.record as any).history || []), { at: now, by: f.nodal, action: 'Resubmitted after correction' }];
      rec = clean(rec);                                  /* kept as the screens read it (lib/clean.ts) */
      await tx.update(T.registrations).set({ ...columns(rec), version: row.version + 1 }).where(eq(T.registrations.id, rec.id));
      version = row.version + 1;
    } else {
      const key = 'REG/' + fy();
      const res = await tx.execute(sql`insert into counters (key, value) values (${key}, 1) on conflict (key) do update set value = counters.value + 1 returning value`);
      const id = `KISGMS/REG/${fy()}/${String(Number((res as any).rows[0].value)).padStart(4, '0')}`;
      rec = clean({ id, entity: f.entity, type: f.type, pan: f.pan, cin: f.cin, state: f.state, nodal: f.nodal, desig: f.desig, email: f.email, mobile: f.mobile, docs, status: 'pending', remarks: '', submittedAt: now, history: [{ at: now, by: f.nodal, action: 'Registration submitted' }] });
      await tx.insert(T.registrations).values({ id, ...columns(rec), submittedAt: new Date(now) });
    }
    for (const k of fileKeys) await tx.update(T.files).set({ registrationId: rec.id }).where(eq(T.files.key, k));
    return rec;
  });
  await audit(who, 'registration', reg.id, 'done', { corrected: !!existing });
  return { ok: true as const, reg, version };
}

const columns = (r: any) => ({
  entity: r.entity, kind: r.type, pan: r.pan, cin: r.cin || null, state: r.state, signatory: r.nodal, designation: r.desig,
  email: r.email, mobile: r.mobile, status: r.status, remarks: r.remarks || '', record: r, updatedAt: new Date()
});

/* the latest registration of a mobile number, as v3 reads it (the last one made) */
export async function latestRegistration(mobile: string) {
  const [r] = await db.select().from(T.registrations).where(eq(T.registrations.mobile, mobile)).orderBy(sql`${T.registrations.submittedAt} desc`).limit(1);
  return r || null;
}
