/* Stage 2, part 2: the steps after approval. Version 3 keeps them in the application's after-approval record (`life`):
   letters, acceptance, agreements, conditions precedent, claims and releases, reports, inspections, requests,
   recoveries and closure. Each save may take one of those steps, by the person and desk Version 3 allows, when it is
   due, with the amounts and dates its rules allow, and change nothing else. The rules and messages are Version 3's own
   (its after-approval engine and policy), worked out here from the record the server holds.

   This file is the shared engine, with Sub-component 1.1 (the first one checked). Each other Sub-component adds its own
   rules in its own file (life-1.2.ts and the rest), as Version 3 adds them in its own blocks: how the page edits the
   Sub-component's data as it loads, how it narrows that data for one application, the engine's helpers it replaces,
   and the checks it adds to a step. life-all.ts loads them all. */
import { canon } from './canon';
import { clean, cleanText } from './clean';
import { refuse } from './http';
import { rules, fmt } from './rules';
import { DESK_ROLE, type Who } from './auth';
import { v3Words, v3Repair, hasWords } from './v3words';

export type Pair = readonly [string, string];
export const no = (m: Pair, status = 403): never => refuse(m[0], m[1], status);
export const EPS = 1e-6;
export { fmt };

/* ---------------- Version 3's messages ---------------- */
export const M = {
  notStep: ['This change is not a step of the workflow, so it was not saved.', 'यह परिवर्तन कार्यप्रवाह का कोई चरण नहीं है, इसलिए सहेजा नहीं गया।'],
  notAvail: ['This action is not available.', 'यह कार्रवाई उपलब्ध नहीं है।'],
  notApproved: ['The application is not approved.', 'आवेदन अनुमोदित नहीं है।'],
  closed: ['The project is closed. No further action is possible.', 'परियोजना बंद है। आगे कोई कार्रवाई संभव नहीं है।'],
  lapsed: ['The approval has lapsed. No further action is possible.', 'अनुमोदन व्यपगत हो चुका है। आगे कोई कार्रवाई संभव नहीं है।'],
  applicant: ['Only the applicant can do this.', 'यह केवल आवेदक कर सकता है।'],
  state: ['This step is not due now.', 'यह चरण अभी देय नहीं है।'],
  amount: ['Enter an amount greater than zero.', 'शून्य से अधिक राशि दर्ज करें।'],
  date: ['Enter a date that is not in the future.', 'ऐसी तारीख दर्ज करें जो भविष्य की न हो।'],
  withdrawn: ['The approval has been withdrawn. No claim can be filed, verified or released.', 'अनुमोदन वापस लिया जा चुका है। कोई दावा दाखिल, सत्यापित या जारी नहीं किया जा सकता।'],
  open: ['Claims, recoveries, requests and report reviews must be finished before the project is closed.', 'परियोजना बंद करने से पहले दावे, वसूली, अनुरोध और रिपोर्ट समीक्षा पूरी होनी चाहिए।'],
  zoneName: ['Another zone on the register already has this name.', 'रजिस्टर के एक अन्य क्षेत्र का यही नाम है।'],
  overAccept: ['The period for acceptance is over.', 'स्वीकृति की अवधि समाप्त हो चुकी है।'],
  extended: ['An extension of the acceptance period has been approved, so a lapse cannot be recorded.', 'स्वीकृति अवधि का विस्तार अनुमोदित है, इसलिए व्यपगत होना दर्ज नहीं हो सकता।'],
  untilDate: ['Enter the date to which the acceptance period is extended: after the present last day for acceptance, and not before today.', 'वह तिथि दर्ज करें जिस तक स्वीकृति अवधि बढ़ाई गई है: स्वीकृति की वर्तमान अंतिम तिथि के बाद की, और आज से पहले की नहीं।'],
  lapseEarly: ['A lapse can be recorded only after the acceptance period has passed without acceptance.', 'स्वीकृति के बिना अवधि बीतने के बाद ही व्यपगत होना दर्ज हो सकता है।'],
  claimsLater: ['Claims can be filed only after the letters are issued and accepted.', 'पत्र जारी और स्वीकार होने के बाद ही दावे दाखिल हो सकते हैं।'],
  firstLater: ['The first instalment can be requested after the agreements are executed and the conditions precedent are verified.', 'पहली किस्त का अनुरोध समझौते निष्पादित और पूर्ववर्ती शर्तें सत्यापित होने के बाद किया जा सकता है।'],
  futureFy: ['A claim cannot be made for a future financial year.', 'भविष्य के वित्त वर्ष के लिए दावा नहीं किया जा सकता।'],
  fyTaken: ['A claim for that financial year is already on the record.', 'उस वित्त वर्ष का दावा पहले से दर्ज है।'],
  admitZero: ['Enter an admitted amount greater than zero, or reject the claim.', 'शून्य से अधिक स्वीकार्य राशि दर्ज करें, या दावा अस्वीकार करें।'],
  admitOver: ['The amount admitted cannot be more than the amount claimed.', 'स्वीकार्य राशि दावे की राशि से अधिक नहीं हो सकती।'],
  notAwaiting: ['This claim is not awaiting release.', 'यह दावा राशि जारी होने की प्रतीक्षा में नहीं है।'],
  lettersFirst: ['A release needs the letters of the Sub-component to be issued first.', 'राशि जारी करने से पहले उप-घटक के पत्र जारी होने चाहिए।'],
  acceptFirst: ["A release needs the applicant's acceptance first.", 'राशि जारी करने से पहले आवेदक की स्वीकृति चाहिए।'],
  cpsFirst: ['A release needs the agreements executed and the conditions precedent verified.', 'राशि जारी करने से पहले समझौते निष्पादित और पूर्व-शर्तें सत्यापित होनी चाहिए।'],
  pfms: ['Enter the PFMS transaction reference.', 'पीएफएमएस लेनदेन संदर्भ दर्ज करें।'],
  pfmsTaken: ['This PFMS reference is already recorded against another release.', 'यह पीएफएमएस संदर्भ पहले से किसी अन्य भुगतान पर दर्ज है।'],
  beforeClaim: ['The date of release cannot be before the date of the claim.', 'राशि जारी करने की तिथि दावे की तिथि से पहले नहीं हो सकती।'],
  addNoMoney: ['An additional zone gets no financial assistance.', 'अतिरिक्त क्षेत्र को वित्तीय सहायता नहीं मिलती।'],
  c25Asked: ['Financial assistance for common facilities has already been asked for or sanctioned.', 'सामान्य सुविधाओं के लिए वित्तीय सहायता पहले ही मांगी या स्वीकृत की जा चुकी है।'],
  c25Done: ['Financial assistance for common facilities is already sanctioned. Decline this second request.', 'सामान्य सुविधाओं के लिए वित्तीय सहायता पहले ही स्वीकृत है। यह दूसरा अनुरोध अस्वीकार करें।'],
  c25Cap: ['Enter the approved eligible project cost; the assistance cannot exceed 60% of it.', 'अनुमोदित पात्र परियोजना लागत दर्ज करें; सहायता इसके 60% से अधिक नहीं हो सकती।'],
  refundBy: ['Enter the date by which the refund is due.', 'वापसी की अंतिम तिथि दर्ज करें।'],
  utr: ['Enter the transaction reference of the refund.', 'वापसी का लेनदेन संदर्भ दर्ज करें।'],
  utrTaken: ['This transaction reference is already recorded against another refund.', 'यह लेनदेन संदर्भ पहले से किसी अन्य वापसी पर दर्ज है।'],
  dpr: ['Upload the Detailed Project Report.', 'विस्तृत परियोजना रिपोर्ट अपलोड करें।'],
  alterFirst: ['The revised implementation schedule, cost statement and facility-wise scope are needed before the Sanction Order.', 'स्वीकृति आदेश से पहले संशोधित कार्यान्वयन कार्यक्रम, लागत विवरण और सुविधा-वार कार्यक्षेत्र आवश्यक हैं।'],
  cpAfterSO: ['The conditions precedent are those of the Sanction Order. Upload the evidence after it is issued.', 'पूर्ववर्ती शर्तें स्वीकृति आदेश की हैं। उसके जारी होने के बाद साक्ष्य अपलोड करें।'],
  alterAll: ['Upload all three revised statements.', 'तीनों संशोधित विवरण अपलोड करें।'],
  remarks: ['Add remarks.', 'टिप्पणी जोड़ें।'],
  /* v2's own words for an empty box, step by step (v2-layer 4666, 4687, 4690, 4691, 4692, 4718, 4719) */
  missing: ['Add remarks saying what is missing.', 'टिप्पणी में बताएं कि क्या कमी है।'],
  agrWrong: ['Add remarks saying what is wrong with the agreement.', 'टिप्पणी में बताएं कि समझौते में क्या ठीक नहीं है।'],
  reduced: ['Add remarks: why the amount is reduced.', 'टिप्पणी जोड़ें: राशि क्यों घटाई गई है।'],
  needed: ['Add remarks saying what is needed.', 'टिप्पणी में बताएं कि क्या चाहिए।'],
  reasons: ['Add the reasons.', 'कारण जोड़ें।'],
  response: ['Add your response.', 'अपना उत्तर जोड़ें।'],
  details: ['Add the details.', 'विवरण जोड़ें।'],
  closeRemarks: ['Add the verification remarks.', 'सत्यापन टिप्पणी जोड़ें।'],
  fileMissing: ['A file has not reached the portal. Choose it again and repeat the step.', 'कोई फ़ाइल पोर्टल तक नहीं पहुंची। उसे फिर से चुनें और चरण दोहराएं।'],
  letterFile: ['Upload the signed letter.', 'हस्ताक्षरित पत्र अपलोड करें।'],
  letterNo: ['Enter the number of the letter.', 'पत्र की संख्या दर्ज करें।'],
  letterDesk: ["Only the Department's Decision desk or Letters and releases desk can upload a letter.", 'पत्र केवल विभाग का निर्णय डेस्क या पत्र और राशि जारी करने वाला डेस्क अपलोड कर सकता है।'],
  clock: ['The time of this step is not right. Reload the page and try again.', 'इस चरण का समय सही नहीं है। पृष्ठ फिर से लोड करें और फिर से प्रयास करें।']
} as const;
export const DESK_NAME: Record<string, Pair> = {
  letters: ["the Department's Letters and releases desk", 'विभाग के पत्र और राशि जारी करने वाले डेस्क'],
  verify: ['the Verify Registrations desk', 'पंजीकरण सत्यापन डेस्क'],
  committee: ['the Recommendations desk', 'अनुशंसा डेस्क'],
  amc: ["the Department's Decision desk", 'विभाग के निर्णय डेस्क']
};
export const only = (d: string): never => no([`Only ${DESK_NAME[d][0]} can do this.`, `यह केवल ${DESK_NAME[d][1]} कर सकता है।`]);
export const word = (code: string): Pair => (code === '1.2' ? ['approved', 'अनुमोदित'] : ['sanctioned', 'स्वीकृत']);
export const noSum = (code: string): Pair => { const w = word(code); return [`There is no ${w[0]} amount, so no financial step can be taken.`, `कोई ${w[1]} राशि नहीं है, इसलिए कोई वित्तीय कदम नहीं उठाया जा सकता।`]; };
export const balanceOf = (code: string) => (code === '1.2' ? ['approved assistance', 'अनुमोदित सहायता'] : ['sanction', 'स्वीकृति']);

