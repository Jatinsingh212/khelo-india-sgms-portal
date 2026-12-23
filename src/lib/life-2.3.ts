/* Sub-component 2.3, Start-up Support: its own rules after approval, as Version 3 adds them in its 2.3 block
   (public/legacy/js/v3-layer-js-*.js, lines 5524-5904) and in the block 2.1 and 2.3 share (lines 9440-9754).
   The shared engine (life.ts) does the rest.

   What Version 3 changes for 2.3:
   - as the page loads, it puts the Sub-component's data as the latest Guidelines have it (settings, 5558-5690): the
     Sanction Order's eleven items, 60 days to accept, two agreements, no conditions precedent, three instalments of 40,
     40 and 20 per cent each with its own documents, two reports, five kinds of request, five grounds of recovery and
     three completion documents;
   - the first instalment stays with the Department; the second and final go on to the AMC (5708);
   - the Incubator's acceptance comes with the Project Lead's letter of acceptance (8.2): one more history line, and
     `life.leadAcceptance` (9717-9733);
   - no request for the diversion, transfer or disposal of assets (5835, 9713-9716), and only 2.3's own five grounds of
     recovery (5832);
   - the history says the Order is "issued by the Department" and the Incubator-Start-up Agreement is a copy received
     (9483-9495); the engine reads both wordings (v3words.ts);
   - its money boxes take lakh and are turned into crore before the checks read them (9725-9729), so the record keeps
     crore, as for every other Sub-component.
   Where v2's screens refuse a step in their own words (v2-layer-js-*.js, ACT, 4648-4724), after Version 3's checks
   have passed, the same words are used here, in the same order. Version 3 has them in English only, so their Hindi
   is new.
   Each step also writes only what v2's screens write (see written() below): every box read trimmed and no longer than
   the box takes, the entries of a trail, the files and the history lines with their own keys, and each name a text and
   the same as on the step's history line. And a save after approval only adds to the history and leaves the
   appraisal record alone (see route below). */
import { canon } from './canon';
import { clean } from './clean';
import { Refused } from './http';
import {
  register, M, no, h, S, COMMON, clone, keysAre, sameText, txt, fresh, file, expect, isApplicant, atDesk, only, lettersDesk,
  changedKey, changedIndex, latestToday, passedEverywhere, extendedTo, dayOverEverywhere, isDay, approvedRequest, MORE_TIME, rsBoth, type Ctx, type Action, type Result, type Pair,
  type ActionName, type CodeRules
} from './life';

/* ---------------- Version 3's messages for 2.3 ---------------- */
const LEAD: Pair = ["Upload the Project Lead's letter of acceptance.", 'प्रोजेक्ट लीड का स्वीकृति पत्र अपलोड करें।'];   /* v3-layer 9722 */
const NO_SUCH: Pair = ['These Guidelines provide no such request.', 'इन दिशानिर्देशों में ऐसा कोई अनुरोध नहीं है।'];      /* v3-layer 9715 */
/* the history line the Project Lead's letter adds (v3-layer 9732) */
const LEAD_LINE = "Project Lead's letter of acceptance of the terms uploaded";
/* what v2's screens say when a box is left empty (v2-layer, ACT) */
const ASK: Record<string, Pair> = {
  agrRef: ['Enter the agreement reference.', 'करार संदर्भ दर्ज करें।'],                              /* 4663 */
  reduced: ['Add remarks: why the amount is reduced.', 'टिप्पणी जोड़ें: राशि क्यों घटाई गई है।'],           /* 4687 */
  needed: ['Add remarks saying what is needed.', 'टिप्पणी में बताएं कि क्या चाहिए।'],                     /* 4690 */
  reasons: ['Add the reasons.', 'कारण जोड़ें।'],                                                    /* 4691, 4718 */
  response: ['Add your response.', 'अपना उत्तर जोड़ें।'],                                             /* 4692 */
  period: ['Enter the period.', 'अवधि दर्ज करें।'],                                                 /* 4701 */
  summary: ['Add a summary.', 'सारांश जोड़ें।'],                                                    /* 4701 */
  report: ['Upload the report.', 'रिपोर्ट अपलोड करें।'],                                             /* 4702 */
  findings: ['Add the findings.', 'निष्कर्ष जोड़ें।'],                                               /* 4706 */
  details: ['Add the details.', 'विवरण जोड़ें।'],                                                   /* 4719 */
  completion: ['Upload every completion document.', 'समापन के सभी दस्तावेज़ अपलोड करें।']                  /* 4722 */
};
/* v2's screens keep an amount within the balance, or within the amount admitted, to a paisa (1e-9 crore), where
   Version 3's checks allow ten rupees (1e-6 crore): v2-layer 4671 and 4696. The amount is written as v2's rs() writes
   it; the Hindi of the first is v3's own for the same words (v3-layer 3971). */
