import { route } from '@/lib/route';
import { ok } from '@/lib/http';
import { closeSession } from '@/lib/auth';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';
export const POST = route(async (_req, who) => {
  if (who.session) { await audit(who, 'signed out', null, 'done'); await closeSession(who); }
  return ok();
});
