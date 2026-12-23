import { route } from '@/lib/route';
import { ok } from '@/lib/http';
import { bootFor } from '@/lib/boot';

export const dynamic = 'force-dynamic';
export const GET = route(async (_req, who) => ok(await bootFor(who)));
