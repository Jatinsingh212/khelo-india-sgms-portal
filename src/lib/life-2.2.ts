/* Sub-component 2.2, Research and Skill Development: its own rules after approval, as Version 3 adds them in its 2.2
   blocks (public/legacy/js/v3-layer-js-*.js, lines 6091-6366 for the rules and the claim arithmetic, 6368-6762 for
   what each desk sees). The shared engine (life.ts) does the rest.

   What Version 3 changes for 2.2 after approval:
   - for each application, the data of its kind of support (Centre of Excellence, ANRF research co-funding, testing
     laboratory or skill development) is laid over the Sub-component's (build 6300-6313, window.v3Spec 6315-6319):
     a Sanction Order with the strand's items, one agreement (none for skill), no conditions precedent, no acceptance,
     no reports, the strand's instalments each with its own share, condition and documents, two kinds of request,
     three grounds of recovery and three completion documents;
   - the Department alone checks the first instalment; later ones go to the PMA first (for skill, only the final
     instalment of each activity head) (window.v3ClaimChain, 6356-6361);
   - skill: the two activity heads are released on their own. When both have an instalment to claim, the applicant
     picks the head (6618-6628, window.v3NextIndex 6340-6344); each instalment is its share of its head's approved
     amount (window.v3ShareBase 6337-6339, read by the policy at 3972-3973); and the project can be closed once the
     final instalment of every head is released (window.v3Closable, 6345-6351);
   - the release that makes the project closable also records the final claim's documents as the completion
     documents, in the same save and with no history line of its own (window.v3AfterRelease 6352-6355, called by v2's
     release at v2-layer 4698);
   - the request and recovery lists keep only 2.2's own two kinds and three grounds (6652-6655).
   Where v2's screens refuse a step in their own words (v2-layer-js-*.js, ACT, 4662-4723), the same words are used
   here. Version 3 has them in English only, so their Hindi is new (the same as life-2.3.ts for the same words).
   Each step also writes only what v2's screens write (see written() below): the history line, the entries of a trail
   and the files with their own keys, the names written in the same click the same, no remarks where v2 writes none,
   and an empty document box as null. */
import { canon } from './canon';
import { clean } from './clean';
import {
  register, M, no, h, S, COMMON, clone, keysAre, sameText, txt, fresh, expect, lineIs, trailOk, isApplicant, atDesk, only,
  lettersDesk, changedKey, changedIndex, latestToday, isDay, approvedRequest, WITHDRAWN, sumPositive, sumOf, amountOk, seq,
  claimDocsOk, fieldsOk, overYear, rsBoth, EPS, type Ctx, type Action, type ActionName, type CodeRules, type Result, type Pair
} from './life';

/* ---------------- what v2's screens say (v2-layer, ACT) ---------------- */
const ASK: Record<string, Pair> = {
  agrRef: ['Enter the agreement reference.', 'करार संदर्भ दर्ज करें।'],                              /* 4663 */
  reduced: ['Add remarks: why the amount is reduced.', 'टिप्पणी जोड़ें: राशि क्यों घटाई गई है।'],           /* 4687 */
  needed: ['Add remarks saying what is needed.', 'टिप्पणी में बताएं कि क्या चाहिए।'],                     /* 4690 */
  reasons: ['Add the reasons.', 'कारण जोड़ें।'],                                                    /* 4691, 4718 */
  response: ['Add your response.', 'अपना उत्तर जोड़ें।'],                                             /* 4692 */
  findings: ['Add the findings.', 'निष्कर्ष जोड़ें।'],                                               /* 4706 */
  details: ['Add the details.', 'विवरण जोड़ें।'],                                                   /* 4719 */
  completion: ['Upload every completion document.', 'समापन के सभी दस्तावेज़ अपलोड करें।'],                 /* 4722 */
  /* 4673: life.ts's Hindi for the same words */
  utilised: ['Enter the amount utilised from earlier releases.', 'पिछली किस्तों में से उपयोग की गई राशि दर्ज करें।']
};
/* the amounts in these are v2's own (rs, v2-layer 3859): "₹N crore" or "₹N lakh" */
const inRs = (cr: number, en: (r: string) => string, hi: (r: string) => string): Pair => { const [e, x] = rsBoth(cr); return [en(e), hi(x)]; };
/* 4671: the screen's own test of the balance (the policy's, at 3970-3971, comes first and allows 1e-6 more) */
const overBalance = (bal: number) => inRs(bal, r => `The amount claimed is more than the balance of ${r}.`, r => `दावे की राशि शेष ${r} से अधिक है।`);
/* 4673 */
const underUsed = (rel: number) => inRs(rel, r => `At least 70% of the ${r} released so far must be utilised before the next instalment.`,
  r => `अगली किस्त से पहले अब तक जारी ${r} का कम से कम 70% उपयोग होना चाहिए।`);
/* 4696: the screen's own test of the amount released (the policy's, at 4006, comes first and allows 1e-6 more) */
const overApproved = (cr: number) => inRs(cr, r => `Enter an amount up to the ${r} approved.`, r => `अनुमोदित ${r} तक की राशि दर्ज करें।`);

