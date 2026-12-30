/* an official moves to one of their office's desks; in the demonstration, one click signs in to the office */
import { route } from '@/lib/route';
import { ok, readJson, refuse } from '@/lib/http';
import { OFFICES, demoOfficial, desksOf, legacySession, officeOf, openSession, setDesk } from '@/lib/auth';
import { env } from '@/lib/env';
import { M } from '@/lib/messages';
import { audit } from '@/lib/audit';
import { bootFor } from '@/lib/boot';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => {
  const b = await readJson(req, 10_000);
  const office = officeOf(b.office), desk = String(b.desk || ''), o = OFFICES[office];
  if (!o || !o.desks.includes(desk)) return refuse(M.noDesk[0], M.noDesk[1], 400);
  const a = who.account;
  if (who.kind === 'official' && a && officeOf(a.office) === office && desksOf(a).includes(desk)) {
    const changed = who.session?.desk !== desk;
    if (changed) { await setDesk(who, office, desk); await audit(who, 'desk', desk, 'done'); }
    return ok({ changed: false, name: a.name, email: a.email, session: legacySession(who), boot: { ok: true, ...(await bootFor(who)) } });
  }
  if (env.demo) {
    const d = await demoOfficial(office);
    await openSession(who, { accountId: d.id, office, desk });
    await audit(who, 'signed in (demonstration)', office + ':' + desk, 'done');
    return ok({ changed: true, name: d.name, email: d.email, session: legacySession(who), boot: { ok: true, ...(await bootFor(who)) } });
  }
  if (who.kind === 'official') return refuse(M.noDesk[0], M.noDesk[1], 403);
  return refuse(M.officialFirst[0], M.officialFirst[1], 401);
});
