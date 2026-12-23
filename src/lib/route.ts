/* the common frame of every server route: who is asking, the same-site check for changes, refusals as answers */
import { NextRequest, NextResponse } from 'next/server';
import { getWho, finish, type Who } from './auth';
import { fail, sameSite } from './http';
import { endRequestDb } from './db';

type Handler = (req: NextRequest, who: Who, ctx: any) => Promise<NextResponse | Response>;

export function route(fn: Handler, opts: { change?: boolean } = {}) {
  return async (req: NextRequest, ctx: any) => {
    let who: Who | null = null;
    try {
      if (opts.change !== false && req.method !== 'GET' && req.method !== 'HEAD') sameSite(req);
      who = await getWho(req);
      const res = await fn(req, who, ctx);
      return res instanceof NextResponse ? finish(res, who) : res;
    } catch (e) {
      const res = fail(e);
      return who ? finish(res, who) : res;
    } finally {
      endRequestDb();
    }
  };
}
