/* Stage 1: the Version 3 screens save whole records, as they did in the browser. Before anything is kept the server
   checks who is saving, from which desk, and what changed; a refused change is not kept and the screen says why.
   The checks here are those that do not depend on one Sub-component's rules (stage 2 adds those, action by action):
   - only signed-in people save; an applicant only their own applications, officials only from their desk;
   - the reference number, Sub-component, applicant and registration of an application never change;
   - a desk moves an application only to the steps it may (Scrutiny, Appraisal, Decision);
   - an applicant answers a return at most twice, and cannot move the application;
   - the history is only added to; a record changed meanwhile elsewhere is not overwritten;
   - no sample records are kept, and applications are deleted only in the demonstration ("Clear all applications"). */
import { eq, inArray, isNotNull, like, notInArray, or, sql, and, isNull } from 'drizzle-orm';
import { db, schema, type Tx } from './db';
import { env } from './env';
import { canon } from './canon';
import { M, type Msg } from './messages';
import { Refused, refuse } from './http';
import { officeOf, sameEmail, type Who } from './auth';
import { appColumns, forgetApplication, projectApplication } from './project';
import { audit } from './audit';
import { checkNewRecord, checkStep, callOpen, callSet, kindProblem, centresToCount, centreCounts, S as STEP_MSG, type LastStep } from './steps';
import { cleanText } from './clean';
import { designatedZones } from './zones';
import { applicantCopy, letterAwaited, withOffices } from './applicant-view';
import { normalRecord, type LifeNeed } from './life-all';

/* what an after-approval step needs from the rest of the database (life.ts says which): its files were sent to the
   server by the person taking the step, and the PFMS and refund references and the zone's name are not used elsewhere */
const LIFE_MSG = {
  file: ['A file has not reached the portal. Choose it again and repeat the step.', 'कोई फ़ाइल पोर्टल तक नहीं पहुंची। उसे फिर से चुनें और चरण दोहराएं।'],
  pdf: ['Choose the signed letter as a PDF file.', 'हस्ताक्षरित पत्र पीडीएफ फ़ाइल के रूप में चुनें।'],
  pfms: ['This PFMS reference is already recorded against another release.', 'यह पीएफएमएस संदर्भ पहले से किसी अन्य भुगतान पर दर्ज है।'],
  utr: ['This transaction reference is already recorded against another refund.', 'यह लेनदेन संदर्भ पहले से किसी अन्य वापसी पर दर्ज है।'],
  zone: ['Another zone on the register already has this name.', 'रजिस्टर के एक अन्य क्षेत्र का यही नाम है।']
} as const;
const arr = (path: string) => sql.raw(`(case when json_typeof(a.record${path}) = 'array' then a.record${path} else '[]'::json end)`);
const used = async (tx: Tx, q: ReturnType<typeof sql>) => ((await tx.execute(q)) as any).rows.length > 0;
/* a PFMS reference (or a refund's transaction reference), spaces and capitals ignored, recorded on any application */
const pfmsUsed = (tx: Tx, ref: string) => used(tx, sql`select 1 from applications a, json_array_elements(${arr("->'life'->'claims'")}) c
      where lower(regexp_replace(coalesce(c->'release'->>'pfms', ''), '\\s', '', 'g')) = ${ref} limit 1`);
const utrUsed = (tx: Tx, ref: string) => used(tx, sql`select 1 from applications a, json_array_elements(${arr("->'life'->'recoveries'")}) r
      where lower(regexp_replace(coalesce(r->>'utr', ''), '\\s', '', 'g')) = ${ref} limit 1`);
