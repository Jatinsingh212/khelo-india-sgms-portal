/* One-time passwords for applicants. Only a scrambled copy is kept; each lasts 5 minutes and allows 3 tries.
   DEMO_MODE=true: the OTP is shown on the screen, as on the live Version 3. Otherwise it is sent by the sender named in
   OTP_SENDER (otp-send.ts: SMS through AWS End User Messaging, or email through Amazon SES). */
import { createHash, randomInt, randomUUID } from 'node:crypto';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import { db, schema } from './db';
import { env } from './env';
import { M, fill, type Msg } from './messages';
import { refuse } from './http';
import { sendOtp } from './otp-send';

const scramble = (id: string, code: string) => createHash('sha256').update(id + ':' + code).digest('hex');
export const validMobile = (m: string) => /^[6-9]\d{9}$/.test(m);


export async function requestOtp(mobile: string): Promise<{ shown: string | null }> {
  if (!validMobile(mobile)) { const m = M.mobile; refuse(m[0], m[1], 400); }
  const hourAgo = new Date(Date.now() - 3600_000);
  const recent = await db.select().from(schema.otpCodes).where(and(eq(schema.otpCodes.mobile, mobile), gt(schema.otpCodes.createdAt, hourAgo))).orderBy(desc(schema.otpCodes.createdAt));
  if (recent[0]) {
    const wait = 30 - Math.floor((Date.now() - new Date(recent[0].createdAt).getTime()) / 1000);
    if (wait > 0) { const m = fill(M.otpWait, wait); refuse(m[0], m[1], 429); }
  }
  if (recent.length >= 10) { const m = M.otpHour; refuse(m[0], m[1], 429); }
  const code = String(randomInt(100000, 1000000)), id = randomUUID();
  /* an earlier code for this number stops working */
  await db.update(schema.otpCodes).set({ usedAt: new Date() }).where(and(eq(schema.otpCodes.mobile, mobile), isNull(schema.otpCodes.usedAt)));
  await db.insert(schema.otpCodes).values({ id, mobile, codeHash: scramble(id, code), expiresAt: new Date(Date.now() + 5 * 60_000) });
  if (env.demo) return { shown: code };
  /* a code that could not be sent is dropped, so the 30-second wait does not apply to it */
  try { await sendOtp(mobile, code); } catch (e) { await db.delete(schema.otpCodes).where(eq(schema.otpCodes.id, id)); throw e; }
  return { shown: null };
}

export async function checkOtp(mobile: string, code: string): Promise<{ ok: true } | { ok: false; msg: Msg }> {
  if (!validMobile(mobile)) return { ok: false, msg: M.mobile };
  const [row] = await db.select().from(schema.otpCodes).where(and(eq(schema.otpCodes.mobile, mobile), isNull(schema.otpCodes.usedAt))).orderBy(desc(schema.otpCodes.createdAt)).limit(1);
  if (!row || new Date(row.expiresAt).getTime() < Date.now()) return { ok: false, msg: M.otpExpired };
  if (row.tries >= 3) return { ok: false, msg: M.otpTooMany };
  if (!/^\d{6}$/.test(code) || scramble(row.id, code) !== row.codeHash) {
    const tries = row.tries + 1;
    await db.update(schema.otpCodes).set({ tries }).where(eq(schema.otpCodes.id, row.id));
    return { ok: false, msg: tries >= 3 ? M.otpTooMany : M.otpWrong };
  }
  await db.update(schema.otpCodes).set({ usedAt: new Date() }).where(eq(schema.otpCodes.id, row.id));
  return { ok: true };
}