/* ---------------- each Sub-component's own rules ---------------- */
/* what a step needs from the rest of the database (sync.ts): files, the PFMS and refund references and the zone's name
   it adds (checked once more inside the save); and, looked up before the step is checked, the references the save adds
   that are already recorded elsewhere, so the step refuses them where Version 3 does (v3-layer 4002, 4048) */
export type LifeNeed = { files: any[]; pdf?: string[]; pfms?: string; utr?: string; zone?: string; takenPfms?: string[]; takenUtr?: string[] };
export type Ctx = {
  who: Who; desk: string | null; old: any; rec: any;
  line: any; lines: any[];             /* the history lines the save adds (one, for almost every step) */
  L0: any; L1: any; need: LifeNeed; role: string;
};
export type Result = { name: string; top: string[] };
export type Action = (c: Ctx) => Result;
export type ActionName = 'issue' | 'accept' | 'lapse' | 'agreementStep' | 'cpStep' | 'claimStep' | 'fileClaim' | 'claimMove'
  | 'reportStep' | 'inspection' | 'requestStep' | 'recoveryStep' | 'closureStep' | 'alter';
export interface CodeRules {
  /* Version 3's edits to the Sub-component's data as the page loads (made once, on a copy) */
  loaded?(sp: any, common: any): void;
  /* window.v3Spec for one application: the data narrowed to it (must not change `sp`, as v3 returns new objects) */
  forApp?(sp: any, app: any): any;
  /* the engine's helpers this Sub-component replaces; each gets the shared one */
  helpers?: { [K in keyof Helpers]?: (base: Helpers[K]) => Helpers[K] };
  /* the steps this Sub-component checks its own way; each gets the shared one */
  actions?: { [K in ActionName]?: (c: Ctx, base: Action) => Result };
  /* a step of its own, looked at before the shared ones (return nothing to go on) */
  route?(c: Ctx, changed: string[]): Result | void;
  /* the record made at approval */
  start?(old: any, rec: any, base: (old: any, rec: any) => boolean): boolean;
}
const REG: Record<string, CodeRules> = {};
export function register(code: string, r: CodeRules) { REG[code] = r; delete TABLES[code]; delete loadedCache[code]; }
export const isLifeCode = (code: string) => code === '1.1' || code in REG;
const R = (app: any): CodeRules => REG[String(app && app.code)] || {};

/* ---------------- the rule data the screens use ---------------- */
export const clone = (x: any) => JSON.parse(JSON.stringify(x ?? null));
/* 1.1: Version 3 changes some of the Sub-component's data as the page loads; the same changes, for the checks */
const LOADED11 = (sp: any, common: any) => {
  const c = sp.claims;
  if (c) {
    delete c.fields;                                   /* 31.4: the same upload boxes on every instalment, nothing typed */
    const docs = ['Utilisation certificate (if applicable)', 'Progress report (if applicable)', 'Expenditure statement (if applicable)',
      'Inspection report or certification (if applicable)', 'Other documents asked for by the Department (if any)'].map(name => ({ name, annex: '', para: '31.4' }));
    c.documents = docs;
    (c.instalments || []).forEach((it: any) => { it.documents = docs; });
  }
  sp.conditionsPrecedent = (sp.conditionsPrecedent || []).filter((x: any) => x.para !== '14.1');
  (sp.changes || []).forEach((x: any) => {
    if (x.kind === 'Extension of time') x.fields = [{ id: 'reasons', type: 'textarea', required: true }, { id: 'plan', type: 'textarea', required: true }];
  });
  const own = (kind: string) => ((common || {}).changes || []).find((x: any) => x.kind === kind);
  const chg = own('Change of ownership, shareholding, management control or constitution');
  if (chg) sp.changes.push({ ...clone(chg), para: '' });
  const div = own('Diversion, transfer or disposal of assets');
  if (div) sp.changes.push({ ...clone(div), para: '28.1' });
  if (sp.formAssistance) sp.formAssistance.sections = [{ title: 'Application for financial assistance', fields: [
    { id: 'src_central', type: 'number', min: 0, required: true }, { id: 'dependency', type: 'textarea', required: false }] }];
};
const loadedCache: Record<string, any> = {};
const loadedSpec = (code: string) => {
  if (!(code in loadedCache)) {
    const sp = clone(rules().spec[code] || null);
    if (sp) {
      if (code === '1.1') LOADED11(sp, rules().spec.common);
      if (REG[code] && REG[code].loaded) REG[code].loaded!(sp, clone(rules().spec.common || {}));
    }
    loadedCache[code] = sp;
  }
  return loadedCache[code];
};
const appSpecs = new WeakMap<object, any>();
/* the Sub-component's data as the screens use it for this application (v2 specFor, with window.v3Spec) */
export const S = (app: any): any => {
  if (app && typeof app === 'object' && appSpecs.has(app)) return appSpecs.get(app);
  const sp = loadedSpec(String(app && app.code)) || {};
  const f = R(app).forApp, out = f ? f(sp, app) || sp : sp;
  if (app && typeof app === 'object') appSpecs.set(app, out);
  return out;
};
export const COMMON = () => rules().spec.common || {};

/* ---------------- Version 3's after-approval engine, on the server's record ---------------- */
export const roleOf = (n: any) => {
  n = String(n || '');
  if (/\bPMA\b|Project Management/i.test(n)) return 'pma';
  if (/\bAMC\b|Approval and Monitoring/i.test(n)) return 'amc';
  if (/Committee/i.test(n)) return 'sec_incentives';
  if (/applicant|beneficiary|incubator|claimant/i.test(n)) return 'applicant';
  return 'department';
};
export const C25 = 'Financial assistance for common facilities (Clause 25)';
export const isC25 = (s: any) => /Clause 25|financial assistance for common facilities/i.test(String(s || ''));
export const routeOf = (a: any) => ((a.values || {}).route || (a.form || {}).zone_type || (a.form || {}).proposal_type || '');
export const additional = (a: any) => a.code === '1.1' && /^Additional|without (financial )?assistance/i.test(routeOf(a));
export const uniq = (list: any[], k: string) => { const seen = new Set(); return list.filter(x => { const v = x[k]; if (seen.has(v)) return false; seen.add(v); return true; }); };
export const toCr = (v: any, unit: any) => (v == null || v === '' || isNaN(v) ? null : (/lakh/i.test(unit || '') ? v / 100 : +v));
export const addDays = (d: string, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x.toISOString(); };
export const docRequiredName = (n: string) => !/where applicable|if applicable|if any|where relevant|in case of|for an Expansion|optional/i.test(n);
export const approvedRequest = (L: any, re: RegExp) => (L.requests || []).some((q: any) => q.status === 'approved' && re.test(q.kind || ''));
export const WITHDRAWN = /^Withdrawal of approval/i, CLAIM_BACK = /^Withdrawal of a filed claim/i, MORE_TIME = /Extension of the .*acceptance period/i;
export const soIssued = (a: any) => ((a.life || {}).letters || []).some((x: any) => x && /Sanction Order/i.test(x.kind));
export const needAlter = (a: any) => !!(a.life && a.life.alter14 && !a.life.alter14.files && !soIssued(a));
export const ALTER_DONE = 'Revised implementation schedule, cost statement and facility-wise scope submitted';

/* the amount in a history line, in the language the person works in (v2 rs) */
export const rsBoth = (cr: number) => {
  const big = Math.abs(cr) >= 1, n = big ? (Math.round(cr * 100) / 100).toLocaleString('en-IN') : (Math.round(cr * 10000) / 100).toLocaleString('en-IN');
  return big ? [`₹${n} crore`, `₹${n} करोड़`] : [`₹${n} lakh`, `₹${n} लाख`];
};
export const withRs = (cr: number, f: (r: string) => string) => rsBoth(cr).map(f);

/* the helpers of v2's engine (v2 4288-4400). Each Sub-component may replace one (CodeRules.helpers); the others then
   use its version, as the page's functions call one another. */
