/* Sub-component 1.4, Support for Existing Clusters: its own rules after approval, as Version 3 adds them in its 1.4
   block (public/legacy/js/v3-layer-js-*.js, lines 8916-9438), over v2's after-approval engine (v2-layer-js-*.js,
   4284-4750) and v3's policy (v3-layer 3905-4057). The shared engine (life.ts) does the rest. File and line
   references below are to those files ("v3" and "v2").

   What Version 3 changes for 1.4:
   - as the page loads, it puts the Sub-component's data as the latest Guidelines have it (settings, 9129-9169): the
     Sanction Order's fifteen items, no acceptance, the Tripartite Agreement, two conditions before the first
     instalment, three instalments (First, one subsequent, Final) with their own documents and one typed figure, the
     PMA then the Department verifying claims, four reports, seven kinds of request and eight grounds of recovery;
   - for one application (window.v3Spec, 9172-9187), a State Government body as Operating Entity signs no agreement
     and has no head of operations to show (18.4, 18.5);
   - the screens offer only 1.4's own requests and grounds of recovery, not the common ones (9370-9371);
   - closing is one step of the Department's Letters and releases desk, once the final instalment is released; the
     applicant never submits completion documents, as they go with the final instalment (8932-8952, 9375-9382);
   - as the page loads, a record made with the older list of conditions has them renumbered (migrate, 9209-9220).
   Where v2's screens ask for a box left empty in their own words (ACT, v2 4660-4723), the same words are used here.
   Version 3 has them in English only, so their Hindi is new (the same Hindi as life-2.3.ts where the words are the
   same).
   Each step also writes only what v2's screens write (see written() below): every box read trimmed and no longer
   than the box takes, the entries of a trail, the files and the history line with their own keys, the desk a claim or
   request goes on to by v2's name for it, each name a text and the same as on the step's history line, and an
   amount within the balance or the amount admitted to a paisa, as v2's own checks keep it after v3's (v2 4671, 4687,
   4696). */
import { canon } from './canon';
import { clean } from './clean';
import { Refused } from './http';
import {
  register, M, no, h, S, clone, keysAre, sameText, txt, fresh, expect, lineIs, isApplicant, atDesk, only, lettersDesk,
  accepted, changedKey, changedIndex, sumPositive, latestToday, isDay, rsBoth, sumOf, EPS, type Ctx, type Action, type Result, type Pair,
  type ActionName, type CodeRules
} from './life';

/* ---------------- Version 3's messages for 1.4 ---------------- */
/* v3 8943: the applicant's completion documents are never taken for 1.4 */
const CLOSURE14: Pair = ['The completion documents go with the final instalment, and the Department closes the project.', 'पूर्णता दस्तावेज़ अंतिम किस्त के साथ जाते हैं और परियोजना विभाग बंद करता है।'];
/* v3 8945: the project is closed only after the final instalment is released */
/* 27.4(iii): the final instalment brings the completion documents (corrected 18 Dec 2026, see fileClaim) */
const FINAL_LEFT: Pair = ['Leave part of the sanction for the final instalment, which comes with the completion documents.', 'स्वीकृति का कुछ हिस्सा अंतिम किस्त के लिए छोड़ें, जो पूर्णता दस्तावेज़ों के साथ आती है।'];
const FINAL14: Pair = ['A project can be closed only after the final instalment has been released.', 'अंतिम किस्त जारी होने के बाद ही परियोजना बंद हो सकती है।'];
/* what v2's screens say when a box is left empty (v2, ACT) */
const ASK: Record<string, Pair> = {
  agreement: ['Choose the signed agreement.', 'हस्ताक्षरित करार चुनें।'],                                /* 4662 */
  agrRef: ['Enter the agreement reference.', 'करार संदर्भ दर्ज करें।'],                                   /* 4663 */
  evidence: ['Choose the evidence file.', 'साक्ष्य फ़ाइल चुनें।'],                                          /* 4664 */
  missing: ['Add remarks saying what is missing.', 'टिप्पणी में बताएं कि क्या कमी है।'],                      /* 4666 */
  reduced: ['Add remarks: why the amount is reduced.', 'टिप्पणी जोड़ें: राशि क्यों घटाई गई है।'],                /* 4687 */
  needed: ['Add remarks saying what is needed.', 'टिप्पणी में बताएं कि क्या चाहिए।'],                          /* 4690 */
  reasons: ['Add the reasons.', 'कारण जोड़ें।'],                                                         /* 4691, 4718 */
  response: ['Add your response.', 'अपना उत्तर जोड़ें।'],                                                  /* 4692 */
  period: ['Enter the period.', 'अवधि दर्ज करें।'],                                                      /* 4701 */
  summary: ['Add a summary.', 'सारांश जोड़ें।'],                                                         /* 4701 */
  report: ['Upload the report.', 'रिपोर्ट अपलोड करें।'],                                                  /* 4702 */
  findings: ['Add the findings.', 'निष्कर्ष जोड़ें।'],                                                    /* 4706 */
  details: ['Add the details.', 'विवरण जोड़ें।']                                                         /* 4719 */
};
/* v2's own checks of an amount, which run once v3's have let the click through: v2 keeps a claim within the balance
   of the sanction, and a release within the amount admitted, to a paisa (1e-9 crore), where v3's checks allow ten
   rupees (1e-6 crore). The amount is written as v2's rs() writes it (v2 3859). Version 3 has these in English only:
   the Hindi of the first is v3's own for the same words (v3 3971), the second's is new (the same as life-1.2.ts,
   life-2.2.ts and life-2.3.ts). */
