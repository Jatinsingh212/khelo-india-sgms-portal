import type { NextConfig } from 'next';

/* output 'standalone': one self-contained package (.next/standalone) that runs on AWS Amplify or in a container.
   The Version 3 page (legacy/page.html) is read by the server when it runs, so it is packed with it. */
const config: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  /* Next.js would otherwise write its own notes file (AGENTS.md) into the project */
  agentRules: false,
  experimental: { agentUpgrade: false },
  serverExternalPackages: ['pg', 'embedded-postgres'],
  outputFileTracingIncludes: { '/': ['./legacy/**'], '/api/**/*': ['./legacy/rules.json'] },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' }
      ]
    }, {
      /* the page's styles and scripts are named by their content, so a browser (or CloudFront) may keep them */
      source: '/legacy/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }]
    }];
  }
};
export default config;