const BASE = {
  flowOf: (app: any): string => (app.code === '1.1' && app.values && app.values.route ? (/^Additional/.test(app.values.route) ? 'Additional SGMZ without financial assistance (Clause 12)' : 'SGMZ designation (Clause 24)') : '')
    || (app.form && (app.form.zone_type || app.form.proposal_type)) || (app.values && app.values.support) || '',
  flows: (app: any): string[] => [h(app).flowOf(app), app.life && app.life.assist25 ? C25 : ''].filter(Boolean),
  applies: (x: any, app: any): boolean => {
    if (!x || !x.appliesTo) return app.code === '1.1' && x && x.kind && /Sanction Order/i.test(x.kind) && !(app.life && app.life.assist25) && S(app).flows && Object.keys(S(app).flows || {}).some(isC25) ? false : true;
    const t: string[] = [].concat(x.appliesTo); if (t.some(s => /\bboth\b|\ball\b/i.test(s))) return true;
    const fs = h(app).flows(app); if (!fs.length) return !t.some(s => /Clause 25/i.test(s));
    return t.some(s => fs.some(f => s === f || f.indexOf(s) >= 0 || String(s).indexOf(f) >= 0));
  },
  noMoney: (app: any): boolean => /without (financial )?assistance/i.test(h(app).flowOf(app)),
  c25Pending: (app: any): boolean => app.code === '1.1' && S(app).flows && Object.keys(S(app).flows || {}).some(isC25) && !(app.life && app.life.assist25) && !h(app).noMoney(app),
  brown: (app: any): boolean => /brownfield|expansion/i.test(JSON.stringify([app.values || {}, (app.form || {}).project_type || '', (app.form || {}).project_nature || ''])),
  letters: (app: any): any[] => (S(app).letters || []).filter((l: any) => h(app).applies(l, app)).filter((l: any) => !h(app).noMoney(app) || !/Sanction Order/i.test(l.kind))
    .filter((l: any) => !/brownfield only|expansion project only|for an Expansion Project/i.test(l.when || '') || h(app).brown(app)),
  needsCps: (l: any): boolean => /2\.4\.9|evidence|conditions precedent|after the Approval Letter/i.test((l.when || '') + ' ' + (l.after || '')),
  acceptance: (app: any): any => { const a = S(app).acceptance; if (!a) return null; if (a.days != null || a.required === true) return a; const t = (a.text || '') + ' ' + (a.lapse || ''); return a.para && !/requires no acceptance|no acceptance|Pre-Receipt/i.test(t) ? a : null; },
  agreements: (app: any): any[] => (S(app).agreements || []).filter((a: any) => h(app).applies(a, app)),
  cps: (app: any): any[] => (h(app).c25Pending(app) || additional(app) ? [] : (S(app).conditionsPrecedent || []).filter((c: any) => h(app).applies(c, app))),
  claimsSpec: (app: any): any => (h(app).noMoney(app) || h(app).c25Pending(app) ? null : (S(app).claims && h(app).applies(S(app).claims, app) ? S(app).claims : null)),
  reportsSpec: (app: any): any[] => (S(app).reports || []).filter((r: any) => h(app).applies(r, app) && r.frequency !== 'per instalment'),
  c25Kind: (app: any): any => {
    const fa = S(app).formAssistance;
    const fields = fa && fa.sections ? fa.sections.flatMap((s: any) => s.fields || []).filter((f: any) => f.type !== 'file').slice(0, 14) : [];
    return { kind: C25, approver: 'AMC', para: (fa && fa.para) || '25.1', fields: fields.length ? fields : [{ id: 'detail', type: 'textarea', required: true }], c25: true };
  },
  changeKinds: (app: any): any[] => uniq([...(h(app).c25Pending(app) && app.life && app.life.letters.length ? [h(app).c25Kind(app)] : []), ...(S(app).changes || []), ...(app.code === '1.2' ? [] : COMMON().changes || [])]
    .filter((c: any) => c.c25 || (h(app).applies(c, app) && !/before decision|Revised statements/i.test(c.kind))), 'kind'),
  recoveryKinds: (app: any): any[] => uniq([...(S(app).recovery || []), ...(app.code === '1.2' ? [] : COMMON().recovery || [])], 'trigger'),
  verifiers: (app: any): string[] => { const c = h(app).claimsSpec(app); const v = (c && c.verification && c.verification.length ? c.verification : ['Department', 'AMC']).map(roleOf); return v.filter((r: string, i: number) => r !== 'applicant' && v.indexOf(r) === i); },
  /* the desks a new claim goes through (window.v3ClaimChain) */
  claimChain: (app: any, _nx: any): string[] => h(app).verifiers(app),
  sanctioned: (app: any): number | null => { const l = app.life || {}; return l.amount != null ? +l.amount : toCr(app.assist, app.assistUnit); },
  released: (app: any): number => ((app.life || {}).claims || []).reduce((s: number, c: any) => s + (c.release ? +c.release.amount || 0 : 0), 0),
  cpsDone: (app: any): boolean => h(app).cps(app).every((_c: any, i: number) => (app.life.cps[i] || {}).verified),
  agrDone: (app: any): boolean => h(app).agreements(app).every((_a: any, i: number) => (app.life.agreements[i] || {}).executed),
  due: (app: any): string | null => { const a = h(app).acceptance(app), L = app.life; if (!a || !a.days || !L.letters[0]) return null; return addDays(L.letters[0].at, a.days); },
  phase: (app: any): any => {
    const L = app.life; if (!L) return null;
    if ((L.closure && L.closure.closedAt) || ((h(app).claimsSpec(app) || {}).closesOnRelease && (L.claims || []).some((x: any) => x.status === 'released'))) return { key: 'closed' };
    if (L.lapsed) return { key: 'lapsed' };
    const ls = h(app).letters(app);
    for (let i = 0; i < ls.length; i++) {
      if (!L.letters[i]) {
        if (i > 0 && h(app).needsCps(ls[i]) && !h(app).cpsDone(app)) return { key: 'cps', letter: i };
        return { key: 'issue', letter: i };
      }
      if (i === 0 && h(app).acceptance(app) && !L.accepted) return { key: 'accept' };
    }
    return { key: 'impl' };
  },
  instalments: (app: any): any[] => { const c = h(app).claimsSpec(app); return c && c.kind === 'instalment' ? (c.instalments || []).filter((i: any) => h(app).applies(i, app)) : []; },
  nextClaim: (app: any): any => {
    const c = h(app).claimsSpec(app), L = app.life; if (!c || !L) return null;
    if (L.claims.some((x: any) => !['released', 'rejected'].includes(x.status))) return null;
    if (c.kind === 'instalment') {
      const done = L.claims.filter((x: any) => x.status === 'released').map((x: any) => x.n), list = h(app).instalments(app);
      if (!list.length) return null;
      const n = list.findIndex((_x: any, i: number) => !done.includes(i));
      if (n < 0) { const last = list[list.length - 1]; return /subsequent|further/i.test(last.label) && done.length ? { n: done.length, label: `Instalment ${done.length + 1}`, spec: list.find((x: any) => /subsequent/i.test(x.label)) || last } : null; }
      const item = list[n];
      if (/subsequent/i.test(item.label) && list[n + 1] && done.includes(n)) return null;
      return { n, label: item.label, spec: item };
    }
    if (c.kind === 'reimbursement') return L.claims.some((x: any) => ['released', 'review', 'approved'].includes(x.status)) ? null : { n: 0, label: 'Reimbursement claim', spec: {} };
    return { n: L.claims.filter((x: any) => x.status !== 'rejected').length, label: 'Annual claim', spec: {}, annual: true };
  },
  /* the applicant may submit the completion documents (v2 closable, with window.v3Closable) */
  closable: (app: any): boolean => {
    const c = h(app).claimsSpec(app), L = app.life; if (!L || L.closure) return false;
    if (h(app).noMoney(app) || (c && c.closesOnRelease)) return false;
    if (h(app).c25Pending(app)) return false;
    if (!c) return true;
    if (c.kind === 'instalment') {
      const list = h(app).instalments(app); if (!list.length) return false;
      const fin = list.findIndex((x: any) => /final/i.test(x.label)), rel = L.claims.filter((x: any) => x.status === 'released');
      const s = h(app).sanctioned(app), all = s != null && rel.length > 0 && h(app).released(app) >= (s as number) - 1e-9;
      return all || (fin >= 0 ? rel.some((x: any) => x.n === fin) : false);
    }
    return L.claims.some((x: any) => x.status === 'released');
  },
  claimDocs: (app: any, nx: any): any[] => {
    const c = h(app).claimsSpec(app) || {};
    const own = (nx && nx.spec && nx.spec.documents) || [], common = c.kind === 'instalment' ? [] : (c.documents || []);
    return uniq([...own, ...common].map((d: any) => (typeof d === 'string' ? { name: d } : d)), 'name');
  },
  /* whether a claim document must be uploaded (window.v3DocNeeded, else v2 docRequired); `cl` is the claim filed,
     `L0` the record before it */
  docNeeded: (_app: any, d: any, _cl: any, _L0: any): boolean => docRequiredName(d.name),
  /* what must be finished before closing */
  openItems: (L: any): boolean => L.claims.some((x: any) => ['review', 'returned', 'approved'].includes(x.status)) || (L.recoveries || []).some((r: any) => r.status !== 'confirmed')
    || (L.requests || []).some((q: any) => q.status === 'review') || (L.reports || []).some((r: any) => !r.review),
  /* the amount in a history line, in the language the person works in (v2 rs; 2.1 and 2.3 show lakh) */
  withRs: (cr: number, f: (r: string) => string): string[] => withRs(cr, f)
};
export type Helpers = typeof BASE;
const TABLES: Record<string, Helpers> = {};
/* the helpers as one Sub-component's screens have them */
export const h = (app: any): Helpers => {
  const code = String(app && app.code);
  let t = TABLES[code];
  if (!t) {
    t = { ...BASE };
    const o: any = (REG[code] || {}).helpers || {};
    for (const k of Object.keys(o)) (t as any)[k] = o[k]((BASE as any)[k]);
    TABLES[code] = t;
  }
  return t;
};
export const base = BASE;

/* ---------------- small checks ---------------- */
/* "Today" is the day on the person's own computer in Version 3 (v3-layer 3896-3897: localDay, today), and a letter's
   year is the year on the officer's computer (v2-layer 4651). The server cannot see that clock, so it accepts what is
   right in some time zone, from UTC-12 to UTC+14 (every zone is a multiple of 15 minutes). */
const ZONES = Array.from({ length: (26 * 60) / 15 + 1 }, (_x, i) => (i * 15 - 12 * 60) * 60_000);
export const someZone = (f: (offset: number) => boolean) => ZONES.some(f);
export const everyZone = (f: (offset: number) => boolean) => ZONES.every(f);
/* the day a moment falls on at a time zone offset (ms); '' when the moment is not a time */
export const dayAt = (t: any, offset: number) => { const ms = typeof t === 'number' ? t : Date.parse(String(t ?? '')); return isFinite(ms) ? new Date(ms + offset).toISOString().slice(0, 10) : ''; };
/* the latest "today" anywhere: a date after it is in the future on every computer */
export const latestToday = () => dayAt(Date.now(), 14 * 3600_000);
/* the financial year a day falls in (April to March), by its first year */
export const fyOf = (day: string) => (+day.slice(5, 7) >= 4 ? +day.slice(0, 4) : +day.slice(0, 4) - 1);
/* a deadline's day has passed (v3: localDay(due) < today()) on every computer, or on some */
export const passedEverywhere = (due: any) => everyZone(o => { const d = dayAt(due, o); return !!d && d < dayAt(Date.now(), o); });
export const passedSomewhere = (due: any) => someZone(o => { const d = dayAt(due, o); return !!d && d < dayAt(Date.now(), o); });
/* the day an extension of the acceptance period runs to, as the last desk entered it with its approval (2.3, 23.2:
   "failing which the sanction shall lapse unless extended by the AMC"); null when there is none */
