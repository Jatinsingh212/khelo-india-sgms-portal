/* the Department of Sports adds a notice or takes one off the page; what everybody sees comes with the page (lib/boot.ts) */
import { route } from '@/lib/route';
import { ok, readJson } from '@/lib/http';
import { addNotice, removeNotice } from '@/lib/notices';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => ok({ notices: await addNotice(who, await readJson(req)) }));
export const DELETE = route(async (req, who) => ok({ notices: await removeNotice(who, String(req.nextUrl.searchParams.get('id') || '')) }));