const overBalance = (bal: number): Pair => { const [en, hi] = rsBoth(bal); return [`The amount claimed is more than the balance of ${en}.`, `दावे की राशि शेष ${hi} से अधिक है।`]; };  /* v2 4671 */
const upTo = (cr: number): Pair => { const [en, hi] = rsBoth(cr); return [`Enter an amount up to the ${en} approved.`, `अनुमोदित ${hi} तक की राशि दर्ज करें।`]; };       /* v2 4696 */

/* ---------------- the data, as the page has it once loaded (v3 9016-9169) ---------------- */
/* 9016-9032: what the Sanction Order records (23.2, 26.1, 27.2, 27.6, 12.3) */
const CONTENTS = [
  'Approved project scope: facilities and components admitted, with component-wise approved cost',
  'Approved Project Cost',
  'Government of India assistance (not more than 50% of approved Project Cost)',
  'State Government contribution (not less than 50%)',
  'Implementation period',
  'Fund-release structure: number, quantum and sequence of instalments for this project',
  'Pre-disbursement conditions',
  'Milestones',
  'Reporting and monitoring requirements',
  'Project-specific conditions and safeguards, binding on the Operating Entity and the Applicant',
  'Operating Entity named',
  'Entity in which ownership of the assets created vests',
  'Project-specific bank account of the Applicant or the Operating Entity',
  'Approved plant and machinery, changed only for a higher version or newer technology with prior approval',
  'Read with the Guidelines and the approved DPR'
];
/* 9036-9039: the conditions before the first instalment; the second is not asked of a State body ("other") */
const CPS = () => [
  { text: 'Land and building for the approved facilities available or substantially completed, meeting 8.3', evidence: 'Title or lease deed, possession certificate, or Chartered Engineer certificate on building status', para: '8.3, 27.3' },
  { text: 'Full-time head of operations appointed by the Operating Entity', evidence: 'Appointment order', para: '18.5(i)', other: true }
];
/* 9041-9064: the instalments and the documents each is requested with (all of them required: none is named
   "if applicable", v2 4401) */
const DOC = (name: string, annex: string, para: string) => Object.assign({ name, para }, annex ? { annex } : {});
const PRE_RECEIPT = () => DOC('Pre-Receipt and Undertaking', 'VI', '27.4');
const FIRST_OTHER = 'Tripartite Agreement executed and a full-time head of operations appointed; proportionate State contribution released before the request; the conditions of the Sanction Order for this instalment met';
const FIRST_STATE = 'Proportionate State contribution released before the request; the conditions of the Sanction Order for this instalment met';
const INSTALMENTS = () => [
  { label: 'First instalment', share: null, para: '27.3, 27.4(i)', condition: FIRST_OTHER,
    documents: [PRE_RECEIPT(), DOC('Proof of release of the State contribution', '', '27.4(i)'),
      DOC('Certificate from the Applicant that all the conditions of the Sanction Order applicable to the first instalment are fulfilled', '', '27.4(i)')] },
  { label: 'Each subsequent instalment', share: null, para: '27.3, 27.4(ii)',
    condition: 'Satisfactory utilisation of earlier releases; proportionate State contribution released before the request for the corresponding Government of India instalment; applicable milestones achieved; physical and financial progress verified; conditions of the Sanction Order complied with',
    documents: [DOC('Utilisation Certificate for the previous release', 'VII', '27.4(ii)'),
      DOC('Component-wise expenditure statement certified by a Chartered Accountant, reconciled with GST returns (GSTR-2B) and e-way bills', '', '27.4(ii)'),
      DOC('Chartered Engineer certificate on physical progress', '', '27.4(ii)'),
      DOC('Joint Verification Report of the physical progress, signed by the Applicant, the Operating Entity and the PMA', '', '27.4(ii)'),
      PRE_RECEIPT()] },
  { label: 'Final instalment', share: null, para: '27.3, 27.4(iii)', condition: 'Project completed; the conditions for subsequent instalments met',
    documents: [DOC('Completion Report and Completion Certificate', 'V', '27.4(iii)'),
      DOC('Final Utilisation Certificate', 'VII', '27.4(iii), 27.7'),
      DOC('Joint Verification Report', 'IX', '27.4(iii)'),
      DOC('Details of interest accrued on the assistance released', '', '27.4(iii)'),
      PRE_RECEIPT()] }
];
/* 9097-9115: the requests for prior approval, each with its approver and para; none has fields of its own, so the
   screens ask only for "Details and justification" (v2 4637, 4708). The rule shown differs for the applicant and the
   officials (window.v3Spec, 9185); the checks do not read it, so the officials' text is kept. */