export const extendedTo = (L: any): string | null => (L && L.acceptUntil && typeof L.acceptUntil === 'object' && isDay(L.acceptUntil.date) ? L.acceptUntil.date : null);
/* a day is over when today is after it: on every computer, or on some */
export const dayOverEverywhere = (d: string) => d < dayAt(Date.now(), -12 * 3600_000);
export const dayOverSomewhere = (d: string) => d < latestToday();
/* a day as a date box gives it: a real calendar day, written yyyy-mm-dd */
export const isDay = (d: any) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
export const norm = (s: any) => String(s || '').replace(/\s+/g, '').toLowerCase();
export const sumOf = (list: any[], f: (x: any) => any) => (list || []).reduce((s, x) => s + (+f(x) || 0), 0);
export const txt = (s: any) => typeof s === 'string' && !!s.trim();
/* a time the screens write with a step (new Date().toISOString() on the person's computer). Version 3 accepts it whatever
   the computer's clock says, so only its form is checked; the server's own log keeps the true time of every save. */
export const fresh = (at: any) => { if (typeof at !== 'string' || !isFinite(Date.parse(at))) no(M.clock); };
export const amountOk = (v: any) => typeof v === 'number' && isFinite(v) && v >= 1e-7;
export const seq = (list: any[], p: string) => `${p}-${String((list || []).length + 1).padStart(2, '0')}`;
export const keysAre = (o: any, keys: string[]) => !!o && typeof o === 'object' && !Array.isArray(o) && canon(Object.keys(o).sort()) === canon([...keys].sort());
/* two texts are the same once both are in the form the screens read (v3's cleaning) and in v3's own words */
const W = (app: any, s: unknown, key: 'action' | 'remarks') => v3Words(app, cleanText(s == null ? '' : s), key);
export const sameText = (app: any, a: unknown, b: unknown, key: 'action' | 'remarks' = 'remarks') => W(app, a, key) === W(app, b, key);

/* ---------------- the record made at approval ---------------- */
const LIFE_KEYS = ['v3', 'started', 'amount', 'letters', 'accepted', 'agreements', 'cps', 'claims', 'reports', 'inspections', 'requests', 'recoveries', 'closure', 'lapsed'];
function baseStart(old: any, rec: any) {
  const L = rec.life;
  if (!keysAre(L, LIFE_KEYS) || L.v3 !== 1 || !isFinite(Date.parse(L.started))) return false;
  const amt = L.amount, ok = [null, toCr(rec.assist, rec.assistUnit), toCr(old.assist, old.assistUnit)];
  if (!ok.some(x => (x == null ? amt == null : amt != null && Math.abs(+amt - x) < EPS))) return false;
  for (const k of ['letters', 'claims', 'reports', 'inspections', 'requests', 'recoveries']) if (!Array.isArray(L[k]) || L[k].length) return false;
  for (const k of ['agreements', 'cps']) if (!keysAre(L[k], [])) return false;
  return L.accepted == null && L.closure == null && L.lapsed == null;
}
export function newLifeOk(old: any, rec: any) {
  const f = R(old).start;
  return f ? f(old, rec, baseStart) : baseStart(old, rec);
}

/* ---------------- v3's own rewording and repair of a record ---------------- */
/* The record as Version 3's page leaves it once loaded: its history in v3's current words, and the repairs the page
   saves without a history line. Both sides of a save are compared in this form. */
export function normalRecord(rec: any) {
  if (!rec || typeof rec !== 'object' || !hasWords(String(rec.code))) return rec;
  const x = clone(rec);
  v3Repair(x);
  if (Array.isArray(x.history)) x.history.forEach((l: any) => {
    if (!l || typeof l !== 'object') return;
    for (const k of ['action', 'remarks'] as const) if (typeof l[k] === 'string' && l[k]) l[k] = v3Words(x, l[k], k);
  });
  return x;
}

/* ---------------- one step after approval ---------------- */
export function checkLife(who: Who, desk: string | null, old: any, rec: any, lines: any[], need: LifeNeed): Result {
  if (old.stage !== 'sanctioned' || rec.stage !== 'sanctioned') no(M.notApproved);
  const L0 = old.life, L1 = rec.life, line = lines[0] || null;
  if (!L0) { if (line || !newLifeOk(old, rec)) no(M.notStep); return { name: 'start', top: [] }; }
  if (!L1 || typeof L1 !== 'object' || Array.isArray(L1)) no(M.notStep);
  if (L0.closure && L0.closure.closedAt) no(M.closed);
  if (L0.lapsed) no(M.lapsed);
  const role = who.kind === 'applicant' ? 'applicant' : DESK_ROLE[desk || ''] || '';
  const c: Ctx = { who, desk, old, rec, line, lines, L0, L1, need, role };
  if (lines.some(l => String((l || {}).role || '') !== role)) no(M.notStep);
  const changed = [...new Set([...Object.keys(L0), ...Object.keys(L1)])].filter(k => canon(L0[k]) !== canon(L1[k]));
  if (!changed.length) no(M.notStep);
  const r = pickStep(c, changed);
  boxesOk(L0, L1);
  return r;
}
export function pickStep(c: Ctx, changed: string[]): Result {
  if (changed.length === 1 && changed[0] === 'letters' && Array.isArray(c.L0.letters) && Array.isArray(c.L1.letters) && c.L0.letters.length === c.L1.letters.length) return letterFile(c);
  const own = R(c.old).route;
  if (own) { const r = own(c, changed); if (r) return r; }
  const has = (k: string) => changed.includes(k);
  if (has('requests')) return act(c, 'requestStep');
  if (has('claims')) return act(c, 'claimStep');
  if (has('letters')) return act(c, 'issue');
  if (has('accepted')) return act(c, 'accept');
  if (has('lapsed')) return act(c, 'lapse');
  if (has('agreements')) return act(c, 'agreementStep');
  if (has('cps')) return act(c, 'cpStep');
  if (has('reports')) return act(c, 'reportStep');
  if (has('inspections')) return act(c, 'inspection');
  if (has('recoveries')) return act(c, 'recoveryStep');
  if (has('closure')) return act(c, 'closureStep');
  if (has('alter14')) return act(c, 'alter');
  return no(M.notStep);
}
/* The typed boxes of the after-approval screens, the same for every Sub-component (v2-layer 4412 remarksBox, 2000
   characters; 4459 agreement reference 80; 4522 PFMS reference 40; 4539 report period 60; 4589 refund UTR 30). The
   screens save them trimmed (v2 val()). A new or changed text that is longer, or has spaces around it, is not from the
   screens. */
const BOX = { remarks: 2000, ref: 80, pfms: 40, period: 60, utr: 30 };
const boxed = (v: any, max: number) => { if (typeof v === 'string' && (v !== v.trim() || v.length > max)) no(M.notStep); };
const changedOnly = (a: any, b: any) => canon(a) !== canon(b);
const newTrail = (t0: any, t1: any) => (Array.isArray(t1) ? t1.slice(Array.isArray(t0) ? t0.length : 0) : []);
function boxesOk(L0: any, L1: any) {
  const list = (x: any) => (Array.isArray(x) ? x : []), map = (x: any) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
  list(L1.letters).forEach((x: any, i: number) => { if (x && changedOnly(list(L0.letters)[i], x)) boxed(x.note, BOX.remarks); });
  if (L1.lapsed && changedOnly(L0.lapsed, L1.lapsed)) boxed(L1.lapsed.remarks, BOX.remarks);
  for (const [k, x] of Object.entries(map(L1.agreements)) as [string, any][]) if (x && changedOnly(map(L0.agreements)[k], x)) { boxed((x.returned || {}).remarks, BOX.remarks); boxed((x.executed || {}).ref, BOX.ref); }
  for (const [k, x] of Object.entries(map(L1.cps)) as [string, any][]) if (x && changedOnly(map(L0.cps)[k], x)) { boxed((x.returned || {}).remarks, BOX.remarks); boxed((x.verified || {}).remarks, BOX.remarks); }
  list(L1.claims).forEach((x: any, i: number) => {
    const x0 = list(L0.claims)[i]; if (!x || !changedOnly(x0, x)) return;
    newTrail((x0 || {}).trail, x.trail).forEach((t: any) => boxed((t || {}).remarks, BOX.remarks));
    if (x.release && changedOnly((x0 || {}).release, x.release)) boxed(x.release.pfms, BOX.pfms);
  });
  list(L1.reports).forEach((x: any, i: number) => {
    const x0 = list(L0.reports)[i]; if (!x || !changedOnly(x0, x)) return;
    if (!x0) { boxed(x.period, BOX.period); boxed(x.summary, BOX.remarks); }
    if (x.review) boxed(x.review.remarks, BOX.remarks);
  });
  list(L1.inspections).forEach((x: any, i: number) => { if (x && !list(L0.inspections)[i]) boxed(x.findings, BOX.remarks); });
  list(L1.requests).forEach((x: any, i: number) => { const x0 = list(L0.requests)[i]; if (x && changedOnly(x0, x)) newTrail((x0 || {}).trail, x.trail).forEach((t: any) => boxed((t || {}).remarks, BOX.remarks)); });
  list(L1.recoveries).forEach((x: any, i: number) => {
    const x0 = list(L0.recoveries)[i]; if (!x || !changedOnly(x0, x)) return;
    if (!x0) boxed(x.note, BOX.remarks);
    boxed(x.utr, BOX.utr);
  });
  if (L1.closure && changedOnly(L0.closure, L1.closure)) boxed(L1.closure.remarks, BOX.remarks);
}

/* which step on an agreement a save takes: the signed copy given (the first, or a new one after a return), or the copy returned */
export const signsAgreement = (x0: any, x1: any) => !!x1.signed && (!x0.signed || (!!x0.returned && canon(x1.signed) !== canon(x0.signed)));
export const returnsAgreement = (x0: any, x1: any) => !!x1.returned && !x0.returned && !x1.executed;

/* one step, as this Sub-component checks it */
export function act(c: Ctx, name: ActionName): Result {
  const own = (R(c.old).actions || {})[name], b = ACTIONS[name];
  return own ? own(c, b) : b(c);
}