const overBalance = (bal: number): Pair => { const [en, hi] = rsBoth(bal); return [`The amount claimed is more than the balance of ${en}.`, `दावे की राशि शेष ${hi} से अधिक है।`]; };
const upTo = (cr: number): Pair => { const [en, hi] = rsBoth(cr); return [`Enter an amount up to the ${en} approved.`, `अनुमोदित ${hi} तक की राशि दर्ज करें।`]; };
/* v2's names of the desks in a trail entry (v2-layer 3861, ROLE_LABEL; 4285, RL) */
const RL: Record<string, string> = { applicant: 'Applicant', department: 'Department', pma: 'Project Management Agency', sec_incentives: 'Sub-Evaluation Committee', amc: 'AMC' };
const roleLabel = (r: any) => RL[String(r)] || String(r);

/* ---------------- the data, as the page has it once loaded (v3-layer 5558-5690) ---------------- */
/* Only what the checks read is set here. The rules shown to each desk, the matrix wording (steps.ts has the matrix's
   paras), the monitoring list and the Hindi names are for the screens only. */
function loaded(sp: any) {
  delete sp.empanelment;                                                      /* 5560: 7.1 says who may apply */

  /* 5597-5606: the Sanction Order (23.1, 23.2) and what it says */
  const so = (sp.letters || []).find((l: any) => /Sanction Order/.test(l.kind));
  if (so) {
    so.para = '23.1, 23.2'; so.annex = '';
    so.contents = ['Incubator and Supported Start-up', 'Approved project', 'Eligible Project Cost',
      'Financial assistance, with the shares of the start-up and the Incubator', 'Project duration', 'Milestones and deliverables',
      'Approved budget by expenditure head', 'Release of instalments', 'Conditions governing the assistance', 'Acceptance',
      'What the Order is read with'];
  }
  sp.acceptance = { days: 60, para: '23.2', by: 'Incubator', lapse: 'The sanction lapses unless the AMC extends the period' };   /* 5607 */
  sp.agreements = [                                                                                                         /* 5608-5611 */
    { name: 'Grant Agreement', parties: ['Department', 'Incubator'], when: 'before any release', para: '24.1', annex: '' },
    { name: 'Incubator-Start-up Agreement', parties: ['Incubator', 'Supported Start-up'], when: 'before the first instalment; a copy goes to the Department', para: '24.2', annex: '' }
  ];
  sp.conditionsPrecedent = [];                                                /* 5612: these documents go with the claims (30.3) */

  /* 5614-5643: three instalments, each with its own documents; no claim form */
  const c = sp.claims;
  if (c) {
    c.para = '30.1 to 30.3';
    c.form = '';
    c.window = 'First on the Grant Agreement, second on Milestone 1, final on completion. The second and final are appraised by the AMC.';
    c.computation = 'Each instalment is its share of the sanctioned grant (40%, 40% and 20%). Of every instalment 10% is for the Incubator and 90% for the start-up. The AMC may revise the pattern for a project.';
    c.verification = ['Department', 'AMC'];
    c.limits = '';
    c.deadlines = {
      firstRelease: { days: 15, unit: 'working days', from: 'execution of the Grant Agreement', para: '30.2' },
      laterRelease: { days: 30, unit: 'working days', from: 'acceptance of a complete claim', para: '30.2' },
      resubmission: { days: 30, unit: 'days', from: "the Department's written note of a deficiency", by: 'Incubator', para: '30.3' }
    };
    c.release = 'Through PFMS only to the designated project account of the Incubator, which keeps a separate account for each start-up and passes the funds on under the Incubator-Start-up Agreement.';
    const D = (name: string) => ({ name });
    c.instalments = [
      { label: 'First', share: 40, para: '30.1', condition: 'Grant Agreement executed and a dedicated project bank account opened.',
        documents: [D('Copy of the executed Grant Agreement'), D('Copy of the executed Incubator-Start-up Agreement'), D('Proof of the designated project account'),
          D('Agreements with key facility providers or suppliers, if any'), D('Due-diligence documents sought by the Department, if any')] },
      { label: 'Second', share: 40, para: '30.1', condition: 'Milestone 1 achieved and verified, and the Utilisation Certificate for the first instalment.',
        documents: [D('Proof of achievement of Milestone 1'), D('Utilisation Certificate for the first instalment (GFR format)')] },
      { label: 'Final', share: 20, para: '30.1', condition: 'Completion report accepted and the final audited Utilisation Certificate; paid as reimbursement.',
        documents: [D('Project completion report, with feedback from industry or market experts or investors'),
          D('Statement of expenditure for the whole project, audited by a Chartered Accountant'), D('Final Utilisation Certificate (GFR format)')] }
    ];
    c.fields = [];
  }

  /* 5645-5647: the quarterly report and the prompt intimation (18.4); no annual commercialisation report */
  const quarterly = (sp.reports || []).find((r: any) => /^Quarterly/.test(r.name));
  if (quarterly) { quarterly.para = '18.4'; quarterly.annex = ''; (quarterly.fields || []).forEach((f: any) => { f.para = '18.4'; }); }
  sp.reports = [quarterly, { name: 'Prompt intimation of material deviation, delay, non-performance or misuse of funds', frequency: 'once', by: 'Incubator', annex: '', para: '18.4' }].filter(Boolean);

  /* 5659-5673: the requests 2.3 has (25.1, 8.2, 26.1, 23.2, 8.1(ii) and 25.2) */
  const ask = (kind: string, approver: string, para: string, rule: string, fields?: any[]) => Object.assign({ kind, approver, para, rule }, fields ? { fields } : {});
  sp.changes = [
    ask('Modification of approved project', 'AMC', '25.1',
      'Any change to the approved project (objectives, technology or product, milestones or deliverables, budget, period, who carries it out, or the obligations under the Sanction Order) needs the prior approval of the AMC', [
        { id: 'what', label: 'What changes', type: 'select', required: true, options: ['Objectives', 'Technology or product focus', 'Milestones or deliverables', 'Budget allocation', 'Implementation period', 'Implementation responsibility', 'Obligations under the Sanction Order'], para: '25.1' },
        { id: 'from_to', label: 'Present and proposed position', type: 'textarea', required: true, para: '25.1' },
        { id: 'justification', label: 'Justification', type: 'textarea', required: true, para: '25.1' }]),
    ask('Change of Project Lead', 'Department', '8.2', 'Needs the prior approval of the Department'),
    ask('Extension of time', 'AMC', '26.1', 'Ask at least 60 days before the period ends, with reasons, the status of each milestone and a revised plan; up to 6 months, with no additional assistance'),
    ask('Extension of the 60-day acceptance period', 'AMC', '23.2', 'The sanction lapses unless the AMC extends the period'),
    ask('Change of ownership, shareholding, management control or constitution', 'AMC', '8.1(ii), 25.2', 'At least 51% Indian ownership is kept throughout; if it falls below, support is suspended')
  ];

  /* 5675-5682: the grounds of recovery (31.3) */
  const rec = (trigger: string, para: string) => ({ trigger, consequence: 'Assistance may be suspended, reduced, cancelled or recovered, with interest', para });
  sp.recovery = [
    rec('Assistance obtained through fraud, misrepresentation or suppression of facts', '31.3(i)'),
    rec('Funds diverted or misused', '31.3(ii)'),
    rec('Project milestones wilfully not pursued', '31.3(iii)'),
    rec('Material conditions of the Sanction Order, Grant Agreement or Guidelines violated', '31.3(iv)'),
    rec('Insolvency, liquidation or stopping of operations that affects the project', '31.3(v)')
  ];

  /* 5684-5689: what the Incubator submits to close the project (33.1) */
  sp.closure = {
    documents: [{ name: 'Project completion report', annex: '' }, { name: 'Statement of expenditure audited by a Chartered Accountant', annex: '' }, { name: 'Final Utilisation Certificate (GFR format)', annex: '' }],
    rule: 'Financial closure follows settlement of all admissible releases, adjustment or recovery of unused or excess amounts and fulfilment of the sanction conditions. The Department may verify completion first.',
    para: '33.1'
  };
}