/* the references a save adds: a release's PFMS reference, a refund's transaction reference */
const refKey = (s: any) => String(s || '').replace(/\s+/g, '').toLowerCase();
function addedRefs(old: any, rec: any) {
  const L0 = (old && old.life) || {}, L1 = (rec && rec.life) || {}, list = (x: any) => (Array.isArray(x) ? x : []);
  const pfms = list(L1.claims).filter((x: any, i: number) => x && x.release && typeof x.release.pfms === 'string' && ((list(L0.claims)[i] || {}).release || {}).pfms !== x.release.pfms).map((x: any) => refKey(x.release.pfms));
  const utr = list(L1.recoveries).filter((x: any, i: number) => x && typeof x.utr === 'string' && (list(L0.recoveries)[i] || {}).utr !== x.utr).map((x: any) => refKey(x.utr));
  return { pfms, utr };
}
async function takenRefs(tx: Tx, old: any, rec: any, need: LifeNeed) {
  const r = addedRefs(old, rec);
  need.takenPfms = []; need.takenUtr = [];
  for (const p of r.pfms) if (p.length >= 4 && await pfmsUsed(tx, p)) need.takenPfms.push(p);
  for (const u of r.utr) if (u.length >= 4 && await utrUsed(tx, u)) need.takenUtr.push(u);
}
async function lifeNeeds(tx: Tx, who: Who, id: string, need: LifeNeed) {
  for (const f of need.files) {
    /* the file as the server kept it: sent by this person, under the name and size the server gave back (bridge.js
       uploadNow), the name as records are kept (cleaned) */
    const [row] = await tx.select({ by: T.files.uploadedByAccount, size: T.files.size, name: T.files.name, type: T.files.type }).from(T.files).where(eq(T.files.key, String(f.k)));
    if (!row || row.by !== who.account!.id || f.size !== row.size || f.name !== cleanText(row.name)) no(LIFE_MSG.file);
    if (need.pdf && need.pdf.includes(f.k) && row.type !== 'application/pdf') no(LIFE_MSG.pdf);
  }
  if (need.pfms && await pfmsUsed(tx, need.pfms)) no(LIFE_MSG.pfms);
  if (need.utr && await utrUsed(tx, need.utr)) no(LIFE_MSG.utr);
  const one = async (q: ReturnType<typeof sql>) => ((await tx.execute(q)) as any).rows.length > 0;
  if (need.zone && await one(sql`select 1 from applications a where a.id <> ${id}
      and lower(trim(coalesce(a.record->>'zoneName', ''))) = ${need.zone.toLowerCase()} limit 1`)) no(LIFE_MSG.zone);
}

const T = schema;
const no = (m: Msg, status = 403, extra: Record<string, unknown> = {}): never => refuse(m[0], m[1], status, extra);
const conflict = (id: string): never => no(M.conflict, 409, { conflict: true, id });
/* every file an applicant names in an application has reached the portal and is theirs (as in boot.ts): a file the portal
   did not take is not a document. It is found by its key; a page opened before the keys were kept gives only its name and
   size (signs are left out of the names: they are cleaned in two ways). Files that stood in the application already (old)
   are not looked up again. A file sent before signing in, by the same visitor, is theirs from now on, so that it is tied
   to the application and the officials can open it (project.ts) */
async function filesKept(tx: Tx, who: Who, old: any, rec: any) {
  const list = (x: any): any[] => (Array.isArray(x) ? x : []), nameOf = (f: any) => String(f.fileName || f.name || '').replace(/[^\p{L}\p{M}\p{N}]+/gu, '').slice(0, 150);
  const all = (r: any) => [...list(r?.docs), ...list(r?.otherDocs)].flatMap((d: any) => [d, ...list(d?.more)]).filter((f: any) => f && typeof f === 'object');
  const one = (f: any) => canon([f.key || '', nameOf(f), +f.size || 0]), was = new Set(all(old).map(one)), added = all(rec).filter((f: any) => !was.has(one(f)));
  if (!added.length) return;
  const a = who.account!, kept = await tx.select({ key: T.files.key, name: T.files.name, size: T.files.size, account: T.files.uploadedByAccount }).from(T.files).where(or(
    eq(T.files.uploadedByAccount, a.id), and(eq(T.files.uploadedBySession, who.session!.id), isNull(T.files.uploadedByAccount)), a.registrationId ? eq(T.files.registrationId, a.registrationId) : sql`false`,
    sql`${T.files.applicationId} in (select id from applications where applicant_account = ${a.id})`));
  const found = added.map((f: any) => kept.find(k => k.size === +f.size && (f.key ? k.key === String(f.key) : nameOf(k) === nameOf(f))));
  if (found.some(k => !k)) no(LIFE_MSG.file, 403, { files: true });
  const early = found.filter(k => !k!.account).map(k => k!.key);
  if (early.length) await tx.update(T.files).set({ uploadedByAccount: a.id }).where(inArray(T.files.key, early));
}
const CODES = ['1.1', '1.2', '1.3', '1.4', '2.1', '2.2', '2.3'];
const STAGES = ['department_scrutiny', 'sec_appraisal', 'amc_review', 'sanctioned', 'rejected'];
const APP_ID = /^KISM-(\d\.\d)-(\d{4,6})$/;

