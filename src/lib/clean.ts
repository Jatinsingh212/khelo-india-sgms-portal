/* Version 3 cleans typed text whenever the screens read the records (its "safety work of 30 November 2026", in
   public/legacy/js/v3-head-js-*.js): the characters that could open an HTML tag or break out of an attribute become
   look-alike characters, and identifiers (id, refNo, regId, code, zoneId) keep only letters, digits, the dot,
   underscore, slash, hyphen and space. The screens then save what they read, so a record the server kept
   as it was typed would look changed at the next save. The server therefore keeps every record in the form the
   screens read it: it applies the same cleaning to what it receives, and compares what it expects in the same form.
   The function is v3's own, character for character; applying it twice changes nothing. */
const MAP: Record<string, string> = { '<': '‹', '>': '›', '"': '”', "'": '’', '`': '‘' };
const IDS = /^(id|refNo|regId|code|zoneId)$/;

/* one piece of text, as v3's v3CleanText */
export const cleanText = (s: unknown) => String(s).replace(/[<>"'`]/g, c => MAP[c]);

/* a whole record, as v3's v3Clean: keys and text cleaned, identifiers stripped, passwords left alone */
export function clean<T = any>(v: T, key?: string): T {
  if (typeof v === 'string') {
    if (key === 'password') return v;
    const t = cleanText(v);
    return (IDS.test(key || '') ? t.replace(/[^A-Za-z0-9._\/ -]/g, '') : t) as any;
  }
  if (Array.isArray(v)) return v.map(x => clean(x, key)) as any;
  if (v && typeof v === 'object') {
    const o: Record<string, unknown> = {};
    Object.keys(v as any).forEach(k => { o[cleanText(k)] = clean((v as any)[k], k); });
    return o as any;
  }
  return v;
}