/* ---------------- small helpers ---------------- */
/* the shared step refuses an empty remark with "Add remarks."; v2's screen asks for it in the step's own words */
const remarksAs = (m: (c: Ctx) => Pair | null, c: Ctx, f: Action): Result => {
  try { return f(c); } catch (e) {
    if (e instanceof Refused && e.en === M.remarks[0]) { const w = m(c); if (w) no(w); }
    throw e;
  }
};
/* an entry of one of the record's lists (a claim, report, request or recovery, or a box of a request's form) is an
   object: v2's steps write nothing else (v2-layer, ACT, 4648-4724). The shared steps read each entry they change as
   one, so anything else is refused here before they read it. */
const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
/* the history line of a step that writes no remarks: v2's hist gives addHistory `remarks || ''` (v2-layer 4644) */
const bare = (l: any) => { if (!l || l.remarks !== '') no(M.notStep); };
/* the one box of a request whose kind has no form of its own (v2-layer 4708) */
const DETAIL = [{ id: 'detail', label: 'Details and justification', type: 'textarea', required: true }];
/* the last entry of a trail */
const lastOf = (x: any) => (x && Array.isArray(x.trail) && x.trail.length ? x.trail[x.trail.length - 1] : null);
/* the boxes the closure form has (v2-layer 4318 closureSpec, 4599 and 4602) */
const closureDocs = (app: any) => {
  const cs = S(app).closure || COMMON().closure || { documents: [] };
  const d = (cs.documents || []).filter((x: any) => !/verification record by the Department/i.test(x.name));
  return d.length ? d : [{ name: 'Project Completion Report' }, { name: 'Final Utilisation Certificate' }];
};
/* a save that adds one entry to a list and changes nothing else in it */
const adds = (a: any, b: any) => Array.isArray(b) && b.length === (a || []).length + 1 && canon(b.slice(0, -1)) === canon(a || []);

