/* Settings of OpenNext, which turns the Next.js build into a Cloudflare Worker (npm run cf:build).
   Every page of the portal is made at the moment it is asked for, so no page cache is set up. */
import { defineCloudflareConfig } from '@opennextjs/cloudflare';

export default defineCloudflareConfig();