/* the record after the step must be the record before it with only that step's change */
export function expect(c: Ctx, E: any) { if (canon(clean(E)) !== canon(clean(c.L1))) no(M.notStep); }
/* the history line the step writes (one line), and its remarks: a text, or a test */
export function lineIs(c: Ctx, actions: string[] | null, remarks?: string | ((r: string) => boolean)) {
  if (actions === null) { if (c.lines.length) no(M.notStep); return; }
  if (c.lines.length !== 1 || !c.line || !actions.some(a => sameText(c.old, a, c.line.action, 'action'))) no(M.notStep);
  if (remarks == null) return;
  const r = String(c.line.remarks || '');
  if (typeof remarks === 'function' ? !remarks(r) : !sameText(c.old, String(remarks ?? ''), r)) no(M.notStep);
}
/* the name the screens write on a line or entry: the signed-in person's (v2 who(), v3 sess().name), as stored (cleaned) */
export const myName = (c: { who: Who }) => cleanText(String((c.who.account as any)?.name ?? ''));
/* an entry of a claim's or request's trail, as v2's tr() writes it (v2-layer 4645): what, remarks, by, role and at,
   in the signed-in person's name. needRemarks: the box must not be empty, with the step's own words when given */
export function trailOk(c: Ctx, t: any, what?: string | RegExp, needRemarks: boolean | Pair = false) {
  if (!keysAre(t, ['what', 'remarks', 'by', 'role', 'at']) || t.role !== c.role || typeof t.remarks !== 'string' || t.by !== myName(c)) no(M.notStep);
  fresh(t.at);
  if (what && !(typeof what === 'string' ? sameText(c.old, what, t.what) : what.test(String(t.what || '')))) no(M.notStep);
  if (needRemarks && !txt(t.remarks)) no(needRemarks === true ? M.remarks : needRemarks);
}
export function file(c: Ctx, f: any) {
  const kept = (x: any) => !!x && typeof x === 'object' && typeof x.k === 'string' && /^kf[a-z0-9]+$/.test(x.k);
  if (!kept(f)) no(M.fileMissing);
  c.need.files.push(f);
  /* a box may hold more than one file (the owner, 24 December 2026): the others are in `more`, each a file the server
     kept, checked in the same way (sync.ts) */
  if (f.more === undefined) return;
  if (!Array.isArray(f.more) || !f.more.length || f.more.length >= MAX_FILES) no(M.notStep);
  f.more.forEach((x: any) => {
    if (!keysAre(x, ['name', 'size', 'at', 'k']) || !kept(x)) no(M.fileMissing);
    fresh(x.at); c.need.files.push(x);
  });
  if (new Set([f, ...f.more].map((x: any) => x.k)).size !== f.more.length + 1) no(M.notStep);
}
export const MAX_FILES = 10;                                      /* in one box */
/* the entry of a box's first file, without the others: its own keys are checked by each Sub-component */
export const firstFile = (f: any) => { if (!f || typeof f !== 'object' || Array.isArray(f)) return f; const { more, ...x } = f; return x; };
export const isApplicant = (c: Ctx) => c.who.kind === 'applicant' || no(M.applicant);
export const atDesk = (c: Ctx, d: string) => (c.who.kind === 'official' && c.desk === d);
export const lettersDesk = (c: Ctx) => atDesk(c, 'letters') || only('letters');
/* a letter is uploaded by the AMC (the Decision desk) or by the Department's Letters and releases desk (the owner, 23 December 2026) */
export const letterDesk = (c: Ctx) => atDesk(c, 'letters') || atDesk(c, 'decision') || no(M.letterDesk);
export const SERVER_DESK: Record<string, string> = { letters: 'letters', verify: 'verify', committee: 'appraisal', amc: 'decision' };
export const deskOf = (role: string) => (role === 'department' ? 'letters' : role === 'pma' ? 'verify' : /^sec_/.test(role || '') ? 'committee' : role === 'amc' ? 'amc' : null);
/* the person holds the desk a claim or request is at (v3 IS, by desk) */
export const holds = (c: Ctx, role: string) => { const d = deskOf(role); if (!d) no(M.state); if (!atDesk(c, SERVER_DESK[d as string])) only(d as string); };
export const sumPositive = (c: Ctx) => { const s = h(c.old).sanctioned(c.old); if (!(s != null && s > 0)) no(noSum(c.old.code)); return s as number; };
export const accepted = (app: any) => { const ph = h(app).phase(app); return app.life.letters.length > 0 && ph && ph.key !== 'accept'; };
/* which entry of a list, or key of a map, one step changed (exactly one) */
export const changedIndex = (a: any[], b: any[]) => {
  const ch = a.map((_x: any, i: number) => i).filter((i: number) => canon(a[i]) !== canon(b[i])); if (ch.length !== 1) no(M.notStep);
  const x = b[ch[0]]; if (!x || typeof x !== 'object' || Array.isArray(x)) no(M.notStep);
  return ch[0];
};
export const changedKey = (a: any, b: any) => { const ks = [...new Set([...Object.keys(a || {}), ...Object.keys(b || {})])].filter(k => canon((a || {})[k]) !== canon((b || {})[k])); if (ks.length !== 1) no(M.notStep); return ks[0]; };

/* ---------------- letters ----------------
   The portal writes no letters. The signed letter is uploaded as a file, with its number and its date as they stand on it. */
const ISSUED = (kind: string) => `${kind} issued by the Department, for and on behalf of the President of India`;
function signed(c: Ctx, x: any, kind: string) {
  if (!x || typeof x !== 'object' || !x.file) no(M.letterFile);
  if (!keysAre(x, ['kind', 'no', 'date', 'at', 'by', 'file', 'note']) || !sameText(c.old, x.kind, kind) || x.note !== '' || x.by !== myName(c)) no(M.notStep);
  /* Option A: the signed government PDF alone is uploaded; number and date are optional (kept for older records) */
  if (typeof x.no !== 'string') no(M.notStep);
  if (x.no) boxed(x.no, BOX.ref);
  if (typeof x.date !== 'string') no(M.notStep);
  if (x.date && (!isDay(x.date) || x.date > latestToday())) no(M.date);
  if (!keysAre(x.file, ['name', 'size', 'at', 'k']) || typeof x.file.name !== 'string' || typeof x.file.size !== 'number') no(M.fileMissing);
  fresh(x.file.at); file(c, x.file);
  (c.need.pdf = c.need.pdf || []).push(x.file.k);                /* its content is a PDF, whatever its name says (sync.ts) */
}
/* an entry of before 23 December 2026 has no file: the signed letter is added to it once, and its time of issue stays */
function letterFile(c: Ctx): Result {
  const { old, L0, L1 } = c;
  letterDesk(c);
  const k = changedIndex(L0.letters, L1.letters), was = L0.letters[k], x = L1.letters[k], l = h(old).letters(old)[k];
  if (!l || !was || was.file) no(M.state);
  signed(c, x, l.kind);
  if (x.at !== was.at) no(M.notStep);
  const E = clone(L0); E.letters[k] = x;
  expect(c, E);
  lineIs(c, [ISSUED(l.kind)], x.no);
  return { name: 'letter file', top: [] };
}
function issue(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  letterDesk(c);
  const k = L0.letters.length, l = H.letters(old)[k], ph = H.phase(old);
  if (!Array.isArray(L1.letters) || L1.letters.length !== k + 1 || !l || !ph || ph.key !== 'issue' || ph.letter !== k) no(M.state);
  if ((/Sanction/i.test(l.kind) || (old.code === '1.2' && /Approval Letter/i.test(l.kind)))) sumPositive(c);
  if (old.code === '1.1' && needAlter(old) && /Sanction Order/i.test(l.kind)) no(M.alterFirst);
  const x = L1.letters[k];
  signed(c, x, l.kind);
  fresh(x.at);
  const E = clone(L0); E.letters[k] = x;
  if (k === 0) { fresh(L1.started); E.started = L1.started; }
  expect(c, E);
  lineIs(c, [ISSUED(l.kind)], x.no);
  /* 1.1: the name of the designated zone, optional, and unique on the register (13.1) */
  const top: string[] = [];
  if (old.code === '1.1' && k === 0 && canon(old.zoneName) !== canon(c.rec.zoneName)) {
    const z = c.rec.zoneName;
    /* the box takes 120 characters, trimmed (v3-layer 3890, 3940) */
    if (typeof z !== 'string' || !z || z !== z.trim() || z.length > 120) no(M.notStep);
    c.need.zone = z.trim();
    top.push('zoneName');
  }
  return { name: 'issue', top };
}
function accept(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  isApplicant(c);
  const ph = H.phase(old); if (!ph || ph.key !== 'accept' || L0.accepted) no(M.state);
  const d = H.due(old), ext = extendedTo(L0);
  if (ext ? dayOverEverywhere(ext) : d && passedEverywhere(d) && !approvedRequest(L0, MORE_TIME)) no(M.overAccept);
  const x = L1.accepted;
  if (!keysAre(x, ['at', 'by', 'file'])) no(M.notStep);
  fresh(x.at); if (x.file) file(c, x.file);
  expect(c, { ...clone(L0), accepted: x });
  lineIs(c, [`${H.letters(old)[0].kind} accepted by the applicant`]);
  return { name: 'accept', top: [] };
}
function lapse(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  lettersDesk(c);
  const ext = extendedTo(L0);
  if (!ext && approvedRequest(L0, MORE_TIME)) no(M.extended);
  const d = H.due(old);
  if (!(H.acceptance(old) && !L0.accepted && L0.letters[0] && (ext ? dayOverSomewhere(ext) : d && passedSomewhere(d)))) no(M.lapseEarly);
  const x = L1.lapsed;
  if (!keysAre(x, ['at', 'by', 'remarks']) || !txt(x.remarks)) no(M.remarks);
  fresh(x.at);
  expect(c, { ...clone(L0), lapsed: x });
  lineIs(c, [`${H.letters(old)[0].kind} lapsed: not accepted within the period`], x.remarks);
  return { name: 'lapse', top: [] };
}
/* The applicant uploads the signed copy; the Letters desk records its execution, or returns the copy with a remark. After a
   return the applicant uploads another one, and the returned copy stays on the record with its remark, in `earlier`. Once
   the execution is recorded nothing changes any more. */
