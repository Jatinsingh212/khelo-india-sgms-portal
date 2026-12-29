/* What an applicant is given of an application. The offices keep their work on the same record: the marks and the reasons
   for them, the rules they checked, the recommendation and its amount, their notes to each other. An applicant's pages
   show none of that, so it does not leave the server (boot.ts); and when an applicant saves, the offices' part is always
   the kept one, whatever was sent (sync.ts).
   The history keeps all its lines, because the applicant's list of stages takes its dates from them: a line that the
   applicant's pages do not show is given without its remarks, its author and what was recommended. */
import { normalRecord } from './life-all';

const OFFICE = 'Department of Sports';
const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);

/* what the applicant gave, where the application stands, what was asked for, and what follows an approval. A field that is
   not named here is the offices' own. */
const SHOWN = new Set(['id', 'refNo', 'code', 'title', 'group', 'applicantEmail', 'applicantName', 'entityName', 'regId', 'values', 'eligibility', 'form', 'formAnnex', 'formSample',
  'docs', 'otherDocs', 'combinedFile', 'amount', 'amountUnit', 'zoneId', 'zoneName', 'basic', 'demo', 'demoCase', 'submittedAt', 'stage', 'deficiency', 'deficiencyRemarks',
  'resubmitCount', 'resubLastAt', 'history', 'life',
  /* a rejected application opened again by the Department: the applicant is told, with its remarks */
  'reopened', 'reopenedAt', 'reopenedRemarks', 'reopenUnread', 'notifications']);
/* the amount and the terms: a proposal of the PMA until the approval, the applicant's own from then on */
const TERMS = new Set(['assist', 'assistUnit', 'eligibleCost', 'eligibleCost25', 'cuttingEdge', 'v3Appraisal', 'v3Rsd', 'v3Su']);
const shown = (rec: any, k: string) => SHOWN.has(k) || (TERMS.has(k) && rec.stage === 'sanctioned');

/* Approved, and the signed letter is not uploaded yet: to the applicant the application is still under process (the owner,
   28 December 2026: "approved" only when the Department has uploaded the approval letter). A letter of before 23 December
   2026 has no file: it counts as given once the applicant or a release has followed it. */
const decision = (h: any) => isObj(h) && h.role === 'amc' && /^(AMC )?(approved|sanctioned)/i.test(String(h.action ?? ''));
export function letterAwaited(rec: any): boolean {
  if (!isObj(rec) || rec.stage !== 'sanctioned') return false;
  const L: any = isObj(rec.life) ? rec.life : {}, H: any[] = Array.isArray(rec.history) ? rec.history : [];
  if ((Array.isArray(L.letters) ? L.letters : []).some((l: any) => isObj(l) && isObj(l.file) && l.file.k) || L.accepted || L.lapsed || L.closure) return false;
  return !H.slice(H.findIndex(decision) + 1 || H.length).some(h => isObj(h) && (h.role === 'applicant' || /\breleased\b/i.test(String(h.action ?? ''))));
}
/* the same application as it stood before the decision */
const undecided = (rec: any) => {
  const { life, ...x } = rec, i = Array.isArray(rec.history) ? rec.history.findIndex(decision) : -1;
  return { ...x, stage: 'amc_review', history: i < 0 ? rec.history : rec.history.slice(0, i) };
};

/* the offices' lines that the applicant's pages show, with their remarks (v2-layer, cipsPublicEntry): a return (also of a signed agreement), a document
   to be sent again, a letter issued, the decision */
const told = (a: string) => /^Application reopened/i.test(a) || /^(Returned for deficiency|Document marked for resubmission:|Signed agreement returned to the applicant:)/i.test(a) || /^(Approval Letter|Sanction Order|Sanction Letter)\b.*\bissued\b/i.test(a)
  || (/approved/i.test(a) && !/recommended/i.test(a)) || /rejected/i.test(a);
const line = (h: any) => {
  if (!isObj(h) || h.role === 'applicant') return h;
  const a = String(h.action ?? '');
  if (told(a)) return { ...h, actor: OFFICE };
  return { ...h, actor: OFFICE, remarks: '', action: /^(Returned to .+ by AMC|AMC deferred|Referred to the Ministry of Textiles)/i.test(a) ? 'Under review' : a.replace(/^(Appraisal complete[^:]*):.*$/i, '$1') };
};
/* a step on a claim or a request (v2-layer, trail): what the desks write when they pass it on is theirs */
const step = (t: any) => (!isObj(t) || t.role === 'applicant' ? t : /^(Approved|Released|Returned|Rejected|Declined)/.test(String(t.what ?? '')) ? { ...t, by: OFFICE } : { ...t, by: OFFICE, remarks: '' });
const trails = (l: any) => (Array.isArray(l) ? l.map(x => (isObj(x) && Array.isArray(x.trail) ? { ...x, trail: x.trail.map(step) } : x)) : l);
/* a claim not decided yet: the production a desk has verified so far (1.2) is the desks' own */
const open = (c: any) => isObj(c) && (c.status === 'review' || c.status === 'returned');
const claim = (c: any) => { if (!open(c) || (c.v3ep === undefined && c.v3off === undefined)) return c; const { v3ep, v3off, ...x } = c; return x; };
const unmarked = (d: any) => { if (!isObj(d) || d.pendingFlag === undefined) return d; const { pendingFlag, ...x } = d; return x; };
/* the Department's remark and verifier name on a condition it has verified, and the report it keeps with an inspection: no page of the applicant shows them */
const condition = (c: any) => {
  if (!isObj(c) || !isObj(c.verified)) return c;
  const { by: _by, ...v } = c.verified;
  return { ...c, verified: { ...v, remarks: '' } };
};
const conditions = (l: any) => (Array.isArray(l) ? l.map(condition) : isObj(l) ? Object.fromEntries(Object.entries(l).map(([k, c]) => [k, condition(c)])) : l);
const visit = (x: any) => { if (!isObj(x) || x.file === undefined) return x; const { file, ...y } = x; return y; };

