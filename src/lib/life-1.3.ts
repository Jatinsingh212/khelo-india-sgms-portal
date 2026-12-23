/* Sub-component 1.3, Turnover Linked Support: the steps after approval, as Version 3's screens take them.
   The rules are Version 3's own: its 1.3 block (v3-layer 8279-8904), that is its settings for 1.3 as the page loads
   (8324-8507), which claim documents an answer calls for (8555-8569), its policy wrapper (8571-8609), the closing
   step (8611-8613) and its screens (8704-8853); window.v3Spec for 1.3 (v3-head 49-54); over v2's after-approval engine
   (v2-layer 4284-4740) and v3's policy (v3-layer 3895-4057). "v2" and "v3" below are those two files.

   After approval a 1.3 application has one letter, the Approval Letter, which the applicant accepts (23.2), and one
   condition precedent: the undertaking, uploaded by the applicant and verified by the Department's Letters and
   releases desk before any release. The applicant then files one annual claim for each of the 5 Performance Years that
   follow the first year of the Investment Period (14.2, 14.3), on a short form whose answers decide the documents and
   hold the limits of 13.1. A claim goes to the PMA's verification desk, then the Letters desk, then the Decision desk,
   which admits it; for a brownfield project the PMA records, as it forwards the first claim, that the baseline has been
   verified (12.9). The Letters desk records the release through PFMS. Reports, inspections, requests and recoveries
   are the shared engine's, on 1.3's own request types and recovery grounds. Closing is one step of the Letters desk,
   once an incentive has been released; no completion documents are asked of the applicant (30.1).

   v3's rewording of 1.3's history ("Approval Letter", the Performance Year in a claim's line) and its repair of older
   records are in v3words.ts, which sync.ts applies to both sides of every save. */
import { canon } from './canon';
import { clean } from './clean';
import { Refused } from './http';
import { pyList } from './v3words';
import {
  register, h, S, M, no, clone, keysAre, sameText, expect, lineIs, fresh, lettersDesk, changedIndex, changedKey, txt,
  atDesk, isDay, latestToday, WITHDRAWN, CLAIM_BACK,
  type Pair, type Ctx, type Result
} from './life';

/* ---------------- v3's own messages for 1.3, with its Hindi ---------------- */
const NO_DOCS: Pair = ['The Department closes the project. No completion documents are asked of you.', 'परियोजना विभाग बंद करता है। आपसे कोई पूर्णता दस्तावेज़ नहीं मांगा जाता।'];   /* v3 8579 */
const CLOSE_AFTER: Pair = ['A project can be closed only after an incentive has been released.', 'प्रोत्साहन जारी होने के बाद ही परियोजना बंद हो सकती है।'];   /* v3 8582 */
const CUM5: Pair = ['The incentive claimed cannot be more than 5% of the cumulative Eligible Investment made up to the end of the Performance Year.', 'दावा की गई राशि प्रदर्शन वर्ष के अंत तक किए गए संचयी पात्र निवेश के 5% से अधिक नहीं हो सकती।'];   /* v3 8591 */
const CUM15: Pair = ['The incentive claimed, with what has been released, cannot be more than 15% of the cumulative Eligible Investment.', 'जारी राशि सहित दावा संचयी पात्र निवेश के 15% से अधिक नहीं हो सकता।'];   /* v3 8592 */
const BASELINE: Pair = ['Record that the baseline has been verified before the first claim is processed.', 'पहले दावे पर कार्रवाई से पहले आधार का सत्यापन दर्ज करें।'];   /* v3 8599 */
/* the line v3 adds when the PMA records the baseline (v3 8602) */
const BASELINE_LINE = 'Brownfield baseline verified by the PMA';

/* v2's own words when a step's box is left empty (v2 4666, 4687, 4690-4692, 4701-4702, 4706, 4718, 4719). The shared
   engine says "Add remarks." for all of them. Neither v2 nor v3 has Hindi for these: the Hindi here is plain, using
   v2's words for the boxes ('Findings' निष्कर्ष, 'Your response' आपका उत्तर, 'Period' अवधि, v2 5040-5094). */
