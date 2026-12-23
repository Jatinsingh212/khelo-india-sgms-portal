import { route } from '@/lib/route';
import { ok, readJson } from '@/lib/http';
import { nextApplicationId } from '@/lib/sync';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => {
  const { code } = await readJson(req, 1000);
  return ok({ id: await nextApplicationId(who, String(code || '')) });
});
