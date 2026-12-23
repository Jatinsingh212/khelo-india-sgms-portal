/* The file store. FILE_STORE=local: a folder on this PC, outside the website. FILE_STORE=s3: Amazon S3.
   FILE_STORE=r2: the Cloudflare R2 bucket bound to the Worker as FILES. FILE_STORE=db: the file_bytes table (the
   Cloudflare test address, until an R2 bucket is used).
   Every file goes through here, so moving to AWS changes a setting, not the code. */
import { createReadStream } from 'node:fs';
import { mkdir, writeFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { env } from './env';
import { cloudflare } from './cf';
import { db, schema } from './db';
import { eq } from 'drizzle-orm';

export type Stored = { store: 'local' | 's3' | 'r2' | 'db'; path: string };

/* uploads are data, not part of the program: the build is told not to pack this folder */
const localRoot = () => path.resolve(/*turbopackIgnore: true*/ process.cwd(), env.fileDir);
const safe = (p: string) => { const full = path.resolve(/*turbopackIgnore: true*/ localRoot(), p); if (!full.startsWith(localRoot() + path.sep)) throw new Error('bad path'); return full; };

let s3: any = null;
async function s3client() {
  if (!s3) { const { S3Client } = await import('@aws-sdk/client-s3'); s3 = new S3Client({ region: env.awsRegion }); }
  return s3;
}

export async function putFile(key: string, bytes: Buffer, type: string): Promise<Stored> {
  const rel = `${new Date().toISOString().slice(0, 7)}/${key}`;
  if (env.fileStore === 'db') {
    await db.insert(schema.fileBytes).values({ path: rel, bytes });
    return { store: 'db', path: rel };
  }
  if (env.fileStore === 'r2') {
    const Key = env.s3Prefix + rel;
    await cloudflare().env.FILES.put(Key, new Uint8Array(bytes), { httpMetadata: { contentType: type } });
    return { store: 'r2', path: Key };
  }
  if (env.fileStore === 's3') {
    if (!env.s3Bucket) throw new Error('S3_BUCKET is not set');
    const { PutObjectCommand } = await import('@aws-sdk/client-s3');
    const Key = env.s3Prefix + rel;
    await (await s3client()).send(new PutObjectCommand({ Bucket: env.s3Bucket, Key, Body: bytes, ContentType: type, ServerSideEncryption: 'AES256' }));
    return { store: 's3', path: Key };
  }
  const full = safe(rel);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, bytes, { flag: 'wx' });
  return { store: 'local', path: rel };
}

/* the file's bytes as a web stream, to send to the browser */
export async function getFile(store: string, p: string): Promise<ReadableStream | null> {
  try {
    if (store === 'db') {
      const [f] = await db.select({ bytes: schema.fileBytes.bytes }).from(schema.fileBytes).where(eq(schema.fileBytes.path, p));
      if (!f) return null;
      const b = new Uint8Array(f.bytes);
      return new ReadableStream({ start(c) { c.enqueue(b); c.close(); } });
    }
    if (store === 'r2') {
      const o = await cloudflare().env.FILES.get(p);
      return o ? o.body : null;
    }
    if (store === 's3') {
      const { GetObjectCommand } = await import('@aws-sdk/client-s3');
      const out = await (await s3client()).send(new GetObjectCommand({ Bucket: env.s3Bucket, Key: p }));
      return out.Body ? (out.Body as any).transformToWebStream() : null;
    }
    const full = safe(p); await stat(full);
    return Readable.toWeb(createReadStream(full)) as unknown as ReadableStream;
  } catch { return null; }
}

/* what the file really is, from its first bytes (not from its name) */
export function sniff(b: Buffer): string | null {
  if (b.length >= 5 && b.subarray(0, 5).toString('latin1') === '%PDF-') return 'application/pdf';
  if (b.length >= 8 && b[0] === 0x89 && b.subarray(1, 4).toString('latin1') === 'PNG') return 'image/png';
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  return null;
}