function agreementStep(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  const k = changedKey(L0.agreements, L1.agreements), g = H.agreements(old)[+k], x0 = (L0.agreements || {})[k] || {}, x1 = (L1.agreements || {})[k] || {};
  const E = clone(L0);
  if (signsAgreement(x0, x1)) {
    isApplicant(c);
    if (!(g && accepted(old))) no(M.state);
    file(c, x1.signed);
    E.agreements[k] = x0.returned ? { signed: x1.signed, earlier: [...(x0.earlier || []), { signed: x0.signed, returned: x0.returned }] } : { ...x0, signed: x1.signed };
    expect(c, E); lineIs(c, [`Signed agreement uploaded: ${g.name}`]);
    return { name: 'agreement signed', top: [] };
  }
  lettersDesk(c);
  if (!g || !x0.signed || x0.returned || x0.executed) no(M.state);
  if (returnsAgreement(x0, x1)) {
    const r = x1.returned; if (!keysAre(r, ['by', 'at', 'remarks']) || r.by !== myName(c)) no(M.notStep); if (!txt(r.remarks)) no(M.agrWrong); fresh(r.at);
    E.agreements[k] = { ...x0, returned: r };
    expect(c, E); lineIs(c, [`Signed agreement returned to the applicant: ${g.name}`], r.remarks);
    return { name: 'agreement returned', top: [] };
  }
  if (!x1.executed) no(M.state);
  const e = x1.executed;
  if (!keysAre(e, ['ref', 'date', 'by']) || !txt(e.ref)) no(M.notStep);
  if (!isDay(e.date) || e.date > latestToday()) no(M.date);
  E.agreements[k] = { ...x0, executed: e };
  expect(c, E); lineIs(c, [`Agreement executed: ${g.name}`], e.ref);
  return { name: 'agreement executed', top: [] };
}

/* ---------------- conditions precedent ---------------- */
function cpStep(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  const k = changedKey(L0.cps, L1.cps), cp = H.cps(old)[+k], x0 = (L0.cps || {})[k] || {}, x1 = (L1.cps || {})[k] || {};
  if (!cp) no(M.state);
  const E = clone(L0);
  if (x1.evidence && (!x0.evidence || x0.returned)) {
    isApplicant(c);
    if (!accepted(old)) no(M.state);
    if (old.code === '1.1' && !soIssued(old)) no(M.cpAfterSO);
    if (!keysAre(x1, ['evidence'])) no(M.notStep);
    file(c, x1.evidence);
    E.cps[k] = { evidence: x1.evidence };
    expect(c, E); lineIs(c, ['Evidence uploaded for a condition precedent'], cp.text);
    return { name: 'condition evidence', top: [] };
  }
  /* an applicant's change of evidence that is not due (v3-layer 3961) */
  if (c.who.kind === 'applicant' && x1.evidence && canon(x1.evidence) !== canon(x0.evidence)) no(M.state);
  lettersDesk(c);
  if (!x0.evidence || x0.returned || x0.verified) no(M.state);
  if (x1.verified && !x1.returned) {
    const v = x1.verified; if (!keysAre(v, ['by', 'at', 'remarks'])) no(M.notStep); fresh(v.at);
    E.cps[k] = { ...x0, verified: v };
    expect(c, E); lineIs(c, ['Condition precedent verified'], cp.text);
    return { name: 'condition verified', top: [] };
  }
  const r = x1.returned; if (!keysAre(r, ['by', 'at', 'remarks'])) no(M.notStep); if (!txt(r.remarks)) no(M.missing); fresh(r.at);
  E.cps[k] = { ...x0, returned: r };
  expect(c, E); lineIs(c, ['Evidence returned to the applicant'], r.remarks);
  return { name: 'condition returned', top: [] };
}

/* ---------------- claims and releases ---------------- */
function claimStep(c: Ctx): Result {
  const { L0, L1 } = c;
  if (!Array.isArray(L1.claims)) no(M.notStep);
  if (L1.claims.length === L0.claims.length + 1 && canon(L1.claims.slice(0, -1)) === canon(L0.claims)) return act(c, 'fileClaim');
  if (L1.claims.length !== L0.claims.length) no(M.notStep);
  return act(c, 'claimMove');
}
/* a claim moves on: forwarded, admitted, returned, rejected, answered or released */
function claimMove(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i], c1 = L1.claims[i];
  if (!c1 || typeof c1 !== 'object' || c1.id !== c0.id) no(M.notStep);
  const E = clone(L0), e = E.claims[i];
  const withdrawn = approvedRequest(L0, WITHDRAWN);
  const newTrail = () => { if (!Array.isArray(c1.trail) || c1.trail.length !== (c0.trail || []).length + 1) no(M.notStep); return c1.trail[c1.trail.length - 1]; };
  const sum = () => sumPositive(c);
  const waiting = (except: string | null) => sumOf(L0.claims.filter((x: any) => x.status === 'approved' && !x.release && x.id !== except), x => x.approved);

  if (c0.status === 'review' && c1.status === 'review' && c1.at === c0.at + 1) {          /* verified; forwarded */
    if (withdrawn) no(M.withdrawn);
    holds(c, c0.chain[c0.at]); sum();
    if (c0.at >= c0.chain.length - 1) no(M.state);
    const t = newTrail(); trailOk(c, t, /^Verified; forwarded to the /);
    e.at = c0.at + 1; e.trail.push(t); expect(c, E); lineIs(c, null);
    return { name: 'claim forwarded', top: [] };
  }
  if (c0.status === 'review' && c1.status === 'approved') {                              /* admitted */
    if (withdrawn) no(M.withdrawn);
    holds(c, c0.chain[c0.at]); const s = sum();
    if (c0.at !== c0.chain.length - 1) no(M.state);
    const a = c1.approved;
    if (!amountOk(a)) no(M.admitZero);
    overYear(c, a);
    if (a > +c0.amount + EPS) no(M.admitOver);
    const b = balanceOf(old.code);
    if (a > s - H.released(old) - waiting(c0.id) + EPS) no([`The amount admitted is more than the balance of the ${b[0]}.`, `स्वीकार्य राशि ${b[1]} के शेष से अधिक है।`]);
    const t = newTrail(); trailOk(c, t, new RegExp('^Approved for '), a < +c0.amount - EPS && M.reduced);
    if (!H.withRs(a, r => `Approved for ${r}`).includes(t.what)) no(M.notStep);
    e.approved = a; e.status = 'approved'; e.trail.push(t); expect(c, E);
    lineIs(c, H.withRs(a, r => `${c0.label} approved for ${r}`), String(t.remarks || ''));
    return { name: 'claim admitted', top: [] };
  }
  if (c0.status === 'review' && (c1.status === 'returned' || c1.status === 'rejected')) {
    holds(c, c0.chain[c0.at]);
    const back = c1.status === 'returned', t = newTrail();
    trailOk(c, t, back ? 'Returned to the claimant' : 'Rejected', back ? M.needed : M.reasons);
    e.status = c1.status; e.trail.push(t); expect(c, E);
    lineIs(c, [back ? `${c0.label} returned to the claimant` : `${c0.label} rejected`], String(t.remarks));
    return { name: back ? 'claim returned' : 'claim rejected', top: [] };
  }
  if (c0.status === 'returned' && c1.status === 'review') {                              /* the claimant answers */
    isApplicant(c);
    if (withdrawn) no(M.withdrawn);
    const t = newTrail(); trailOk(c, t, 'Resubmitted by the claimant', M.response);
    const d0 = c0.docs || [], d1 = c1.docs || [];
    if (d1.length === d0.length + 1) { const f = d1[d1.length - 1]; if (!f || f.label !== 'Response') no(M.notStep); file(c, f); e.docs.push(f); }
    else if (d1.length !== d0.length) no(M.notStep);
    e.status = 'review'; e.at = 0; e.trail.push(t); expect(c, E);
    lineIs(c, [`${c0.label} resubmitted`]);
    return { name: 'claim resubmitted', top: [] };
  }
  if (c0.status === 'approved' && c1.status === 'released') {                            /* released */
    lettersDesk(c); const s = sum();
    if (withdrawn) no(M.withdrawn);
    if (c0.release) no(M.notAwaiting);
    const ls = H.letters(old);
    if (!ls.length || !ls.every((_l: any, j: number) => L0.letters[j])) no(M.lettersFirst);
    if (H.acceptance(old) && !L0.accepted) no(M.acceptFirst);
    if (!H.agrDone(old) || !H.cpsDone(old)) no(M.cpsFirst);
    const r = c1.release;
    if (!keysAre(r, ['pfms', 'date', 'amount', 'by', 'at'])) no(M.notStep);
    if (typeof r.pfms !== 'string' || norm(r.pfms).length < 4) no(M.pfms);
    if ((c.need.takenPfms || []).includes(norm(r.pfms))) no(M.pfmsTaken);
    if (!isDay(r.date) || r.date > latestToday()) no(M.date);
    /* not before the day of the claim, on the same computer (v3-layer 4003-4004) */
    if (!someZone(o => r.date <= dayAt(Date.now(), o) && r.date >= dayAt(c0.on, o))) no(M.beforeClaim);
    if (!amountOk(r.amount)) no(M.amount);
    const b = balanceOf(old.code);
    if (r.amount > Math.min(+c0.approved || 0, s - H.released(old)) + EPS) no([`The release cannot be more than the amount admitted or the balance of the ${b[0]}.`, `जारी राशि स्वीकार्य राशि या ${b[1]} के शेष से अधिक नहीं हो सकती।`]);
    fresh(r.at);
    const t = newTrail(); trailOk(c, t);
    if (!H.withRs(r.amount, x => `Released ${x} through PFMS`).includes(t.what) || t.remarks !== r.pfms) no(M.notStep);
    c.need.pfms = norm(r.pfms);
    e.release = r; e.status = 'released'; e.trail.push(t); expect(c, E);
    lineIs(c, H.withRs(r.amount, x => `${c0.label}: ${x} released through PFMS`), r.pfms);
    return { name: 'release', top: [] };
  }
  return no(M.notStep);
}
/* Turnover Linked Support: an annual amount is at most 5% of the eligible investment (11.6, 13.1) */
export function overYear(c: Ctx, v: number) {
  const inv = +((c.old.values || {}).invest) || 0;
  if (c.old.code !== '1.3' || !(inv > 0)) return;
  const cap = inv * 0.05;
  if (v > cap + EPS) no([`An annual amount cannot be more than 5% of the eligible investment, here ${fmt(cap)} (paras 11.6 and 13.1).`, `वार्षिक राशि पात्र निवेश के 5%, यहां ${fmt(cap)}, से अधिक नहीं हो सकती।`]);
}
/* the first instalment is asked for once the agreements are executed and the conditions precedent verified (1.4: 18.4, 27.4(i);
   2.3: 30.1, 30.3(i); 1.1: 14.2). A request made before 24 December 2026 goes on; its release still waits for both */
