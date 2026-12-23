/* Puts the Version 3 page (legacy/page.html) into the program as src/lib/page-html.generated.ts, for servers that
   cannot read project files when they run (Cloudflare Workers). Run by npm run build, cf:build and import:v3. */
import { readFileSync, writeFileSync } from 'node:fs';
const html = readFileSync('legacy/page.html', 'utf8');
writeFileSync('src/lib/page-html.generated.ts', '/* made by scripts/embed-page.mjs from legacy/page.html: do not edit */\nexport default ' + JSON.stringify(html) + ';\n');
console.log(`[embed] legacy/page.html into src/lib/page-html.generated.ts (${(html.length / 1024).toFixed(0)} KB)`);