const CHANGES: [string, string, string, string][] = [
  ['Modification of approved project', 'AMC', '24.1, 24.2', 'A material modification (scope, cost, implementation period, institutional structure or obligations under the Sanction Order) needs the prior approval of the AMC, asked with justification. Not needed for a variation of less than 10% in the cost of an individual item within the approved Project Cost, a higher contribution of the State Government or the Operating Entity, or early completion'],
  ['Extension of time', 'AMC', '25.1', 'Submitted before the implementation period in the Sanction Order expires, with reasons and a time-bound completion plan, including on account of Force Majeure; no additional assistance'],
  ['Change to the land-use plan, infrastructure package or cost', 'AMC', '20.2', 'A change after the Detailed Proposal is submitted is identified with justification and is appraised and approved'],
  ['Substitution of plant and machinery', 'AMC', '12.3', 'Only for adoption of a higher version or newer technology, with prior approval'],
  ['CFC value-addition activities', 'AMC', '9.8.4', 'Lean manufacturing support, digitalisation, energy efficiency and similar activities, with approval'],
  ['Transfer or disposal of assets', 'AMC', '26.3', 'No sale, lease, transfer or disposal without prior approval; a disposal without it makes the assistance recoverable'],
  ['Facility proposed by a private developer or association, reflected at release', 'Department', '7.2', 'Details of an approved facility are incorporated in the Detailed Project Report or reflected at the time of release of the relevant instalment']
];
/* 9118-9127: the grounds of recovery or of holding back a release, with their consequences */
const CANCEL = 'Cancellation of assistance and recovery of the whole or part released, with interest as the Sanction Order specifies';
const RECOVERY = () => [
  { trigger: 'Diversion, misutilisation or unauthorised use of funds', consequence: CANCEL, para: '28.3' },
  { trigger: 'Misrepresentation', consequence: CANCEL, para: '28.3' },
  { trigger: 'Material non-compliance with the Guidelines or the Sanction Order', consequence: CANCEL, para: '28.3' },
  { trigger: 'Unauthorised disposal of assets', consequence: CANCEL, para: '28.3, 26.3' },
  { trigger: 'Milestones or readiness conditions not achieved, funds not used for approved purposes, or reports or certificates not furnished', consequence: 'Instalment withheld, deferred, reduced or cancelled', para: '27.5' },
  { trigger: 'Unutilised funds', consequence: 'Dealt with as the Department directs, under Government financial rules', para: '28.4' },
  { trigger: 'Liquidation or winding up of the Operating Entity', consequence: 'Government of India has the first right to recover the assistance released', para: '' },
  { trigger: 'Cost escalation or unapproved changes', consequence: 'Borne by the Applicant and/or Operating Entity', para: '13.3' }
];

/* v3 9129-9169 (settings). Left out, as no check after approval reads them: the rules shown to each desk (9131) and
   the monitoring list (9162), which are words on the screen, and the Hindi v3 adds to its dictionary. The claim's
   texts are kept word for word, as the engine looks in them for a 70% utilisation rule (there is none for 1.4). */
