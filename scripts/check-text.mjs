/* The owner's rule: no long (em) dashes in any file. Checks every file of this app that is written by hand or made by
   the import (not node_modules, the database or uploaded files). npm run check */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { ROOT } from './env.mjs';

const SKIP = new Set(['node_modules', '.next', '.open-next', '.wrangler', '.data', 'storage', '.git']);
const TEXT = /\.(ts|tsx|mjs|js|json|css|html|md|sql|txt|example)$|^\.env\.example$|^\.gitignore$/;
const bad = [];
const walk = dir => readdirSync(dir).forEach(f => {
  const p = path.join(dir, f);
  if (SKIP.has(f)) return;
  if (statSync(p).isDirectory()) return walk(p);
  if (!TEXT.test(f)) return;
  const lines = readFileSync(p, 'utf8').split('\n');
  lines.forEach((l, i) => { if (l.includes('\u2014')) bad.push(`${path.relative(ROOT, p)}:${i + 1}`); });
});
walk(ROOT);
if (bad.length) { console.error('Long dashes found:\n  ' + bad.join('\n  ')); process.exit(1); }
console.log('[check] no long dashes');