/* ---------------- what Version 3's policy says, with its own amounts ---------------- */
/* v3's fmt (v3-layer 3738) is window.cipsFmtAmt (page-6d2b85430383.js 26): the number as it is, to two places. The
   shared rules.ts fmt rounds it to two places first, which gives a paisa-crore more or less on a half (1.025 is
   "₹1.03 Cr" in v3, "₹1.02 Cr" there). */
const fmtV3 = (n: number) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Cr`;
/* 3971 */
const overBalanceV3 = (bal: number): Pair => [`The amount claimed is more than the balance of ${fmtV3(Math.max(0, bal))}.`, `दावे की राशि शेष ${fmtV3(Math.max(0, bal))} से अधिक है।`];
/* 4041: the shared step (life.ts recoveryStep) says this with the rounded amount; 2.2 says it with v3's */
const ROOM = 'A recovery cannot be more than the amount released and not already under recovery (';
const overRoom = (room: number): Pair => [`${ROOM}${fmtV3(Math.max(0, room))}).`, `वसूली जारी की गई और अभी वसूली में न रखी गई राशि (${fmtV3(Math.max(0, room))}) से अधिक नहीं हो सकती।`];

/* ---------------- the kind of support (6107-6115) ---------------- */
type Strand = 'coe' | 'res' | 'lab' | 'skill';
const strand = (a: any): Strand | '' => {
  if (!a || a.code !== '2.2') return '';
  const s = String((a.values || {}).support || '');
  return /Excellence/i.test(s) ? 'coe' : /ANRF/i.test(s) ? 'res' : /Laborator/i.test(s) ? 'lab' : /Skill/i.test(s) ? 'skill' : '';
};
/* skill: the two activity heads of 41.2 (Qualification Packs and curriculum; delivery of training); a record made
   before the heads were kept is read as training only */
const HEADS = ['qp', 'tr'];
const headsOf = (a: any): string[] => { const x = (a.v3Rsd || {}).heads; return x ? HEADS.filter(k => x[k] && +x[k].amt > 0) : ['tr']; };
const headAmt = (a: any, k: string): number | null => { const x = (a.v3Rsd || {}).heads; return x ? +((x[k] || {}).amt) || 0 : null; };
/* window.v3ShareBase (6337-6338): a skill instalment is a share of its head's approved amount; others of the sanction */
const shareBase = (a: any, spec: any): number | null => (strand(a) === 'skill' && spec && spec.head ? headAmt(a, spec.head) : null);

/* ---------------- the data of each strand, as build() makes it (6191-6312) ----------------
   Only what the steps after approval read is ported (in English, as the record keeps it): the rules shown to each
   desk, the matrix (steps.ts has its own), the monitoring list and the Hindi names are for the screens only. */
const SO_ITEMS: Record<string, string> = {
  who: 'Beneficiary', programme: 'ANRF programme', what: 'Approved activities', cost: 'Eligible Project Cost', money: 'Financial assistance',
  share: 'Beneficiary or co-funding contribution', time: 'Implementation timeline', pay: 'Milestone-based releases', train: 'Training conditions',
  duty: 'Obligations', cond: 'Conditions of this approval', read: 'What the Order is read with'
};
const soKeys = (k: Strand) => ['who', ...(k === 'res' ? ['programme'] : []), 'what', 'cost', 'money', 'share', 'time', 'pay', ...(k === 'skill' ? ['train'] : []), 'duty', 'cond', 'read'];

/* the documents with each instalment (6200-6209) */
const D = (name: string) => ({ name });
const ask = () => D('Request for release, signed by the authorised representative');
const plan = () => D('Implementation plan');
const own = () => D('Proof that your proportionate contribution has been brought in');
const later = () => [ask(), D('Utilisation Certificate for the earlier releases (GFR format)'), D('Statement of Expenditure certified by a Chartered Accountant'),
  D('Progress report on physical and financial progress against the milestones'), D('Milestone completion certificate')];
const done = () => D('Project Completion Report');
const audit = () => D('Audited project accounts');
const other = () => D('Other information asked for by the Department, if any');
const I = (label: string, share: number, para: string, condition: string, documents: any[], extra?: any) => Object.assign({ label, share, para, condition, documents }, extra);
const START = 'Sanction Order issued, necessary agreements executed and the implementation plan submitted';
/* the instalments (6213-6252) */
const INSTALMENTS: Record<Strand, (a: any) => any[]> = {
  coe: () => {
    const mid = () => [...later(), D('Annual action plan for the next period, where applicable'), D('Asset register'), other()];
    return [I('First instalment', 25, '19.1', START, [ask(), plan(), other()], { first: true }),
      I('Second instalment', 30, '19.1', 'Infrastructure creation and procurement milestones completed', mid()),
      I('Third instalment', 30, '19.1', 'Major facilities working and the approved research, innovation and capacity-building started', mid()),
      I('Final instalment', 15, '19.1', 'Completion report and audited accounts submitted, and outcomes verified by the PMA', [...later(), done(), audit(), D('Asset register'), other()])];
  },
  res: () => {
    const ip = () => D('Intellectual property status report, where applicable');
    return [I('First instalment', 30, '28.1', START, [ask(), plan(), other()], { first: true }),
      I('Second instalment', 40, '28.1', 'Intermediate research milestones achieved', [...later(), ip(), other()]),
      I('Final instalment', 30, '28.1', 'Project completed, final reports submitted and outcomes verified', [...later(), ip(), done(), audit(), other()])];
  },
  lab: () => [I('First instalment', 30, '36.1', START, [ask(), plan(), own(), other()], { first: true }),
    I('Second instalment', 40, '36.1', 'Procurement and installation of the major testing equipment completed', [...later(), own(), D('Equipment installation report'), D('Accreditation status report, if any'), other()]),
    I('Final instalment', 30, '36.1', 'Accreditation milestones achieved, completion report submitted and outcomes verified', [...later(), own(), D('Equipment installation report'), D('Accreditation status report'), done(), audit(), other()])],
  skill: a => {
    const output = () => D('Completion report of activities and outputs');
    const sets: Record<string, any[]> = {
      qp: [
        I('Qualification Packs: first instalment', 30, '45.1', 'Sanction Order, acceptance of terms and conditions, and approval of the work plan and methodology',
          [ask(), D('Work plan and methodology'), D('Acceptance of the terms and conditions'), other()], { first: true }),
        I('Qualification Packs: second instalment', 40, '45.1', 'Draft Qualification Packs and curriculum after industry consultation and technical review',
          [...later(), D('Draft Qualification Packs and curriculum, with the industry consultation and technical review'), other()]),
        I('Qualification Packs: final instalment', 30, '45.1', 'Approval by the Department or the Sports Sector Skill Council and acceptance of deliverables',
          [...later(), D('Approval of the Qualification Packs and curriculum by the Department or the Sports Sector Skill Council'), D('Final Qualification Packs, curriculum and training content'), output(), audit(), other()], { final: true })
      ],
      tr: [
        I('Training: first instalment', 30, '45.1', 'Training started, trainees enrolled and trainers deployed',
          [ask(), D('Proof that training has started, trainees are enrolled and trainers are deployed'), other()], { first: true }),
        I('Training: second instalment', 40, '45.1', 'At least 50% of the approved training hours completed with satisfactory progress',
          [...later(), D('Training and assessment reports showing the hours completed'), other()]),
        I('Training: final instalment', 30, '45.1', 'Training, assessment and certification completed, with placement or apprenticeship details',
          [...later(), D('Training and assessment reports with the certification results'), D('Placement or apprenticeship details'), output(), audit(), other()], { final: true })
      ]
    };
    return headsOf(a).flatMap(x => sets[x].map(y => Object.assign(y, { head: x })));
  }
};
/* how each instalment is worked out (6253-6258); the 70% of 55.1 in it makes v2 ask for the amount utilised */
const WORKED: Record<Strand, string> = {
  coe: 'Each instalment is its share of the sanctioned assistance (25%, 30%, 30% and 15%). Before the next one, ordinarily at least 70% of what has been released must be used. The AMC may revise the pattern for a project.',
  res: 'The Department releases its own share in 30%, 40% and 30%; ANRF releases its share under its programme. Before the next instalment, ordinarily at least 70% of what has been released must be used. The AMC may revise the pattern.',
  lab: 'Each instalment is its share (30%, 40% and 30%) of the sanctioned funding, after you bring in your proportionate contribution. Before the next one, ordinarily at least 70% of what has been released must be used. The AMC may revise the pattern.',
  skill: 'Each activity head is released on its own, 30%, 40% and 30% of what is approved for it. Before the next instalment, ordinarily at least 70% of what has been released must be used.'
};
/* the requests 2.2 has (52.1, 53.1; 6275-6283) */
const changes = () => [
  { kind: 'Modification of approved project', approver: 'AMC', para: '52.1',
    rule: 'Any change to the approved project (scope, cost, implementation period, key outputs, who carries it out or the obligations under the Sanction Order) needs the prior approval of the AMC',
    fields: [{ id: 'what', label: 'What changes', type: 'select', required: true, para: '52.1', options: ['Scope', 'Cost', 'Implementation period', 'Key outputs', 'Implementation responsibility', 'Obligations under the Sanction Order'] },
      { id: 'from_to', label: 'Present and proposed position', type: 'textarea', required: true, para: '52.1' },
      { id: 'justification', label: 'Justification', type: 'textarea', required: true, para: '52.1' }] },
  { kind: 'Extension of time', approver: 'AMC', para: '53.1',
    rule: 'Ask before the implementation period ends, with reasons and a time-bound completion plan; no additional assistance' }
];
/* the grounds of recovery (55.4, 56.3, 56.4; 6284-6293) */
const recovery = () => [
  { trigger: 'Milestones not achieved, funds not used for the approved purpose, reports or certificates not given, or conditions not met',
    consequence: 'The instalment may be withheld, deferred, reduced or cancelled', para: '55.4' },
  { trigger: 'False or incomplete information, use for unapproved purposes, breach of conditions or a substantial change without approval',
    consequence: 'Assistance may be suspended, withheld or recovered, with interest', para: '56.3' },
  { trigger: 'Unutilised funds', consequence: 'Dealt with as the Department directs and under Government financial rules', para: '56.4' }
];
/* what closes the project (58.1; 6294-6298) */
const closure = () => ({
  documents: [done(), D('Final Utilisation Certificate (GFR format)'), D('Audited Statement of Expenditure')].map(d => Object.assign(d, { annex: '' })),
  rule: 'Financial closure follows settlement of all admissible releases, adjustment or recovery of unused or excess amounts and fulfilment of the sanction conditions. The Department may verify completion first.',
  para: '58.1'
});
/* build (6300-6313), the parts the steps after approval read */
function build(k: Strand, a: any) {
  const releasePara = { coe: '19.1', res: '28.1', lab: '36.1', skill: '45.1' }[k];
  return {
    letters: [{ kind: 'Sanction Order', issuer: 'Department of Sports', when: 'following approval by the AMC', para: '51.1, 51.2', annex: '', contents: soKeys(k).map(x => SO_ITEMS[x]) }],
    agreements: k === 'skill' ? [] : [{ name: 'Agreements required by the Sanction Order', parties: ['Department', 'Beneficiary'], when: 'before the first instalment', para: releasePara, annex: '' }],
    conditionsPrecedent: [],
    claims: { kind: 'instalment', para: releasePara, form: '', window: 'Claim each instalment when its milestone is reached.', computation: WORKED[k],
      verification: ['PMA', 'Department'], limits: '', release: 'Through PFMS to the bank account of the beneficiary.', instalments: INSTALMENTS[k](a), fields: [] },
    reports: [], acceptance: null,             /* 45.1: the skill terms are accepted with the first claim */
    changes: changes(), recovery: recovery(), closure: closure(),
    referral: null
  };
}

/* ---------------- small helpers ---------------- */
/* v2-layer 3861 (ROLE_LABEL) and 4285: the next desk as a trail names it */
const ROLE_LABEL: Record<string, string> = { applicant: 'Applicant', department: 'Department', pma: 'Project Management Agency', sec_incentives: 'Sub-Evaluation Committee', amc: 'AMC' };
const RL = (r: string) => ROLE_LABEL[r] || r;
/* the shared step refuses an empty remark with "Add remarks."; v2's screen asks for it in the step's own words */
const remarksAs = (m: (c: Ctx) => Pair | null, c: Ctx, f: Action): Result => {
  try { return f(c); } catch (e) {
    if (e && (e as any).en === M.remarks[0]) { const w = m(c); if (w) no(w); }
    throw e;
  }
};
/* the one entry of a list a save changes, before and after (when there is one) */
const pairIn = (a: any[] | undefined, b: any) => {
  const x: any[] = a || [], y: any[] = Array.isArray(b) ? b : [];
  const i = x.findIndex((v, j) => canon(v) !== canon(y[j]));
  return i < 0 ? [{}, {}] : [x[i] || {}, y[i] || {}];
};
/* a save that adds one entry to a list and changes nothing else in it */
const adds = (a: any, b: any) => Array.isArray(b) && b.length === (a || []).length + 1 && canon(b.slice(0, -1)) === canon(a || []);
/* the boxes of the completion form (v2-layer 4318 closureSpec, 4599 and 4602) */
const closureDocs = (app: any) => {
  const cs = S(app).closure || COMMON().closure || { documents: [] };
  const d = (cs.documents || []).filter((x: any) => !/verification record by the Department/i.test(x.name));
  return d.length ? d : [{ name: 'Project Completion Report' }, { name: 'Final Utilisation Certificate' }];
};
/* v2's request form when the kind has no fields of its own (v2-layer 4637, 4708) */
const DETAIL = [{ id: 'detail', label: 'Details and justification', type: 'textarea', required: true }];
const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
/* an entry a save changes is still an entry: v2 changes the entries of a list in place, or adds one (v2-layer
   4647-4724), and v3's policy (v3-layer 3910-4056) writes none either. Checked before the shared step, which reads the
   entry's id or status without looking first. */
const entries = (a: any, b: any) => { if (Array.isArray(b) && b.some((x: any, j: number) => !isObj(x) && canon(x) !== canon((a || [])[j]))) no(M.notStep); };

/* ---------------- what v2's screens write with each step ----------------
   The keys of a history line (addHistory, page-f0f781b88500.js 428-430, through v2's hist, v2-layer 4644), of an
   entry of a trail (v2's tr, 4645) and of a file taken with a step (v2's fileOf, 4006, through the bridge's
   uploadNow; a claim's documents and the completion documents also carry their label, 4676, 4692 and 4722). */
const LINE = ['actor', 'role', 'action', 'remarks', 'at'], TRAIL = ['what', 'remarks', 'by', 'role', 'at'], FILE = ['name', 'size', 'at', 'k'];
/* What one step writes, as v2 writes it. It runs once the step's own checks have passed, so a save the screens make
   is never refused here and one they never make is, as "not a step of the workflow". The names: v2 writes the
   signed-in person's name (who, 3851) on the step's entry and on its history line in the same click, so they are the
   same text; whether that is the account's own name is for the shared engine. A step v2 writes without remarks has
   none on its history line (hist, 4644: remarks || ''), nor on its trail entry (tr, 4645: remarks || ''). An empty
   document box of a claim is null (4676). The completion record the closing release writes is in the applicant's
   name (6352-6355), checked by completion() below. */
function written(c: Ctx, r: Result): Result {
  const { L0, L1, line } = c;
  const bad = (x: unknown) => { if (x) no(M.notStep); };
  const named = (by: any) => bad(typeof by !== 'string' || (!!line && by !== line.actor));
  const trail = (t: any, bare = false) => { bad(!keysAre(t, TRAIL) || typeof t.remarks !== 'string' || (bare && t.remarks !== '')); named(t.by); };
  const upload = (f: any, label = false) => bad(!keysAre(f, label ? [...FILE, 'label'] : FILE) || typeof f.name !== 'string' || typeof f.size !== 'number'
    || typeof f.at !== 'string' || (label && typeof f.label !== 'string'));
  const bareLine = () => bad(!line || line.remarks !== '');
  const last = (list: any[]) => list[list.length - 1];
  for (const l of c.lines) bad(!keysAre(l, LINE) || typeof l.actor !== 'string' || typeof l.remarks !== 'string');
  switch (r.name) {
    case 'issue': named(L1.letters[L0.letters.length].by); break;                                                      /* 4652 */
    case 'agreement signed': upload(L1.agreements[changedKey(L0.agreements, L1.agreements)].signed); bareLine(); break; /* 4662 */
    case 'agreement executed': named(L1.agreements[changedKey(L0.agreements, L1.agreements)].executed.by); break;      /* 4663 */
    case 'claim filed': {                                                                                             /* 4676-4682 */
      const cl = last(L1.claims);
      cl.docs.forEach((f: any) => { if (f !== null) upload(f, true); });
      trail(cl.trail[0], true); bareLine(); break;
    }
    case 'claim forwarded': case 'claim admitted': case 'claim returned': case 'claim rejected': case 'claim resubmitted': case 'release': {
      const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i], c1 = L1.claims[i];
      trail(last(c1.trail));
      if (r.name === 'claim resubmitted') { if ((c1.docs || []).length > (c0.docs || []).length) upload(last(c1.docs), true); bareLine(); }   /* 4692 */
      if (r.name === 'release') named(c1.release.by);                                                                 /* 4697 */
      break;
    }
    case 'inspection': { const x = last(L1.inspections); if (x.file !== null) upload(x.file); named(x.by); break; }   /* 4706: a file, or none */
    case 'request': { const q = last(L1.requests); if (q.file !== null) upload(q.file); trail(q.trail[0], true); bareLine(); break; }   /* 4707-4713 */
    case 'request forwarded': case 'request approved': case 'request declined': case 'request returned':             /* 4717-4718 */
      trail(last(L1.requests[changedIndex(L0.requests || [], L1.requests)].trail)); break;
    case 'recovery': named(last(L1.recoveries).by); break;                                                             /* 4719 */
    case 'refund received': named(L1.recoveries[changedIndex(L0.recoveries || [], L1.recoveries)].confirmed.by); bareLine(); break;   /* 4721 */
    case 'completion documents': L1.closure.docs.forEach((f: any) => upload(f, true)); named(L1.closure.by); bareLine(); break;     /* 4722 */
    case 'closed': named(L1.closure.by); break;                                                                       /* 4723 */
  }
  return r;
}

/* window.v3HeadPick (6623): the head the applicant picked on the claim form. The page keeps it in the browser only;
   the server reads it from the instalment claimed, for the one check of that claim. */
const PICK = new Map<string, string>();
const withPick = <T>(app: any, cl: any, f: () => T): T => {
  const it = cl && typeof cl === 'object' && Number.isInteger(cl.n) ? h(app).instalments(app)[cl.n] : null;
  const id = String(app.id);
  if (strand(app) === 'skill' && it && it.head) PICK.set(id, it.head);
  try { return f(); } finally { PICK.delete(id); }
};

/* ---------------- a claim (v3-layer 3963-3976, then v2-layer 4666-4682) ----------------
   The engine's step (life.ts fileClaim), with what 2.2 changes: the instalment the applicant picked (skill), and the
   share of a skill instalment taken from its head's approved amount (v3-layer 3972-3973; the engine takes the
   share of the whole sanction, which refuses a claim v3 takes when the sanction is the heads' total rounded down). */
function fileClaim(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  isApplicant(c);
  if (approvedRequest(L0, WITHDRAWN)) no(M.withdrawn);
  if ((H.phase(old) || {}).key !== 'impl') no(M.claimsLater);
  const cl = L1.claims[L1.claims.length - 1];
  const nx = withPick(old, cl, () => H.nextClaim(old)); if (!nx) no(M.state);
  const s = sumPositive(c), spec = H.claimsSpec(old);
  if (!keysAre(cl, ['id', 'n', 'label', 'fy', 'amount', 'utilised', 'fields', 'docs', 'on', 'chain', 'at', 'status', 'trail'])) no(M.notStep);
  if (cl.id !== seq(L0.claims, 'CL') || cl.n !== nx.n || !sameText(old, cl.label, nx.label) || cl.at !== 0 || cl.status !== 'review') no(M.notStep);
  if (!amountOk(cl.amount)) no(M.amount);
  overYear(c, cl.amount);
  const released = H.released(old);
  const balance = s - released - sumOf(L0.claims.filter((x: any) => x.status === 'approved' && !x.release), x => x.approved);
  if (cl.amount > balance + EPS) no(overBalanceV3(balance));
  const head = shareBase(old, nx.spec);
  if (nx.spec && nx.spec.share != null && cl.amount > (head != null ? head : s) * nx.spec.share / 100 + EPS) no([`The amount claimed is more than this instalment's share of ${nx.spec.share}%.`, `दावे की राशि इस किस्त के ${nx.spec.share}% हिस्से से अधिक है।`]);
  if (cl.amount > s - released + 1e-9) no(overBalance(s - released));
  if (cl.fy != null) no(M.notStep);
  /* the 70% of 55.1 (v2-layer 4500, 4673): asked after the first instalment, and not with the first of a skill head */
  const util = spec.kind === 'instalment' && nx.n > 0 && !(nx.spec && nx.spec.head && nx.spec.first) && /70\s*%|seventy per/i.test(JSON.stringify(spec));
  if (util) {
    if (!(typeof cl.utilised === 'number' && cl.utilised >= 0)) no(ASK.utilised);
    if (cl.utilised < 0.7 * released - 1e-9) no(underUsed(released));
  } else if (cl.utilised != null) no(M.notStep);
  if (spec.fields && spec.fields.length) fieldsOk(spec.fields, cl.fields); else if (cl.fields != null) no(M.notStep);
  claimDocsOk(c, cl, nx);
  fresh(cl.on);
  if (canon(cl.chain) !== canon(H.claimChain(old, nx))) no(M.notStep);
  if (!Array.isArray(cl.trail) || cl.trail.length !== 1) no(M.notStep);
  trailOk(c, cl.trail[0], 'Filed by the claimant');
  expect(c, { ...clone(L0), claims: [...L0.claims, cl] });
  lineIs(c, H.withRs(cl.amount, r => `${nx.label} filed: ${r}`));
  return { name: 'claim filed', top: [] };
}

