/* Notices and announcements (the owner, 28 December 2026): the Department of Sports gives a title and a PDF, and everybody
   can open it from the page Notices and Announcements. All of them are one record in the table of the Calls for Proposals,
   under a name that is no Sub-component's, so the database needs no new table. "off" names the portal's own notices that
   the Department has taken off the page. */
import { eq } from 'drizzle-orm';
import { db, schema, type Tx } from './db';
import { audit } from './audit';
import { cleanText } from './clean';
import { refuse } from './http';
import { department, guarded } from './sync';
import type { Who } from './auth';

const T = schema;
export const NOTICES = 'notices';
export type Notice = { id: string; title: string; key: string; at: string };
export type Notices = { items: Notice[]; off: string[] };

export const asNotices = (r: any): Notices => ({ items: Array.isArray(r?.items) ? r.items : [], off: Array.isArray(r?.off) ? r.off : [] });
export async function isNoticeFile(key: string) {
  const [row] = await db.select({ record: T.calls.record }).from(T.calls).where(eq(T.calls.code, NOTICES));
  return !!row && asNotices(row.record).items.some(x => x.key === key);
}

/* one change after the other: two officials at the same time do not lose each other's notice */
async function change(who: Who, action: string, target: string, fn: (now: Notices, tx: Tx) => Promise<Notices> | Notices) {
  department(who);
  const after = await guarded(who, action, target, async tx => {
    await tx.insert(T.calls).values({ code: NOTICES, record: { items: [], off: [] } }).onConflictDoNothing();
    const [row] = await tx.select().from(T.calls).where(eq(T.calls.code, NOTICES)).for('update');
    const next = await fn(asNotices(row.record), tx);
    await tx.update(T.calls).set({ record: next, updatedAt: new Date(), updatedBy: who.account!.id }).where(eq(T.calls.code, NOTICES));
    return next;
  });
  await audit(who, action, target, 'done');
  return after;
}

export function addNotice(who: Who, body: any) {
  const title = cleanText(String(body?.title ?? '')).replace(/\s+/g, ' ').trim(), key = String(body?.key ?? '');
  return change(who, 'add notice', key, async (now, tx) => {
    if (title.length < 3 || title.length > 250) refuse('Enter the title of the notice, in 3 to 250 characters.', 'सूचना का शीर्षक 3 से 250 अक्षरों में लिखें।', 400);
    if (now.items.some(x => x.key === key)) return now;            /* sent twice: it is there already */
    /* only a PDF that this official has just sent, and none that belongs to an application or a registration */
    const [f] = await tx.select().from(T.files).where(eq(T.files.key, key));
    if (!f || f.uploadedByAccount !== who.account!.id || f.applicationId || f.registrationId) refuse('The document has not reached the portal. Choose it again.', 'दस्तावेज़ पोर्टल तक नहीं पहुंचा। उसे फिर से चुनें।', 400);
    if (f.type !== 'application/pdf') refuse('Choose the document as a PDF file.', 'दस्तावेज़ पीडीएफ फ़ाइल के रूप में चुनें।', 400);
    return { ...now, items: [{ id: 'n' + key.slice(2), title, key, at: new Date().toISOString() }, ...now.items] };
  });
}

export function removeNotice(who: Who, id: string) {
  return change(who, 'remove notice', id.slice(0, 60), now => {
    if (/^p\d{1,2}$/.test(id)) return now.off.includes(id) ? now : { ...now, off: [...now.off, id] };
    return { ...now, items: now.items.filter(x => x.id !== id) };
  });
}
