import { NextRequest, NextResponse } from 'next/server';

/* a refusal, in English and Hindi, as the screens show it */
export type Refusal = { en: string; hi: string };
export class Refused extends Error {
  constructor(public en: string, public hi: string, public status = 403, public extra: Record<string, unknown> = {}) { super(en); }
}
export const refuse = (en: string, hi: string, status = 403, extra: Record<string, unknown> = {}): never => { throw new Refused(en, hi, status, extra); };

export const ok = (data: Record<string, unknown> = {}, init?: ResponseInit) =>
  NextResponse.json({ ok: true, ...data }, { ...init, headers: { 'Cache-Control': 'no-store', ...(init?.headers || {}) } });

export function fail(e: unknown) {
  if (e instanceof Refused) return NextResponse.json({ ok: false, en: e.en, hi: e.hi, ...e.extra }, { status: e.status, headers: { 'Cache-Control': 'no-store' } });
  console.error('[server]', e);
  return NextResponse.json({ ok: false, en: 'Something went wrong on the server. Please try again.', hi: 'सर्वर पर कोई त्रुटि हुई। कृपया फिर से प्रयास करें।' }, { status: 500 });
}

/* requests that change something must come from the portal's own pages: the bridge sends X-SGMS, which another
   site cannot send without the browser asking first, and the Origin, when given, must be this site */
export function sameSite(req: NextRequest) {
  if (req.headers.get('x-sgms') !== '1') refuse('This request did not come from the portal.', 'यह अनुरोध पोर्टल से नहीं आया।', 403);
  const origin = req.headers.get('origin');
  if (origin) {
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    try { if (new URL(origin).host !== host) refuse('This request did not come from the portal.', 'यह अनुरोध पोर्टल से नहीं आया।', 403); } catch { refuse('This request did not come from the portal.', 'यह अनुरोध पोर्टल से नहीं आया।', 403); }
  }
}

export async function readJson<T = any>(req: NextRequest, limit = 8 * 1048576): Promise<T> {
  const text = await req.text();
  if (text.length > limit) refuse('The data sent is too large.', 'भेजा गया डेटा बहुत बड़ा है।', 413);
  try { return JSON.parse(text || '{}'); } catch { return refuse('The data sent could not be read.', 'भेजा गया डेटा पढ़ा नहीं जा सका।', 400); }
}

export const clientIp = (req: NextRequest) => (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || '';
export const isHttps = (req: NextRequest) => (req.headers.get('x-forwarded-proto') || req.nextUrl.protocol.replace(':', '')) === 'https';