/* where each desk may send an application from the step it holds */
const MOVES: Record<string, Record<string, string[]>> = {
  scrutiny: { department_scrutiny: ['sec_appraisal', 'amc_review', 'rejected'] },
  appraisal: { sec_appraisal: ['amc_review'] },
  decision: { amc_review: ['sanctioned', 'rejected', 'sec_appraisal', 'department_scrutiny'] }      /* back to Scrutiny: only an additional zone (steps.ts) */
};

/* what only officials record on an application, and what only the applicant gives */
const OFFICIALS_RECORD = ['score', 'ruleChecks', 'v3Appraisal', 'coi', 'v3Su', 'ruleHow', 'ruleDraft', 'evalDocs',
  'reopened', 'reopenedAt', 'reopenedBy', 'reopenedRemarks', 'reopenCount', 'rejectedAtStage', 'rejectedAuto', 'notifications'];
const APPLICANT_GAVE = ['values', 'title', 'group', 'applicantName', 'entityName', 'eligibility'];

const isSample = (rec: any) => !!rec && (rec.demo === true || rec.formSample === true || (!env.demo && /\.demo$|@cips\.test$/i.test(String(rec.applicantEmail || ''))));

/* the history is only added to. One exception, as Version 3 works: just after a desk writes its line, the screens add
   the amount to that line's remarks ("Sanctioned assistance: ..."). So the newest line may gain words at the end of
   its remarks within 15 minutes of the step that wrote it (lastAt: the server's own time of that step), by the person who
   wrote it (me: the saver's name as records keep it; official: whether the saver is an official); nothing else in it,
   or in any earlier line, may change. */
function historyKept(oldH: unknown, newH: unknown, me = '', official = false, lastAt: string | null = null) {
  const a = Array.isArray(oldH) ? oldH : [], b = Array.isArray(newH) ? newH : null;
  if (!b || b.length < a.length) return false;
  return a.every((h, i) => {
    if (canon(h) === canon(b[i])) return true;
    const n = b[i];
    if (i !== a.length - 1 || !h || !n || typeof h !== 'object' || typeof n !== 'object') return false;
    const { remarks: r0, ...rest0 } = h as Record<string, unknown>, { remarks: r1, ...rest1 } = n as Record<string, unknown>;
    if (canon(rest0) !== canon(rest1)) return false;
    if ((h as any).actor !== me || official !== ((h as any).role !== 'applicant')) return false;
    if (!String(r1 ?? '').startsWith(String(r0 ?? '').replace(/\.$/, ''))) return false;
    const at = Date.parse(String(lastAt || ''));
    return isFinite(at) && Date.now() - at < 15 * 60_000;
  });
}

/* run a change in one transaction; a refusal undoes it and is written down */
export async function guarded<R>(who: Who, action: string, target: string, fn: (tx: Tx) => Promise<R>): Promise<R> {
  try {
    return await db.transaction(fn);
  } catch (e) {
    if (e instanceof Refused) await audit(who, action, target, 'refused', { en: e.en });
    throw e;
  }
}

/* ---------------- applications ---------------- */