/* the completion record the closing release writes (window.v3AfterRelease, 6352-6355): once the release has made the
   project closable and there is no completion record yet, `life.closure = { at, by: the applicant's name, docs: the
   final claim's documents }`, with no history line. Any other release leaves the closure as it was, its key
   included (v2's release, v2-layer 4690-4700, and v3AfterRelease never take it away). The documents are the claim's
   own, already on the record, so they are not files of this save. */
function completion(c: Ctx, c0: any) {
  const { old, L0, L1 } = c;
  const after = { ...old, life: { ...L1, closure: L0.closure } };
  const due = !L0.closure && h(after).closable(after);
  const x = L1.closure;
  if (!due) { if (('closure' in L1) !== ('closure' in L0) || canon(clean(x ?? null)) !== canon(clean(L0.closure ?? null))) no(M.notStep); return; }
  if (!x || typeof x !== 'object' || Array.isArray(x)) no(M.notStep);
  fresh(x.at);
  if (canon(clean({ at: x.at, by: old.applicantName, docs: c0.docs })) !== canon(clean(x))) no(M.notStep);
}

/* each of 2.2's steps, and then what v2 writes with it (written, above) */
type Actions = NonNullable<CodeRules['actions']>;
const checked = (a: Actions): Actions => {
  const out: Actions = {};
  for (const k of Object.keys(a) as ActionName[]) { const f = a[k]!; out[k] = (c, base) => written(c, f(c, base)); }
  return out;
};