const CPRET: Pair = ['Add remarks saying what is missing.', 'टिप्पणी में बताएं कि क्या कमी है।'];
const REDUCED: Pair = ['Add remarks: why the amount is reduced.', 'टिप्पणी जोड़ें: राशि क्यों घटाई गई है।'];
const CRET: Pair = ['Add remarks saying what is needed.', 'टिप्पणी में बताएं कि क्या चाहिए।'];
const REASONS: Pair = ['Add the reasons.', 'कारण जोड़ें।'];
const RESPONSE: Pair = ['Add your response.', 'अपना उत्तर जोड़ें।'];
const PERIOD: Pair = ['Enter the period.', 'अवधि दर्ज करें।'];
const SUMMARY: Pair = ['Add a summary.', 'सारांश जोड़ें।'];
const REPORT_FILE: Pair = ['Upload the report.', 'रिपोर्ट अपलोड करें।'];
const FINDINGS: Pair = ['Add the findings.', 'निष्कर्ष जोड़ें।'];
const DETAILS: Pair = ['Add the details.', 'विवरण जोड़ें।'];
/* a refusal of the shared step for an empty remark, in the step's own words */
const remarksAs = (m: Pair | null, f: () => Result): Result => {
  try { return f(); } catch (e) { if (m && e instanceof Refused && e.en === M.remarks[0]) no(m); throw e; }
};

/* v3's Hindi names of the claim documents (v3 8299-8322), for the Hindi of v2's "Upload: <name>." (v2 4677), which v3
   leaves in English. The Hindi sentence is the one v3 uses for its own uploads (v3 3436). */
const DOC_HI: [RegExp, string][] = [
  [/for Claim, with Annexures/, 'दावे के लिए स्वतंत्र लेखा परीक्षकों का प्रमाणपत्र, अनुलग्नक I से IV सहित'],
  [/^Fixed asset register/, 'अनुमोदित परियोजना का स्थायी परिसंपत्ति रजिस्टर'],
  [/^GST returns \(GSTR-2B\)/, 'प्रदर्शन वर्ष में जोड़ी गई परिसंपत्तियों के जीएसटी रिटर्न (जीएसटीआर-2बी) और ई-वे बिल'],
  [/^Bill of Entry/, 'आयातित मशीनरी का बिल ऑफ़ एंट्री'],
  [/^Declaration of regular usage/, 'मशीनरी के नियमित उपयोग की घोषणा'],
  [/^Undertaking: no assets/, 'वचन-पत्र: तीसरे पक्ष के स्थान पर कोई परिसंपत्ति नहीं'],
  [/^Undertaking: assets lying/, 'वचन-पत्र: तीसरे पक्ष के स्थान पर रखी परिसंपत्तियां, सूची सहित'],
  [/^Undertaking from the third party/, 'उस तीसरे पक्ष का वचन-पत्र जिसके पास परिसंपत्तियां रखी हैं'],
  [/^Audited financial statements for the Performance Year/, 'प्रदर्शन वर्ष के लेखापरीक्षित वित्तीय विवरण, ट्रायल बैलेंस समूहीकरण सहित'],
  [/^GSTR-1 and GSTR-3B/, 'प्रदर्शन वर्ष के जीएसटीआर-1 और जीएसटीआर-3बी रिटर्न, पात्र उत्पादों की बिक्री के सारांश सहित'],
  [/^Bank realisation/, 'निर्यात बिक्री के बैंक वसूली प्रमाणपत्र'],
  [/^Statutory auditor certificate for sales/, 'विनिर्माण गतिविधि से हुई बिक्री पर सांविधिक लेखा परीक्षक का प्रमाणपत्र'],
  [/^Audited records segregating/, 'अनुमोदित परियोजना के आधार टर्नओवर, वृद्धिशील टर्नओवर, निवेश और उत्पादन को मौजूदा कार्यों से अलग दिखाने वाले लेखापरीक्षित अभिलेख'],
  [/Baseline Turnover and Investment/, 'स्वतंत्र लेखा परीक्षकों का प्रमाणपत्र (आधार टर्नओवर और निवेश)'],
  [/^Chartered Engineer/, 'चार्टर्ड इंजीनियर का प्रमाणपत्र, अनुलग्नक A (परिसंपत्ति सूची) और अनुलग्नक B (स्थल निरीक्षण की जीपीएस फ़ोटो) सहित'],
  [/^Declaration against double benefits/, 'दोहरे लाभ के विरुद्ध और प्रोत्साहन की पुनरावृत्ति न होने की घोषणा'],
  [/No Deviation/, 'पात्र उत्पादों से कोई विचलन न होने का वचन-पत्र'],
  [/^Certificate from Managing Director/, 'स्वीकृतियों और अनुमोदनों के संबंध में प्रबंध निदेशक, निदेशक, मुख्य कार्यकारी अधिकारी या नामित भागीदार का प्रमाणपत्र'],
  [/^Board Resolution/, 'बोर्ड संकल्प'],
  [/^Undertaking for refund of Incentive/, 'प्रोत्साहन की वापसी का वचन-पत्र (धोखाधड़ी पकड़े जाने पर)'],
  [/^Integrity Compliance Part B/, 'सत्यनिष्ठा अनुपालन भाग B']
];
const docHi = (n: string) => (DOC_HI.find(x => x[0].test(n)) || [0, n])[1] as string;