type Up = { record: any; version: number | null };
export async function saveApplications(who: Who, body: { upserts?: Up[]; deletes?: { id: string; version: number | null }[] }) {
  if (!who.account || !who.session) no(M.signInFirst, 401);
  const acct = who.account!, desk = who.session!.desk || null;
  const ups = Array.isArray(body.upserts) ? body.upserts : [], dels = Array.isArray(body.deletes) ? body.deletes : [];
  const versions: Record<string, number | null> = {};
  const target = [...ups.map(u => u?.record?.id), ...dels.map(d => d?.id)].filter(Boolean).join(',').slice(0, 300);

  await guarded(who, 'save applications', target, async tx => {
    for (const u of ups) {
      let rec = u && u.record;
      if (!rec || typeof rec !== 'object' || Array.isArray(rec)) no(M.notAllowed, 400);
      const id = String(rec.id || ''), m = APP_ID.exec(id);
      if (!m || m[1] !== rec.code || !CODES.includes(rec.code) || !STAGES.includes(rec.stage)) no(M.notAllowed, 400);
      if (isSample(rec)) no(M.noSamples);
      const [row] = await tx.select().from(T.applications).where(eq(T.applications.id, id)).for('update');

      if (!row) {
        /* a new application: only its applicant submits it, at the first step, under a number the server gave out */
        if (who.kind !== 'applicant') no(M.notAllowed);
        if (!sameEmail(rec.applicantEmail, acct.email)) no(M.notAllowed);
        if (acct.registrationId ? rec.regId !== acct.registrationId : !!rec.regId) no(M.notAllowed);
        if (rec.stage !== 'department_scrutiny' || rec.deficiency || +rec.resubmitCount > 0 || rec.life) no(M.notAllowed);
        if (!historyKept([], rec.history)) no(M.history);
        /* in the applicant's own name (v3-layer 3466-3475: the session's name) */
        const me = cleanText(String(acct.name ?? ''));
        if (rec.applicantName !== me || !Array.isArray(rec.history) || (rec.history[0] || {}).actor !== me) no(M.notAllowed);
        const [c] = await tx.select().from(T.counters).where(eq(T.counters.key, 'APP/' + rec.code));
        if (!c || +m![2] > c.value) no(M.notAllowed);
        /* the Guidelines' conditions the portal can check at application: the call is open, the registered kind of
           entity may apply, and the step and its documents are complete */
        const [call] = await tx.select().from(T.calls).where(eq(T.calls.code, rec.code));
        if (!callOpen(callSet(call), env.demo)) no(STEP_MSG.callClosed);
        if (rec.regId) {
          const [reg] = await tx.select().from(T.registrations).where(eq(T.registrations.id, String(rec.regId)));
          const kp = kindProblem(rec.code, String((reg?.record as any)?.type || '')); if (kp) no(kp);
        }
        if (rec.code === '1.2') {
          /* a designated zone, under its own name */
          const z = (await designatedZones(tx)).find(z => z.id === rec.zoneId), named = (n: unknown) => !!z && cleanText(String(n ?? '')) === cleanText(z.name);
          if (!named(rec.zoneName) || !named((rec.values || {}).zone)) no(STEP_MSG.zone);
        }
        checkNewRecord(rec);
        await filesKept(tx, who, null, rec);
        const first: LastStep = { name: 'submit', account: acct.id, at: new Date().toISOString() };
        await tx.insert(T.applications).values({ id, ...appColumns(rec), applicantAccount: acct.id, record: rec, lastStep: first, version: 1 });
        versions[id] = 1;
      } else {
        /* a change to an application kept already */
        if (u.version == null || +u.version !== row.version) conflict(id);
        const old: any = row.record;
        /* an applicant's page holds the application without the offices' own part: it is taken from the kept record */
        if (who.kind === 'applicant') {
          if (row.applicantAccount !== acct.id) no(M.notAllowed);
          /* approved, its letter not uploaded yet: under process for the applicant, who has nothing to change on it */
          if (letterAwaited(old)) { if (canon(normalRecord(rec)) !== canon(applicantCopy(old))) no(M.notAllowed); versions[id] = row.version; continue; }
          rec = withOffices(old, rec);
        }
        if (rec.code !== old.code || !sameEmail(rec.applicantEmail, old.applicantEmail) || (rec.regId || null) !== (old.regId || null) || String(rec.submittedAt || '') !== String(old.submittedAt || '')) no(M.notAllowed);
        /* both sides as Version 3's page leaves a record once loaded: its own rewording of some history lines, and its
           repairs, are not a change (v3words.ts) */
        const oldN = normalRecord(old), recN = normalRecord(rec);
        if (!historyKept(oldN.history, recN.history, cleanText(String(acct.name ?? '')), who.kind === 'official', (row.lastStep as LastStep)?.at ?? null)) no(M.history);
        const answered = !!old.deficiency && !rec.deficiency;
        if (who.kind === 'applicant') {
          /* the applicant answers a return (at most twice) and fills in what comes after approval; they cannot move
             the application, return it to themselves, or change what officials record */
          if (row.applicantAccount !== acct.id) no(M.notAllowed);
          if (rec.stage !== old.stage) no(M.notAllowed);
          if (!old.deficiency && rec.deficiency) no(M.notAllowed);
          const n0 = +old.resubmitCount || 0, n1 = +rec.resubmitCount || 0;
          if (n1 !== n0 && !(old.deficiency && n1 === n0 + 1 && n1 <= 2)) no(M.notAllowed);
          if (answered && n1 !== n0 + 1) no(M.notAllowed);
          if (OFFICIALS_RECORD.some(k => canon(rec[k]) !== canon(old[k]))) no(M.notAllowed);
          if (rec.deficiencyRemarks !== old.deficiencyRemarks && rec.deficiencyRemarks) no(M.notAllowed);
        } else if (who.kind === 'official') {
          /* a desk moves an application only as far as its own step allows, and never changes what the applicant gave */
          const holds = !!(MOVES[desk || ''] || {})[old.stage];
          /* reopening a rejected application, from any desk of the Department: back to scrutiny, the count of
             resubmissions starting again (steps.ts, 'reopen') */
          const reopening = old.stage === 'rejected' && rec.stage === 'department_scrutiny' && officeOf(acct.office) === 'department';
          if (rec.stage !== old.stage && !reopening && !(MOVES[desk || ''] || {})[old.stage]?.includes(rec.stage)) no(M.stage);
          if ((+rec.resubmitCount || 0) !== (+old.resubmitCount || 0) && !(reopening && !+rec.resubmitCount)) no(M.notAllowed);
          if (!old.deficiency && rec.deficiency && !holds) no(M.notAllowed);
          if (APPLICANT_GAVE.some(k => canon(rec[k]) !== canon(old[k]))) no(M.notAllowed);
        } else no(M.notAllowed);
        if (who.kind === 'applicant') await filesKept(tx, who, old, rec);
        /* stage 2: the save must be one step of the workflow (steps.ts) */
        const need: LifeNeed = { files: [] };
        const last = (row.lastStep as LastStep) || null;
        /* 2.2: at most two Centres of Excellence (15.2); the count needs the other applications (steps.ts) */
        let centres = 0;
        if (centresToCount(oldN, recN)) {
          const rows = await tx.select({ id: T.applications.id, record: T.applications.record }).from(T.applications).where(eq(T.applications.code, '2.2')).for('update');
          centres = rows.filter(r => centreCounts(r.record, id)).length;
        }
        if (oldN.stage === 'sanctioned') await takenRefs(tx, oldN, recN, need);
        const step = canon(recN) !== canon(oldN) ? checkStep(who, desk, oldN, recN, last, need, centres) : last;
        await lifeNeeds(tx, who, id, need);
        if (canon(rec) !== canon(old)) {
          await tx.update(T.applications).set({ ...appColumns(rec), record: rec, lastStep: step, version: row.version + 1, updatedAt: new Date() }).where(eq(T.applications.id, id));
          versions[id] = row.version + 1;
        } else versions[id] = row.version;
      }
      await projectApplication(tx, rec, { account: acct.id, desk });
    }

    for (const d of dels) {
      const id = String(d && d.id || '');
      if (!env.demo) no(M.noDelete);
      const [row] = await tx.select().from(T.applications).where(eq(T.applications.id, id)).for('update');
      if (!row) { versions[id] = null; continue; }
      if (who.kind === 'applicant' && row.applicantAccount !== acct.id) no(M.notAllowed);
      if (who.kind !== 'applicant' && who.kind !== 'official') no(M.notAllowed);
      if (d.version == null || +d.version !== row.version) conflict(id);
      await forgetApplication(tx, id);
      versions[id] = null;
    }
  });
  await audit(who, 'save applications', target, 'done', { saved: ups.length, deleted: dels.length });
  return { versions };
}

