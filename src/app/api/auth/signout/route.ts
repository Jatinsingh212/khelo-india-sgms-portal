import { route } from '@/lib/route';
import { ok } from '@/lib/http';
import { closeSession } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { bootFor } from '@/lib/boot';

export const dynamic = 'force-dynamic';
export const POST = route(async (_req, who) => {
  if (who.session) { await audit(who, 'signed out', null, 'done'); await closeSession(who); }
  return ok({ boot: { ok: true, ...(await bootFor(who)) } });
});
