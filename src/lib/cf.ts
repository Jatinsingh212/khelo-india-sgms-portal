/* Running on Cloudflare (a Worker made by OpenNext): its bindings (the Hyperdrive link to the database, the R2 bucket
   for files) and the request's own context. Set by SGMS_RUNTIME=cloudflare in wrangler.jsonc; on this PC and on AWS
   none of this is used. */
import { getCloudflareContext } from '@opennextjs/cloudflare';

export type CfEnv = {
  HYPERDRIVE: { connectionString: string };
  FILES: {
    put(key: string, value: ArrayBuffer | Uint8Array, opts?: { httpMetadata?: { contentType?: string } }): Promise<unknown>;
    get(key: string): Promise<{ body: ReadableStream } | null>;
  };
};
export type CfCtx = { waitUntil(p: Promise<unknown>): void };

export const onCloudflare = () => process.env.SGMS_RUNTIME === 'cloudflare';
export function cloudflare(): { env: CfEnv; ctx: CfCtx } {
  const c = getCloudflareContext();
  return { env: c.env as unknown as CfEnv, ctx: c.ctx as unknown as CfCtx };
}
