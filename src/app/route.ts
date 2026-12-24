/* The portal page. Stage 1: the Version 3 screens (legacy/page.html, made by npm run import:v3), given at the moment
   they open only the data the person signed in may see. */
import { NextRequest, NextResponse } from 'next/server';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { getWho, finish } from '@/lib/auth';
import { bootFor } from '@/lib/boot';
import { endRequestDb } from '@/lib/db';
import { onCloudflare } from '@/lib/cf';
import PAGE from '@/lib/page-html.generated';

export const dynamic = 'force-dynamic';

let cache: { at: number; html: string } | null = null;
async function template() {
  /* a Worker cannot read files from disk: there the page is the copy built into the program */
  if (onCloudflare()) return PAGE;
  const file = path.join(process.cwd(), 'legacy', 'page.html');
  const at = (await stat(file)).mtimeMs;
  if (!cache || cache.at !== at) cache = { at, html: await readFile(file, 'utf8') };
  return cache.html;
}
const safeJson = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export async function GET(req: NextRequest) {
  try { return await page(req); } finally { endRequestDb(); }
}
async function page(req: NextRequest) {
  const who = await getWho(req);
  const boot = await bootFor(who);
  const lang = req.cookies.get('sgms_lang')?.value === 'hi' ? 'hi' : 'en';
  let html = await template();
  html = html.replace('<!--SGMS_BOOT-->', () => `<script>window.__SGMS_BOOT=${safeJson(boot)};</script>`);   /* a function: "$&" in a typed text is left alone */
  if (lang === 'hi') html = html.replace(/<html lang="en"/, '<html lang="hi"');
  return finish(new NextResponse(html, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } }), who);
}
