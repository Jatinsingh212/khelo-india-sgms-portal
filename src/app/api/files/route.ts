/* an uploaded file: checked by its content (PDF, PNG or JPEG) and size, then kept in the file store */
import { NextRequest } from 'next/server';
import { createHash, randomBytes } from 'node:crypto';
import { and, eq, gt, sql } from 'drizzle-orm';
import { route } from '@/lib/route';
import { ok, refuse } from '@/lib/http';
import { ensureSession } from '@/lib/auth';
import { db, schema } from '@/lib/db';
import { env } from '@/lib/env';
import { putFile, sniff } from '@/lib/storage';
import { M, fill } from '@/lib/messages';
import { audit } from '@/lib/audit';

export const dynamic = 'force-dynamic';

async function body(req: NextRequest, max: number) {
  const len = +(req.headers.get('content-length') || 0);
  if (len > max) return null;
  const chunks: Buffer[] = []; let n = 0;
  const reader = req.body?.getReader(); if (!reader) return Buffer.alloc(0);
  for (;;) {
    const { done, value } = await reader.read(); if (done) break;
    n += value.length; if (n > max) { try { await reader.cancel(); } catch {} return null; }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks);
}
const cleanName = (s: string) => s.replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 200) || 'file';

export const POST = route(async (req, who) => {
  const max = env.maxUploadBytes, mb = Math.round(max / 1048576);
  const bytes = await body(req, max);
  if (!bytes) { const m = fill(M.fileBig, mb); return refuse(m[0], m[1], 413); }
  const type = sniff(bytes);
  if (!type || !bytes.length) return refuse(M.fileType[0], M.fileType[1], 415);
  const s = await ensureSession(who);
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(schema.files)
    .where(and(eq(schema.files.uploadedBySession, s.id), gt(schema.files.createdAt, new Date(Date.now() - 3600_000))));
  if (n >= 200) return refuse('Too many files in one hour. Try again later.', 'एक घंटे में बहुत अधिक फ़ाइलें। बाद में फिर से प्रयास करें।', 429);
  let name = 'file'; try { name = cleanName(decodeURIComponent(req.headers.get('x-file-name') || 'file')); } catch {}
  const key = 'kf' + Date.now().toString(36) + randomBytes(6).toString('hex');
  const stored = await putFile(key, bytes, type);
  const row = {
    key, name, size: bytes.length, type, sha256: createHash('sha256').update(bytes).digest('hex'), store: stored.store, path: stored.path,
    lastModified: (req.headers.get('x-last-modified') || '').replace(/\D/g, '').slice(0, 15) || null,
    uploadedByAccount: who.account?.id || null, uploadedBySession: s.id
  };
  const [f] = await db.insert(schema.files).values(row).returning();
  await audit(who, 'file uploaded', key, 'done', { name, size: bytes.length, type });
  return ok({ file: { k: f.key, n: f.name, s: f.size, m: f.lastModified ? Number(f.lastModified) : undefined, t: f.type, at: new Date(f.createdAt).toISOString() } });
});
