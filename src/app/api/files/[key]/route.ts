/* opens an uploaded file, for those who may see it: officials; the applicant who uploaded it or whose application or
   registration it belongs to; a visitor not yet signed in, for what they uploaded themselves; everybody, for the document of
   a notice */
import { NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { route } from '@/lib/route';
import { refuse } from '@/lib/http';
import { db, schema } from '@/lib/db';
import { getFile } from '@/lib/storage';
import { M } from '@/lib/messages';
import { isNoticeFile } from '@/lib/notices';
import { officeFiles } from '@/lib/applicant-view';

export const dynamic = 'force-dynamic';
export const GET = route(async (_req, who, ctx) => {
  const { key } = await ctx.params;
  const [f] = await db.select().from(schema.files).where(eq(schema.files.key, String(key)));
  const none = () => refuse(M.fileNone[0], M.fileNone[1], 404);
  if (!f) return none();
  let may = false;
  if (who.kind === 'official') may = true;
  else if (who.session && f.uploadedBySession === who.session.id) may = true;
  else if (who.kind === 'applicant') {
    const a = who.account!;
    if (f.uploadedByAccount === a.id || (a.registrationId && f.registrationId === a.registrationId)) may = true;
    else if (f.applicationId) {
      const [app] = await db.select({ owner: schema.applications.applicantAccount, record: schema.applications.record }).from(schema.applications).where(eq(schema.applications.id, f.applicationId));
      /* the Department's evaluation documents and the letters are not for the applicant */
      may = !!app && app.owner === a.id && !officeFiles(app.record).includes(f.key);
    }
  }
  if (!may && !(await isNoticeFile(f.key))) return none();
  const stream = await getFile(f.store, f.path);
  if (!stream) return none();
  return new NextResponse(stream as any, { headers: {
    'Content-Type': f.type, 'Content-Length': String(f.size),
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(f.name)}`,
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff'
  } });
}, { change: false });