export function firstInstalment(old: any, nx: any) {
  const H = h(old);
  if (H.claimsSpec(old).kind === 'instalment' && !nx.n && !(H.agrDone(old) && H.cpsDone(old))) no(M.firstLater);
}
function fileClaim(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  isApplicant(c);
  if (approvedRequest(L0, WITHDRAWN)) no(M.withdrawn);
  if ((H.phase(old) || {}).key !== 'impl') no(M.claimsLater);
  const nx = H.nextClaim(old); if (!nx) no(M.state);
  firstInstalment(old, nx);
  const s = sumPositive(c);
  const cl = L1.claims[L1.claims.length - 1], spec = H.claimsSpec(old);
  if (!keysAre(cl, ['id', 'n', 'label', 'fy', 'amount', 'utilised', 'fields', 'docs', 'on', 'chain', 'at', 'status', 'trail'])) no(M.notStep);
  if (cl.id !== seq(L0.claims, 'CL') || cl.n !== nx.n || !sameText(old, cl.label, nx.label) || cl.at !== 0 || cl.status !== 'review') no(M.notStep);
  if (!amountOk(cl.amount)) no(M.amount);
  overYear(c, cl.amount);
  const balance = s - H.released(old) - sumOf(L0.claims.filter((x: any) => x.status === 'approved' && !x.release), x => x.approved);
  if (cl.amount > balance + EPS) no([`The amount claimed is more than the balance of ${fmt(Math.max(0, balance))}.`, `दावे की राशि शेष ${fmt(Math.max(0, balance))} से अधिक है।`]);
  if (nx.spec && nx.spec.share != null && cl.amount > s * nx.spec.share / 100 + EPS) no([`The amount claimed is more than this instalment's share of ${nx.spec.share}%.`, `दावे की राशि इस किस्त के ${nx.spec.share}% हिस्से से अधिक है।`]);
  if (nx.annual) {
    const y = parseInt(cl.fy, 10), current = fyOf(latestToday());
    if (!(y <= current)) no(M.futureFy);
    if (L0.claims.some((x: any) => x.status !== 'rejected' && x.fy === cl.fy)) no(M.fyTaken);
  } else if (cl.fy != null) no(M.notStep);
  /* the 70% utilisation of earlier releases, where the chapter asks for it */
  const util = spec.kind === 'instalment' && nx.n > 0 && !(nx.spec && nx.spec.head && nx.spec.first) && /70\s*%|seventy per/i.test(JSON.stringify(spec));
  if (util) {
    if (!(typeof cl.utilised === 'number' && cl.utilised >= 0)) no(['Enter the amount utilised from earlier releases.', 'पिछली किस्तों में से उपयोग की गई राशि दर्ज करें।']);
    if (cl.utilised < 0.7 * H.released(old) - 1e-9) no([`At least 70% of the ${fmt(H.released(old))} released so far must be utilised before the next instalment.`, `अगली किस्त से पहले अब तक जारी ${fmt(H.released(old))} का कम से कम 70% उपयोग होना चाहिए।`]);
  } else if (cl.utilised != null) no(M.notStep);
  if (spec.fields && spec.fields.length) fieldsOk(spec.fields, cl.fields); else if (cl.fields != null) no(M.notStep);
  claimDocsOk(c, cl, nx);
  fresh(cl.on);
  if (canon(cl.chain) !== canon(H.claimChain(old, nx))) no(M.notStep);
  if (!Array.isArray(cl.trail) || cl.trail.length !== 1) no(M.notStep);
  trailOk(c, cl.trail[0], 'Filed by the claimant');
  expect(c, { ...clone(L0), claims: [...L0.claims, cl] });
  lineIs(c, H.withRs(cl.amount, r => `${nx.label}${cl.fy ? ' for FY ' + cl.fy : ''} filed: ${r}`));
  return { name: 'claim filed', top: [] };
}
/* the claim's documents: one box for each, in order, labelled with its name; the ones needed are there */
export function claimDocsOk(c: Ctx, cl: any, nx: any) {
  const H = h(c.old), want = H.claimDocs(c.old, nx);
  if (!Array.isArray(cl.docs) || cl.docs.length !== want.length) no(M.notStep);
  want.forEach((d: any, i: number) => {
    const f = cl.docs[i];
    if (f) { if (!sameText(c.old, f.label, d.name)) no(M.notStep); file(c, f); }
    else if (H.docNeeded(c.old, d, cl, c.L0)) no([`Upload: ${d.name}.`, `अपलोड करें: ${d.name}।`]);
  });
}
/* what a form on the record holds: only its own fields, with the required ones given (fields shown only on another
   answer are left to the screens) */
export function fieldsOk(spec: any[], values: any) {
  if (!values || typeof values !== 'object' || Array.isArray(values)) no(M.notStep);
  const ids = spec.map(f => f.id);
  if (Object.keys(values).some(k => !ids.includes(k))) no(M.notStep);
  for (const f of spec) {
    if (!f.required || f.showIf) continue;
    const v = values[f.id];
    if (v == null || v === '' || (Array.isArray(v) && !v.length)) no(M.notStep);
    if (f.type === 'number' && (typeof v !== 'number' || !isFinite(v) || (f.min != null && v < f.min) || (f.max != null && v > f.max))) no(M.notStep);
  }
}

/* ---------------- reports and inspections ---------------- */
function reportStep(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  if (!Array.isArray(L1.reports)) no(M.notStep);
  if (L1.reports.length === L0.reports.length + 1 && canon(L1.reports.slice(0, -1)) === canon(L0.reports)) {
    isApplicant(c);
    if ((H.phase(old) || {}).key !== 'impl') no(M.state);
    const x = L1.reports[L1.reports.length - 1];
    if (!keysAre(x, ['id', 'name', 'period', 'summary', 'file', 'at', 'by']) || x.id !== seq(L0.reports, 'PR') || !H.reportsSpec(old).some((r: any) => sameText(old, r.name, x.name))) no(M.notStep);
    /* 1.1's screens: an additional zone reports under its Approval Letter (12.4); a supported zone under its Sanction
       Order once there is one, and on its project indicators */
    if (old.code === '1.1') {
      const drop = additional(old) ? /^(Reporting obligations set in the Sanction Order|Project indicator report)/
        : soIssued(old) ? /^Reports under the Approval Letter/ : /^(Reporting obligations set in the Sanction Order|Reports under the Approval Letter)/;
      if (drop.test(x.name)) no(M.notAvail);
    }
    if (!txt(x.period) || !txt(x.summary)) no(M.notStep);
    file(c, x.file); fresh(x.at);
    expect(c, { ...clone(L0), reports: L1.reports });
    lineIs(c, [`${x.name} submitted for ${x.period}`]);
    return { name: 'report', top: [] };
  }
  if (!(atDesk(c, 'letters') || atDesk(c, 'verify'))) only('verify');
  if (L1.reports.length !== L0.reports.length) no(M.notStep);
  const i = changedIndex(L0.reports, L1.reports), x0 = L0.reports[i], x1 = L1.reports[i];
  if (x0.review) no(M.state);
  const r = x1.review; if (!keysAre(r, ['by', 'role', 'at', 'remarks']) || r.role !== c.role) no(M.notStep); fresh(r.at);
  const E = clone(L0); E.reports[i] = { ...x0, review: r };
  expect(c, E); lineIs(c, [`${x0.name}, ${x0.period}: reviewed`], String(r.remarks || ''));
  return { name: 'report reviewed', top: [] };
}
function inspection(c: Ctx): Result {
  const { L0, L1 } = c;
  if (!(atDesk(c, 'letters') || atDesk(c, 'verify'))) only('verify');
  if (!Array.isArray(L1.inspections) || L1.inspections.length !== L0.inspections.length + 1) no(M.notStep);
  const x = L1.inspections[L1.inspections.length - 1];
  if (!keysAre(x, ['date', 'findings', 'file', 'by', 'role', 'at']) || x.role !== c.role || !txt(x.findings)) no(M.notStep);
  if (!isDay(x.date) || x.date > latestToday()) no(M.date);
  if (x.file) file(c, x.file);
  fresh(x.at);
  expect(c, { ...clone(L0), inspections: [...L0.inspections, x] });
  lineIs(c, ['Inspection recorded'], x.findings);
  return { name: 'inspection', top: [] };
}