/* a new reference number for an application, given out one after another (KISM-1.1-0001) */
export async function nextApplicationId(who: Who, code: string) {
  if (who.kind !== 'applicant') no(M.signInFirst, 401);
  if (!CODES.includes(code)) no(M.notAllowed, 400);
  const key = 'APP/' + code;
  const res = await db.execute(sql`insert into counters (key, value)
    values (${key}, coalesce((select max(substring(id from '[0-9]+$')::int) from applications where code = ${code}), 0) + 1)
    on conflict (key) do update set value = counters.value + 1 returning value`);
  const n = Number((res as any).rows[0].value);
  return `KISM-${code}-${String(n).padStart(4, '0')}`;
}

/* the demonstration's "Clear all applications": every application goes, numbering starts again at 0001, accounts
   and registrations stay (as on Version 3). Refused outside the demonstration. */
export async function clearAllApplications(who: Who) {
  if (!env.demo) no(M.noDelete);
  const n = await guarded(who, 'clear all applications', 'all', async tx => {
    const rows = await tx.select({ id: T.applications.id }).from(T.applications).for('update');
    for (const r of rows) await forgetApplication(tx, r.id);
    await tx.update(T.files).set({ applicationId: null }).where(isNotNull(T.files.applicationId));
    await tx.delete(T.counters).where(like(T.counters.key, 'APP/%'));
    return rows.length;
  });
  await audit(who, 'clear all applications', 'all', 'done', { n });
  return n;
}