/* ---------------- what v2's screens write with each step ---------------- */
/* A box as v2 reads it: trimmed (val, v2-layer 4642; an item of the Sanction Order, 4650) and no longer than the box
   takes (maxlength: every remarks, summary, findings, details and closing box 2000, 4412; the agreement reference 80,
   4459; the PFMS reference 40, 4522; the report period 60, 4539; the UTR 30, 4589). The boxes of the Order's items
   have no maxlength (4425). */
const typed = (s: any, max = 2000) => typeof s === 'string' && s === s.trim() && s.length <= max;
/* the keys of a history line (addHistory, page-f0f781b88500.js 428-430, through v2's hist, 4644, and v3-layer 9733 for
   the Project Lead's letter), of an entry of a trail (v2's tr, 4645) and of a file taken with a step (v2's fileOf, 4006,
   through the bridge's uploadNow; a claim's documents and the completion documents also carry their label, 4676, 4692
   and 4722) */
const LINE = ['actor', 'role', 'action', 'remarks', 'at'], TRAIL = ['what', 'remarks', 'by', 'role', 'at'], FILE = ['name', 'size', 'at', 'k'];
/* What one step writes, as v2 writes it. It runs once the step's own checks have passed, so a save the screens make
   is never refused here and one they never make is, as "not a step of the workflow". The names: v2 writes the
   signed-in person's name (who, 3851; the Project Lead's line, sess().name, v3-layer 9733) on the step's entry and on
   its history lines in the same click, so they are the same text; whether that is the account's own name is for the
   shared engine. */
