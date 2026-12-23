/* Sub-component 1.2, Anchor Investment Support: its own rules after approval, as Version 3 adds them in its 1.2 block
   (public/legacy/js/v3-layer-js-*.js, lines 4857-5525), in the owner's answers of 14 December 2026 (v3-layer 7328-7360)
   and in the head script's narrowing of the data for one application (v3-head-js-*.js, 42-66), over v2's after-approval
   engine (v2-layer-js-*.js, 4284-4870) and v3's policy (v3-layer 3905-4056). File and line references below are to
   those files. The shared engine (life.ts) does the rest.

   After approval a 1.2 application has one letter, the Approval Letter (25.1), and for an Expansion Project a second,
   the Communication of Baseline (12.13). No acceptance is asked and there are no conditions precedent: what those
   steps asked for goes with each claim (29.2). The one agreement is the contract with each Tier-1 Participating Entity,
   where that investment is counted. Claims are annual (29.1): each goes from the Department to the PMA, the Incentive
   Sub-Evaluation Committee and the AMC, and the Department releases what the AMC admits through PFMS.

   What Version 3 adds for 1.2:
   - as the page loads, the data as the latest Guidelines have it (settings, 4949-5123): no conditions precedent, the
     Approval Letter's contents renumbered, 22 of the 37 claim boxes (the rest is in the signed Annexure 10.1
     certificate the claim uploads), one upload box for each claim paper, six grounds of recovery, and the sub-clause
     numbers of two requests; and the box "Is this the final claim?" (7339-7348);
   - for each application (v3-head 49-66): the Baseline letter only for an Expansion Project, the Tier-1 contract only
     where that investment is counted, and the claim papers needed only in some cases marked "(where applicable)";
   - a claim cannot be more than the formula of 29.3 allows: approved assistance x cumulative Eligible Production,
     divided by the Production Obligation (3 times the Eligible Capital Investment), less what is released
     (5136-5174, 5187-5195); the portal fills the claim boxes it can work out itself;
   - each desk that verifies a claim records the Eligible Production it verified (`v3ep` on the claim), and the AMC
     cannot admit more than the formula allows on it (5196-5208, 5399-5411);
   - the Department may return a claim, but rejection is for the AMC (29.6; 5182-5186, 5248-5254);
   - the completion papers are due once the final claim, or the whole approved assistance, is released (7349-7359);
     the Post Disbursement Certificate among them is optional (5259-5263).
   Where v2's screens ask for a box left empty in their own words (v2-layer ACT, 4648-4724), the same words are used
   here. Version 3 has most of them in English only, so their Hindi is new (the same Hindi as life-2.3.ts uses). */
import { canon } from './canon';
import { clean } from './clean';
import { Refused } from './http';
import {
  register, M, no, h, S, COMMON, keysAre, sameText, txt, isApplicant, atDesk, only, lettersDesk, holds, sumPositive,
  amountOk, approvedRequest, WITHDRAWN, EPS, fmt, sumOf, isDay, latestToday, fyOf, changedIndex, changedKey, rsBoth,
  type Ctx, type Action, type Result, type Pair
} from './life';

/* ---------------- Version 3's messages for 1.2 (v3-layer 5185-5204) ---------------- */
const NO_REJECT: Pair = ['The Department may return a claim for rectification or withhold it; rejection is for the AMC.', 'विभाग दावे को सुधार के लिए लौटा सकता है या रोक सकता है; अस्वीकृति एएमसी करती है।'];
const NO_ECI: Pair = ['The Eligible Capital Investment is not recorded, so the admissible amount cannot be worked out.', 'पात्र पूंजी निवेश दर्ज नहीं है, इसलिए स्वीकार्य राशि की गणना नहीं हो सकती।'];
const NET: Pair = ['Enter the net sales of Eligible Products for the claim period.', 'दावा अवधि में पात्र उत्पादों की शुद्ध बिक्री दर्ज करें।'];
const MOST = (now: number): Pair => [`The most that can be claimed on these figures is ₹${now} crore.`, `इन आंकड़ों पर अधिकतम ₹${now} करोड़ का दावा हो सकता है।`];
const EP: Pair = ['Enter the verified Eligible Production for this claim period.', 'इस दावा अवधि का सत्यापित पात्र उत्पादन दर्ज करें।'];
const ADMIT = (now: number): Pair => [`The amount admitted cannot be more than ₹${now} crore, the admissible amount.`, `स्वीकार्य राशि ₹${now} करोड़ से अधिक नहीं हो सकती।`];
/* What v2's screens say when a box is left empty or wrong (v2-layer, ACT). Only the last four have Hindi in Version 3:
   the field messages in v2's own table (v2-layer 5111-5113) and the IFSC hint in its dictionary (6088). The others,
   agrRef to completion, are in English only in Version 3 (v2-layer 4663-4722), so their Hindi here is new (the same
   Hindi as life-1.4.ts, life-2.2.ts and life-2.3.ts use; "करार संदर्भ" is v2's own word for the box, 5067). */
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
  completion: ['Upload every completion document.', 'समापन के सभी दस्तावेज़ अपलोड करें।'],                 /* 4722 */
  required: ['This is required.', 'यह आवश्यक है।'],                                                 /* 3967 */
  yesNo: ['Choose Yes or No.', 'हां या नहीं चुनें।'],                                                 /* 3958 */
  number: ['Enter a number.', 'संख्या दर्ज करें।'],                                                  /* 3962 */
  ifsc: ['Enter an 11-character IFSC, for example SBIN0001234.', '11 अक्षरों का IFSC दर्ज करें, उदाहरण के लिए SBIN0001234।']   /* 3876, 3968 */
};
/* v2-layer 4670-4671: the claim is checked again against the approved assistance less what is released (the Hindi
   is v3's own for the same words, 3971) */
