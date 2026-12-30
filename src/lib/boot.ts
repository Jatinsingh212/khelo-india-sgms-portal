/* What the page is given when it opens: only what the person signed in may see.
   - everybody: the Calls for Proposals and the notices of the Department;
   - not signed in: also their own registration, once their OTP is checked;
   - an applicant: their own applications, without what the offices keep for themselves (applicant-view.ts), and their
     registration, the calls, the files they uploaded, and the designated zones, by name, to choose from (zones.ts);
   - an official: every application and registration, the calls and their log, and the files of those records. */
import { asc, eq, inArray, isNotNull, or, sql, and, isNull } from 'drizzle-orm';
import { db, schema } from './db';
import { env } from './env';
import { legacySession, type Who } from './auth';
import { designatedZones } from './zones';
import { applicantCopy, officeFiles } from './applicant-view';
import { asNotices, NOTICES } from './notices';
import { callSet } from './steps';

const T = schema;

export async function bootFor(who: Who) {
  const data: Record<string, unknown> = { cipsApplications: [], cipsV3Regs: [], cipsCalls: null, cipsNotices: null, cipsCallsLog: [], cipsIncubators: [], cipsOfficials: [], kv3FileIndex: [] };
  const versions = { apps: {} as Record<string, number>, regs: {} as Record<string, number> };

  /* the lists that do not wait for each other are asked for together */
  const kept = await db.select().from(T.calls), calls = kept.filter(c => c.code !== NOTICES && callSet(c));
  data.cipsNotices = asNotices(kept.find(c => c.code === NOTICES)?.record);
  if (calls.length) data.cipsCalls = Object.fromEntries(calls.map(c => [c.code, c.record]));

  let apps: (typeof T.applications.$inferSelect)[] = [], regs: (typeof T.registrations.$inferSelect)[] = [], files: (typeof T.files.$inferSelect)[] = [];
  const acct = who.account, sid = who.session?.id ?? null;
  if (who.kind === 'official') {
    [apps, regs, files] = await Promise.all([
      db.select().from(T.applications).orderBy(asc(T.applications.submittedAt), asc(T.applications.id)),
      db.select().from(T.registrations).orderBy(asc(T.registrations.submittedAt)),
      db.select().from(T.files).where(or(isNotNull(T.files.applicationId), isNotNull(T.files.registrationId), eq(T.files.uploadedByAccount, acct!.id)))]);
    data.cipsCallsLog = (await db.select().from(T.callLog).orderBy(asc(T.callLog.id))).slice(-50).map(r => r.entry);
    data.cipsIncubators = (await db.select().from(T.incubatorDecisions)).map(r => r.record);
  } else if (who.kind === 'applicant') {
    apps = await db.select().from(T.applications).where(eq(T.applications.applicantAccount, acct!.id)).orderBy(asc(T.applications.submittedAt), asc(T.applications.id));
    regs = await db.select().from(T.registrations).where(or(acct!.registrationId ? eq(T.registrations.id, acct!.registrationId) : sql`false`, acct!.mobile ? eq(T.registrations.mobile, acct!.mobile) : sql`false`)).orderBy(asc(T.registrations.submittedAt));
    files = await db.select().from(T.files).where(or(eq(T.files.uploadedByAccount, acct!.id), sid ? and(eq(T.files.uploadedBySession, sid), isNull(T.files.uploadedByAccount)) : sql`false`, acct!.registrationId ? eq(T.files.registrationId, acct!.registrationId) : sql`false`, apps.length ? inArray(T.files.applicationId, apps.map(a => a.id)) : sql`false`));
    /* the Department's evaluation documents are not sent to an applicant, nor is the file of a letter */
    const inside = new Set(apps.flatMap(a => officeFiles(a.record)));
    files = files.filter(f => !inside.has(f.key));
    data.cipsIncubators = (await db.select().from(T.incubatorDecisions)).map(r => r.record);
    data.cipsZones = await designatedZones(db, acct!.id);
  } else if (who.session) {
    if (who.session.pendingMobile) regs = await db.select().from(T.registrations).where(eq(T.registrations.mobile, who.session.pendingMobile)).orderBy(asc(T.registrations.submittedAt));
    files = await db.select().from(T.files).where(eq(T.files.uploadedBySession, who.session.id));
  }
  data.cipsApplications = apps.map(a => { versions.apps[a.id] = a.version; return who.kind === 'official' ? a.record : applicantCopy(a.record); });
  data.cipsV3Regs = regs.map(r => { versions.regs[r.id] = r.version; return r.record; });
  data.kv3FileIndex = files.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt))
    .map(f => ({ k: f.key, n: f.name, s: f.size, m: f.lastModified ? Number(f.lastModified) || f.lastModified : undefined, t: f.type, at: new Date(f.createdAt).toISOString(), a: f.applicationId || undefined }));
  /* the demonstration's "Clear all applications" box says how many there are */
  const appCount = env.demo ? Number((await db.select({ n: sql<number>`count(*)` }).from(T.applications))[0]?.n || 0) : undefined;
  return { demo: env.demo, session: legacySession(who), data, versions, appCount };
}