function loaded(sp: any) {
  if (sp.matrix) { sp.matrix.para = '22.1'; sp.matrix.minPara = '22.2'; }        /* 9133 (steps.ts has the matrix's paras) */
  sp.letters = [{ kind: 'Sanction Order', issuer: 'Department of Sports', when: 'after the proposal is approved', para: '23.1, 23.2', annex: null, contents: CONTENTS.slice() }];   /* 9134 */
  sp.acceptance = null;                                                          /* 9135 */
  sp.agreements = [{ name: 'Tripartite Agreement', parties: ['Department', 'Applicant', 'Operating Entity'],   /* 9136 */
    when: 'executed before release of the first instalment, where the Operating Entity is not a State Government body', para: '18.4', annex: 'VIII',
    contents: 'Obligations of the parties and long-term use of the facilities by the enterprises in the cluster' }];
  sp.conditionsPrecedent = CPS();                                                /* 9137 */
  const c = sp.claims;
  if (c) {                                                                        /* 9138-9155 */
    const state = (c.fields || []).find((f: any) => f.id === 'stateReleased');
    c.kind = 'instalment';
    c.para = '27';
    c.form = '';
    c.window = 'The Sanction Order sets the number, amount and sequence of instalments; the first is requested only after the conditions before release are met.';
    c.fields = state ? [Object.assign({}, state, { para: '27.3' })] : [];        /* the one figure typed: State contribution released to date */
    c.documents = [];
    c.instalments = INSTALMENTS();
    c.computation = 'Each instalment and its sequence are set in the Sanction Order. The cumulative Government of India release may not exceed the sanctioned amount or 50% of the approved Project Cost. Expenditure beyond the approved Project Cost, including escalation or changes not approved, is borne by the Applicant or Operating Entity.';
    c.limits = 'The Department may withhold, defer, reduce or cancel an instalment where milestones or readiness conditions are not met, funds are not used for approved purposes, required reports or certificates are not furnished, or the conditions are not complied with. The final Utilisation Certificate is due within three months of completion. No liability arises beyond FY 2030-31. One-time capital support only.';
    c.verification = ['PMA', 'Department'];                                      /* 17.1, 15.1: so a claim goes to the PMA, then the Department */
    c.release = 'Released only to a project-specific bank account opened by the Applicant or the Operating Entity, as the Sanction Order specifies; interest accrued on the assistance in it is remitted to the Government of India. The Department, the PMA or the AMC may inspect the site before release.';
  }
  sp.reports = [                                                                  /* 9156-9161 */
    { name: 'Utilisation Certificate (GFR 12-C) for each release', frequency: 'once', by: 'Operating Entity', annex: 'VII', para: '27.4(ii)' },
    { name: 'Final Utilisation Certificate', frequency: 'once', by: 'Operating Entity', annex: 'VII', para: '27.4(iii), 27.7' },
    { name: 'Completion Report and Completion Certificate', frequency: 'once', by: 'Operating Entity', annex: 'V', para: '27.4(iii)' },
    { name: 'Progress reports as the Sanction Order specifies', frequency: null, by: 'Operating Entity', annex: null, para: '23.2' }
  ];
  sp.changes = CHANGES.map(([kind, approver, para, rule]) => ({ kind, approver, para, rule }));   /* 9163 */
  sp.recovery = RECOVERY();                                                       /* 9164 */
  sp.closure = {                                                                  /* 9165-9168 */
    documents: [{ name: 'Completion Report and Completion Certificate', annex: 'V' }, { name: 'Final Utilisation Certificate', annex: 'VII' }],
    rule: 'The Completion Report and Completion Certificate, the final Utilisation Certificate (within three months of completion) and the Joint Verification Report go with the final instalment. The Department may verify completion before the project is closed, and closure follows settlement of all admissible releases, recovery of any unutilised or excess amount and fulfilment of the sanction conditions.',
    para: '27.4(iii), 27.7, 30.1'
  };
}

/* ---------------- one application ---------------- */
/* v3 8956-8957: the kind of Operating Entity chosen at application (the short form's "oe", v3 1600-1608), else the
   form's own answer. An application that recorded neither is taken as another entity, and is asked for the agreement
   and the head of operations. */
const OE_STATE = 'State Government Corporation, Agency, Authority or Undertaking';
const stateOE = (a: any) => { const v = (a && a.values) || {}, f = (a && a.form) || {}; if (v.oe) return v.oe === OE_STATE; return /^State Government/.test(f.oeType || ''); };

/* v3 9172-9187 (window.v3Spec): a State body has no Tripartite Agreement and only the condition on land and building,
   and the first instalment's condition says so. For another entity the data are as loaded: v3 rebuilds the same
   instalments, and the texts that differ for the applicant (the release, the monitoring list and the rules of the
   requests) are words on the screen that no check reads. */
function forApp(sp: any, app: any) {
  if (!(app && typeof app === 'object' && stateOE(app))) return sp;
  const claims = sp.claims && { ...sp.claims, instalments: (sp.claims.instalments || []).map((x: any, i: number) => (i === 0 ? { ...x, condition: FIRST_STATE } : x)) };
  return { ...sp, claims, agreements: [], conditionsPrecedent: (sp.conditionsPrecedent || []).filter((x: any) => !x.other) };
}

/* v3 8933: the final instalment has been released (a claim whose label starts "Final") */
const finalOut = (a: any) => (((a && a.life) || {}).claims || []).some((x: any) => x.status === 'released' && /^final/i.test(x.label || ''));

/* ---------------- small helpers ---------------- */
/* the shared step refuses an empty remark with "Add remarks."; v2's screen asks for it in the step's own words */
const remarksAs = (ask: (c: Ctx) => Pair | null, c: Ctx, f: Action): Result => {
  try { return f(c); } catch (e) {
    if (e instanceof Refused && e.en === M.remarks[0]) { const w = ask(c); if (w) no(w); }
    throw e;
  }
};
/* the one claim a save changes, before and after (when there is one) */
const claimPair = (c: Ctx) => {
  const a: any[] = c.L0.claims || [], b: any[] = Array.isArray(c.L1.claims) ? c.L1.claims : [];
  const i = a.findIndex((x, j) => canon(x) !== canon(b[j]));
  return i < 0 ? [{}, {}] : [a[i] || {}, b[i] || {}];
};
/* a save that adds one entry to a list and changes nothing else in it */
const adds = (a: any, b: any) => Array.isArray(b) && b.length === (a || []).length + 1 && canon(b.slice(0, -1)) === canon(a || []);
/* the one field of every 1.4 request (v2 4637, 4708) */
const DETAIL = [{ id: 'detail', label: 'Details and justification', type: 'textarea', required: true }];
const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
/* an entry a save changes is still an entry: v2 changes the entries of a list in place, or adds one (4641-4735) */
const entries = (a: any, b: any) => { if (Array.isArray(b) && b.some((x: any, j: number) => !isObj(x) && canon(x) !== canon((a || [])[j]))) no(M.notStep); };
const LISTS = ['letters', 'claims', 'reports', 'inspections', 'requests', 'recoveries'];
/* the newest entry of a claim's or request's trail */
const lastOf = (x: any) => (isObj(x) && Array.isArray(x.trail) && x.trail.length ? x.trail[x.trail.length - 1] : null);