const OVER_BALANCE = (bal: number): Pair => { const r = rsBoth(bal); return [`The amount claimed is more than the balance of ${r[0]}.`, `दावे की राशि शेष ${r[1]} से अधिक है।`]; };
/* v2-layer 4696: a release of more than the amount admitted. English only in Version 3, so the Hindi is new. */
const UP_TO = (cr: number): Pair => { const [en, hi] = rsBoth(cr); return [`Enter an amount up to the ${en} approved.`, `अनुमोदित ${hi} तक की राशि दर्ज करें।`]; };
/* The list of errors v2 shows over a form (v2-layer 3978-3984): its title (4675, 4709), then "label: message" for
   each box. On a Hindi page v2 keeps the label as it is and puts the message in Hindi (v2-layer 5114); the titles have
   no Hindi in v3, so theirs is new. */
type FormError = { label: string; en: string; hi: string };
const formErrors = (title: Pair, errs: FormError[]): Pair =>
  [`${title[0]}: ${errs.map(e => `${e.label}: ${e.en}`).join(' ')}`, `${title[1]}: ${errs.map(e => `${e.label}: ${e.hi}`).join(' ')}`];
const CLAIM_FORM: Pair = ['The claim form has errors', 'दावा प्रपत्र में त्रुटियां हैं'];
const REQUEST_FORM: Pair = ['The request has errors', 'अनुरोध में त्रुटियां हैं'];
/* the box v3 adds to the claim form (7340) */
const FINAL = 'Is this the final claim? (the Production Obligation is achieved, or the period under Sub-clause 8.6 has ended, 14.2)';

/* ---------------- the data, as the page has it once loaded (v3-layer 4949-5123, 7339-7348) ---------------- */
/* the claim boxes the portal asks (5095); the rest of Annexure 10.1 is in the signed certificate the claim uploads */
const ASKED = ['al_ref', 'app_category', 'period_from', 'period_to', 'first_claim', 'dt_cod', 'net_sales_ep', 'baseline_sales', 'ep_period', 'cum_ep', 'po',
  'released_to_date', 'claimed_now', 'imported', 'leased_assets', 'used_machinery', 'third_party_assets', 'tier1_claimed', 'tier1_supply', 'pre_filing', 'bank_ac', 'bank_ifsc'];
/* one upload box for each paper (5105-5110) */
const SPLIT: [RegExp, string[]][] = [
  [/^GSTR-2B and e-way bills/, ['GSTR-2B returns for the assets claimed', 'E-way bills for the assets claimed']],
  [/^GSTR-1 and GSTR-3B/, ['GSTR-1 returns for the claim period', 'GSTR-3B returns for the claim period', 'E-way bills for the claim period']],
  [/^Statutory auditor certificate and purchase agreements/, ['Statutory auditor certificate for the cost of technology, IPR, patents and copyrights (if R&D/ToT claimed)', 'Purchase agreements for technology, IPR, patents and copyrights (if R&D/ToT claimed)']],
  [/^Declaration from each Tier-1 Participating Entity for Investment/, ['Declaration from each Tier-1 Participating Entity for Investment (if Tier-1 investment claimed)', 'Statutory Auditor certificate for the investment of each Tier-1 Participating Entity (if Tier-1 investment claimed)', 'Chartered Engineer certificate for the investment of each Tier-1 Participating Entity (if Tier-1 investment claimed)']]
];
/* Only what the checks read is set here. The rules shown before approval, the matrix, the monitoring list, the wording
   of the claim window and limits, and the Hindi v3 adds to its dictionary are for the screens only. */
function loaded(sp: any) {
  sp.conditionsPrecedent = [];                                                 /* 4973: they go with each claim (29.2) */
  /* 4974-4980 and 5011: the Approval Letter and its contents, as the Department fills them in */
  const al = (sp.letters || []).find((l: any) => /^Approval Letter$/.test(l.kind));
  if (al) {
    al.para = '25.1; 25.2; 4.18';
    al.contents = (al.contents || []).map((c: string) => c.replace('ECI, 4.12', 'ECI, 4.13').replace('(4.17)', '(4.18)'))
      .map((c: string) => (c === 'Eligible products and activities' ? 'Eligible products and activities' : c));
  }
  if (sp.claims && sp.claims.computation) sp.claims.computation = sp.claims.computation.replace('3 x ECI (4.12)', '3 x ECI (4.13)');   /* 4981 */
  (sp.agreements || []).forEach((g: any) => { g.para = String(g.para || '').replace('19.3 (iv), (v), (ix)', '19.3 (iv), (vi), (x)'); });   /* 4996 */
  (sp.reports || []).forEach((r: any) => {                                     /* 5015-5019 */
    if (/^Quarterly Review Report/.test(r.name)) r.frequency = 'quarterly, within 30 days from the end of each quarter';
    if (/^Declaration of regular usage/.test(r.name)) r.para = '12.8 (vi)';
    if (/^Prior intimation/.test(r.name)) r.para = '19.3 (vi), (vii)';
  });
  (sp.changes || []).forEach((c: any) => {                                     /* 5060-5064: what a request records as its para */
    if (/^Addition, replacement/.test(c.kind)) c.para = '26.2; 19.3 (ix)';
    if (c.kind === 'New Tier-1 arrangement') c.para = '19.3 (vi)';
    if (/^Diversion, transfer or disposal of claimed/.test(c.kind)) c.rule = 'Not without prior approval where required';
  });
  /* 5077-5089: only the grounds the file names (29.5, 29.9, 30.2, 28.2, 32.2, Annexures 6 and 10.6) */
  const old = sp.recovery || [], was = (re: RegExp) => old.find((r: any) => re.test(r.trigger));
  const rec = (trigger: string, para: string, consequence: string) => ({ trigger, consequence, para });
  const excess = was(/^Excess shown/); if (excess) excess.para = '29.9; Ann 10.7 para 8';
  sp.recovery = [
    rec('False information, suppression of material facts, over-invoicing, double claiming or other misrepresentation', '30.2; Ann 10.6',
      'Rejection of claims, recovery with interest, suspension of claims, cancellation of participation and other action permissible under law; interest at the 3-year SBI MCLR / base rate or the extant rate on the date of disbursement, compounded annually'),
    was(/^Failure to achieve/), was(/^Assets or recognised/),
    rec('Unutilised or excess amounts at financial closure', '32.2', 'Adjustment or recovery before financial closure'),
    was(/^Integrity statement/), excess
  ].filter(Boolean);
  /* 5094-5113: the claim boxes and papers */
  const c = sp.claims;
  if (c) {
    c.fields = (c.fields || []).filter((f: any) => ASKED.includes(f.id));
    c.fields.forEach((f: any) => { if (f.id === 'po') f.para = '4.13'; });
    c.form = 'Annexure 10';
    c.documents = (c.documents || []).reduce((out: any[], d: any) => {
      const s = SPLIT.find(x => x[0].test(d.name));
      if (/^Declaration of regular usage/.test(d.name)) d.para = '12.8 (vi); 29.2 (i)';
      return out.concat(s ? s[1].map(name => Object.assign({}, d, { name })) : [d]);
    }, []);
    /* 7339-7348: the final claim says so (14.2, 32.1) */
    if (!c.fields.some((f: any) => f.id === 'final_claim')) {
      const at = c.fields.findIndex((f: any) => f.id === 'first_claim');
      c.fields.splice(at < 0 ? c.fields.length : at + 1, 0, { id: 'final_claim', label: FINAL, type: 'yesno', required: true, para: '14.2, 32.1' });
    }
  }
}

