import { route } from '@/lib/route';
import { ok } from '@/lib/http';
import { clearAllApplications } from '@/lib/sync';

export const dynamic = 'force-dynamic';
/* the demonstration's "Clear all applications" (refused when DEMO_MODE is off) */
export const POST = route(async (_req, who) => ok({ n: await clearAllApplications(who) }));