function written(c: Ctx, r: Result): Result {
  const { L0, L1, line } = c;
  const bad = (x: unknown) => { if (x) no(M.notStep); };
  const named = (by: any) => bad(typeof by !== 'string' || (!!line && by !== line.actor));
  const trail = (t: any) => { bad(!keysAre(t, TRAIL) || !typed(t.remarks)); named(t.by); };
  const upload = (f: any, label = false) => bad(!keysAre(f, label ? [...FILE, 'label'] : FILE) || typeof f.name !== 'string' || typeof f.size !== 'number'
    || typeof f.at !== 'string' || (label && typeof f.label !== 'string'));
  const last = (list: any[]) => list[list.length - 1];
  for (const l of c.lines) bad(!keysAre(l, LINE) || typeof l.actor !== 'string' || typeof l.remarks !== 'string');
  switch (r.name) {
    case 'issue': {                                                                                                   /* 4650 */
      const x = L1.letters[L0.letters.length];
      bad(!typed(x.note) || x.items.some((it: any) => it.value !== it.value.trim()));
      named(x.by); break;
    }
    case 'accept': {                                                                                                  /* 4660; v3-layer 9730-9733 */
      const x = L1.accepted;
      if (x.file !== null) upload(x.file);
      named(x.by); bad(c.lines.some(l => l.actor !== x.by)); break;
    }
    case 'lapse': { const x = L1.lapsed; bad(!typed(x.remarks)); named(x.by); break; }                                 /* 4661 */
    case 'agreement signed': upload(L1.agreements[changedKey(L0.agreements, L1.agreements)].signed); break;            /* 4662 */
    case 'agreement executed': {                                                                                      /* 4663 */
      const e = L1.agreements[changedKey(L0.agreements, L1.agreements)].executed;
      bad(!typed(e.ref, 80)); named(e.by); break;
    }
    case 'claim filed': {                                                                                             /* 4676-4682 */
      const cl = last(L1.claims);
      cl.docs.forEach((f: any) => { if (f !== null) upload(f, true); });
      trail(cl.trail[0]); break;
    }
    case 'claim forwarded': case 'claim admitted': case 'claim returned': case 'claim rejected': case 'claim resubmitted': case 'release': {
      const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i], c1 = L1.claims[i], t = last(c1.trail);
      trail(t);
      /* 4692: the claimant's answer is "Resubmitted by the claimant", word for word, with the document, if any */
      if (r.name === 'claim resubmitted') { bad(!sameText(c.old, 'Resubmitted by the claimant', t.what)); if ((c1.docs || []).length > (c0.docs || []).length) upload(last(c1.docs), true); }
      if (r.name === 'release') { bad(!typed(c1.release.pfms, 40)); named(c1.release.by); }                         /* 4697 */
      break;
    }
    case 'report': {                                                                                                  /* 4703 */
      const x = last(L1.reports);
      bad(!typed(x.period, 60) || !typed(x.summary)); upload(x.file); named(x.by); break;
    }
    case 'report reviewed': { const v = L1.reports[changedIndex(L0.reports, L1.reports)].review; bad(!typed(v.remarks)); named(v.by); break; }   /* 4705 */
    case 'inspection': {                                                                                              /* 4706: a file, or none */
      const x = last(L1.inspections);
      bad(!typed(x.findings)); if (x.file !== null) upload(x.file); named(x.by); break;
    }
    case 'request': { const q = last(L1.requests); if (q.file !== null) upload(q.file); trail(q.trail[0]); break; }   /* 4712 */
    case 'request forwarded': case 'request approved': case 'request declined': case 'request returned':             /* 4717-4718 */
      trail(last(L1.requests[changedIndex(L0.requests || [], L1.requests)].trail)); break;
    case 'recovery': { const x = last(L1.recoveries); bad(!typed(x.note)); named(x.by); break; }                     /* 4719 */
    case 'refund': bad(!typed(L1.recoveries[changedIndex(L0.recoveries || [], L1.recoveries)].utr, 30)); break;      /* 4720 */
    case 'refund received': named(L1.recoveries[changedIndex(L0.recoveries || [], L1.recoveries)].confirmed.by); break;   /* 4721 */
    case 'completion documents': L1.closure.docs.forEach((f: any) => upload(f, true)); named(L1.closure.by); break;  /* 4722 */
    case 'closed': bad(!typed(L1.closure.remarks)); named(L1.closure.by); break;                                     /* 4723 */
  }
  return r;
}
/* every step 2.3's screens take, each followed by what v2 writes with it (written, above); a step 2.3 does not check
   its own way is the shared one. The claims go through fileClaim or claimMove (the shared claimStep chooses). 2.3 has
   no conditions precedent (5612), so their steps are never due. */
type Acts = NonNullable<CodeRules['actions']>;
const STEPS: ActionName[] = ['issue', 'accept', 'lapse', 'agreementStep', 'fileClaim', 'claimMove', 'reportStep', 'inspection', 'requestStep', 'recoveryStep', 'closureStep'];
const writes = (own: Acts): Acts => {
  const out: Acts = {};
  for (const n of STEPS) { const f = own[n]; out[n] = (c, base) => written(c, f ? f(c, base) : base(c)); }
  return out;
};

