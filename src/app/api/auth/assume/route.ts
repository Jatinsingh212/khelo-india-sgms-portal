/* the screens ask to start a session for someone: allowed when the server has already signed that person in, or for
   the demonstration applicant when DEMO_MODE is on */
import { route } from '@/lib/route';
import { ok, readJson, refuse } from '@/lib/http';
import { DEMO_APPLICANT, demoApplicant, legacySession, openSession, sameEmail } from '@/lib/auth';
import { env } from '@/lib/env';
import { M } from '@/lib/messages';
import { audit } from '@/lib/audit';
import { bootFor } from '@/lib/boot';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => {
  const b = await readJson(req, 10_000);
  const role = b.role ? String(b.role) : null, s = legacySession(who);
  if (s && (role ? s.kind === 'official' && s.role === role : s.kind === 'applicant' && sameEmail(s.email, b.email))) return ok({ changed: false, session: s });
  if (env.demo && !role && sameEmail(b.email, DEMO_APPLICANT.email)) {
    const a = await demoApplicant();
    await openSession(who, { accountId: a.id });
    await audit(who, 'signed in (demonstration)', 'applicant', 'done');
    /* boot: what this person may see, in the same answer, so that the page need not ask again */
    return ok({ changed: true, session: legacySession(who), boot: { ok: true, ...(await bootFor(who)) } });
  }
  return refuse(M.signInFirst[0], M.signInFirst[1], 401);
});