/* ---------------- registrations: the Department verifies or returns them ---------------- */

const REG_FIXED = ['id', 'entity', 'type', 'pan', 'cin', 'state', 'nodal', 'desig', 'email', 'mobile', 'docs', 'submittedAt'];
export async function saveRegistrations(who: Who, body: { upserts?: Up[]; deletes?: unknown[] }) {
  if (who.kind !== 'official' || officeOf(who.account?.office) !== 'department' || who.session?.desk !== 'verify') no(M.notAllowed);
  if (Array.isArray(body.deletes) && body.deletes.length) no(M.notAllowed);
  const ups = Array.isArray(body.upserts) ? body.upserts : [];
  const versions: Record<string, number> = {};
  const target = ups.map(u => u?.record?.id).join(',').slice(0, 300);
  await guarded(who, 'save registrations', target, async tx => {
    for (const u of ups) {
      const rec = u && u.record; const id = String(rec?.id || '');
      const [row] = await tx.select().from(T.registrations).where(eq(T.registrations.id, id)).for('update');
      if (!row) no(M.notAllowed);
      if (u.version == null || +u.version !== row.version) conflict(id);
      const old: any = row.record;
      if (REG_FIXED.some(k => canon(rec[k]) !== canon(old[k]))) no(M.notAllowed);
      if (!['pending', 'verified', 'returned'].includes(rec.status)) no(M.notAllowed, 400);
      if (rec.status !== old.status && old.status !== 'pending') no(M.notAllowed);
      if (!historyKept(old.history, rec.history)) no(M.history);
      if (rec.status === 'verified' && old.status !== 'verified') {
        /* verified: the Authorised Signatory gets an applicant account; one email belongs to one account only */
        const [have] = await tx.select().from(T.accounts).where(sql`lower(${T.accounts.email}) = ${String(rec.email).trim().toLowerCase()}`);
        if (have && (have.kind !== 'applicant' || (have.registrationId && have.registrationId !== id))) no(M.emailTaken);
        if (have) await tx.update(T.accounts).set({ name: rec.nodal, mobile: rec.mobile, registrationId: id, active: true }).where(eq(T.accounts.id, have.id));
        else await tx.insert(T.accounts).values({ kind: 'applicant', name: rec.nodal, email: String(rec.email).trim(), mobile: rec.mobile, registrationId: id });
      }
      await tx.update(T.registrations).set({ status: rec.status, remarks: rec.remarks || '', record: rec, version: row.version + 1, updatedAt: new Date() }).where(eq(T.registrations.id, id));
      versions[id] = row.version + 1;
    }
  });
  await audit(who, 'save registrations', target, 'done', { saved: ups.length });
  return { versions };
}

