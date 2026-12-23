/* checks the OTP; then signs in a verified registration, or lets the number register or see its registration */
import { route } from '@/lib/route';
import { ok, readJson } from '@/lib/http';
import { checkOtp } from '@/lib/otp';
import { latestRegistration } from '@/lib/registration';
import { openSession, sameEmail, legacySession } from '@/lib/auth';
import { db, schema } from '@/lib/db';
import { eq } from 'drizzle-orm';
import { M } from '@/lib/messages';
import { audit } from '@/lib/audit';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => {
  const b = await readJson(req, 10_000);
  const mobile = String(b.mobile || '').trim(), code = String(b.otp || '').trim();
  const r = await checkOtp(mobile, code);
  if (!r.ok) { await audit(who, 'otp checked', null, 'refused'); return NextResponse.json({ ok: false, en: r.msg[0], hi: r.msg[1] }, { status: 400 }); }
  const reg = await latestRegistration(mobile);
  if (!reg) { await openSession(who, { pendingMobile: mobile }); return ok({ next: 'register' }); }
  if (reg.status !== 'verified') { await openSession(who, { pendingMobile: mobile }); return ok({ next: 'status', reg: reg.record }); }
  const [acct] = await db.select().from(schema.accounts).where(eq(schema.accounts.registrationId, reg.id));
  if (!acct || !acct.active || !sameEmail(acct.email, reg.email)) return NextResponse.json({ ok: false, field: 'v3Mob', en: M.regTaken[0], hi: M.regTaken[1] }, { status: 409 });
  await openSession(who, { accountId: acct.id });
  await audit(who, 'signed in', reg.id, 'done');
  return ok({ next: 'signin', reg: reg.record, session: legacySession(who) });
});
