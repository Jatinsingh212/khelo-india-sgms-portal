/* for the AWS load balancer (or a check of the Cloudflare Worker): the app answers and the database is reachable */
import { NextResponse } from 'next/server';
import { pool, endRequestDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
export async function GET() {
  try { await pool.query('select 1'); return NextResponse.json({ ok: true }, { headers: { 'Cache-Control': 'no-store' } }); }
  catch { return NextResponse.json({ ok: false }, { status: 503 }); }
  finally { endRequestDb(); }
}