/* ---------------- Calls for Proposals, their log, incubators: the Department only ---------------- */

export const department = (who: Who) => { if (who.kind !== 'official' || officeOf(who.account?.office) !== 'department') no(M.notAllowed); };
const isDay = (d: unknown) => d === '' || d == null || /^\d{4}-\d{2}-\d{2}$/.test(String(d));

export async function saveCalls(who: Who, value: unknown) {
  department(who);
  const all = value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, any>) : no(M.notAllowed, 400);
  await guarded(who, 'save calls', 'calls', async tx => {
    for (const [code, call] of Object.entries(all)) {
      if (!/^[12]\.[1-4]$/.test(code) || !call || typeof call !== 'object') no(M.notAllowed, 400);
      if (!isDay(call.opens) || !isDay(call.closes) || (call.opens && call.closes && call.closes < call.opens)) no(M.notAllowed, 400);
      const [row] = await tx.select().from(T.calls).where(eq(T.calls.code, code));
      if (callSet(row) && canon(row.record) === canon(call)) continue;
      const v = { opens: call.opens || null, closes: call.closes || null, ref: call.ref || null, record: call, updatedAt: new Date(), updatedBy: who.account!.id };
      if (row) await tx.update(T.calls).set(v).where(eq(T.calls.code, code)); else await tx.insert(T.calls).values({ code, ...v });
    }
  });
  await audit(who, 'save calls', 'calls', 'done');
}

export async function saveCallLog(who: Who, value: unknown) {
  department(who);
  const list = Array.isArray(value) ? value : no(M.notAllowed, 400);
  const kept = await db.select({ entry: T.callLog.entry }).from(T.callLog);
  const seen = new Set(kept.map(k => canon(k.entry)));
  const add = list.filter(e => e && typeof e === 'object' && !seen.has(canon(e)));
  if (add.length) await db.insert(T.callLog).values(add.map(e => ({ at: new Date(String(e.at || Date.now())), code: e.code ? String(e.code) : null, what: e.what ? String(e.what) : null, by: e.by ? String(e.by) : null, entry: e })));
}

export async function saveIncubators(who: Who, value: unknown) {
  department(who);
  const list = Array.isArray(value) ? value : no(M.notAllowed, 400);
  if (list.some(x => !x || typeof x !== 'object' || !x.id || /\.demo$|@cips\.test$/i.test(String(x.email || '')) || /\(Demo\)/.test(JSON.stringify(x.fields || {})))) no(M.noSamples);
  await guarded(who, 'save incubators', 'incubators', async tx => {
    const ids = list.map(x => String(x.id));
    if (ids.length) await tx.delete(T.incubatorDecisions).where(notInArray(T.incubatorDecisions.id, ids));
    else await tx.delete(T.incubatorDecisions);
    for (const x of list) {
      const v = { status: x.status ? String(x.status) : null, email: x.email ? String(x.email) : null, record: x, updatedAt: new Date() };
      const [row] = await tx.select().from(T.incubatorDecisions).where(eq(T.incubatorDecisions.id, String(x.id)));
      if (row) await tx.update(T.incubatorDecisions).set(v).where(eq(T.incubatorDecisions.id, String(x.id)));
      else await tx.insert(T.incubatorDecisions).values({ id: String(x.id), ...v });
    }
  });
  await audit(who, 'save incubators', 'incubators', 'done');
}

