/* an official signs in with their own account (email and password), when DEMO_MODE is off */
import { route } from '@/lib/route';
import { ok, readJson, refuse } from '@/lib/http';
import { OFFICES, accountByEmail, legacySession, openSession } from '@/lib/auth';
import { checkPassword } from '@/lib/password';
import { M } from '@/lib/messages';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => {
  const b = await readJson(req, 10_000);
  const a = await accountByEmail(String(b.email || ''));
  const good = !!a && a.kind === 'official' && a.active && !a.demo && !!a.office && await checkPassword(String(b.password || ''), a.passwordHash);
  if (!good) {
    await audit(who, 'official sign-in', String(b.email || '').slice(0, 120), 'refused');
    await new Promise(r => setTimeout(r, 600));
    return refuse(M.badLogin[0], M.badLogin[1], 401);
  }
  const desks = a!.desks && a!.desks.length ? a!.desks : OFFICES[a!.office!].desks;
  await openSession(who, { accountId: a!.id, office: a!.office, desk: desks[0] });
  await audit(who, 'official sign-in', a!.email, 'done');
  return ok({ office: a!.office, desk: desks[0], name: a!.name, session: legacySession(who) });
});