/* a record with fields (not null, a number, a text or a list) */
const obj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
/* an entry of a claim's or a request's trail as v2 writes it (v2 tr, 4645) and v3 writes a withdrawn claim's
   (v3 4031-4032): these five keys, and the name of the person as text */
const TRAIL_KEYS = ['what', 'remarks', 'by', 'role', 'at'];
const trailShape = (t: any) => { if (!keysAre(t, TRAIL_KEYS) || typeof t.by !== 'string' || typeof t.remarks !== 'string') no(M.notStep); };
const lastOf = (list: any) => (Array.isArray(list) && list.length ? list[list.length - 1] : null);
/* the lists of the record whose entries v2 finds by id and changes (v2 4686-4721) */
const LISTS = ['letters', 'claims', 'reports', 'inspections', 'requests', 'recoveries'];

/* a brownfield project, as v3 reads it (v3 8289), and whether its baseline is still to be recorded (v3 8572) */
const isBrown = (a: any) => /brownfield/i.test(((a || {}).values || {}).nature || (((a || {}).form || {}).values || {}).projectNature || '');
const needsBaseline = (a: any) => isBrown(a) && !((a && a.life) || {}).baseline;

/* the claim form (v3 8497-8506): what decides the documents and holds the limits; the Auditor's certificate
   (Annexure 8.1) carries the statements */
const F = (id: string, type: string, label: string, extra: any = {}) => ({ id, type, label, ...extra });
const FIELDS = [
  F('cumEI', 'number', 'Cumulative Eligible Investment made up to the end of the Performance Year (₹ crore)', { required: true, min: 0 }),
  F('released', 'number', 'Incentive already released (₹ crore)', { readonly: true }),
  F('alsoTrades', 'yesno', 'Do you also trade in the Eligible Products?', { required: true }),
  F('newPM', 'yesno', 'New plant and machinery added in this Performance Year?', { required: true }),
  F('importedPM', 'yesno', 'Imported machinery added in this Performance Year?', { required: true }),
  F('thirdPartyAssets', 'yesno', 'Any assets claimed as Eligible Investment lying at third-party premises?', { required: true }),
  F('unaudited', 'yesno', 'Claim certified on unaudited financial statements?', { required: true })
];
const ANSWERS = ['alsoTrades', 'newPM', 'importedPM', 'thirdPartyAssets', 'unaudited'];
/* the box v2 gives a request whose type has no fields of its own, as all of 1.3's do (v2 4709) */
const DETAIL = [{ id: 'detail', label: 'Details and justification', type: 'textarea', required: true }];

