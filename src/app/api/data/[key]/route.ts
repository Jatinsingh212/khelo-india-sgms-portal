/* the screens save a record; the server checks it first (lib/sync.ts) */
import { route } from '@/lib/route';
import { ok, readJson, refuse } from '@/lib/http';
import { atDeskOf } from '@/lib/auth';
import { saveApplications, saveRegistrations, saveCalls, saveCallLog, saveIncubators } from '@/lib/sync';
import { clean } from '@/lib/clean';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who, ctx) => {
  const { key } = await ctx.params;
  /* kept as the screens read it (v3 cleans typed text on every read): see lib/clean.ts */
  const b = clean(await readJson(req));
  if (key === 'applications') return ok(await saveApplications(atDeskOf(who, b.desk), b));
  if (key === 'registrations') return ok(await saveRegistrations(atDeskOf(who, b.desk), b));
  if (key === 'calls') { await saveCalls(who, b.value); return ok(); }
  if (key === 'calllog') { await saveCallLog(who, b.value); return ok(); }
  if (key === 'incubators') { await saveIncubators(who, b.value); return ok(); }
  return refuse('Not found.', 'नहीं मिला।', 404);
});
