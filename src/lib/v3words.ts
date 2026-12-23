/* Version 3 rewords some history lines as its page loads, and when an application is opened, and saves the record
   again without adding a line:
   - 1.3 (v3-layer "records kept before this change"): its letter is the Approval Letter, it is issued without the
     words "for and on behalf of the President of India", and an annual claim names its Performance Year;
   - 2.1 and 2.3 (v3-layer "history lines name the letter as the file does"): 2.1's letter is the Sanction Order;
     2.3's letters are issued "by the Department", and its Incubator-Start-up Agreement is a copy received.
   The server compares both sides of a save in these words, so the page's own rewording is not taken for a change of
   the history, and a step is accepted in either wording. The functions are v3's own. */
const firstYear = (a: any) => {
  const m = /^(\d{4})/.exec(String(((a || {}).values || {}).fy || ''));
  if (m) return +m[1];
  /* the financial year of the date of submission, in India */
  const d = new Date(Date.parse(String((a || {}).submittedAt || '')) || Date.now());
  const x = new Date(d.getTime() + 5.5 * 3600_000);
  return x.getUTCMonth() >= 3 ? x.getUTCFullYear() : x.getUTCFullYear() - 1;
};
const fyText = (y: number) => `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
/* 1.3: the Performance Years are the 5 that follow the first year of the Investment Period (14.2, 14.3) */
export const pyList = (a: any) => [1, 2, 3, 4, 5].map(n => ({ n, fy: fyText(firstYear(a) + n) }));
export const pyOf = (a: any, fy: string) => (pyList(a).find(p => p.fy === fy) || ({} as any)).n as number | undefined;

const fixText13 = (a: any, t: string) => String(t || '')
  .replace(/Sanction Order/g, 'Approval Letter')
  .replace(/, for and on behalf of the President of India/g, '')
  .replace(/^Annual claim for FY (\d{4}-\d{2}) filed/, (m, fy) => (pyOf(a, fy) ? `Annual claim for Performance Year ${pyOf(a, fy)} (FY ${fy}) filed` : m));
const lineFor = (code: string, t: string) => {
  if (code === '2.1') return t.replace('to issue the Sanction Letter', 'to issue the Sanction Order');
  return t.replace(/(issued by the Department), for and on behalf of the President of India$/, '$1')
    .replace(/^Agreement executed: Incubator-Start-up Agreement$/, 'Copy received: Incubator-Start-up Agreement');
};

/* a text of a history line (its action or remarks), as Version 3 leaves it */
export function v3Words(app: any, text: string, key: 'action' | 'remarks'): string {
  const code = String((app || {}).code || '');
  if (code === '1.3') return fixText13(app, text);
  if ((code === '2.1' || code === '2.3') && key === 'action') return lineFor(code, text);
  return text;
}
export const hasWords = (code: string) => code === '1.3' || code === '2.1' || code === '2.3';

/* the other repairs v3 saves as a 1.3 page loads (records kept before its changes; a no-op on records made since) */
export function v3Repair(rec: any) {
  if (!rec || rec.code !== '1.3') return;
  (rec.docs || []).forEach((d: any) => { if (d && /^Detailed Project Report.*\(Annexure 11\)/.test(d.name || '')) d.name = d.name.replace('(Annexure 11)', '(Annexure 10)'); });
  const L = rec.life; if (!L) return;
  (L.letters || []).forEach((x: any) => { if (x && /Sanction Order/i.test(x.kind)) { x.kind = 'Approval Letter'; x.no = String(x.no || '').replace('/SO/', '/AL/'); } });
  if (L.cps && Object.keys(L.cps).some(k => +k >= 1)) {
    const old = L.cps; L.cps = {}; if (old[1]) L.cps[0] = old[1];
    const brown = /brownfield/i.test(((rec || {}).values || {}).nature || (((rec || {}).form || {}).values || {}).projectNature || '');
    if (old[2] && old[2].verified && brown && !L.baseline) L.baseline = old[2].verified;
  }
}