register('2.3', {
  loaded,

  /* Before any step: after approval, v2's steps and v3's own only add history lines (v2-layer 4644, 4648-4724;
     v3-layer 9733), and v3's rewording of two lines (9483-9495) is read as it leaves them (v3words.ts). The appraisal
     record (v3Su) is written only when the appraisal desk recommends (5880-5894), and after approval only read: the
     Sanction Order's boxes are filled from it (5784-5801). So a save that takes a step after approval and also changes
     a line already on the record, or the appraisal record, is not one of the screens'. (A save that changes only those,
     with no step, is the shared checks' to refuse.) */
  route(c) {
    const h0: any[] = Array.isArray(c.old.history) ? c.old.history : [], h1: any[] = Array.isArray(c.rec.history) ? c.rec.history : [];
    if (h0.some((l, i) => canon(clean(l)) !== canon(clean(h1[i])))) no(M.notStep);
    if (canon(clean(c.old.v3Su)) !== canon(clean(c.rec.v3Su))) no(M.notStep);
  },

  helpers: {
    /* v3-layer 5708: the first instalment is verified and admitted by the Department alone (30.1); the second and
       final go on to the AMC */
    claimChain: base => (app, nx) => (nx && nx.n === 0 ? ['department'] : base(app, nx)),
    /* v3-layer 5832: the screen keeps only 2.3's own grounds in the list (the common list carries other
       Sub-components' wording); the Department picks one of them */
    recoveryKinds: base => app => base(app).slice(0, (S(app).recovery || []).length)
  },

  actions: writes({
    /* The Sanction Order. v2-layer 4425 and 4650: its items are the Order's contents, in order, each with what the
       Department writes in its box (v3-layer 5784-5801 fills the boxes from the appraisal record; they stay editable). */
    issue: (c, base) => {
      const r = base(c);
      const k = c.L0.letters.length, l = h(c.old).letters(c.old)[k], x = c.L1.letters[k];
      const want: string[] = ((l && l.contents) || []).filter((t: string) => !/number and date|letter number/i.test(t));
      if (x.items.length !== want.length || x.items.some((it: any, i: number) => !keysAre(it, ['label', 'value']) || !sameText(c.old, it.label, want[i]) || typeof it.value !== 'string')) no(M.notStep);
      return r;
    },

    /* The Incubator accepts within 60 days (23.2), with the Project Lead's letter of acceptance (8.2).
       v3-layer 9717-9723: the letter is asked for before Version 3's checks of the step (its box is on the screen only
       while the acceptance is open to the applicant, so the step must be open for it to be asked for); 9730-9733: once
       the checks pass, the page sends the letter to the portal (corrected on 18 Dec 2026: Version 3 kept only its
       name, so nobody could open it), records it and adds its history line; then v2's step records the
       acceptance and its line, with no remarks (v2-layer 4660). Both lines come in one save (v2-layer 4733-4736). */
    accept: c => {
      const { old, L0, L1 } = c, H = h(old);
      isApplicant(c);
      const ph = H.phase(old); if (!ph || ph.key !== 'accept' || L0.accepted) no(M.state);
      const la = L1.leadAcceptance;
      if (la == null || canon(la) === canon(L0.leadAcceptance)) no(LEAD);
      const d = H.due(old), ext = extendedTo(L0);
      if (ext ? dayOverEverywhere(ext) : d && passedEverywhere(d) && !approvedRequest(L0, MORE_TIME)) no(M.overAccept);
      const x = L1.accepted;
      if (!keysAre(x, ['at', 'by', 'file'])) no(M.notStep);
      fresh(x.at); if (x.file) file(c, x.file);
      /* the letter is sent to the portal like the signed acceptance, so it can be opened later (8.2): the file as the
         server kept it */
      if (!keysAre(la, ['name', 'size', 'at', 'k']) || !txt(la.name)) no(M.notStep);
      fresh(la.at); file(c, la);
      expect(c, { ...clone(L0), accepted: x, leadAcceptance: la });
      const [l1, l2] = c.lines;
      if (c.lines.length !== 2 || !sameText(old, LEAD_LINE, l1.action, 'action') || !sameText(old, la.name, String(l1.remarks || ''))
        || !sameText(old, `${H.letters(old)[0].kind} accepted by the applicant`, l2.action, 'action')) no(M.notStep);
      bare(l2);
      return { name: 'accept', top: [] };
    },

    /* The Department records an agreement executed, or, for the Incubator-Start-up Agreement, the copy received (24.2).
       v3's check (v3-layer 3960) looks at the date before v2's step asks for the reference (v2-layer 4663). The line
       of an agreement the Incubator uploads signed has no remarks (4662). */
    agreementStep: (c, base) => {
      const { old, L0, L1 } = c;
      const k = changedKey(L0.agreements, L1.agreements), x0 = (L0.agreements || {})[k] || {}, x1 = (L1.agreements || {})[k] || {};
      if (!(!x0.signed && x1.signed)) {
        lettersDesk(c);
        if (!h(old).agreements(old)[+k] || !x0.signed || x0.executed || !x1.executed) no(M.state);
        const e = x1.executed;
        if (e && typeof e === 'object' && !Array.isArray(e)) {
          if (!isDay(e.date) || e.date > latestToday()) no(M.date);
          if (!txt(e.ref)) no(ASK.agrRef);
        }
      }
      const r = base(c);
      if (r.name === 'agreement signed') bare(c.line);
      return r;
    },

    /* A claim filed. After Version 3's checks (v3-layer 3963-3980), v2's step keeps the amount within the balance of
       the sanction to a paisa (v2-layer 4670-4671), before it looks at the documents (4676-4677). Neither the claim's
       first trail entry nor its line has remarks (4680, 4682). */
    fileClaim: (c, base) => {
      const band = () => {
        const H = h(c.old), s = H.sanctioned(c.old), cl = c.L1.claims[c.L1.claims.length - 1] || {};
        if (s == null || typeof cl.amount !== 'number') return;
        const bal = s - H.released(c.old);
        if (cl.amount > bal + 1e-9) no(overBalance(bal));
      };
      let r: Result;
      try { r = base(c); } catch (e) { if (e instanceof Refused && /^Upload: /.test(e.en)) band(); throw e; }
      band();
      bare(c.line);
      if (c.L1.claims[c.L1.claims.length - 1].trail[0].remarks !== '') no(M.notStep);
      return r;
    },

    /* A claim moves on. v2's step asks for the remarks in its own words (v2-layer 4687, 4690-4692); it asks for them
       whenever less is admitted than claimed (4687), names the desk the claim goes on to (4688), releases at most the
       amount admitted, to a paisa (4696), and takes the PFMS reference as the text of its box (4697, val 4642). The
       line of a claim resubmitted has no remarks (4692). */
    claimMove: (c, base) => {
      /* the one claim the save changes, as the shared step finds it, and an object */
      const i = changedIndex(c.L0.claims, c.L1.claims), c0 = c.L0.claims[i], c1 = c.L1.claims[i];
      if (!isObj(c1)) no(M.notStep);
      if (c0.status === 'approved' && c1.status === 'released' && c1.id === c0.id && isObj(c1.release) && 'pfms' in c1.release
        && typeof c1.release.pfms !== 'string') { lettersDesk(c); no(M.pfms); }
      const r = remarksAs(() => {
        if (c0.status === 'returned') return ASK.response;
        if (c0.status !== 'review') return null;
        return c1.status === 'approved' ? ASK.reduced : c1.status === 'returned' ? ASK.needed : c1.status === 'rejected' ? ASK.reasons : null;
      }, c, base);
      const t = lastOf(c1);
      if (c0.status === 'review' && c1.status === 'review') {
        if (!sameText(c.old, `Verified; forwarded to the ${roleLabel(c0.chain[c0.at + 1])}`, t && t.what)) no(M.notStep);
      } else if (c0.status === 'review' && c1.status === 'approved') {
        if (+c1.approved < +c0.amount && !txt(t && t.remarks)) no(ASK.reduced);
      } else if (c0.status === 'approved' && c1.status === 'released') {
        if (+c1.release.amount > +c0.approved + 1e-9) no(upTo(+c0.approved));
      }
      if (r.name === 'claim resubmitted') bare(c.line);
      return r;
    },

    /* A report. v3's check (v3-layer 4008) and then v2's step (v2-layer 4701-4703); the line of a report submitted
       has no remarks (4703). A review: v3's check of the desk (4009), then the report it reads (v2-layer 4705). */
    reportStep: (c, base) => {
      const { old, L0, L1 } = c, adding = adds(L0.reports, L1.reports);
      if (adding) {
        isApplicant(c);
        if ((h(old).phase(old) || {}).key !== 'impl') no(M.state);
        const x = L1.reports[L1.reports.length - 1];
        if (isObj(x)) {
          if (!txt(x.period)) no(ASK.period);
          if (!txt(x.summary)) no(ASK.summary);
          if (!x.file) no(ASK.report);
        }
      } else if (Array.isArray(L1.reports) && L1.reports.some((x: any) => !isObj(x))) {
        if (!(atDesk(c, 'letters') || atDesk(c, 'verify'))) only('verify');
        no(M.notStep);
      }
      const r = base(c);
      if (adding) bare(c.line);
      return r;
    },

    /* An inspection. v3's check (v3-layer 4010) and then v2's step (v2-layer 4706). */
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

    /* A request. v3-layer 9713-9716: the Guidelines provide no request to move or dispose of assets (27.1), asked
       before any other check; v2's step (4707-4718) keeps the request's clause and the form of its kind (4708, 4712:
       the kind's own boxes, or the one box "Details and justification"), names the desk it goes on to, and asks for
       the reasons of a decline or return in its own words. Each box gives its text, trimmed (readFields, 3946-3970),
       a text area at most 2000 characters (3907), a choice one of its options. Neither the request's first trail
       entry nor its line has remarks (4712-4713). */
    requestStep: (c, base) => {
      const { old, L0, L1 } = c, adding = adds(L0.requests, L1.requests);
      if (adding) {
        const q = L1.requests[L1.requests.length - 1];
        if (q && /Diversion, transfer|विपथन/.test(String(q.kind || ''))) no(NO_SUCH);
        /* the shared step reads each box of the form as an object, once it knows the person and that the step is due */
        if (isObj(q) && Array.isArray(q.spec) && q.spec.some((f: any) => !isObj(f))) { isApplicant(c); if (!L0.letters.length) no(M.state); no(M.notStep); }
      } else if (Array.isArray(L1.requests) && L1.requests.some((x: any) => !isObj(x))) no(M.notStep);
      const r = remarksAs(() => ASK.reasons, c, base);
      if (adding) {
        const q = L1.requests[L1.requests.length - 1], d = h(old).changeKinds(old).find((k: any) => sameText(old, k.kind, q.kind));
        const fields = d && d.fields && d.fields.length ? d.fields : DETAIL;
        if (!d || !sameText(old, d.para, q.para) || canon(clean(q.spec)) !== canon(clean(fields))) no(M.notStep);
        for (const f of fields) {
          const v = q.fields[f.id];
          if (typeof v !== 'string' || v !== v.trim() || (f.type === 'textarea' && v.length > 2000)) no(M.notStep);
          if (f.type === 'select' && Array.isArray(f.options) && v !== '' && !f.options.some((o: any) => sameText(old, o, v))) no(M.notStep);
        }
        bare(c.line);
        if (q.trail[0].remarks !== '') no(M.notStep);
      } else {
        const R0: any[] = L0.requests || [], i = R0.findIndex((x: any, j: number) => canon(x) !== canon(L1.requests[j]));
        const q0 = R0[i], q1 = L1.requests[i];
        if (q0 && q1 && q0.status === 'review' && q1.status === 'review') {
          const t = lastOf(q1);
          if (!sameText(old, `Examined; forwarded to the ${roleLabel(q0.chain[q0.at + 1])}`, t && t.what)) no(M.notStep);
        }
      }
      return r;
    },

    /* A recovery. v2's step asks for the details in its own words (v2-layer 4719). A refund's transaction reference is
       the text of its box (4720, val 4642), and the line of a refund received has no remarks (4721). The shared step
       finds the one recovery a save changes and reads it as an object; for a refund it asks first who records it. */
    recoveryStep: (c, base) => {
      const R0: any[] = c.L0.recoveries || [], R1 = c.L1.recoveries;
      if (Array.isArray(R1) && !adds(R0, R1)) {
        if (R1.length !== R0.length || R1.some((x: any) => !isObj(x))) no(M.notStep);
        const i = changedIndex(R0, R1), x0 = R0[i], x1 = R1[i];
        if (x0.status === 'raised' && x1.status === 'refunded') { isApplicant(c); if (typeof x1.utr !== 'string') no(M.utr); }
      }
      const r = remarksAs(c => (adds(c.L0.recoveries, c.L1.recoveries) ? ASK.details : null), c, base);
      if (r.name === 'refund received') bare(c.line);
      return r;
    },

    /* The completion documents: one for each box of the form, all of them required (v3-layer 4052, then v2-layer
       4722). The labels are the screen's own text (in Hindi on a Hindi page), so they are not compared. A save that
       closes the project is v3's "close" (4053); any other is its "closure", which is not due once the documents are
       in (4052). The line of the completion documents has no remarks (v2-layer 4722). */
    closureStep: (c, base) => {
      const { old, L0, L1 } = c, H = h(old), x = L1.closure;
      const closing = !!x && typeof x === 'object' && !Array.isArray(x) && x.closedAt != null;
      if (L0.closure && !closing) { isApplicant(c); no(M.state); }
      if (!L0.closure) {
        if (closing) { lettersDesk(c); no(M.state); }
        isApplicant(c);
        if (!L0.letters.length || !H.closable(old)) no(M.state);
        if (H.openItems(L0)) no(M.open);
        const want = closureDocs(old).length;
        if (x && typeof x === 'object' && Array.isArray(x.docs)) {
          if (x.docs.filter(Boolean).length < want) no(ASK.completion);
          if (x.docs.length !== want || x.docs.some((f: any) => typeof f.label !== 'string')) no(M.notStep);
        }
      }
      const r = base(c);
      if (r.name === 'completion documents') bare(c.line);
      return r;
    }
  })
});
