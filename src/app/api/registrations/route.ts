/* a new registration, or the correction of a returned one */
import { NextResponse } from 'next/server';
import { route } from '@/lib/route';
import { ok, readJson } from '@/lib/http';
import { submitRegistration } from '@/lib/registration';

export const dynamic = 'force-dynamic';
export const POST = route(async (req, who) => {
  const r = await submitRegistration(who, await readJson(req, 100_000));
  if (!r.ok) return NextResponse.json({ ok: false, errors: r.errors }, { status: 400 });
  return ok({ reg: r.reg, version: r.version });
});