/* the applicant's copy, in the words the page itself would give the record (normalRecord), so that it has nothing to save */
export function applicantCopy(record: any): any {
  if (!isObj(record)) return record;
  const all = normalRecord(record), rec = letterAwaited(all) ? undecided(all) : all, out: any = {};
  for (const k of Object.keys(rec)) if (shown(rec, k)) out[k] = rec[k];
  if (Array.isArray(out.history)) out.history = out.history.map(line);
  if (Array.isArray(out.docs)) out.docs = out.docs.map(unmarked);
  if (isObj(out.life)) {
    const L: any = out.life = { ...out.life, claims: Array.isArray(out.life.claims) ? trails(out.life.claims).map(claim) : out.life.claims, requests: trails(out.life.requests) };
    if (L.cps) L.cps = conditions(L.cps);
    if (Array.isArray(L.inspections)) L.inspections = L.inspections.map(visit);
  }
  return out;
}

/* an applicant's save, with the offices' part of it as it is kept: their fields, their lines of the history and of a claim
   or request, their words beside a document (a mark not sent yet, the reason of a mark, what was asked for a file that is
   now replaced), their remark on a condition and the report of an inspection */
export function withOffices(kept: any, sent: any): any {
  const out: any = {};
  for (const k of new Set([...Object.keys(kept), ...Object.keys(sent)])) {
    if (!shown(kept, k)) { if (k in kept) out[k] = kept[k]; } else if (k in sent) out[k] = sent[k];
  }
  const theirs = (was: any, now: any) => (Array.isArray(was) && Array.isArray(now) ? now.map((x, i) => (isObj(was[i]) && was[i].role !== 'applicant' ? was[i] : x)) : now);
  const on = (was: any, now: any) => (Array.isArray(was) && Array.isArray(now) ? now.map((x, i) => (isObj(was[i]) && isObj(x) && x.id === was[i].id && 'trail' in x ? { ...x, trail: theirs(was[i].trail, x.trail) } : x)) : now);
  out.history = theirs(kept.history, out.history);
  const put = (o: any, k: string, v: any) => { if (v === undefined) delete o[k]; else o[k] = v; };
  if (Array.isArray(out.docs) && Array.isArray(kept.docs)) out.docs = out.docs.map((d: any, i: number) => {
    const was = kept.docs[i]; if (!isObj(d) || !isObj(was)) return unmarked(d);
    const x = { ...d };
    put(x, 'pendingFlag', was.pendingFlag); put(x, 'comment', was.comment);
    put(x, 'resubAsked', x.resubAt === was.resubAt ? was.resubAsked : (was.flagged ? was.comment : kept.deficiencyRemarks) || '');
    return x;
  });
  if (isObj(kept.life) && isObj(out.life)) {
    const L = { ...out.life };
    for (const k of ['claims', 'requests']) if (k in L) L[k] = on(kept.life[k], L[k]);
    for (const [k, c] of Object.entries<any>(kept.life.cps || {})) {
      const now = (L.cps || {})[k]; if (!isObj(c) || !isObj(c.verified) || !isObj(now) || !isObj(now.verified)) continue;
      L.cps = Array.isArray(L.cps) ? L.cps.slice() : { ...L.cps }; L.cps[k] = { ...now, verified: c.verified };
    }
    if (Array.isArray(L.inspections) && Array.isArray(kept.life.inspections)) L.inspections = L.inspections.map((x: any, i: number) => {
      const was = kept.life.inspections[i]; if (!isObj(x) || !isObj(was)) return x;
      const y = { ...x }; put(y, 'file', was.file); return y;
    });
    if (Array.isArray(L.claims) && Array.isArray(kept.life.claims)) L.claims = L.claims.map((x: any, i: number) => {
      const was = kept.life.claims[i]; if (!open(was) || !isObj(x) || x.id !== was.id) return x;
      const { v3ep, v3off, ...y } = x; for (const k of ['v3ep', 'v3off']) if (was[k] !== undefined) y[k] = was[k]; return y;
    });
    out.life = L;
  }
  return out;
}