/* ---------------- what v2's screens write with each step ---------------- */
/* A box as v2 reads it: trimmed (val, v2 4642; readFields, 3965) and no longer than the box takes (maxlength: every
   remarks box 2000, 4412, and v3's own box of closing remarks, v3 9380; the request's details 2000, v2 3907; the
   agreement reference 80, the PFMS reference 40, the report period 60 and the UTR 30, 4484-4620). The boxes of the
   Sanction Order's items take any length (4425). */
const typed = (s: any, max = 2000) => typeof s === 'string' && s === s.trim() && s.length <= max;
/* the keys of a history line (addHistory, page-f0 428-430, through v2 hist, 4644), of an entry of a trail (v2 tr,
   4645) and of a file taken with a step (v2 fileOf, 4006, through the bridge's uploadNow; a claim's documents also
   carry their label, 4676 and 4692) */
const LINE = ['actor', 'role', 'action', 'remarks', 'at'], TRAIL = ['what', 'remarks', 'by', 'role', 'at'], FILE = ['name', 'size', 'at', 'k'];
/* v2's names of the desks, in "forwarded to the ..." (ROLE_LABEL, 3861; RL, 4285) */
const ROLE_LABEL: Record<string, string> = { applicant: 'Applicant', department: 'Department', pma: 'Project Management Agency', sec_incentives: 'Sub-Evaluation Committee', amc: 'AMC' };
const RL = (r: any) => ROLE_LABEL[String(r)] || String(r);
/* What one step writes, as v2 writes it. It runs once the step's own checks have passed, so a save the screens make
   is never refused here and one they never make is, as "not a step of the workflow". The names: v2 writes the
   signed-in person's name (who, 3851) on the step's entry and on its history line in the same click, so they are the
   same text; whether that is the account's own name is for the shared engine. A step v2 writes without remarks has
   none on its history line (hist, 4644: remarks || ''). */
function written(c: Ctx, r: Result): Result {
  const { L0, L1, line } = c;
  const bad = (x: unknown) => { if (x) no(M.notStep); };
  const named = (by: any) => bad(typeof by !== 'string' || (line && by !== line.actor));
  const trail = (t: any) => { bad(!keysAre(t, TRAIL) || !typed(t.remarks)); named(t.by); };
  const upload = (f: any, label = false) => bad(!keysAre(f, label ? [...FILE, 'label'] : FILE) || typeof f.name !== 'string' || typeof f.size !== 'number' || typeof f.at !== 'string');
  const bare = () => bad(!line || line.remarks !== '');
  const last = (list: any[]) => list[list.length - 1];
  for (const l of c.lines) bad(!keysAre(l, LINE) || typeof l.actor !== 'string' || typeof l.remarks !== 'string');
  switch (r.name) {
    case 'issue': { const x = L1.letters[L0.letters.length]; bad(!typed(x.note)); named(x.by); break; }                   /* 4650 */
    case 'agreement signed': upload(L1.agreements[changedKey(L0.agreements, L1.agreements)].signed); bare(); break;    /* 4662 */
    case 'agreement executed': {                                                                                      /* 4663 */
      const e = L1.agreements[changedKey(L0.agreements, L1.agreements)].executed;
      bad(!typed(e.ref, 80)); named(e.by); break;
    }
    case 'condition evidence': upload(L1.cps[changedKey(L0.cps, L1.cps)].evidence); break;                            /* 4664 */
    case 'condition verified': case 'condition returned': {                                                          /* 4665-4666 */
      const x = L1.cps[changedKey(L0.cps, L1.cps)], v = r.name === 'condition verified' ? x.verified : x.returned;
      bad(!typed(v.remarks)); named(v.by); break;
    }
    case 'claim filed': {                                                                                             /* 4676-4682 */
      const cl = last(L1.claims);
      cl.docs.forEach((f: any) => { if (f) upload(f, true); });
      trail(cl.trail[0]); bad(cl.trail[0].remarks !== ''); bare(); break;                                            /* tr('Filed by the claimant') */
    }
    case 'claim forwarded': case 'claim admitted': case 'claim returned': case 'claim rejected': case 'claim resubmitted': case 'release': {
      const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i], c1 = L1.claims[i], t = last(c1.trail);
      trail(t);
      /* 4688: for 1.4's two desks (the PMA, then the Department) always "Verified; forwarded to the Department" */
      if (r.name === 'claim forwarded') bad(!sameText(c.old, `Verified; forwarded to the ${RL(c0.chain[c0.at + 1])}`, t.what));
      /* 4692: the claimant's answer is "Resubmitted by the claimant", word for word */
      if (r.name === 'claim resubmitted') { bad(!sameText(c.old, 'Resubmitted by the claimant', t.what)); if ((c1.docs || []).length > (c0.docs || []).length) upload(last(c1.docs), true); bare(); }
      if (r.name === 'release') { bad(!typed(c1.release.pfms, 40)); named(c1.release.by); }                         /* 4697 */
      break;
    }
    case 'report': {                                                                                                  /* 4703 */
      const x = last(L1.reports);
      bad(!typed(x.period, 60) || !typed(x.summary)); upload(x.file); named(x.by); bare(); break;
    }
    case 'report reviewed': { const v = L1.reports[changedIndex(L0.reports, L1.reports)].review; bad(!typed(v.remarks)); named(v.by); break; }   /* 4705 */
    case 'inspection': {                                                                                              /* 4706: a file, or none */
      const x = last(L1.inspections);
      bad(!typed(x.findings)); if (x.file !== null) upload(x.file); named(x.by); break;
    }
    case 'request': {                                                                                                 /* 4708-4712 */
      const q = last(L1.requests);
      bad(!typed(q.fields.detail)); if (q.file !== null) upload(q.file); trail(q.trail[0]); bad(q.trail[0].remarks !== ''); bare(); break;   /* tr('Submitted by the applicant') */
    }
    case 'request forwarded': case 'request approved': case 'request declined': case 'request returned': {           /* 4717-4718 */
      const R0 = L0.requests || [], i = changedIndex(R0, L1.requests), q0 = R0[i], t = last(L1.requests[i].trail);
      trail(t);
      if (r.name === 'request forwarded') bad(!sameText(c.old, `Examined; forwarded to the ${RL(q0.chain[q0.at + 1])}`, t.what));
      break;
    }
    case 'recovery': { const x = last(L1.recoveries); bad(!typed(x.note)); named(x.by); break; }                     /* 4719 */
    case 'refund': bad(!typed(L1.recoveries[changedIndex(L0.recoveries || [], L1.recoveries)].utr, 30)); break;      /* 4720 */
    case 'refund received': named(L1.recoveries[changedIndex(L0.recoveries || [], L1.recoveries)].confirmed.by); bare(); break;   /* 4721 */
    case 'closed': bad(!typed(L1.closure.remarks)); named(L1.closure.by); break;                                     /* 4723 */
  }
  return r;
}
/* every step 1.4's screens take, each followed by what v2 writes with it (written, above); a step 1.4 does not check
   its own way is the shared one. The claims go through fileClaim or claimMove (the shared claimStep chooses). */
