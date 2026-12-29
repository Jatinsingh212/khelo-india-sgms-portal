/* Sign-in: sessions in the database, a cookie that page scripts cannot read, offices and desks.
   The screen only hides buttons; every route asks getWho() who is asking and decides from that. */
import { NextRequest, NextResponse } from 'next/server';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { db, schema } from './db';
import { env } from './env';
import { clientIp, isHttps } from './http';

export const COOKIE = 'sgms_session';
export type Session = typeof schema.sessions.$inferSelect;
export type Account = typeof schema.accounts.$inferSelect;
export type Who = {
  session: Session | null; account: Account | null;
  kind: 'anon' | 'applicant' | 'official';
  ip: string; ua: string; https: boolean;
  newToken?: string; clear?: boolean;            /* the cookie to set (or clear) on the answer */
};

/* one office, the Department of Sports, with all the desks (the owner, 29 December 2026); each desk works as one of the
   older roles of the screens. An account or a session of the former PMA office counts as the Department's. */
export const OFFICES: Record<string, { name: string; email: string; desks: string[] }> = {
  department: { name: 'Demo Department Officer', email: 'demo.department@cips.test', desks: ['verify', 'scrutiny', 'appraisal', 'decision', 'letters'] }
};
export const officeOf = (office: unknown) => (office === 'pma' ? 'department' : String(office || ''));
/* the desks an account may use: the demonstration's account all of them; an official's own account the ones it was given */
export const desksOf = (a: { demo?: boolean | null; office?: string | null; desks?: string[] | null }) =>
  (!a.demo && a.desks && a.desks.length ? a.desks : OFFICES[officeOf(a.office)]?.desks || []);
export const DESK_ROLE: Record<string, string> = { scrutiny: 'department', appraisal: 'sec_incentives', verify: 'pma', decision: 'amc', letters: 'department' };
export const DEMO_APPLICANT = { name: 'Demo Applicant', email: 'applicant.demo@cips.test' };

const hash = (t: string) => createHash('sha256').update(t).digest('hex');
const lower = (s: unknown) => String(s || '').trim().toLowerCase();

export async function getWho(req: NextRequest): Promise<Who> {
  const who: Who = { session: null, account: null, kind: 'anon', ip: clientIp(req), ua: (req.headers.get('user-agent') || '').slice(0, 300), https: isHttps(req) };
  const token = req.cookies.get(COOKIE)?.value;
  if (!token || token.length < 30) return who;
  const [s] = await db.select().from(schema.sessions)
    .where(and(eq(schema.sessions.tokenHash, hash(token)), gt(schema.sessions.expiresAt, new Date()))).limit(1);
  if (!s) return who;
  const now = Date.now();
  if (now - new Date(s.lastSeenAt).getTime() > 60_000) {          /* the time without use starts again */
    const exp = new Date(now + env.idleMinutes * 60_000);
    await db.update(schema.sessions).set({ lastSeenAt: new Date(now), expiresAt: exp }).where(eq(schema.sessions.id, s.id));
    s.lastSeenAt = new Date(now); s.expiresAt = exp;
  }
  who.session = s;
  if (s.accountId) {
    const [a] = await db.select().from(schema.accounts).where(eq(schema.accounts.id, s.accountId)).limit(1);
    if (a && a.active) { who.account = a; who.kind = a.kind === 'official' ? 'official' : 'applicant'; }
  }
  return who;
}

/* starts a session, or changes the one there is; a new secret is given each time (so an old cookie is worthless).
   The cookie is put on the answer by finish(). */