/* ---------------- requests (changes, and 1.1's Clause 25 assistance) ---------------- */
function requestStep(c: Ctx): Result {
  const { old, L0, L1, rec } = c, H = h(old);
  const R0 = L0.requests || [], R1 = L1.requests;
  if (!Array.isArray(R1)) no(M.notStep);
  if (R1.length === R0.length + 1 && canon(R1.slice(0, -1)) === canon(R0)) {
    isApplicant(c);
    if (!L0.letters.length) no(M.state);
    const q = R1[R1.length - 1], d = H.changeKinds(old).find((k: any) => sameText(old, k.kind, q && q.kind));
    if (q && isC25(q.kind) && additional(old)) no(M.addNoMoney);
    if (q && isC25(q.kind) && (L0.assist25 || R0.some((x: any) => isC25(x.kind) && x.status === 'review'))) no(M.c25Asked);
    if (!d) no(M.notStep);
    /* 1.1's screens offer an extension of time only once there is a Sanction Order (29.1), and no diversion of assets
       for an additional zone, which has none supported (12.3) */
    if (old.code === '1.1' && ((d.kind === 'Extension of time' && (additional(old) || !soIssued(old))) || (d.kind === 'Diversion, transfer or disposal of assets' && additional(old)))) no(M.notAvail);
    if (isC25(d.kind) && additional(old)) no(M.addNoMoney);
    if (isC25(d.kind) && (L0.assist25 || R0.some((x: any) => isC25(x.kind) && x.status === 'review'))) no(M.c25Asked);
    if (!keysAre(q, ['id', 'kind', 'para', 'spec', 'fields', 'file', 'at0', 'chain', 'at', 'status', 'trail']) || q.id !== seq(R0, 'RQ') || q.at !== 0 || q.status !== 'review') no(M.notStep);
    const fields = d.fields && d.fields.length ? d.fields : [{ id: 'detail', type: 'textarea', required: true }];
    if (!Array.isArray(q.spec) || q.spec.some((f: any) => !f || typeof f !== 'object') || canon(q.spec.map((f: any) => f.id)) !== canon(fields.map((f: any) => f.id))) no(M.notStep);
    fieldsOk(fields, q.fields);
    const appr = roleOf(d.approver || 'AMC'), chain = d.chain ? d.chain.slice() : d.c25 ? ['department', 'sec_incentives', 'amc'] : appr === 'department' ? ['department'] : ['department', appr];
    if (canon(q.chain) !== canon(chain)) no(M.notStep);
    if (old.code === '1.1' && d.c25 && !q.file) no(M.dpr);
    if (q.file) file(c, q.file);
    fresh(q.at0);
    if (!Array.isArray(q.trail) || q.trail.length !== 1) no(M.notStep);
    trailOk(c, q.trail[0], 'Submitted by the applicant');
    expect(c, { ...clone(L0), requests: R1 });
    lineIs(c, [`Request made: ${d.kind}`]);
    return { name: 'request', top: [] };
  }
  if (R1.length !== R0.length) no(M.notStep);
  const i = changedIndex(R0, R1), q0 = R0[i], q1 = R1[i];
  if (q0.status !== 'review' || q1.id !== q0.id) no(M.state);
  holds(c, q0.chain[q0.at]);
  const last = q0.at === q0.chain.length - 1;
  if (!Array.isArray(q1.trail) || q1.trail.length !== q0.trail.length + 1) no(M.notStep);
  const t = q1.trail[q1.trail.length - 1];
  const E = clone(L0), e = E.requests[i], top: string[] = [];
  e.trail.push(t);
  const declined = q1.status === 'declined' || q1.status === 'returned';
  if (declined) {
    if (q1.status !== (last ? 'declined' : 'returned')) no(M.notStep);
    trailOk(c, t, last ? 'Declined' : 'Returned to the applicant', M.reasons);
    e.status = q1.status; expect(c, E);
    lineIs(c, [`Request ${q1.status}: ${q0.kind}`], String(t.remarks));
    return { name: 'request ' + q1.status, top };
  }
  if (!last) {
    if (q1.status !== 'review' || q1.at !== q0.at + 1) no(M.notStep);
    trailOk(c, t, /^Examined; forwarded to the /);
    e.at = q0.at + 1; expect(c, E); lineIs(c, null);
    return { name: 'request forwarded', top };
  }
  if (q1.status !== 'approved') no(M.notStep);
  trailOk(c, t, 'Approved');
  e.status = 'approved';
  /* an extension of the acceptance period runs to the date the last desk enters with its approval (23.2): after the
     present last day (the one the Sanction Order gives, or an earlier extension's), and not before today on its
     computer; the lapse can then be recorded once that day is over */
  if (MORE_TIME.test(String(q0.kind))) {
    const u = L1.acceptUntil, before = extendedTo(L0), due = H.due(old);
    if (!keysAre(u, ['date', 'at', 'by']) || u.by !== myName(c)) no(M.notStep);
    if (!isDay(u.date) || dayOverEverywhere(u.date)) no(M.untilDate);
    if (before ? u.date <= before : due && !someZone(o => u.date > dayAt(due, o))) no(M.untilDate);
    fresh(u.at);
    E.acceptUntil = u;
  }
  if (isC25(q0.kind)) {
    if (L0.assist25) no(M.c25Done);
    const a = (L1.assist25 || {}).amount, cost = rec.eligibleCost25;
    if (!keysAre(L1.assist25, ['at', 'by', 'amount']) || !amountOk(a)) no(M.amount);
    if (!(typeof cost === 'number' && cost > 0) || a > cost * 0.6 + EPS) no(M.c25Cap);
    fresh(L1.assist25.at);
    E.assist25 = L1.assist25; E.amount = a;
    if (rec.assist !== a || rec.assistUnit !== 'Cr') no(M.notStep);
    top.push('assist', 'assistUnit', 'eligibleCost25');
    /* the AMC altered the scope or cost: the revised statements come before the Sanction Order (14.1) */
    if (L1.alter14 != null) { if (!keysAre(L1.alter14, ['at', 'by'])) no(M.notStep); fresh(L1.alter14.at); E.alter14 = L1.alter14; }
  }
  /* an approved withdrawal closes the claims still open, so none is paid and the project can be closed */
  if (WITHDRAWN.test(q0.kind) || CLAIM_BACK.test(q0.kind)) E.claims.forEach((cl: any, j: number) => {
    if (['review', 'returned', 'approved'].includes(cl.status) && !cl.release) {
      const tt = (L1.claims[j] || {}).trail; const w = Array.isArray(tt) ? tt[tt.length - 1] : null;
      trailOk(c, w, 'Rejected');
      if (!sameText(old, w.remarks, `Withdrawn: ${q0.kind} approved`)) no(M.notStep);
      cl.status = 'rejected'; cl.trail = cl.trail || []; cl.trail.push(w);
    }
  });
  expect(c, E);
  lineIs(c, [`Request approved: ${q0.kind}`], String(t.remarks || ''));
  return { name: 'request approved', top };
}

/* ---------------- recoveries and refunds ---------------- */
function recoveryStep(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  const R0 = L0.recoveries || [], R1 = L1.recoveries;
  if (!Array.isArray(R1)) no(M.notStep);
  if (R1.length === R0.length + 1 && canon(R1.slice(0, -1)) === canon(R0)) {
    lettersDesk(c); sumPositive(c);
    const x = R1[R1.length - 1];
    if (!keysAre(x, ['id', 'trigger', 'consequence', 'amount', 'by_date', 'note', 'at', 'by', 'status', ...(old.code === '1.2' && x.base ? ['base'] : [])]) || x.id !== seq(R0, 'RC') || x.status !== 'raised') no(M.notStep);
    const k = H.recoveryKinds(old).find((r: any) => sameText(old, r.trigger, x.trigger));
    if (!k || !sameText(old, k.consequence, x.consequence)) no(M.notStep);
    if (!amountOk(x.amount)) no(M.amount);
    const room = H.released(old) - sumOf(R0, r => r.amount);
    if (x.amount > room + EPS) no([`A recovery cannot be more than the amount released and not already under recovery (${fmt(Math.max(0, room))}).`, `वसूली जारी की गई और अभी वसूली में न रखी गई राशि (${fmt(Math.max(0, room))}) से अधिक नहीं हो सकती।`]);
    if (!isDay(x.by_date)) no(M.refundBy);
    if (!txt(x.note)) no(M.details);
    fresh(x.at);
    expect(c, { ...clone(L0), recoveries: R1 });
    lineIs(c, H.withRs(x.amount, r => `Recovery of ${r} raised: ${k.trigger}`), x.note);
    return { name: 'recovery', top: [] };
  }
  if (R1.length !== R0.length) no(M.notStep);
  const i = changedIndex(R0, R1), x0 = R0[i], x1 = R1[i], E = clone(L0);
  if (x0.status === 'raised' && x1.status === 'refunded') {
    isApplicant(c);
    if (typeof x1.utr !== 'string' || norm(x1.utr).length < 4) no(M.utr);
    if ((c.need.takenUtr || []).includes(norm(x1.utr))) no(M.utrTaken);
    if (!isDay(x1.paid) || x1.paid > latestToday()) no(M.date);
    E.recoveries[i] = { ...x0, utr: x1.utr, paid: x1.paid, status: 'refunded' };
    expect(c, E);
    c.need.utr = norm(x1.utr);
    lineIs(c, H.withRs(x0.amount, r => `Refund of ${r} made`), x1.utr);
    return { name: 'refund', top: [] };
  }
  if (x0.status === 'refunded' && x1.status === 'confirmed') {
    lettersDesk(c);
    if (!keysAre(x1.confirmed, ['by', 'at'])) no(M.notStep); fresh(x1.confirmed.at);
    E.recoveries[i] = { ...x0, status: 'confirmed', confirmed: x1.confirmed };
    expect(c, E);
    lineIs(c, H.withRs(x0.amount, r => `Refund of ${r} received`));
    return { name: 'refund received', top: [] };
  }
  return no(M.state);
}

/* ---------------- completion and closure ---------------- */
function closureStep(c: Ctx): Result {
  const { old, L0, L1 } = c, H = h(old);
  const x = L1.closure;
  /* 1.1: the Department verifies completion and closes the project in one step (34.1) */
  if (old.code === '1.1') {
    if (L0.closure || !x) no(M.state);
    lettersDesk(c);
    if (!H.closable(old)) no(M.notAvail);
    if (x && !txt(x.remarks)) no(M.closeRemarks);
    if (H.openItems(L0)) no(M.open);
    if (!keysAre(x, ['at', 'by', 'docs', 'closedAt', 'remarks']) || !Array.isArray(x.docs) || x.docs.length) no(M.notStep);
    fresh(x.at); fresh(x.closedAt);
    expect(c, { ...clone(L0), closure: x });
    lineIs(c, ['Completion verified; project closed'], x.remarks);
    return { name: 'closed', top: [] };
  }
  if (!L0.closure) {
    isApplicant(c);
    if (!L0.letters.length || !H.closable(old)) no(M.state);
    if (H.openItems(L0)) no(M.open);
    if (!keysAre(x, ['docs', 'at', 'by']) || !Array.isArray(x.docs) || !x.docs.length) no(M.notStep);
    x.docs.forEach((f: any) => file(c, f));
    fresh(x.at);
    expect(c, { ...clone(L0), closure: x });
    lineIs(c, ['Completion documents submitted']);
    return { name: 'completion documents', top: [] };
  }
  lettersDesk(c);
  if (L0.closure.closedAt) no(M.closed);
  if (H.openItems(L0)) no(M.open);
  if (!x || !txt(x.remarks)) no(M.closeRemarks);
  fresh(x.closedAt);
  expect(c, { ...clone(L0), closure: { ...L0.closure, closedAt: x.closedAt, by: x.by, remarks: x.remarks } });
  lineIs(c, ['Completion verified; project closed'], x.remarks);
  return { name: 'closed', top: [] };
}

/* ---------------- 1.1: the revised statements before the Sanction Order (14.1) ---------------- */
function alter(c: Ctx): Result {
  const { old, L0, L1 } = c;
  if (old.code !== '1.1') no(M.notStep);
  if (c.who.kind !== 'applicant' || !needAlter(old)) no(M.notAvail);
  const files = (L1.alter14 || {}).files;
  if (!Array.isArray(files) || files.length !== 3) no(M.alterAll);
  files.forEach((f: any) => { file(c, f); fresh(f.at); });
  expect(c, { ...clone(L0), alter14: { ...L0.alter14, files } });
  lineIs(c, [ALTER_DONE, ALTER_DONE + ' (para 14.1)']);   /* the screen writes the clause number; both are the same step */
  return { name: 'revised statements', top: [] };
}

/* the shared steps; a Sub-component's own version gets these as `base` */
export const ACTIONS: Record<ActionName, Action> = {
  issue, accept, lapse, agreementStep, cpStep, claimStep, fileClaim, claimMove, reportStep, inspection, requestStep, recoveryStep, closureStep, alter
};