type Acts = NonNullable<CodeRules['actions']>;
const STEPS: ActionName[] = ['issue', 'agreementStep', 'cpStep', 'fileClaim', 'claimMove', 'reportStep', 'inspection', 'requestStep', 'recoveryStep', 'closureStep'];
const writes = (own: Acts): Acts => {
  const out: Acts = {};
  for (const n of STEPS) { const f = own[n]; out[n] = (c, base) => written(c, f ? f(c, base) : base(c)); }
  return out;
};

register('1.4', {
  loaded,
  forApp,

  helpers: {
    /* v3 9371: the screen keeps only 1.4's own seven kinds in the list (they come first in v2's list, 4316); the common
       "Change of ownership ..." and "Diversion, transfer or disposal of assets" are taken off */
    changeKinds: base => app => base(app).slice(0, (S(app).changes || []).length),
    /* v3 9370: likewise only 1.4's own eight grounds of recovery (the common ground of the same name is dropped by
       v2's list, which keeps 1.4's own consequence) */
    recoveryKinds: base => app => base(app).slice(0, (S(app).recovery || []).length),
    /* v3 8934-8935 (window.v3Closable, read by v2 4396): the applicant never submits completion documents for 1.4 */
    closable: () => () => false
  },

  /* v3 9209-9220 (migrate, on every page load): a record made with the older list of eight conditions has them
     renumbered, with no history line: the land and building condition (old place 3) becomes the first, the head of
     operations (old place 1) stays second unless the Operating Entity is a State body, and the rest are dropped. The
     same save is taken here; anything else goes on to the shared steps. */
  route(c, changed) {
    /* first, before any step reads them: each entry of a list the save changes is an entry (entries, above) */
    for (const k of LISTS) entries(c.L0[k], c.L1[k]);
    if (c.lines.length || changed.length !== 1 || changed[0] !== 'cps') return;
    const was = c.L0.cps;
    if (!was || typeof was !== 'object' || !Object.keys(was).some(k => +k >= 2)) return;
    const now: any = {};
    if (was[3]) now[0] = was[3];
    if (was[1] && !stateOE(c.old)) now[1] = was[1];
    if (canon(clean(now)) === canon(clean(c.L1.cps))) return { name: 'conditions renumbered', top: [] };
  },

  actions: writes({
    /* The Sanction Order. v2 4650: its items are the Order's contents, in order, as the Letters desk fills them in
       (each box trimmed, as is the note on the file). */
    issue: (c, base) => {
      const r = base(c);
      const k = c.L0.letters.length, l = h(c.old).letters(c.old)[k], x = c.L1.letters[k];
      const want = ((l && l.contents) || []).filter((t: string) => !/number and date|letter number/i.test(t));
      if (x.items.length !== want.length || x.items.some((it: any, i: number) => !keysAre(it, ['label', 'value']) || !sameText(c.old, it.label, want[i])
        || typeof it.value !== 'string' || it.value !== it.value.trim()) || x.note !== x.note.trim()) no(M.notStep);
      return r;
    },

    /* The Tripartite Agreement (18.4): the applicant uploads it signed (agrsign), the Letters desk records its
       execution (agrexec). Which button was pressed shows in what the save writes. v3's checks come first (3959;
       3960, the date before anything the screen asks), then v2's screen (4662; 4663). */
    agreementStep: (c, base) => {
      const { old, L0, L1 } = c;
      const k = changedKey(L0.agreements, L1.agreements), g = h(old).agreements(old)[+k], x0 = (L0.agreements || {})[k] || {}, x1 = (L1.agreements || {})[k] || {};
      const signs = !!x1.signed && canon(x1.signed) !== canon(x0.signed), executes = !!x1.executed && canon(x1.executed) !== canon(x0.executed);
      if (executes || (!signs && c.who.kind !== 'applicant')) {
        lettersDesk(c);
        if (!g || !x0.signed || x0.executed) no(M.state);
        const e = x1.executed;
        if (e && typeof e === 'object' && !Array.isArray(e)) {
          if (!isDay(e.date) || e.date > latestToday()) no(M.date);
          if (!txt(e.ref)) no(ASK.agrRef);
        }
        return base(c);
      }
      isApplicant(c);
      if (!(g && accepted(old) && !x0.signed)) no(M.state);
      if (!x1.signed) no(ASK.agreement);
      return base(c);
    },

    /* The conditions before the first instalment: the applicant uploads the evidence (cpup), the Letters desk verifies
       it (cpok) or returns it (cpret). v3 3961-3962, then v2 4664-4666. */
    cpStep: (c, base) => {
      const { old, L0, L1 } = c;
      const k = changedKey(L0.cps, L1.cps), cp = h(old).cps(old)[+k], x0 = (L0.cps || {})[k] || {}, x1 = (L1.cps || {})[k] || {};
      const uploads = !!x1.evidence && canon(x1.evidence) !== canon(x0.evidence), decides = !!(x1.verified || x1.returned);
      if (uploads || (!decides && c.who.kind === 'applicant')) {
        isApplicant(c);
        if (!(cp && accepted(old) && (!x0.evidence || x0.returned))) no(M.state);
        if (!x1.evidence) no(ASK.evidence);
        return base(c);
      }
      lettersDesk(c);
      if (!(cp && x0.evidence && !x0.returned && !x0.verified)) no(M.state);
      return remarksAs(() => ASK.missing, c, base);
    },

    /* An instalment requested. After v3's checks (3963-3980), v2's step keeps the amount within the balance of the
       sanction to a paisa (4670-4671), before it looks at the documents (4676-4677). */
    fileClaim: (c, base) => {
      const band = () => {
        const H = h(c.old), s = H.sanctioned(c.old), cl = (Array.isArray(c.L1.claims) && c.L1.claims[c.L1.claims.length - 1]) || {};
        if (s == null || typeof cl.amount !== 'number') return;
        const bal = s - H.released(c.old);
        if (cl.amount > bal + 1e-9) no(overBalance(bal));
      };
      let r: Result;
      try { r = base(c); } catch (e) { if (e instanceof Refused && /^Upload: /.test(e.en)) band(); throw e; }
      band();
      /* the final instalment brings the completion documents, and the project is closed only after it (27.4(iii),
         30.1): an earlier instalment leaves part of the sanction for it. Corrected on 18 Dec 2026: Version 3 let the
         earlier instalments take all of it, and the project could then never be closed. */
      const H = h(c.old), nx = H.nextClaim(c.old), s = H.sanctioned(c.old), cl = c.L1.claims[c.L1.claims.length - 1];
      if (nx && !/^final/i.test(nx.label || '') && s != null) {
        const bal = s - H.released(c.old) - sumOf((c.L0.claims || []).filter((x: any) => x.status === 'approved' && !x.release), (x: any) => x.approved);
        if (cl.amount > bal - EPS) no(FINAL_LEFT);
      }
      return r;
    },

    /* A claim moves on. v3 3995-3997: a release is for a claim admitted and not yet released (the Letters desk, and an
       amount sanctioned, first). v2's step asks for the remarks in its own words (4687, 4690-4692), takes the PFMS
       reference as the text of its box (4697, val 4642), and, once v3's checks have passed, asks for remarks whenever
       less is admitted than claimed (4687) and releases at most the amount admitted, to a paisa (4696). */
    claimMove: (c, base) => {
      const [c0, c1] = claimPair(c);
      if (c1.release && canon(c1.release) !== canon(c0.release) && !(c0.status === 'approved' && !c0.release)) { lettersDesk(c); sumPositive(c); no(M.notAwaiting); }
      if (c0.status === 'approved' && c1.status === 'released' && c1.id === c0.id && isObj(c1.release) && 'pfms' in c1.release
        && typeof c1.release.pfms !== 'string') { lettersDesk(c); no(M.pfms); }
      const r = remarksAs(() => {
        if (c0.status === 'returned') return ASK.response;
        if (c0.status !== 'review') return null;
        return c1.status === 'approved' ? ASK.reduced : c1.status === 'returned' ? ASK.needed : c1.status === 'rejected' ? ASK.reasons : null;
      }, c, base);
      if (r.name === 'claim admitted' && +c1.approved < +c0.amount && !txt((lastOf(c1) || {}).remarks)) no(ASK.reduced);
      if (r.name === 'release' && +c1.release.amount > +c0.approved + 1e-9) no(upTo(+c0.approved));
      return r;
    },

    /* A report. v3's check (4008) and then v2's step (4701-4702). */
    reportStep: (c, base) => {
      const { old, L0, L1 } = c;
      if (adds(L0.reports, L1.reports)) {
        isApplicant(c);
        if ((h(old).phase(old) || {}).key !== 'impl') no(M.state);
        const x = L1.reports[L1.reports.length - 1];
        if (x && typeof x === 'object' && !Array.isArray(x)) {
          if (!txt(x.period)) no(ASK.period);
          if (!txt(x.summary)) no(ASK.summary);
          if (!x.file) no(ASK.report);
        }
      }
      return base(c);
    },

    /* An inspection. v3's check (4010) and then v2's step (4706). */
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

    /* A request. v2 4707-4712 writes the kind's para and the one field it asks for; v2's step asks for the reasons of a
       decline or return in its own words (4718). */
    requestStep: (c, base) => {
      const { old, L0, L1 } = c;
      /* the shared step reads each box of the form as an object, once it knows the person and that the step is due */
      if (adds(L0.requests, L1.requests)) {
        const q = L1.requests[L1.requests.length - 1];
        if (isObj(q) && Array.isArray(q.spec) && q.spec.some((f: any) => !isObj(f))) { isApplicant(c); if (!L0.letters.length) no(M.state); no(M.notStep); }
      }
      const r = remarksAs(() => ASK.reasons, c, base);
      if (adds(L0.requests, L1.requests)) {
        const q = L1.requests[L1.requests.length - 1], d = h(old).changeKinds(old).find((x: any) => sameText(old, x.kind, q.kind));
        if (!d || !sameText(old, q.para, d.para) || canon(clean(q.spec)) !== canon(clean(DETAIL)) || typeof q.fields.detail !== 'string') no(M.notStep);
      }
      return r;
    },

    /* A recovery. v2's step asks for the details in its own words (4719). A refund's transaction reference is the text
       of its box (4720, val 4642); the shared step finds the one recovery a save changes, and for a refund asks first
       who records it (v3 4044-4046). */
    recoveryStep: (c, base) => {
      const R0: any[] = c.L0.recoveries || [], R1 = c.L1.recoveries;
      if (Array.isArray(R1) && R1.length === R0.length) {
        const i = changedIndex(R0, R1), x0 = R0[i], x1 = R1[i];
        if (x0.status === 'raised' && isObj(x1) && x1.status === 'refunded' && typeof x1.utr !== 'string') { isApplicant(c); no(M.utr); }
      }
      return remarksAs(c => (adds(c.L0.recoveries, c.L1.recoveries) ? ASK.details : null), c, base);
    },

    /* Completion and closure (27.4(iii), 30.1). v3 8940-8948: the applicant's completion documents are always refused
       (the documents went with the final instalment); the Department's close is refused until the final instalment is
       released, and then begins the completion record (docs none) before v3's own checks (4053: the Letters desk, then
       nothing left open); v2 4723 then asks for the verification remarks and closes. One save: closure
       { docs: [], at, by, closedAt, remarks } and the line "Completion verified; project closed". */
    closureStep: (c, base) => {
      const { old, L0, L1 } = c, x = L1.closure;
      if (!x || typeof x !== 'object' || Array.isArray(x)) no(M.notStep);
      if (!('closedAt' in x)) no(CLOSURE14);                                     /* v2 4722 writes no closedAt */
      /* a completion record made before v3's rule for 1.4 (the applicant's documents on file, not yet closed): v3 passes
         it to its own close (8944), with its checks (4053) and v2's step (4723) */
      if (L0.closure) return base(c);
      if (!finalOut(old)) no(FINAL14);
      lettersDesk(c);
      if (h(old).openItems(L0)) no(M.open);
      if (!txt(x.remarks)) no(M.closeRemarks);
      if (!keysAre(x, ['docs', 'at', 'by', 'closedAt', 'remarks']) || !Array.isArray(x.docs) || x.docs.length) no(M.notStep);
      /* begun and completed by the same press of Close: each press works on a fresh copy of the record (v2 4730) */
      fresh(x.at); fresh(x.closedAt);
      expect(c, { ...clone(L0), closure: x });
      lineIs(c, ['Completion verified; project closed'], x.remarks);
      return { name: 'closed', top: [] };
    }
  })
});