/* ---------------- what applies to one application (v3-head 43-66) ---------------- */
const CONDITIONAL = /\(if |third[- ]party|Tier-1|Post Disbursement|Lease or hire|Bill of Entry|technology, IPR/i;
const optional = (d: any) => {
  const name = typeof d === 'string' ? d : d.name;
  if (!CONDITIONAL.test(name) || /where applicable/i.test(name)) return d;
  return typeof d === 'string' ? name + ' (where applicable)' : Object.assign({}, d, { name: name + ' (where applicable)' });
};
function forApp(sp: any, app: any) {
  const v = (app && typeof app === 'object' && app.values) || {};
  const expansion = /expansion/i.test(v.nature || ''), tier1 = /^yes$/i.test(v.ecosys || '');
  /* the Approval Letter is the instrument (25.1); the baseline is communicated for an Expansion Project only (12.13);
     additional Eligible Products are approved on request (8.13), not for every case */
  const letters = (sp.letters || []).filter((l: any) => !/additional Eligible Products/i.test(l.kind)).filter((l: any) => expansion || !/Baseline/i.test(l.kind));
  /* no agreement with the Department; the Tier-1 contract only where that investment is counted */
  const agreements = (sp.agreements || []).filter((a: any) => tier1 && /Tier-1/i.test(a.name));
  const conditionsPrecedent = (sp.conditionsPrecedent || []).filter((c: any) => expansion || !/Baseline/i.test(c.text));
  const claims = sp.claims && Object.assign({}, sp.claims, { documents: (sp.claims.documents || []).map(optional) });
  return Object.assign({}, sp, { letters, agreements, conditionsPrecedent, claims });
}

/* ---------------- the figures (v3-layer 4873, 5136, 5144-5151) ---------------- */
const floor4 = (n: number) => Math.floor(n * 1e4 + 1e-4) / 1e4;
/* the Eligible Capital Investment: as recommended (24.2), else as applied for */
const eciOf = (a: any) => +((a.v3Appraisal || {}).eci || (a.values || {}).invest || (a.form || {}).eci_total || 0);
/* the Eligible Production of a claim period: as last verified by a desk, else as the claim worked it out */
const periodEP = (c: any) => +(c.v3ep != null ? c.v3ep : (c.fields || {}).ep_period) || 0;
const priorEP = (a: any, except?: string) => (a.life.claims || []).filter((c: any) => c.status !== 'rejected' && c.id !== except).reduce((s: number, c: any) => s + periodEP(c), 0);
type Adm = { A: number; po: number; cum: number; released: number; now: number };
/* 29.3: approved assistance x cumulative Eligible Production / Production Obligation, at most all of it, less what is
   released; nothing can be worked out without the investment */
const admissible = (a: any, ep: number, except?: string): Adm | null => {
  const H = h(a), A = +(H.sanctioned(a) as number) || 0, po = 3 * eciOf(a);
  if (!(po > 0)) return null;
  const released = +H.released(a) || 0, cum = priorEP(a, except) + (ep > 0 ? ep : 0);
  return { A, po, cum, released, now: floor4(Math.max(0, A * Math.min(1, cum / po) - released)) };
};

/* ---------------- small helpers ---------------- */
const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
const near = (v: any, w: number) => typeof v === 'number' && isFinite(v) && Math.abs(v - w) <= 1e-9;
/* the keys v2 writes on an entry of a claim's or request's trail (v2-layer 4644) */
const TRAIL = ['what', 'remarks', 'by', 'role', 'at'];
const trailKeys = (t: any) => { if (!keysAre(t, TRAIL) || typeof t.by !== 'string' || typeof t.remarks !== 'string') no(M.notStep); };
/* the history line of a step v2 writes without remarks (addHistory, page-f0 428-430, writes '') */
const bare = (c: Ctx) => { if (String((c.line || {}).remarks ?? '') !== '') no(M.notStep); };
/* the desks' names in a trail (v2-layer 3861, 4285) */
const RL: Record<string, string> = { applicant: 'Applicant', department: 'Department', pma: 'Project Management Agency', sec_incentives: 'Sub-Evaluation Committee', amc: 'AMC' };
/* the shared step refuses an empty remark with "Add remarks."; v2's screen asks for it in the step's own words */
const remarksAs = (m: (c: Ctx) => Pair | null, c: Ctx, f: Action): Result => {
  try { return f(c); } catch (e) {
    if (e instanceof Refused && e.en === M.remarks[0]) { const w = m(c); if (w) no(w); }
    throw e;
  }
};
/* a save that adds one entry to a list and changes nothing else in it */
const adds = (a: any, b: any) => Array.isArray(b) && b.length === (a || []).length + 1 && canon(b.slice(0, -1)) === canon(a || []);
/* the boxes of the completion form (v2-layer 4318, 4599, 4602) */
const closureDocs = (app: any) => {
  const cs = S(app).closure || COMMON().closure || { documents: [] };
  const d = (cs.documents || []).filter((x: any) => !/verification record by the Department/i.test(x.name));
  return d.length ? d : [{ name: 'Project Completion Report' }, { name: 'Final Utilisation Certificate' }];
};
/* the box "Approval Letter No. and date": its number, and the day it was issued as the officer's browser writes it
   (v3-layer 5166; toLocaleDateString('en-GB'), which names September "Sep" or "Sept" by the browser's version), in
   any time zone */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const alRefs = (al: any) => {
  const t = Date.parse(String((al || {}).at || '')), out = new Set<string>();
  if (!isFinite(t)) return out;
  for (let off = -12; off <= 14; off++) {
    const d = new Date(t + off * 3600_000), m = d.getUTCMonth();
    for (const mon of m === 8 ? ['Sep', 'Sept'] : [MON[m]]) out.add(`${al.no}, ${d.getUTCDate()} ${mon} ${d.getUTCFullYear()}`);
  }
  return out;
};
/* the financial years the claim form offers (v2-layer 4511): from the year the Approval Letter was issued (in the
   applicant's time zone, so the earliest one there is) to 2033-34 */
const fyOffered = (L0: any, fy: any) => {
  const m = /^(\d{4})-(\d{2})$/.exec(String(fy)); if (!m) return false;
  const y = +m[1], d = new Date(Date.parse(L0.started) - 12 * 3600_000), start = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
  return m[2] === String(y + 1).slice(2) && y >= start && y <= 2033;
};
/* what a date box gives (v2-layer 3909, 3967): a date, or nothing. The browser's date box takes a year of up to six digits,
   and v2 does not look at the year, so neither does this. */
const dateBox = (v: string) => /^\d{4,6}-\d{2}-\d{2}$/.test(v);
/* the optional box of the completion form, in English or in v3's Hindi (v3-layer 4908, 5259-5263) */
const PDC = /Post Disbursement Certificate|संवितरण-पश्चात/;
/* What a typed box of v2's after-approval screens gives: its text trimmed (val, v2-layer 4642), no longer than the box
   takes. The remarks, summary, findings, details and file-note boxes take 2000 characters (remarksBox, 4412), the
   agreement reference 80 (4459), the PFMS reference 40 (4522), the report period 60 (4539) and the refund's UTR 30
   (4589). A save with more, or with spaces around the text, is not from the screens. The items of a letter have no
   limit (4425, filled in by v3, 5378). */
const BOX = { remarks: 2000, agrRef: 80, pfms: 40, period: 60, utr: 30 };
const boxed = (v: any, max: number) => { if (typeof v !== 'string' || v !== v.trim() || v.length > max) no(M.notStep); };

/* v3's Hindi names of 1.2's claim and closure papers (v3-layer 4878-4909), copied word for word, and its way of
   giving a paper's name with a "(where applicable)" or Annexure ending (5433-5439). They give the Hindi of v2's
   "Upload: <paper>." (v2 4677), which v3 leaves in English, in the sentence v3 uses for its own uploads (3436). */
const DOC_HI: Record<string, string> = {
  "Independent Auditors' Certificate for Claim, with Annexures I to IV (sales statement, GST reconciliation, debtors ageing, cumulative investment)": 'दावे हेतु स्वतंत्र लेखापरीक्षकों का प्रमाणपत्र, अनुलग्नक I से IV सहित (बिक्री विवरण, GST मिलान, देनदार आयु-विश्लेषण, संचयी निवेश)',
  "Chartered Engineer's Certificate (site visit, GPS photographs, asset list); on the first claim also certifying commencement of Commercial Production": 'चार्टर्ड इंजीनियर का प्रमाणपत्र (स्थल दौरा, GPS फ़ोटो, परिसंपत्ति सूची); पहले दावे पर वाणिज्यिक उत्पादन आरंभ होने का प्रमाणन भी',
  'Fixed asset register of the approved project': 'अनुमोदित परियोजना का स्थायी परिसंपत्ति रजिस्टर',
  'GSTR-2B returns for the assets claimed': 'दावा की गई परिसंपत्तियों के GSTR-2B रिटर्न',
  'E-way bills for the assets claimed': 'दावा की गई परिसंपत्तियों के ई-वे बिल',
  'Bill of Entry (if imported machinery)': 'प्रवेश पत्र (बिल ऑफ़ एंट्री), यदि मशीनरी आयातित हो',
  'Lease or hire-purchase agreement (if leased or hire-purchased assets)': 'पट्टा या किराया-खरीद करार, यदि परिसंपत्तियां पट्टे या किराया-खरीद पर हों',
  'Undertaking that no assets are at a third-party location': 'वचन-पत्र कि कोई परिसंपत्ति तीसरे पक्ष के स्थान पर नहीं है',
  'Undertaking listing assets at third-party locations (if any)': 'तीसरे पक्ष के स्थानों पर रखी परिसंपत्तियों की सूची वाला वचन-पत्र (यदि कोई हो)',
  'Undertaking from each third party with whom assets are lying (if any)': 'जिस हर तीसरे पक्ष के पास परिसंपत्तियां हैं उसका वचन-पत्र (यदि कोई हो)',
  'Declaration of regular usage of machinery, each claim year': 'मशीनरी के नियमित उपयोग की घोषणा, हर दावा वर्ष के लिए',
  'Statutory auditor certificate for the cost of technology, IPR, patents and copyrights (if R&D/ToT claimed)': 'प्रौद्योगिकी, IPR, पेटेंट और कॉपीराइट की लागत का सांविधिक लेखापरीक्षक प्रमाणपत्र (यदि अनुसंधान-विकास या प्रौद्योगिकी हस्तांतरण का दावा हो)',
  'Purchase agreements for technology, IPR, patents and copyrights (if R&D/ToT claimed)': 'प्रौद्योगिकी, IPR, पेटेंट और कॉपीराइट के खरीद करार (यदि अनुसंधान-विकास या प्रौद्योगिकी हस्तांतरण का दावा हो)',
  'Declaration from each Tier-1 Participating Entity for Investment (if Tier-1 investment claimed)': 'निवेश के लिए प्रत्येक टियर-1 सहभागी इकाई की घोषणा (यदि टियर-1 निवेश का दावा हो)',
  'Statutory Auditor certificate for the investment of each Tier-1 Participating Entity (if Tier-1 investment claimed)': 'प्रत्येक टियर-1 सहभागी इकाई के निवेश का सांविधिक लेखापरीक्षक प्रमाणपत्र (यदि टियर-1 निवेश का दावा हो)',
  'Chartered Engineer certificate for the investment of each Tier-1 Participating Entity (if Tier-1 investment claimed)': 'प्रत्येक टियर-1 सहभागी इकाई के निवेश का चार्टर्ड इंजीनियर प्रमाणपत्र (यदि टियर-1 निवेश का दावा हो)',
  'GSTR-1 returns for the claim period': 'दावा अवधि के GSTR-1 रिटर्न',
  'GSTR-3B returns for the claim period': 'दावा अवधि के GSTR-3B रिटर्न',
  'E-way bills for the claim period': 'दावा अवधि के ई-वे बिल',
  'Audited Financial Statements with Trial Balance Grouping': 'ट्रायल बैलेंस समूहन सहित लेखापरीक्षित वित्तीय विवरण',
  'Undertaking for No Deviation from Eligible Products': 'पात्र उत्पादों से कोई विचलन न होने का वचन-पत्र',
  'Declaration from each Tier-1 Participating Entity for not claiming incentive, with Annexures A and B (where applicable)': 'प्रोत्साहन का दावा न करने की प्रत्येक टियर-1 सहभागी इकाई की घोषणा, अनुलग्नक A और B सहित (जहां लागू हो)',
  'Certificate from MD/Director/CEO regarding clearances and approvals (first claim only)': 'स्वीकृतियों और अनुमोदनों पर प्रबंध निदेशक/निदेशक/सीईओ का प्रमाणपत्र (केवल पहले दावे पर)',
  'Board Resolution accepting the terms and conditions and confirming the claim (every claim)': 'निबंधन और शर्तें स्वीकारने तथा दावे की पुष्टि करने वाला बोर्ड संकल्प (हर दावे पर)',
  'Undertaking for refund of assistance (every claim)': 'सहायता लौटाने का वचन-पत्र (हर दावे पर)',
  'Integrity Compliance Part B (every claim)': 'सत्यनिष्ठा अनुपालन भाग B (हर दावे पर)',
  'Post Disbursement Certificate by Statutory Auditors, by 31 March of the next FY (where the claim was approved before filing of annual returns)': 'सांविधिक लेखापरीक्षकों का संवितरण-पश्चात प्रमाणपत्र, अगले वित्त वर्ष के 31 मार्च तक (जहां दावा वार्षिक रिटर्न दाखिल होने से पहले अनुमोदित हुआ हो)',
  'Final claim with Annexure 10 documents': 'अनुलग्नक 10 के दस्तावेज़ों के साथ अंतिम दावा',
  'Final performance and compliance information (format to be prescribed)': 'अंतिम कार्य-निष्पादन और अनुपालन जानकारी (प्रारूप निर्धारित होना शेष)',
  'Post Disbursement Certificate, where applicable': 'संवितरण-पश्चात प्रमाणपत्र, जहां लागू हो'
};
const docHi = (n: string) => {
  let base = n, tail = '', m: RegExpExecArray | null;
  if ((m = / \(Annexure ([\w.]+)\)$/.exec(base))) { tail = ` (अनुलग्नक ${m[1]})`; base = base.slice(0, m.index); }
  if ((m = / \(where applicable\)$/.exec(base))) { tail = ' (जहां लागू हो)' + tail; base = base.slice(0, m.index); }
  const h = DOC_HI[base.replace(/’/g, "'")];
  return h ? h + tail : n;
};

/* ---------------- the claim boxes (v2-layer 3946-3973, with v3-layer 5163-5174 and 5193) ---------------- */
/* v2's readFields reads each box shown (a box shown only on another answer, when it is shown) and lists what is wrong;
   the portal fills the boxes it can work out (the Approval Letter, the category, the Production Obligation, the
   release so far, the Eligible Production and the amount claimed). A box the portal fills that holds anything else
   is not from the screens. */
function claimFields(c: Ctx, cl: any, x: Adm) {
  const { old, L0 } = c, spec: any[] = (h(old).claimsSpec(old) || {}).fields || [], F = cl.fields;
  if (!isObj(F)) no(M.notStep);
  const ids = spec.map(f => f.id);
  /* v2-layer 3939-3945: a box with showIf is shown when the box it names holds one of its answers (the baseline box
     names "nature", which is not on the claim form, so it is never shown) */
  const shown = spec.filter(f => !f.showIf || (ids.includes(f.showIf.field) && (f.showIf.in || []).includes(typeof F[f.showIf.field] === 'string' ? F[f.showIf.field] : '')));
  if (!keysAre(F, shown.map(f => f.id))) no(M.notStep);
  const refs = alRefs(L0.letters[0]), net = +F.net_sales_ep;
  const portal: Record<string, (v: any) => boolean> = {
    al_ref: v => refs.has(v),
    po: v => near(v, x.po),
    released_to_date: v => near(v, floor4(x.released)),
    ep_period: v => near(v, floor4(net)),
    cum_ep: v => near(v, floor4(x.cum)),
    claimed_now: v => near(v, cl.amount)
  };
  const category = String((old.values || {}).category || (old.form || {}).category || '').trim();
  const errs: FormError[] = [];
  const bad = (f: any, m: Pair) => errs.push({ label: f.label, en: m[0], hi: m[1] });
  for (const f of shown) {
    const v = F[f.id];
    if (portal[f.id]) { if (!portal[f.id](v)) no(M.notStep); continue; }
    if (f.id === 'app_category') { if (typeof v !== 'string' || !sameText(old, v, category)) no(M.notStep); if (!v) bad(f, ASK.required); continue; }
    if (f.type === 'yesno') { if (v === '') { if (f.required) bad(f, ASK.yesNo); } else if (v !== 'Yes' && v !== 'No') no(M.notStep); continue; }
    if (f.type === 'number') {
      if (v === '') { if (f.required) bad(f, ASK.number); continue; }
      if (typeof v !== 'number' || !isFinite(v)) no(M.notStep);
      if (f.min != null && v < f.min) bad(f, [`Enter ${f.min} or more.`, `${f.min} या अधिक दर्ज करें।`]);
      else if (f.max != null && v > f.max) bad(f, [`Enter ${f.max} or less.`, `${f.max} या कम दर्ज करें।`]);
      continue;
    }
    /* text and date boxes: trimmed, at most 300 characters; a date box holds a date or nothing; the IFSC in capitals */
    if (typeof v !== 'string' || v !== v.trim() || v.length > 300 || (f.type === 'date' && v !== '' && !dateBox(v)) || (f.pattern === 'ifsc' && v !== v.toUpperCase())) no(M.notStep);
    if (f.required && !v) bad(f, ASK.required);
    else if (v && f.pattern === 'ifsc' && !/^[A-Z]{4}0[A-Z0-9]{6}$/.test(v)) bad(f, ASK.ifsc);
  }
  if (errs.length) no(formErrors(CLAIM_FORM, errs));
}

/* ---------------- the one claim a save changes, and its Eligible Production ---------------- */
/* v3-layer 5199-5200: the desk's box of verified Eligible Production holds a number, 0 or more */
const epOf = (cl: any) => { const v = cl.v3ep; if (!(typeof v === 'number' && isFinite(v) && v >= 0)) no(EP); return v as number; };
/* the shared step compares the whole claim, so it is given the claim with the Eligible Production as it was: the
   only change v3 adds to a forward or an approval (5206) */
const epKept = (c: Ctx, i: number, c0: any): Ctx => {
  const x = { ...c.L1.claims[i] };
  if (c0.v3ep === undefined) delete x.v3ep; else x.v3ep = c0.v3ep;
  const claims = c.L1.claims.slice(); claims[i] = x;
  return { ...c, L1: { ...c.L1, claims } };
};

register('1.2', {
  loaded,
  forApp,

  helpers: {
    /* v3-layer 7349-7359 (window.v3Closable): the completion papers are due once a released claim says it is the final
       one (14.2, 32.1), or the whole approved assistance is released; v2's own conditions come first (4391-4396) */
    closable: base => app => {
      const c = h(app).claimsSpec(app), L = app.life;
      if (!L || L.closure) return false;
      if (h(app).noMoney(app) || (c && c.closesOnRelease) || h(app).c25Pending(app)) return false;
      if (!c) return base(app);
      const rel = (L.claims || []).filter((x: any) => x.status === 'released');
      if (!rel.length) return false;
      const amt = h(app).sanctioned(app), paid = h(app).released(app);
      return rel.some((x: any) => (x.fields || {}).final_claim === 'Yes') || (amt != null && amt > 0 && paid >= amt - 1e-9);
    }
  },

  actions: {
    /* A letter. v2-layer 4425 and 4650: its items are its contents, in order, as the Department fills them in (the
       Approval Letter's prefilled from the application and the recommendation, v3-layer 5355-5384). */
    issue: (c, base) => {
      const r = base(c);
      const k = c.L0.letters.length, l = h(c.old).letters(c.old)[k], x = c.L1.letters[k];
      const want = ((l && l.contents) || []).filter((t: string) => !/number and date|letter number/i.test(t));
      if (x.items.length !== want.length || x.items.some((it: any, i: number) => !keysAre(it, ['label', 'value']) || !sameText(c.old, it.label, want[i])
        || typeof it.value !== 'string' || it.value !== it.value.trim())) no(M.notStep);
      boxed(x.note, BOX.remarks);
      return r;
    },

    /* The Tier-1 contract: the applicant uploads it signed once (v3-layer 3959); the Department records it executed,
       its date checked before v2's step asks for the reference (3960, then v2-layer 4663). "Today" is the
       day on the officer's computer (3896-3897): the engine accepts what is right in some time zone. */
    agreementStep: (c, base) => {
      const { old, L0, L1 } = c;
      const k = changedKey(L0.agreements, L1.agreements), x0 = (L0.agreements || {})[k] || {}, x1 = (L1.agreements || {})[k] || {};
      if (c.who.kind === 'applicant' && x0.signed && canon(x0.executed) === canon(x1.executed)) no(M.state);
      if (!(!x0.signed && x1.signed)) {
        lettersDesk(c);
        if (!h(old).agreements(old)[+k] || !x0.signed || x0.executed || !x1.executed) no(M.state);
        const e = x1.executed;
        if (isObj(e)) {
          if (!isDay(e.date) || e.date > latestToday()) no(M.date);
          if (!txt(e.ref)) no(ASK.agrRef);
        }
      }
      const r = base(c);
      if (r.name === 'agreement signed') bare(c);
      else boxed(x1.executed.ref, BOX.agrRef);
      return r;
    },

    /* A claim filed. v3's policy (3928, 3963-3980), then 1.2's (5187-5194), then v2's step (4667-4684), in that order. */
    fileClaim: (c, base) => {
      const { old, L0, L1 } = c, H = h(old);
      if (approvedRequest(L0, WITHDRAWN)) no(M.withdrawn);
      isApplicant(c);
      if ((H.phase(old) || {}).key !== 'impl') no(M.claimsLater);
      const nx = H.nextClaim(old); if (!nx) no(M.state);
      const s = sumPositive(c), cl = L1.claims[L1.claims.length - 1];
      if (!isObj(cl)) no(M.notStep);
      const amt = cl.amount, released = H.released(old);
      if (!amountOk(amt)) no(M.amount);
      const balance = s - released - sumOf(L0.claims.filter((x: any) => x.status === 'approved' && !x.release), (x: any) => x.approved);
      if (amt > balance + EPS) no([`The amount claimed is more than the balance of ${fmt(Math.max(0, balance))}.`, `दावे की राशि शेष ${fmt(Math.max(0, balance))} से अधिक है।`]);
      if (nx.annual) {
        /* the financial year of today on the applicant's computer (3974): at most that of the latest "today" anywhere */
        const y = parseInt(cl.fy, 10), current = fyOf(latestToday());
        if (!(y <= current)) no(M.futureFy);
        if (L0.claims.some((x: any) => x.status !== 'rejected' && x.fy === cl.fy)) no(M.fyTaken);
      }
      /* 5188-5193: the portal works the claim out from the net sales typed (with no baseline: the baseline box is never
         shown, 8.10), and the claim cannot be more than the formula allows */
      const F = isObj(cl.fields) ? cl.fields : {}, net = F.net_sales_ep, typed = typeof net === 'number' && isFinite(net) && net >= 0;
      const x = admissible(old, typed ? net : 0) || no(NO_ECI);
      if (!typed) no(NET);
      if (amt > x.now + EPS) no(MOST(x.now));
      /* v2-layer 4670-4671 */
      if (amt > s - released + 1e-9) no(OVER_BALANCE(s - released));
      claimFields(c, cl, x);
      if (nx.annual && !fyOffered(L0, cl.fy)) no(M.notStep);
      let r: Result;
      try { r = base(c); } catch (e) {
        /* a paper missing: its name in Hindi, as v3 keeps it */
        const d = e instanceof Refused && /^Upload: /.test(e.en) ? H.claimDocs(old, nx).find((x: any) => e.en === `Upload: ${x.name}.`) : null;
        if (d) no([`Upload: ${d.name}.`, `अपलोड करें: ${docHi(d.name)}।`]);
        throw e;
      }
      trailKeys(cl.trail[0]);
      if (cl.trail[0].remarks !== '') no(M.notStep);
      bare(c);
      return r;
    },

    /* A claim moves on. v3's policy (3928, 3981-4007), then 1.2's (5183-5186, 5196-5208), then v2's step (4685-4699). */
    claimMove: (c, base) => {
      const { old, L0, L1 } = c, H = h(old);
      const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i], c1 = L1.claims[i];
      if (!isObj(c1) || c1.id !== c0.id) no(M.notStep);
      const releasing = canon(c0.release) !== canon(c1.release);
      /* v3 asks first whether the approval is withdrawn, for a verification, an answer or a release (3928) */
      if ((c1.status === 'review' || c1.status === 'approved' || releasing) && approvedRequest(L0, WITHDRAWN)) no(M.withdrawn);
      /* a release of a claim not awaiting one, or a release changed once made: the Letters desk, then "not awaiting
         release" (3996-3997) */
      if (releasing && !(c0.status === 'approved' && !c0.release)) { lettersDesk(c); sumPositive(c); no(M.notAwaiting); }
      /* a verifying desk's button on a claim not under verification, or the applicant's answer to a claim not
         returned: nothing is due (3982, 3993, 3994) */
      if (!releasing && c1.status !== c0.status) {
        if (c0.status !== 'review' && ['approved', 'returned', 'rejected'].includes(c1.status)) no(M.state);
        if (c1.status === 'review' && c0.status !== 'returned') { isApplicant(c); no(M.state); }
      }
      let ctx = c;
      if (c0.status === 'review' && c1.status === 'review' && c1.at === c0.at + 1) {
        /* verified and forwarded: the desk records the Eligible Production it verified (5206) */
        holds(c, c0.chain[c0.at]); sumPositive(c);
        if (c0.at >= c0.chain.length - 1) no(M.state);
        epOf(c1);
        ctx = epKept(c, i, c0);
      } else if (c0.status === 'review' && c1.status === 'approved') {
        /* admitted by the AMC: v3's checks of the amount (3984-3990), then the Eligible Production and 29.3 (5199-5205) */
        holds(c, c0.chain[c0.at]); const s = sumPositive(c);
        if (c0.at !== c0.chain.length - 1) no(M.state);
        const a = c1.approved;
        if (!amountOk(a)) no(M.admitZero);
        if (a > +c0.amount + EPS) no(M.admitOver);
        const waiting = sumOf(L0.claims.filter((x: any) => x.status === 'approved' && !x.release && x.id !== c0.id), (x: any) => x.approved);
        if (a > s - H.released(old) - waiting + EPS) no(['The amount admitted is more than the balance of the approved assistance.', 'स्वीकार्य राशि अनुमोदित सहायता के शेष से अधिक है।']);
        const x = admissible(old, epOf(c1), c0.id);
        if (!x || a > x.now + EPS) no(ADMIT(x ? x.now : 0));
        ctx = epKept(c, i, c0);
      } else if (c0.status === 'review' && c1.status === 'rejected') {
        /* 29.6: the Department examines a claim and may return or withhold it; it cannot reject it */
        holds(c, c0.chain[c0.at]);
        if (c0.chain[c0.at] === 'department') no(NO_REJECT);
      }
      const r = remarksAs(() => {
        if (c0.status === 'returned') return ASK.response;
        if (c0.status !== 'review') return null;
        return c1.status === 'approved' ? ASK.reduced : c1.status === 'returned' ? ASK.needed : c1.status === 'rejected' ? ASK.reasons : null;
      }, ctx, base);
      /* the entry the step adds to the claim's trail, as v2 writes it (4645, 4687-4697) */
      const t = c1.trail[c1.trail.length - 1];
      trailKeys(t);
      if (r.name === 'claim forwarded' && t.what !== `Verified; forwarded to the ${RL[c0.chain[c0.at + 1]] || c0.chain[c0.at + 1]}`) no(M.notStep);
      /* v2 asks for remarks on any amount below the one claimed (4687; v3's check allows ₹10 below without them) */
      if (r.name === 'claim admitted' && c1.approved < +c0.amount && !txt(t.remarks)) no(ASK.reduced);
      if (r.name === 'claim resubmitted') { if (t.what !== 'Resubmitted by the claimant') no(M.notStep); bare(c); }
      if (r.name === 'release') {
        /* the release is recorded by the officer who makes it, and is at most the amount admitted, to the paisa (4696-4697;
           v3's check, 4006, and the shared one allow ₹10 over) */
        if (t.by !== c1.release.by) no(M.notStep);
        if (+c1.release.amount > +c0.approved + 1e-9) no(UP_TO(+c0.approved));
        boxed(c1.release.pfms, BOX.pfms);
      } else boxed(t.remarks, BOX.remarks);
      return r;
    },

    /* A report. v3's check (4008) and then v2's step (4700-4704). */
    reportStep: (c, base) => {
      const { old, L0, L1 } = c;
      const add = adds(L0.reports, L1.reports);
      if (add) {
        isApplicant(c);
        if ((h(old).phase(old) || {}).key !== 'impl') no(M.state);
        const x = L1.reports[L1.reports.length - 1];
        if (isObj(x)) {
          if (!txt(x.period)) no(ASK.period);
          if (!txt(x.summary)) no(ASK.summary);
          if (!x.file) no(ASK.report);
        }
      }
      const r = base(c);
      if (add) {
        bare(c);
        const x = L1.reports[L1.reports.length - 1];
        boxed(x.period, BOX.period); boxed(x.summary, BOX.remarks);
      } else boxed(L1.reports[changedIndex(L0.reports, L1.reports)].review.remarks, BOX.remarks);
      return r;
    },

    /* An inspection. v3's check (4010) and then v2's step (4706). "Today" is the day on the officer's
       computer (3896-3897): the engine accepts what is right in some time zone. */
    inspection: (c, base) => {
      const { L0, L1 } = c;
      if (!(atDesk(c, 'letters') || atDesk(c, 'verify'))) only('verify');
      if (adds(L0.inspections, L1.inspections)) {
        const x = L1.inspections[L1.inspections.length - 1];
        if (isObj(x)) {
          if (!isDay(x.date) || x.date > latestToday()) no(M.date);
          if (!txt(x.findings)) no(ASK.findings);
        }
      }
      const r = base(c);
      boxed(L1.inspections[L1.inspections.length - 1].findings, BOX.remarks);
      return r;
    },

    /* A request. v3's check (4011-4018), then v2's step (4707-4718): the request records the para and the box of the
       kind chosen; a decline or a return gives the reasons in v2's words. */
    requestStep: (c, base) => {
      const { old, L0, L1 } = c;
      const R0 = L0.requests || [];
      if (adds(R0, L1.requests)) {
        isApplicant(c);
        if (!L0.letters.length) no(M.state);
        const q = L1.requests[L1.requests.length - 1];
        const d = isObj(q) ? h(old).changeKinds(old).find((k: any) => sameText(old, k.kind, q.kind)) : null;
        const fields = d && d.fields && d.fields.length ? d.fields : [{ id: 'detail', label: 'Details and justification', type: 'textarea', required: true }];
        if (d && isObj(q.fields)) {
          const errs = fields.filter((f: any) => f.required && q.fields[f.id] === '').map((f: any) => ({ label: f.label, en: ASK.required[0], hi: ASK.required[1] }));
          if (errs.length) no(formErrors(REQUEST_FORM, errs));
        }
        const r = base(c);
        if (!sameText(old, q.para, d.para) || canon(clean(q.spec)) !== canon(clean(fields))) no(M.notStep);
        if (fields.some((f: any) => typeof q.fields[f.id] === 'string' && (q.fields[f.id] !== q.fields[f.id].trim() || q.fields[f.id].length > (f.type === 'textarea' ? 2000 : 300)))) no(M.notStep);
        trailKeys(q.trail[0]);
        if (q.trail[0].remarks !== '') no(M.notStep);
        bare(c);
        return r;
      }
      const r = remarksAs(() => ASK.reasons, c, base);
      const i = changedIndex(R0, L1.requests), q0 = R0[i], q1 = L1.requests[i], t = q1.trail[q1.trail.length - 1];
      trailKeys(t);
      boxed(t.remarks, BOX.remarks);
      if (r.name === 'request forwarded' && t.what !== `Examined; forwarded to the ${RL[q0.chain[q0.at + 1]] || q0.chain[q0.at + 1]}`) no(M.notStep);
      return r;
    },

    /* A recovery: v2's step asks for the details in its own words (4719); the receipt of a refund has no remarks (4721).
       The refund's date is judged by the applicant's computer (4049): the engine accepts what is right in some time zone. */
    recoveryStep: (c, base) => {
      const r = remarksAs(c => (adds(c.L0.recoveries, c.L1.recoveries) ? ASK.details : null), c, base);
      const R1 = c.L1.recoveries;
      if (r.name === 'refund received') bare(c);
      if (r.name === 'recovery') boxed(R1[R1.length - 1].note, BOX.remarks);
      if (r.name === 'refund') boxed(R1[changedIndex(c.L0.recoveries || [], R1)].utr, BOX.utr);
      return r;
    },

    /* The completion papers (v3-layer 4052, then v2-layer 4722): a file in each box the screen asks for, the Post
       Disbursement Certificate's box optional (v3-layer 5259-5263). The labels are the screen's own text (in Hindi on a
       Hindi page), so they are not compared. The Department's close comes after them (4053). */
    closureStep: (c, base) => {
      const { old, L0, L1 } = c, H = h(old), x = L1.closure;
      if (!L0.closure) {
        if (c.who.kind !== 'applicant' && isObj(x) && 'closedAt' in x) { lettersDesk(c); no(M.state); }
        isApplicant(c);
        if (!L0.letters.length || !H.closable(old)) no(M.state);
        if (H.openItems(L0)) no(M.open);
        const boxes = closureDocs(old), least = boxes.filter((d: any) => !/Post Disbursement Certificate/.test(d.name)).length;
        if (isObj(x) && Array.isArray(x.docs)) {
          /* too few files, or the optional certificate given while a required box is empty */
          if (x.docs.length < least || (x.docs.length < boxes.length && x.docs.some((f: any) => isObj(f) && PDC.test(String(f.label))))) no(ASK.completion);
          if (x.docs.length > boxes.length || x.docs.some((f: any) => !isObj(f) || typeof f.label !== 'string')) no(M.notStep);
          /* each file comes from its own box */
          if (new Set(x.docs.map((f: any) => f.label)).size !== x.docs.length) no(M.notStep);
        }
        const r = base(c);
        bare(c);
        return r;
      }
      /* once the papers are in, the applicant's button is gone; v3 finds that nothing is due for the applicant (4052) */
      if (c.who.kind === 'applicant' && !(isObj(x) && x.closedAt)) no(M.state);
      const r = base(c);
      boxed(x.remarks, BOX.remarks);
      return r;
    },

    /* No condition precedent (v3-layer 4973). v3 asks first whether the person may press the button: the upload is the
       applicant's (3961), the verification and the return the Letters desk's (3962); then nothing is due. */
    cpStep: c => {
      const k = changedKey(c.L0.cps, c.L1.cps), x1 = (c.L1.cps || {})[k];
      if (isObj(x1) && ('verified' in x1 || 'returned' in x1)) lettersDesk(c); else isApplicant(c);
      return no(M.state);
    }
  }
});
