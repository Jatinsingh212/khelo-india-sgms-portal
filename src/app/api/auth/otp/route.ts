/* an OTP for a mobile number (shown on the screen in the demonstration) */
import { route } from '@/lib/route';
import { ok, readJson } from '@/lib/http';
import { requestOtp } from '@/lib/otp';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => {
  const { mobile } = await readJson(req, 10_000);
  const r = await requestOtp(String(mobile || '').trim());
  await audit(who, 'otp requested', String(mobile || '').replace(/^(\d{2})\d{6}(\d{2})$/, '$1XXXXXX$2'), 'done');
  return ok({ shown: r.shown });
});