/* the refusals the shared claim step gives once v3's own checks have passed: the form, the documents, the shape of
   the record. v3 looks at the limits of 13.1 before these (its policy runs before the claim is read, v2 4733). */
const afterPolicy = (en: string) => en === M.notStep[0] || en === M.fileMissing[0] || en === M.clock[0] || /^Upload: /.test(en);
/* v3 8586-8593: the incentive claimed is at most 5% of the cumulative Eligible Investment made up to the end of the
   Performance Year, and with what has been released at most 15% of it (13.1). An empty or negative figure is left
   to the form, which asks for it. */
function limits(c: Ctx, cl: any) {
  const cum = cl && cl.fields && typeof cl.fields === 'object' ? parseFloat(cl.fields.cumEI) : NaN;
  if (!(cum >= 0)) return;
  const amt = +cl.amount, done = h(c.old).released(c.old);
  if (amt > cum * 0.05 + 1e-9) no(CUM5);
  if (amt + done > cum * 0.15 + 1e-9) no(CUM15);
}

register('1.3', {
  /* v3 8324-8507: 1.3's data as the page has it once loaded. Left out, as no check reads them: the rules and the
     matrix (8327-8405), the form's and schedule's paras (8408-8409), the monitoring list (8443-8457), the claim's
     window, computation, limits and release texts, its post-disbursement note and its checklist paras (8483-8492).
     The Hindi that block adds to v3's dictionary (H, hiAdd) is for the screens. */
  loaded(sp) {
    /* one letter, the Approval Letter (8413-8429) */
    sp.letters = [{
      kind: 'Approval Letter', issuer: 'Department of Sports', when: 'following approval', para: '23.1, 23.2', annex: null,
      contents: [
        'Approved Participant',
        'Eligible Products (only these count towards turnover, 11.2)',
        'Manufacturing facilities',
        'Investment commitment',
        'First year of the Investment Period opted',
        'Performance period',
        'Applicable incentive rates (10%, 9%, 8%, 7%, 6%)',
        'Ceilings: annual 5% and cumulative 15% of Eligible Investment',
        'Claim conditions',
        'Monitoring requirements and other obligations',
        'Rate of interest on recovery',
        'Primary document for incentive claims and release, read with the Guidelines and the approved DPR'
      ]
    }];
    /* acceptance is the Accept click, with no period (8430) */
    sp.acceptance = { days: null, para: '23.2', lapse: 'Not stated. Acceptance of the Approval Letter constitutes acceptance of the conditions governing participation; the Department may require an undertaking in the prescribed form before processing claims.' };
    /* one condition: the undertaking (8432-8435); the PMA records the baseline itself (12.9) */
    sp.conditionsPrecedent = [{ text: 'Undertaking in the prescribed form, where required by the Department, before claims are processed', evidence: 'Signed undertaking upload', para: '23.2' }];
    /* 8437-8440 */
    (sp.reports || []).forEach((r: any) => {
      if (r.annex === '4') { r.para = '29.2, 29.4'; r.fields = (r.fields || []).map((f: string) => f.replace('Sanction Order No. and Date', 'Approval Letter No. and Date')); }
      if (r.annex === '8.7') r.para = '27.6';
    });
    /* request types as the file has them (8459-8466); only the addition of Eligible Products names its desks */
    const Q = (kind: string, approver: string, rule: string, para: string, chain?: string[]) => (chain ? { kind, approver, rule, para, chain } : { kind, approver, rule, para });
    sp.changes = [
      Q('Change in project scope (Eligible Products, manufacturing location, investment plan or obligations under the Approval Letter)', 'AMC', 'Prior approval is needed for any material change', '24.1'),
      Q('Addition of Eligible Products', 'Department, on the recommendation of the AMC', 'Prior approval during the support period; counted for incentive from the financial year after approval; for a brownfield project that made the product in the base period, the Base Turnover is revised to include it', '9.5', ['amc', 'department']),
      Q('Change of shareholding, ownership, control, merger, demerger, amalgamation (Successor-in-Interest)', 'AMC', 'Intimate promptly; benefits continue only with approval; a successor is eligible for the remaining period only, on assuming all obligations; incentive already released counts against the ceilings', '24.2, 24.3'),
      Q('Force Majeure relief', 'AMC', 'Reasoned request with documentary evidence; considered without any automatic relief; delay in investment does not extend the performance period', '25.1'),
      Q('Withdrawal of a filed claim', 'Department', 'A filed claim is not supplemented by a part claim for the same year unless it is withdrawn', '27.8')
    ];
    /* recovery grounds as the file has them (8468-8475) */
    const RC = (trigger: string, consequence: string, para: string) => ({ trigger, consequence, para });
    sp.recovery = [
      RC('Excess claim made or excess incentive paid', 'Demand or adjustment against future claims; refund within 30 days, failing which interest at the rate in the Approval Letter; the Annexure 8.6 undertaking and Annexure 8.5 Board Resolution are enforceable', '28.2, 28.4'),
      RC('False information, suppression of material facts, over-invoicing, double claiming, inclusion of ineligible turnover or other misrepresentation', 'Rejection of claims, recovery with interest, suspension of claims, cancellation of participation and other action permissible under law', '28.3'),
      RC('Excess incentive shown by the Post Disbursement Certificate', 'Recovered or adjusted', '27.6, 28.2'),
      RC('Incorrect statement in the Integrity Compliance undertaking', 'Application closed or rejected; incentive disbursed recoverable with interest; other action at the Department’s discretion', ''),
      RC('Unutilised or excess amounts at financial closure', 'Adjusted or recovered before the project is closed', '30.1')
    ];
    /* closing asks for no documents (8477-8478) */
    sp.closure = { documents: [], rule: 'The Department may undertake completion verification before treating the project as closed for financial purposes; closure follows settlement of all admissible releases, adjustment or recovery of unutilised or excess amounts and fulfilment of sanction conditions. No liability beyond FY 2033-34.', para: '30.1, 14.1' };
    const c = sp.claims; if (!c) return;
    c.para = '27.1 to 27.8';                                                              /* 8481 */
    c.form = 'Annexure 8.1';                                                              /* 8482 */
    /* the documents keep their names; their paras follow the file (8493-8494) */
    const DP: Record<string, string> = { '29.1, 29.2 (i), (ii)': '27.1, 27.2 (i), (ii)', '29.2 (i)': '27.2 (i)', '12.4 (i), 29.2 (i)': '12.4 (i), 27.2 (i)', '12.4 (iii), 29.2 (i)': '12.4 (iii), 27.2 (i)', '29.2 (ii)': '27.2 (ii)', '29.2 (iii)': '27.2 (iii)', '29.2 (iv)': '27.2 (iv)', '29.2 (v)': '27.2 (v)' };
    (c.documents || []).forEach((d: any) => { if (DP[d.para]) d.para = DP[d.para]; });
    c.fields = clone(FIELDS);                                                             /* 8498-8506 */
  },

  /* window.v3Spec (v3-head 49-54): the return at scrutiny, a demand for recovery and a withdrawal are events, not
     letters every approved case passes. After the settings above there is only the Approval Letter, so this keeps it. */
  forApp: sp => ({ ...sp, letters: (sp.letters || []).filter((l: any) => !/^(Return for rectification|Demand for recovery|Withdrawal of approval)/i.test(l.kind)) }),

  /* Before any step: v2 finds each letter, claim, report, request or recovery by its id and changes fields on it, and
     adds only records (v2 4648-4721). A save that puts anything else in place of one is not a step (the shared steps
     would otherwise stop on it with a server error). */
  route(c) {
    for (const k of LISTS) {
      const a = c.L0[k], b = c.L1[k];
      if (Array.isArray(b)) b.forEach((x: any, i: number) => {
        if (!obj(x) && !(Array.isArray(a) && i < a.length && canon(a[i]) === canon(x))) no(M.notStep);
      });
    }
  },

  helpers: {
    /* the request types offered: v2's list holds 1.3's own types, then the common ones (v2 4316); v3 8812 takes
       the common ones off the screen */
    changeKinds: base => app => base(app).slice(0, (S(app).changes || []).length),
    /* the recovery grounds offered: likewise (v2 4317; v3 8806) */
    recoveryKinds: base => app => base(app).slice(0, (S(app).recovery || []).length),
    /* the applicant has no closing step (v3 8611-8613) */
    closable: () => () => false,
    /* which claim documents must be uploaded, from the claim form's answers (window.v3DocNeeded, v3 8556-8569). The
       first claim is the first that is not rejected, counted before this one is added. */
    docNeeded: () => (app, d, cl, L0) => {
      const n = String((d && d.name) || ''), answer = (id: string) => String((((cl || {}).fields || {}) as any)[id] || '');
      const first = !((L0 || {}).claims || []).some((x: any) => x.status !== 'rejected'), brown = isBrown(app);
      if (/^Bill of Entry/.test(n)) return answer('importedPM') === 'Yes';
      if (/^Undertaking: no assets/.test(n)) return answer('thirdPartyAssets') === 'No';
      if (/^Undertaking: assets lying|^Undertaking from the third party/.test(n)) return answer('thirdPartyAssets') === 'Yes';
      if (/^Statutory auditor certificate for sales/.test(n)) return answer('alsoTrades') === 'Yes';
      if (/^Audited records segregating/.test(n)) return brown;
      if (/Baseline Turnover and Investment/.test(n)) return brown && first;
      if (/^Chartered Engineer/.test(n)) return first || answer('newPM') === 'Yes';
      if (/^Bank realisation/.test(n)) return false;                       /* export sales only: offered, never demanded */
      return true;
    }
  },

  actions: {
    /* The Approval Letter: the shared checks (v3 3934-3946, v2 4649-4653), then its contents. v2 4425, 4650: one box
       for each of its 12 items, in the order of the data, labelled with the item. */
    issue: (c, base) => {
      const r = base(c);
      const { old, L0, L1 } = c, k = L0.letters.length, l = h(old).letters(old)[k], x = L1.letters[k];
      const items = (l.contents || []).filter((t: string) => !/number and date|letter number/i.test(t));
      if (x.items.length !== items.length || x.items.some((it: any, i: number) => !keysAre(it, ['label', 'value']) || !sameText(old, it.label, items[i]) || typeof it.value !== 'string')) no(M.notStep);
      return r;
    },

    /* An annual claim (v3 3963-3980 and 8586-8593, then v2 4670-4685). */
    fileClaim: (c, base) => {
      const { old, L0, L1 } = c, H = h(old);
      const cl = Array.isArray(L1.claims) ? L1.claims[L1.claims.length - 1] : null;
      let r: Result;
      try { r = base(c); } catch (e) {
        if (e instanceof Refused && afterPolicy(e.en)) limits(c, cl);
        /* a document missing: its name in Hindi, as v3 keeps it */
        const d = e instanceof Refused && /^Upload: /.test(e.en) ? H.claimDocs(old, H.nextClaim(old)).find((x: any) => e.en === `Upload: ${x.name}.`) : null;
        if (d) no([`Upload: ${d.name}.`, `अपलोड करें: ${docHi(d.name)}।`]);
        throw e;
      }
      limits(c, cl);
      /* the first entry of its trail as v2 writes it: tr('Filed by the claimant'), with no remarks (v2 4645, 4680) */
      trailShape(cl.trail[0]);
      if (cl.trail[0].remarks !== '') no(M.notStep);
      /* the form as the screen reads it (v2 3946-3977): its 7 answers, the amount released as the screen fills it in,
         to the millionth (v3 8717), and Yes or No to each question */
      const f = cl.fields, rel = Math.round(H.released(old) * 1e6) / 1e6;
      if (!keysAre(f, FIELDS.map(x => x.id)) || typeof f.cumEI !== 'number' || !isFinite(f.cumEI) || f.cumEI < 0
        || typeof f.released !== 'number' || Math.abs(f.released - rel) > 1e-9 || ANSWERS.some(k => f[k] !== 'Yes' && f[k] !== 'No')) no(M.notStep);
      /* the year: only a Performance Year not yet claimed is offered (v3 8706-8711) */
      const used = L0.claims.filter((x: any) => x.status !== 'rejected').map((x: any) => x.fy);
      if (!pyList(old).some(p => p.fy === cl.fy && !used.includes(p.fy))) no(M.notStep);
      /* a document box the answers hide is emptied, so nothing is uploaded there (v3 8732-8738) */
      H.claimDocs(old, H.nextClaim(old)).forEach((d: any, i: number) => {
        if (cl.docs[i] != null && !(H.docNeeded(old, d, cl, L0) || /^Bank realisation/.test(d.name))) no(M.notStep);
      });
      return r;
    },

    /* The PMA's verification of a brownfield project's first claim (v3 8595-8605). Until a baseline is on the record,
       the PMA's desk ticks that it has verified the baseline before it passes on a claim it holds: v3 then records
       who and when (`baseline`) and adds one line, before v2's step adds the forward to the claim's trail. The box is
       shown to the PMA's verification desk only (v3 8750), so for anyone else the answer is v3's: tick the box. */
    claimMove: (c, base) => {
      const { old, L0, L1 } = c;
      const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i] || {}, c1 = L1.claims[i];
      if (!obj(c1)) no(M.notStep);
      /* an empty box: v2's words for the step (v2 4687 cver at the last desk, 4690 cret, 4691 crej, 4692 cresp) */
      const ask = c0.status === 'review' ? (c1.status === 'approved' ? REDUCED : c1.status === 'returned' ? CRET : c1.status === 'rejected' ? REASONS : null)
        : c0.status === 'returned' && c1.status === 'review' ? RESPONSE : null;
      const r = remarksAs(ask, () => {
        const cver = c0.status === 'review' && ((c1.status === 'review' && c1.at === c0.at + 1) || c1.status === 'approved');
        if (!(cver && /pma/i.test(String((c0.chain || [])[c0.at])) && needsBaseline(old))) return base(c);
        if (L1.baseline == null || c.role !== 'pma') no(BASELINE);
        const b = L1.baseline, first = c.lines[0];
        if (!keysAre(b, ['by', 'at']) || !txt(b.by)) no(M.notStep);
        fresh(b.at);
        if (!first || !sameText(old, BASELINE_LINE, first.action, 'action') || String(first.remarks ?? '') !== '') no(M.notStep);
        /* the rest is the shared step, without the baseline and its line */
        const rest = { ...L1 }; delete rest.baseline;
        return base({ ...c, L1: rest, lines: c.lines.slice(1), line: c.lines[1] || null });
      });
      /* the entry the step adds to the claim's trail, as v2's tr writes it */
      trailShape(lastOf(c1.trail));
      return r;
    },

    /* The undertaking (v3 3961-3962, then v2 4664-4666). The applicant's upload is due only while there is no evidence
       or it has been returned: otherwise v3 says the step is not due (the shared step would name the Letters desk). The
       Letters desk's return needs remarks saying what is missing. */
    cpStep: (c, base) => {
      const { old, L0, L1 } = c;
      const k = changedKey(L0.cps, L1.cps), x0 = (L0.cps || {})[k] || {}, x1 = (L1.cps || {})[k] || {};
      if (c.role === 'applicant' && h(old).cps(old)[+k] && x1.evidence && canon(x1.evidence) !== canon(x0.evidence) && x0.evidence && !x0.returned) no(M.state);
      return remarksAs(CPRET, () => base(c));
    },

    /* A report (v3 4008, then v2 4700-4702): once v3 lets the applicant report, v2 asks for the period, the summary and
       the file, in that order. */
    reportStep: (c, base) => {
      const R0 = c.L0.reports || [], R1 = c.L1.reports;
      if (c.role === 'applicant' && Array.isArray(R1) && R1.length === R0.length + 1 && canon(R1.slice(0, -1)) === canon(R0)
        && obj(lastOf(R1)) && (h(c.old).phase(c.old) || {}).key === 'impl') {
        const x = lastOf(R1);
        if (!txt(x.period)) no(PERIOD);
        if (!txt(x.summary)) no(SUMMARY);
        if (x.file == null) no(REPORT_FILE);
      }
      return base(c);
    },

    /* An inspection (v3 4010, then v2 4706): at a desk that may record it, v3 asks for a date that is not in the
       future, then v2 for the findings. */
    inspection: (c, base) => {
      const I0 = c.L0.inspections || [], I1 = c.L1.inspections;
      if ((atDesk(c, 'letters') || atDesk(c, 'verify')) && Array.isArray(I1) && I1.length === I0.length + 1 && canon(I1.slice(0, -1)) === canon(I0) && obj(lastOf(I1))) {
        const x = lastOf(I1);
        if (!isDay(x.date) || x.date > latestToday()) no(M.date);
        if (!txt(x.findings)) no(FINDINGS);
      }
      return base(c);
    },

    /* A recovery (v3 4037-4042, then v2 4719): its details are asked for last. */
    recoveryStep: (c, base) => remarksAs(DETAILS, () => base(c)),

    /* A request (v3 4011-4036, then v2 4707-4716). The shared checks, then what v2 writes on a new request: the para of
       its type and the one box of a type without fields of its own. A request returned or declined needs the reasons
       (v2 4718). Each entry a step adds to a trail is as v2's tr writes it, the first with no remarks; and the entry an
       approved withdrawal adds to each open claim is v3's (v3 4031-4032): by the person approving, at that desk, now. */
    requestStep: (c, base) => {
      const r = remarksAs(REASONS, () => base(c));
      const { old, L0, L1 } = c;
      if (r.name === 'request') {
        const q = L1.requests[L1.requests.length - 1];
        const d = h(old).changeKinds(old).find((k: any) => sameText(old, k.kind, q.kind));
        const fields = d.fields && d.fields.length ? d.fields : DETAIL;
        if (!sameText(old, q.para, d.para) || canon(clean(q.spec)) !== canon(clean(fields))) no(M.notStep);
        trailShape(q.trail[0]);
        if (q.trail[0].remarks !== '') no(M.notStep);
        return r;
      }
      const i = changedIndex(L0.requests, L1.requests), q0 = L0.requests[i], q1 = L1.requests[i];
      trailShape(lastOf(q1.trail));
      if (r.name === 'request approved' && (WITHDRAWN.test(q0.kind || '') || CLAIM_BACK.test(q0.kind || ''))) L0.claims.forEach((cl: any, j: number) => {
        if (!(['review', 'returned', 'approved'].includes(cl.status) && !cl.release)) return;
        const w = lastOf(L1.claims[j].trail);
        trailShape(w);
        if (w.role !== c.role) no(M.notStep);
        fresh(w.at);
      });
      return r;
    },

    /* Closing (v3 8579-8585 and 8825-8834, then v2 4723). The Letters desk verifies completion and closes the project
       in one step, once an incentive has been released: v3 makes the closure record (no documents) and v2's step adds
       the closing to it. The applicant's completion documents are not asked for. */
    closureStep: (c, base) => {
      const { old, L0, L1 } = c, x = L1.closure;
      if (!(x && typeof x === 'object' && !Array.isArray(x) && x.closedAt != null)) return no(NO_DOCS);
      /* a record that already holds completion documents (made before v3's change): v2's second step */
      if (L0.closure) return base(c);
      if (!(L0.claims || []).some((cl: any) => cl.status === 'released')) no(CLOSE_AFTER);
      lettersDesk(c);
      if (h(old).openItems(L0)) no(M.open);
      if (!txt(x.remarks)) no(M.closeRemarks);
      if (!keysAre(x, ['docs', 'at', 'by', 'closedAt', 'remarks']) || !Array.isArray(x.docs) || x.docs.length || !txt(x.by)) no(M.notStep);
      fresh(x.at); fresh(x.closedAt);
      expect(c, { ...clone(L0), closure: x });
      lineIs(c, ['Completion verified; project closed'], x.remarks);
      return { name: 'closed', top: [] };
    }
  }
});