export async function openSession(who: Who, set: { accountId?: string | null; pendingMobile?: string | null; office?: string | null; desk?: string | null }) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + env.idleMinutes * 60_000);
  const values = { accountId: null, pendingMobile: null, office: null, desk: null, ...set };
  let row: Session;
  if (who.session) {
    [row] = await db.update(schema.sessions).set({ tokenHash: hash(token), lastSeenAt: new Date(), expiresAt, ...values }).where(eq(schema.sessions.id, who.session.id)).returning();
  } else {
    [row] = await db.insert(schema.sessions).values({ tokenHash: hash(token), expiresAt, ip: who.ip, userAgent: who.ua, ...values }).returning();
  }
  who.newToken = token; who.clear = false;
  who.session = row;
  if (values.accountId) {
    const [a] = await db.select().from(schema.accounts).where(eq(schema.accounts.id, values.accountId)).limit(1);
    who.account = a || null; who.kind = a ? (a.kind === 'official' ? 'official' : 'applicant') : 'anon';
    if (a) await db.update(schema.accounts).set({ lastSignInAt: new Date() }).where(eq(schema.accounts.id, a.id));
  } else { who.account = null; who.kind = 'anon'; }
  return row;
}

/* a session for someone not signed in (an upload before registration) */
export async function ensureSession(who: Who) {
  if (who.session) return who.session;
  return openSession(who, {});
}

export async function closeSession(who: Who) {
  if (who.session) await db.delete(schema.sessions).where(eq(schema.sessions.id, who.session.id));
  who.session = null; who.account = null; who.kind = 'anon'; who.newToken = undefined; who.clear = true;
}

/* the session cookie: only the server reads it (httpOnly), sent only to this site (SameSite=Lax), over HTTPS on AWS */
export function finish<R extends NextResponse>(res: R, who: Who): R {
  if (who.newToken) res.cookies.set(COOKIE, who.newToken, { httpOnly: true, sameSite: 'lax', secure: who.https, path: '/' });
  else if (who.clear) res.cookies.set(COOKIE, '', { httpOnly: true, sameSite: 'lax', secure: who.https, path: '/', maxAge: 0 });
  return res;
}

export async function setDesk(who: Who, office: string, desk: string) {
  if (!who.session) return;
  await db.update(schema.sessions).set({ office, desk }).where(eq(schema.sessions.id, who.session.id));
  who.session.office = office; who.session.desk = desk;
}

/* the desk of the page on which a button was pressed. One sign-in can be open in two windows at two desks: a step counts for the
   desk of its own page, if the account may use that desk */
export function atDeskOf(who: Who, desk: unknown): Who {
  const a = who.account, s = who.session, o = OFFICES[officeOf(s?.office)];
  if (who.kind !== 'official' || !a || !s || !o || officeOf(a.office) !== officeOf(s.office) || typeof desk !== 'string' || desk === s.desk) return who;
  if (!desksOf(a).includes(desk)) return who;
  return { ...who, session: { ...s, desk } };
}

export async function accountByEmail(email: string) {
  const [a] = await db.select().from(schema.accounts).where(sql`lower(${schema.accounts.email}) = ${lower(email)}`).limit(1);
  return a || null;
}

/* the one-click demonstration accounts (DEMO_MODE only): one per office, and the demonstration applicant */
export async function demoOfficial(office: string) {
  const o = OFFICES[office];
  const have = await accountByEmail(o.email);
  if (have) return have;
  const [a] = await db.insert(schema.accounts).values({ kind: 'official', name: o.name, email: o.email, office, desks: o.desks, demo: true }).returning();
  return a;
}
export async function demoApplicant() {
  const have = await accountByEmail(DEMO_APPLICANT.email);
  if (have) return have;
  const [a] = await db.insert(schema.accounts).values({ kind: 'applicant', name: DEMO_APPLICANT.name, email: DEMO_APPLICANT.email, demo: true }).returning();
  return a;
}

/* who is signed in, in the form the Version 3 screens use */
export function legacySession(who: Who) {
  const a = who.account; if (!a) return null;
  if (who.kind === 'official') {
    const office = officeOf(who.session?.office || a.office), desk = who.session?.desk || (OFFICES[office]?.desks[0] ?? '');
    return { kind: 'official', name: a.name, email: a.email, office, desk, role: DESK_ROLE[desk] || null };
  }
  return { kind: 'applicant', name: a.name, email: a.email, regId: a.registrationId || null, role: null };
}

export const sameEmail = (a: unknown, b: unknown) => !!lower(a) && lower(a) === lower(b);