register('2.2', {
  /* window.v3Spec (6315-6319) after v2's specFor (v2-layer 3831-3844): the strand's part of the data is laid over the
     Sub-component's, then each of the four kinds of support gets its own data. The form and matrix parts of specFor
     are left out: no step after approval reads them. */
  forApp: (sp, app) => {
    const st = String((app && app.values && app.values.support) || '');
    const key = st ? Object.keys(sp.strands || {}).find(x => x.toLowerCase() === st.toLowerCase()) : undefined;
    const over = key ? sp.strands[key] : null;
    const out: any = Object.assign({}, sp, over || {});
    if (over && over.rules && sp.rules) out.rules = [...sp.rules, ...over.rules];
    const k = strand(app);
    return k ? Object.assign({}, out, build(k, app)) : out;
  },

  helpers: {
    /* window.v3ClaimChain (6356-6361): the Department alone for the first instalment, the PMA and then the Department
       for the later ones; for skill, the PMA only for the final instalment of a head */
    claimChain: base => (app, nx) => {
      const k = strand(app); if (!k) return base(app, nx);
      const s = (nx && nx.spec) || {};
      return (k === 'skill' ? s.final : !s.first) ? ['pma', 'department'] : ['department'];
    },
    /* v2's nextClaim (v2-layer 4376-4389) with window.v3NextIndex (6340-6344): for skill, the next instalment of the
       head the applicant picked, else the first one not yet released */
    nextClaim: base => app => {
      if (strand(app) !== 'skill') return base(app);
      const H = h(app), c = H.claimsSpec(app), L = app.life; if (!c || !L) return null;
      if (L.claims.some((x: any) => !['released', 'rejected'].includes(x.status))) return null;
      if (c.kind !== 'instalment') return base(app);
      const done = L.claims.filter((x: any) => x.status === 'released').map((x: any) => x.n), list = H.instalments(app);
      if (!list.length) return null;
      const want = PICK.get(String(app.id)), m = list.findIndex((x: any, i: number) => x.head === want && !done.includes(i));
      const n = m < 0 ? list.findIndex((_x: any, i: number) => !done.includes(i)) : m;
      if (n < 0) { const last = list[list.length - 1]; return /subsequent|further/i.test(last.label) && done.length ? { n: done.length, label: `Instalment ${done.length + 1}`, spec: list.find((x: any) => /subsequent/i.test(x.label)) || last } : null; }
      const item = list[n];
      if (/subsequent/i.test(item.label) && list[n + 1] && done.includes(n)) return null;
      return { n, label: item.label, spec: item };
    },
    /* v2's closable (v2-layer 4391-4399) with window.v3Closable (6345-6351): skill can be closed once the final
       instalment of every head is released (and not on the whole sanction released, which v2 tests after it) */
    closable: base => app => {
      if (strand(app) !== 'skill') return base(app);
      const H = h(app), c = H.claimsSpec(app), L = app.life;
      if (!L || L.closure) return false;
      if (H.noMoney(app) || (c && c.closesOnRelease)) return false;
      if (H.c25Pending(app)) return false;
      if (!c) return base(app);
      const rel = L.claims.filter((x: any) => x.status === 'released').map((x: any) => x.n);
      const finals = INSTALMENTS.skill(app).map((x: any, i: number) => (x.final ? i : -1)).filter((i: number) => i >= 0);
      return finals.length > 0 && finals.every((i: number) => rel.includes(i));
    },
    /* 6654-6655: the request list keeps 2.2's own kinds (52.1, 53.1); the common list adds ownership and asset
       requests these Guidelines do not have */
    changeKinds: base => app => (strand(app) ? base(app).slice(0, (S(app).changes || []).length) : base(app)),
    /* 6652: the recovery list keeps 2.2's own grounds */
    recoveryKinds: base => app => (strand(app) ? base(app).slice(0, (S(app).recovery || []).length) : base(app))
  },

  actions: checked({
    /* The Sanction Order. v2-layer 4650: its items are the Order's contents, in order, as the Department fills them in
       (the 2.2 page prefills them from the appraisal and the approval, 6597-6602). */
    issue: (c, base) => {
      const r = base(c);
      const k = c.L0.letters.length, l = h(c.old).letters(c.old)[k], x = c.L1.letters[k];
      const want = ((l && l.contents) || []).filter((t: string) => !/number and date|letter number/i.test(t));
      if (x.items.length !== want.length || x.items.some((it: any, i: number) => !keysAre(it, ['label', 'value']) || !sameText(c.old, it.label, want[i]) || typeof it.value !== 'string')) no(M.notStep);
      return r;
    },

    /* The agreement (coe, res, lab). The applicant's upload (agrsign) is the only step that writes the signed file:
       v3's check (3959) takes the applicant first and then refuses a second upload over the first as not due. v3's
       check of the execution (3960) looks at the date before v2's step asks for the reference (v2-layer 4663). */
    agreementStep: (c, base) => {
      const { old, L0, L1 } = c;
      const k = changedKey(L0.agreements, L1.agreements), x0 = (L0.agreements || {})[k] || {}, x1 = (L1.agreements || {})[k] || {};
      const signs = !!x1.signed && canon(x1.signed) !== canon(x0.signed), executes = canon(x1.executed) !== canon(x0.executed);
      if (signs && !executes && x0.signed) { isApplicant(c); no(M.state); }
      if (!(!x0.signed && x1.signed)) {
        lettersDesk(c);
        if (!h(old).agreements(old)[+k] || !x0.signed || x0.executed || !x1.executed) no(M.state);
        const e = x1.executed;
        if (e && typeof e === 'object' && !Array.isArray(e)) {
          if (!isDay(e.date) || e.date > latestToday()) no(M.date);
          if (!txt(e.ref)) no(ASK.agrRef);
        }
      }
      return base(c);
    },

    /* A claim filed: 2.2's own version of the step, above. */
    fileClaim: (c, base) => (strand(c.old) ? fileClaim(c) : base(c)),

    /* A claim moves on. v2's step words the trail and asks for remarks in its own words (v2-layer 4686-4692); the
       release also writes the completion record when it makes the project closable (v2-layer 4698, 6352-6355). */
    claimMove: (c, base) => {
      const { old, L0, L1 } = c;
      entries(L0.claims, L1.claims);
      const [c0, c1] = pairIn(L0.claims, L1.claims);
      if (c0.status === 'approved' && c1.status === 'released') {
        const k = strand(old);
        const r = base(k ? { ...c, L1: { ...L1, closure: L0.closure } } : c);
        if (+c1.release.amount > +c0.approved + 1e-9) no(overApproved(+c0.approved));
        if (k) completion(c, c0);
        return r;
      }
      const r = remarksAs(() => (c0.status === 'returned' ? ASK.response : c0.status !== 'review' ? null
        : c1.status === 'approved' ? ASK.reduced : c1.status === 'returned' ? ASK.needed : c1.status === 'rejected' ? ASK.reasons : null), c, base);
      const t = Array.isArray(c1.trail) ? c1.trail[c1.trail.length - 1] : null;
      /* 4688: "Verified; forwarded to the <next desk>" */
      if (c0.status === 'review' && c1.status === 'review' && c1.at === c0.at + 1 && !sameText(old, t.what, `Verified; forwarded to the ${RL(c0.chain[c0.at + 1])}`)) no(M.notStep);
      /* 4687: any reduction needs the remarks (the engine allows 1e-6) */
      if (c0.status === 'review' && c1.status === 'approved' && +c1.approved < +c0.amount && !txt(t.remarks)) no(ASK.reduced);
      /* 4692: "Resubmitted by the claimant" */
      if (c0.status === 'returned' && c1.status === 'review' && !sameText(old, t.what, 'Resubmitted by the claimant')) no(M.notStep);
      return r;
    },

    /* An inspection. v3's check (4010) and then v2's step (v2-layer 4706). */
    inspection: (c, base) => {
      const { L0, L1 } = c;
      if (!(atDesk(c, 'letters') || atDesk(c, 'verify'))) only('verify');
      if (adds(L0.inspections, L1.inspections)) {
        const x = L1.inspections[L1.inspections.length - 1];
        if (x && typeof x === 'object' && !Array.isArray(x)) {
          if (!isDay(x.date) || x.date > latestToday()) no(M.date);
          if (!txt(x.findings)) no(ASK.findings);
        }
      }
      return base(c);
    },

    /* A request (v2-layer 4707-4718). It carries the kind's para and the form the screen drew for it, with a choice
       from the list; the Department forwards it to the AMC in v2's words; a return or decline needs the reasons. */
    requestStep: (c, base) => {
      const { old, L0, L1 } = c;
      entries(L0.requests, L1.requests);
      const r = remarksAs(() => ASK.reasons, c, base);
      const R0 = L0.requests || [], R1 = L1.requests;
      if (adds(R0, R1)) {
        const q = R1[R1.length - 1], d = h(old).changeKinds(old).find((x: any) => sameText(old, x.kind, q.kind));
        const fields = d.fields && d.fields.length ? d.fields : DETAIL;
        if (!sameText(old, q.para, d.para) || canon(clean(q.spec)) !== canon(clean(fields))) no(M.notStep);
        for (const f of fields) {
          const v = q.fields[f.id];
          if (f.type === 'select' && v != null && v !== '' && !(f.options || []).some((o: string) => sameText(old, o, v))) no(M.notStep);
        }
      } else {
        const [q0, q1] = pairIn(R0, R1);
        const t = Array.isArray(q1.trail) ? q1.trail[q1.trail.length - 1] : null;
        if (q1.status === 'review' && q1.at === q0.at + 1 && !sameText(old, t.what, `Examined; forwarded to the ${RL(q0.chain[q0.at + 1])}`)) no(M.notStep);
      }
      return r;
    },

    /* A recovery. v2's step asks for the details in its own words (v2-layer 4719); v3's check of the amount (4041)
       names the room left with its own amount. */
    recoveryStep: (c, base) => {
      entries(c.L0.recoveries, c.L1.recoveries);
      try { return remarksAs(c => (adds(c.L0.recoveries, c.L1.recoveries) ? ASK.details : null), c, base); } catch (e) {
        if (e && String((e as any).en || '').startsWith(ROOM)) no(overRoom(h(c.old).released(c.old) - sumOf(c.L0.recoveries || [], r => r.amount)));
        throw e;
      }
    },

    /* The completion documents from the applicant (v3-layer 4052, then v2-layer 4722): one for each box of the form,
       all of them required. On 2.2's screens this form shows only on a record whose closing release was made before
       the completion record above was written. The labels are the screen's own text (in Hindi on a Hindi page), so
       they are not compared. The Department's close is the engine's; a close (v2-layer 4723 writes closedAt) with no
       completion record yet is refused as v3's check does (4053: the Letters desk, then not due). */
    closureStep: (c, base) => {
      const { old, L0, L1 } = c, H = h(old);
      if (!L0.closure) {
        if (isObj(L1.closure) && 'closedAt' in L1.closure) { lettersDesk(c); no(M.state); }
        isApplicant(c);
        if (!L0.letters.length || !H.closable(old)) no(M.state);
        if (H.openItems(L0)) no(M.open);
        const x = L1.closure, want = closureDocs(old).length;
        if (x && typeof x === 'object' && Array.isArray(x.docs)) {
          if (x.docs.filter(Boolean).length < want) no(ASK.completion);
          if (x.docs.length !== want) no(M.notStep);
        }
      }
      return base(c);
    }
  })
});
