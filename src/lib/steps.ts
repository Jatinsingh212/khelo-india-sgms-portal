/* Stage 2: every save of an application must be one named step of the workflow, taken by the right person at the right
   desk and stage, and it may change only what that step changes. The rules are Version 3's own: its rule data (the
   Sub-components' evaluation matrices and limits, read from the page by npm run import:v3) and its own checks and
   messages, repeated here on the server. A save that is not a step is refused.

   Version 3 saves a step in a few writes: the step itself (with its history line), then at once the amount, the
   marks, the ticked rules or the record of what comes after approval. Those follow-up writes are accepted only from
   the same person, within 15 minutes, and only for the fields of that step. 2.2 takes no follow-up writes: the page
   sends all the writes of one click together, so a 2.2 step is checked whole, and its appraisal record cannot be
   changed afterwards without its checks. */
import { canon } from './canon';
import { cleanText } from './clean';
import { refuse } from './http';
import { rules, fmt } from './rules';
import { MAX_FILES } from './life';
import { checkLife, newLifeOk, isLifeCode, type LifeNeed } from './life-all';
import type { Who } from './auth';

type Pair = readonly [string, string];
const no = (m: Pair, status = 403): never => refuse(m[0], m[1], status);
const EPS = 1e-6;

/* ---------------- Version 3's rule data ---------------- */
const specOf = (code: string) => (rules().spec || {})[code] || null;
/* the evaluation matrix the screens use: Version 3 scores 1.1, 1.3 and 1.4 as one total, takes no marks for 1.2
   (a written assessment) and none for 2.1. 2.2 builds a matrix for each kind of support in its own code: one score
   out of 100 for a Centre of Excellence (18.1) and for skill development (44.1), at least 60 to go on (18.2, 44.2),
   and none for research (ANRF's appraisal stands) or a laboratory. */
const ONE = ['1.1', '1.3', '1.4'];
const MATRIX22: Record<string, { para: string; minPara: string }> = { coe: { para: '18.1', minPara: '18.2' }, skill: { para: '44.1', minPara: '44.2' } };
/* 1.1: an additional zone (Clause 12) is verified and decided without marks */
const additionalZone = (a: any) => a.code === '1.1' && /^Additional|without (financial )?assistance/i.test(String((a.values || {}).route || (a.form || {}).zone_type || (a.form || {}).proposal_type || ''));
const matrixOf = (a: any) => {
  if (a.code === '2.2') { const p = MATRIX22[strand22(a)]; return p ? { total: 100, min: 60, ...p, rows: [{ id: '1', max: 100 }] } : null; }
  if (!['1.1', '1.3', '1.4', '2.3'].includes(a.code) || additionalZone(a)) return null;
  const sp = specOf(a.code), m = sp && sp.matrix;
  if (!m || !Array.isArray(m.rows) || !m.rows.length) return null;
  if (a.code === '2.3') return { ...m, para: '22.1, 22.3', minPara: '22.3' };
  if (!ONE.includes(a.code)) return m;
  return { ...m, minPara: a.code === '1.4' ? '22.2' : m.minPara, rows: [{ id: 'total', criterion: 'Total score', max: m.total || 100 }] };
};

/* ---------------- messages (Version 3's words, with its Hindi) ---------------- */
export const S = {
  notStep: ['This change is not a step of the workflow, so it was not saved.', 'यह परिवर्तन कार्यप्रवाह का कोई चरण नहीं है, इसलिए सहेजा नहीं गया।'],
  oneStep: ['Only one step can be taken at a time. Open the application again and repeat the step.', 'एक समय में केवल एक चरण लिया जा सकता है। आवेदन फिर से खोलें और चरण दोहराएं।'],
  notYours: ['This application is not at your desk, so you cannot act on it.', 'यह आवेदन आपके डेस्क पर नहीं है, इसलिए आप इस पर कार्रवाई नहीं कर सकते।'],
  late: ['This step has already been completed. Open the application again to continue.', 'यह चरण पहले ही पूरा हो चुका है। जारी रखने के लिए आवेदन फिर से खोलें।'],
  clock: ['The time of this step is not right. Reload the page and try again.', 'इस चरण का समय सही नहीं है। पृष्ठ फिर से लोड करें और फिर से प्रयास करें।'],
  /* a return by the PMA's Scrutiny or Appraisal desk (v3-layer pmaAct, which checks before the older screens' own
     "Add remarks describing the deficiency.") */
  remarksRet: ['Write what the applicant must correct, or mark the documents to resubmit.', 'लिखें कि आवेदक को क्या सुधारना है, या दोबारा जमा किए जाने वाले दस्तावेज़ चिह्नित करें।'],
  /* a rejection at scrutiny: the older screens' words (English only in Version 3; the Hindi is ours) */
  remarksMand: ['Add remarks naming the mandatory condition that is not met.', 'जो अनिवार्य शर्त पूरी नहीं हुई उसका नाम बताते हुए टिप्पणी जोड़ें।'],
  remarksRec: ['Add remarks: the conditions, the information needed or the reasons.', 'टिप्पणी जोड़ें: शर्तें, आवश्यक जानकारी या कारण।'],
  /* a decision of the Department's Decision desk; Version 3 asks for these remarks before anything else of the step,
     so an approval with conditions and none written gets these words too (never "Add the conditions of approval.") */
  remarksDec: ['Add remarks for this decision.', 'इस निर्णय के लिए टिप्पणी जोड़ें।'],
  /* a send-back to the PMA (v3-layer, the Department's Decision desk) */
  remarksBack: ['Write why the application goes back to the PMA.', 'लिखें कि आवेदन पीएमए को वापस क्यों भेजा जा रहा है।'],
  comment: ['Say what you have corrected. Required.', 'बताएं कि आपने क्या सुधार किया है। आवश्यक।'],
  notWaitingApp: ['This application is not waiting for appraisal.', 'यह आवेदन मूल्यांकन की प्रतीक्षा में नहीं है।'],
  notWaitingDec: ["This application is not waiting for the Department's decision.", 'यह आवेदन विभाग के निर्णय की प्रतीक्षा में नहीं है।'],
  bothUsed: ['Both resubmissions are used. Recommend approval or rejection.', 'दोनों पुनः-प्रस्तुतियां हो चुकी हैं। अनुमोदन या अस्वीकृति की सिफारिश करें।'],
  bothUsedScrutiny: ['Both resubmissions are used. Admit the application, or reject it with reasons.', 'दोनों पुनः-प्रस्तुतियां हो चुकी हैं। आवेदन आगे बढ़ाएं, या कारण देकर अस्वीकार करें।'],
  noDefer: ['Decide, or send the application back to the PMA with a comment.', 'निर्णय लें, या टिप्पणी के साथ आवेदन पीएमए को वापस भेजें।'],
  recRejected: ['Appraisal recommended rejection, so the proposal cannot be approved. Reject it.', 'मूल्यांकन में अस्वीकृति की सिफारिश है, इसलिए प्रस्ताव अनुमोदित नहीं हो सकता। इसे अस्वीकार करें।'],
  committeeRejected: ['The Committee recommended rejection, so the proposal cannot be approved. Reject it.', 'समिति ने अस्वीकृति की सिफारिश की है, इसलिए प्रस्ताव अनुमोदित नहीं हो सकता। इसे अस्वीकार करें।'],
  belowMin: ['The proposal has not reached the minimum score, so it cannot be approved. Reject it.', 'प्रस्ताव को न्यूनतम अंक नहीं मिले हैं, इसलिए यह अनुमोदित नहीं हो सकता। इसे अस्वीकार करें।'],
  marksAll: ['Enter marks for every criterion of the evaluation matrix.', 'मूल्यांकन मैट्रिक्स के हर मानदंड के अंक दर्ज करें।'],
  noAmount: ['No amount goes with a deferment or a rejection.', 'आस्थगन या अस्वीकृति के साथ कोई राशि नहीं जाती।'],
  callClosed: ['The Call for Proposals of this Sub-component is not open, so an application cannot be made now.', 'इस उप-घटक का प्रस्ताव आमंत्रण खुला नहीं है, इसलिए अभी आवेदन नहीं किया जा सकता।'],
  zone: ['Select the designated zone where the project is located.', 'वह अधिसूचित क्षेत्र चुनें जहां परियोजना स्थित है।'],
  docsMissing: ['Upload every document before submitting.', 'जमा करने से पहले हर दस्तावेज़ अपलोड करें।'],
  amountZero: ['Enter an amount of zero or more.', 'शून्य या अधिक राशि दर्ज करें।'],
  positive: ['Enter an assistance amount greater than zero.', 'शून्य से अधिक सहायता राशि दर्ज करें।'],
  eciLow: ['The proposed Eligible Capital Investment is below the minimum threshold prescribed in the Operational Guidelines.', 'प्रस्तावित पात्र पूंजी निवेश परिचालन दिशानिर्देशों में निर्धारित न्यूनतम सीमा से कम है।'],
  costNeeded: ['Enter the approved eligible project cost (₹ crore).', 'अनुमोदित पात्र परियोजना लागत (₹ करोड़) दर्ज करें।'],
  marksDesk: ['Only the PMA marks documents for resubmission.', 'केवल पीएमए दस्तावेज़ों को दोबारा जमा करने के लिए चिह्नित करती है।'],
  marksUsed: ['Both resubmissions are used, so a document cannot be asked again.', 'दोनों पुनः-प्रस्तुतियां हो चुकी हैं, इसलिए दस्तावेज़ दोबारा नहीं मांगा जा सकता।'],
  marksWhat: ['Write what is wrong with this document.', 'लिखें कि इस दस्तावेज़ में क्या कमी है।'],
  marksPending: ['Documents are marked for resubmission. Return the application to the applicant, or remove the marks.', 'दस्तावेज़ दोबारा जमा करने के लिए चिह्नित हैं। आवेदन आवेदक को लौटाएं, या चिह्न हटाएं।'],
  issuedDate: ['Enter the date of issue.', 'जारी होने की तिथि दर्ज करें।'],
  issuedAhead: ['The date of issue cannot be in the future.', 'जारी होने की तिथि भविष्य की नहीं हो सकती।'],
  issuedOver: ['A claim must be submitted within three months of the date the certificate was issued.', 'दावा प्रमाणपत्र जारी होने के तीन महीने के भीतर जमा होना चाहिए।'],
  noApplication: ['Support under this Sub-component is not sanctioned through an application.', 'इस उप-घटक की सहायता आवेदन से स्वीकृत नहीं होती।']
} as const;

/* ---------------- amounts: Version 3's money() check, on the figures saved with the application ---------------- */
const COST_SHARE: Record<string, number> = { '1.1': 0.6, '1.4': 0.5 };
const hs9506 = (v: any) => (v.hs9506 ? /^yes$/i.test(v.hs9506) : /9506/.test(`${v.hs || ''} ${v.product || ''}`) || /(^|\D)95[\s.-]06/.test(v.hs || ''));      // the code is also written 95.06 or 95 06 62
/* 1.2, 8.3: the least Eligible Capital Investment, in crore: by what is made, whatever amount was applied for (the page: threshold) */
const leastEci = (v: any) => (hs9506(v) ? 50 : 100);
const SUPPORT22: Record<string, (c: number) => number> = { coe: c => Math.min(c, 35), res: c => c * 0.7, lab: c => Math.min(c * 0.5, 10), skill: c => c * 0.6 };
const strand22 = (a: any) => { if (!a || a.code !== '2.2') return ''; const s = String((a.values || {}).support || ''); return /Excellence/i.test(s) ? 'coe' : /ANRF/i.test(s) ? 'res' : /Laborator/i.test(s) ? 'lab' : /Skill/i.test(s) ? 'skill' : ''; };

export function moneyProblem(a: any): Pair | null {
  const raw = a.assist, unit = a.assistUnit === 'lakh' ? 'lakh' : 'Cr';
  if (raw == null || raw === '') return null;
  const n = Number(raw);
  if (!isFinite(n) || n < 0) return S.amountZero;
  const cr = unit === 'lakh' ? n / 100 : n, v = a.values || {};
  const positive = () => (cr > 0 ? null : S.positive);
  const over = (cap: number, en: string, h: string): Pair | null => (cr > cap + EPS ? [`That is more than ${en} (up to ${fmt(cap)}).`, `यह ${h} से अधिक है (${fmt(cap)} तक)।`] : null);
  const missing = (en: string, h: string): Pair => [`No assistance can be recommended or ${a.code === '1.2' ? 'approved' : 'sanctioned'}: ${en} is not recorded on this application, so the amount cannot be checked.`, `कोई सहायता अनुशंसित या ${a.code === '1.2' ? 'अनुमोदित' : 'स्वीकृत'} नहीं की जा सकती: इस आवेदन पर ${h} दर्ज नहीं है, इसलिए राशि की जांच नहीं हो सकती।`];
  const cost = (): Pair | null => {
    const c = +a.eligibleCost || 0; if (!(c > 0)) return S.costNeeded;
    const share = COST_SHARE[a.code], cap = c * share;
    return cr > cap + EPS ? [`The assistance cannot exceed ${share * 100}% of the approved eligible project cost, here ${fmt(cap)}.`, `सहायता अनुमोदित पात्र परियोजना लागत के ${share * 100}%, यहां ${fmt(cap)}, से अधिक नहीं हो सकती।`] : null;
  };
  switch (a.code) {
    case '1.1': return null;
    case '1.2': {
      const inv = +v.invest || 0, min = leastEci(v);
      if (!inv) return missing('the eligible capital investment', 'पात्र पूंजी निवेश');
      if (inv < min) return [`The eligible capital investment of ${fmt(inv)} is below the minimum of ₹${min} crore.`, `पात्र पूंजी निवेश ${fmt(inv)} न्यूनतम ₹${min} करोड़ से कम है।`];
      return positive() || (a.cuttingEdge ? over(Math.min(inv * 0.25, 150), '25% of the investment for a cutting-edge product, at most ₹150 crore', 'अत्याधुनिक उत्पाद के लिए निवेश के 25%, अधिकतम ₹150 करोड़,')
        : over(Math.min(inv * 0.2, 100), '20% of the eligible capital investment, at most ₹100 crore (25% only for a cutting-edge product)', 'पात्र पूंजी निवेश के 20%, अधिकतम ₹100 करोड़,'));
    }
    case '1.3': { const inv = +v.invest || 0; if (!inv) return missing('the eligible investment', 'पात्र निवेश'); return positive() || over(inv * 0.15, '15% of the eligible investment', 'पात्र निवेश के 15%'); }
    case '1.4': return positive() || cost();
    case '2.1': {
      const fee = +v.fee || 0; if (!fee || !v.cert) return missing('the testing and certification charges paid', 'चुकाया गया परीक्षण और प्रमाणन शुल्क');
      const rate = /^First-time/i.test(v.cert) ? 70 : 50;
      return positive() || over(fee * rate / 10000, `${rate}% of the charges paid`, `चुकाए गए शुल्क के ${rate}%`);
    }
    case '2.2': {
      /* the limits of the kind of support on the appraisal record come first, as Version 3 checks them first */
      const w = within22(a); if (w) return w;
      const k = strand22(a), c = +((a.v3Rsd || {}).epc) || +v.cost || 0, max = k && c ? round4(SUPPORT22[k](c)) : 0;
      if (!(max > 0)) return missing('the strand of support and the project cost', 'सहायता का प्रकार और परियोजना लागत');
      return positive() || over(max, 'the ceiling on these figures', 'इन आंकड़ों पर अधिकतम सीमा');
    }
    case '2.3': { const ask = +v.ask || 0; if (!ask) return missing('the grant requested', 'मांगा गया अनुदान'); return positive() || over(Math.min(ask, 20) / 100, 'the grant requested, at most ₹20 lakh', 'मांगे गए अनुदान, अधिकतम ₹20 लाख,'); }
    default: return S.noApplication;
  }
}

/* the marks of the evaluation matrix: every criterion marked, each within its maximum, the total right, and the
   minimum reached unless rejection is recommended (Version 3, item 198) */
function scoreProblem(a: any): Pair | null {
  const mx = matrixOf(a), sc = a.score;
  if (!mx || !sc) return null;
  const marks = sc.marks || {};
  let total = 0;
  for (const r of mx.rows) {
    const m = marks[r.id];
    if (m === '' || m == null || !isFinite(+m)) return S.marksAll;
    /* 2.2: the screens keep each mark as a number */
    if (a.code === '2.2' && typeof m !== 'number') return S.marksAll;
    if (+m < 0 || +m > +r.max + EPS) return S.marksAll;
    total += +m;
  }
  if (Object.keys(marks).some(k => !mx.rows.some((r: any) => r.id === k))) return S.marksAll;
  if (Math.abs(total - (+sc.total)) > 0.01) return S.marksAll;
  /* the minimum itself is not written on the portal (the owner, 14 December 2026) */
  if (mx.min != null && total < mx.min && a.recKind !== 'reject')
    return a.code === '1.4'
      ? [`${total} marks is below the minimum ordinarily needed. Send it back to the applicant for rectification or modification (Return for Deficiency), or recommend rejection.`, `${total} अंक सामान्यतः आवश्यक न्यूनतम से कम हैं। इसे सुधार या संशोधन के लिए आवेदक को वापस भेजें (कमी हेतु लौटाएं), या अस्वीकृति की सिफारिश करें।`]
      /* 2.2: Version 3's own words for it (English only there; the Hindi is ours) */
      : a.code === '2.2'
        ? [`${total} marks is below the minimum (para ${mx.minPara}). Choose "Rejection" as the recommendation, or return the proposal.`, `${total} अंक न्यूनतम से कम हैं (पैरा ${mx.minPara})। सिफारिश में "अस्वीकृति" चुनें, या प्रस्ताव लौटाएं।`]
        : [`${total} marks is below the minimum score (para ${mx.minPara || mx.para}). Choose "Rejection" as the recommendation, or return the proposal.`, `${total} अंक न्यूनतम अंक से कम हैं (पैरा ${mx.minPara || mx.para})। सिफारिश में "अस्वीकृति" चुनें, या प्रस्ताव लौटाएं।`];
  return null;
}

/* ---------------- 2.2: the appraisal record, and the referral to the Ministry of Textiles ---------------- */
/* Before it recommends approval, the PMA's Appraisal desk records for 2.2 what the Sanction Order will say (v3Rsd):
   the approved activities, the Eligible Project Cost, the implementation period in months and any conditions; for
   research also the ANRF programme, the ANRF share and the five points of 24.2; for skill the two activity heads of
   41.2, each with its own cost and assistance (the Eligible Project Cost is then their total). At approval the
   Department's Decision desk may settle the ANRF share, the amount of each activity head and the trainee fee (41.3);
   nothing else in the record changes. The checks below are Version 3's own, in its order, with its messages. */
const HEADS22 = [['qp', 'Qualification Packs and curriculum', 'क्वालिफिकेशन पैक और पाठ्यक्रम'], ['tr', 'Delivery of training', 'प्रशिक्षण का संचालन']] as const;
type Head = (typeof HEADS22)[number];
const CHECKS22 = ['rel', 'com', 'imp', 'cof', 'dup'];
const REFERRED = 'Referred to the Ministry of Textiles';
const FORWARDED = /^Scrutiny complete · forwarded to /;
const round4 = (n: number) => Math.round(n * 10000) / 10000;
const isObj = (o: any) => !!o && typeof o === 'object' && !Array.isArray(o);
const isNum = (n: any): n is number => typeof n === 'number' && isFinite(n);
const keysAre = (o: any, keys: string[]) => isObj(o) && canon(Object.keys(o).sort()) === canon([...keys].sort());
/* a day as a date box gives it: a real calendar day, written yyyy-mm-dd */
const isDay = (d: any) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && !isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;
/* "today" is the day on the person's own computer in Version 3; the server accepts what is right in some time zone,
   from UTC-12 to UTC+14 (see life.ts) */
const dayAtZone = (hours: number) => new Date(Date.now() + hours * 3600_000).toISOString().slice(0, 10);
const latestToday = () => dayAtZone(14), earliestToday = () => dayAtZone(-12);
/* a time the screens write with a step, on the person's computer: Version 3 accepts it whatever that clock says, so
   only its form is checked (the server's own log keeps the true time) */
const timeOk = (t: any) => { if (typeof t !== 'string' || !isFinite(Date.parse(t))) no(S.clock); };
/* the amount saved with a step, in crore (not a number when there is none) */
const amountCr = (a: any) => { const n = Number(a.assist); return a.assist == null || a.assist === '' || !isFinite(n) ? NaN : a.assistUnit === 'lakh' ? n / 100 : n; };
/* Version 3 checks the amount at a recommendation for approval and at approval even when the box is left empty */
const withAssist = (a: any) => (a.assist == null || a.assist === '' ? { ...a, assist: 0 } : a);
/* a sum in crore as the 2.2 screens write it in their messages */
const crore = (n: number, hi: boolean) => `₹${Number(round4(n)).toLocaleString('en-IN', { maximumFractionDigits: 4 })} ${hi ? 'करोड़' : 'crore'}`;

/* Version 3's words for 2.2, with its Hindi */
export const S22 = {
  activities: ['Enter the approved activities.', 'स्वीकृत गतिविधियां दर्ज करें।'],
  oneHead: ['Enter at least one activity head.', 'कम से कम एक गतिविधि मद दर्ज करें।'],
  epc: ['Enter the Eligible Project Cost.', 'पात्र परियोजना लागत दर्ज करें।'],
  programme: ['Enter the ANRF programme under which the project is selected.', 'एएनआरएफ कार्यक्रम दर्ज करें जिसमें परियोजना चयनित है।'],
  anrf: ['Enter the ANRF share.', 'एएनआरएफ का हिस्सा दर्ज करें।'],
  checks: ['Confirm each of the five points of the appraisal.', 'मूल्यांकन के पांचों बिंदुओं की पुष्टि करें।'],
  months: ['Enter the implementation period in months.', 'कार्यान्वयन अवधि महीनों में दर्ज करें।'],
  amountRec: ['Enter the amount recommended.', 'अनुशंसित राशि दर्ज करें।'],
  headAmt: ['Enter the amount of each activity head.', 'हर गतिविधि मद की राशि दर्ज करें।'],
  amountSanc: ['Enter the amount to sanction.', 'स्वीकृत की जाने वाली राशि दर्ज करें।'],
  coe: ['A Centre of Excellence can be given at most ₹35 crore, and not more than its Eligible Project Cost.', 'उत्कृष्टता केंद्र को अधिकतम ₹35 करोड़, और पात्र परियोजना लागत से अधिक नहीं।'],
  lab: ['A laboratory can be given at most 50% of the Eligible Project Cost and ₹10 crore.', 'प्रयोगशाला को पात्र परियोजना लागत का अधिकतम 50% और ₹10 करोड़।'],
  centres: ['Two Centres of Excellence are already approved, and the Department supports at most two.', 'दो उत्कृष्टता केंद्र पहले से अनुमोदित हैं, और विभाग अधिकतम दो को सहायता देता है।'],
  texDesk: ['Only the scrutiny desk can record a referral, while the application is at scrutiny.', 'भेजना केवल जांच डेस्क दर्ज कर सकता है, जब आवेदन जांच में हो।'],
  texRef: ['Enter the letter or file reference of the referral.', 'भेजने के पत्र या फ़ाइल का संदर्भ दर्ज करें।'],
  texDate: ['Enter the date of the referral, not later than today.', 'भेजने की तिथि दर्ज करें, आज के बाद की नहीं।']
} as const;
const headBoth = (h: Head): Pair => [`${h[1]}: enter both the Eligible Project Cost and the assistance, or leave both blank.`, `${h[2]}: पात्र परियोजना लागत और सहायता दोनों भरें, या दोनों खाली छोड़ें।`];
const head60 = (h: Head, epc: number): Pair => [`${h[1]}: the assistance cannot be more than 60% of its Eligible Project Cost, here ${crore(epc * 0.6, false)}.`, `${h[2]}: सहायता उसकी पात्र परियोजना लागत के 60% से अधिक नहीं, यहां ${crore(epc * 0.6, true)}।`];
const res70 = (epc: number): Pair => [`The Department share and the ANRF share together cannot be more than 70% of the Eligible Project Cost, here ${crore(epc * 0.7, false)}.`, `विभाग और एएनआरएफ का हिस्सा मिलकर पात्र परियोजना लागत के 70% से अधिक नहीं, यहां ${crore(epc * 0.7, true)}।`];

/* the limits of the four kinds of support (Version 3's within()): a Centre at most ₹35 crore and not more than its
   Eligible Project Cost (15.2); a laboratory at most 50% of it and ₹10 crore (33.2); research, the Department's share
   and ANRF's together at most 70% of it (25.2); skill, each activity head at most 60% of its own cost (41.3). The
   screens check the amount as it is typed, and keep it rounded to 2 decimals in its unit: the amount kept is taken
   here at the least that rounds to it, so that no amount the screens accepted is refused. */
function within22(a: any): Pair | null {
  const k = strand22(a), r = a.v3Rsd;
  if (!k || !isObj(r)) return null;
  if (k === 'skill') {
    for (const h of HEADS22) {
      const x = isObj(r.heads) ? r.heads[h[0]] : null;
      if (isObj(x) && +x.amt > +x.epc * 0.6 + EPS) return head60(h, +x.epc);
    }
    return null;
  }
  const n = amountCr(a);
  if (isNaN(n)) return null;
  const amt = n - (a.assistUnit === 'lakh' ? 0.00005 : 0.005), epc = +r.epc;
  if (k === 'coe') return amt <= Math.min(epc, 35) + EPS ? null : S22.coe;
  if (k === 'lab') return amt <= Math.min(epc * 0.5, 10) + EPS ? null : S22.lab;
  return amt + (+r.anrf || 0) <= epc * 0.7 + EPS ? null : res70(epc);
}

/* skill: the amount box is not typed in. It shows the total of the activity heads' assistance, added in the order of
   the heads and kept to 4 decimals, in crore (v3-layer total()), and the amount is kept as that total (page-717
   readAmount). Corrected on 18 Dec 2026: Version 3 kept it to 2 decimals, so the sanction could be less than the
   heads approved (41.4) and the last instalment could not be claimed in full. An empty box (a total of 0) is
   refused with the step's own words. */
function skillAmount(rec: any, sum: number, empty: Pair) {
  if (!(sum > 0)) no(empty);
  if (rec.assistUnit !== 'Cr' || rec.assist !== round4(sum)) no(S.notStep);
}
/* the boxes of the appraisal record and of the referral hold at most so many characters (v3-layer: 200 for one line,
   2000 for the approved activities and the conditions) */
const tooLong = (s: any, n: number) => typeof s === 'string' && s.length > n;

/* what the PMA records before it recommends approval (Version 3's readRecord), then the amount and its limits */
function rsdRead(k: string, rec: any) {
  const r = rec.v3Rsd, skill = k === 'skill', res = k === 'res';
  const keys = ['activities', 'months', 'conditions', 'epc', ...(res ? ['programme', 'anrf', 'checks'] : []), ...(skill ? ['heads'] : [])];
  if (!keysAre(r, keys) || typeof r.conditions !== 'string') no(S.notStep);
  if (tooLong(r.activities, 2000) || tooLong(r.conditions, 2000) || (res && tooLong(r.programme, 200))) no(S.notStep);
  if (!(typeof r.activities === 'string' && r.activities.trim())) no(S22.activities);
  let given = 0;
  if (skill) {
    const hs = r.heads;
    if (!isObj(hs) || Object.keys(hs).some(x => !HEADS22.some(h => h[0] === x))) no(S.notStep);
    /* a head is left out when both its boxes are blank; one filled needs the other */
    let sum = 0;
    for (const h of HEADS22) {
      if (!(h[0] in hs)) continue;
      const x = hs[h[0]];
      if (!keysAre(x, ['epc', 'amt'])) no(S.notStep);
      if (!(isNum(x.epc) && x.epc > 0) || !(isNum(x.amt) && x.amt > 0)) no(headBoth(h));
      sum += x.epc; given += x.amt;
    }
    if (!Object.keys(hs).length) no(S22.oneHead);
    /* the Eligible Project Cost is the total of the heads, to 4 decimals */
    if (!isNum(r.epc) || Math.abs(r.epc - round4(sum)) > 1e-9) no(S.notStep);
  } else if (!(isNum(r.epc) && r.epc > 0)) no(S22.epc);
  if (res) {
    if (!(typeof r.programme === 'string' && r.programme.trim())) no(S22.programme);
    if (!(isNum(r.anrf) && r.anrf >= 0)) no(S22.anrf);
    if (!isObj(r.checks) || Object.keys(r.checks).some(x => !CHECKS22.includes(x))) no(S.notStep);
    if (CHECKS22.some(x => r.checks[x] !== true)) no(S22.checks);
  }
  if (!(isNum(r.months) && Number.isInteger(r.months) && r.months >= 1)) no(S22.months);
  if (skill) skillAmount(rec, given, S22.amountRec);
  if (!(amountCr(rec) > 0)) no(S22.amountRec);
  const w = within22(rec); if (w) no(w);
}

/* what the Decision desk may settle at approval (Version 3's approveRecord): for research the ANRF share, for skill the
   amount of each activity head recorded (0 or more) and whether a trainee fee may be charged (always saved, yes or
   no); nothing else. Then the amount to sanction and the limits again. */
const headsOf22 = (r: any) => (isObj(r.heads) ? HEADS22.map(h => h[0] as string).filter(h => isObj(r.heads[h]) && +r.heads[h].amt > 0) : ['tr']);
function rsdApprove(k: string, old: any, rec: any) {
  const o = old.v3Rsd, r = rec.v3Rsd;
  /* nothing recorded at appraisal: nothing to settle (the amount is then checked with the decision) */
  if (o == null) { if (r != null) no(S.notStep); return; }
  /* the screens always keep the record as an object (readRecord) */
  if (!isObj(o)) no(S.notStep);
  const e = JSON.parse(JSON.stringify(o));
  if (k === 'res') {
    if (!(isObj(r) && isNum(r.anrf) && r.anrf >= 0)) no(S22.anrf);
    e.anrf = r.anrf;
  }
  let given = 0;
  if (k === 'skill') {
    for (const h of headsOf22(o)) {
      const m = isObj(r) && isObj(r.heads) && isObj(r.heads[h]) ? r.heads[h].amt : undefined;
      if (!(isNum(m) && m >= 0) || !isObj(e.heads) || !isObj(e.heads[h])) no(S22.headAmt);
      e.heads[h].amt = m; given += m;
    }
    if (!isObj(r) || typeof r.fee !== 'boolean') no(S.notStep);
    e.fee = r.fee;
  }
  if (canon(e) !== canon(r)) no(S.notStep);
  /* skill: the amount to sanction is the total of the heads as settled here */
  if (k === 'skill') skillAmount(rec, given, S22.amountSanc);
  if (!(amountCr(rec) > 0)) no(S22.amountSanc);
  const w = within22(rec); if (w) no(w);
}

/* 2.2 at the PMA's Appraisal desk: the appraisal record and its limits, the amount, then the marks (Centres and skill
   are marked whatever is recommended). A rejection carries no record and no amount. */
function recommend22(c: Ctx, kind: string | undefined) {
  const { old, rec } = c, k = strand22(old), mx = matrixOf(old);
  if (rec.recKind !== kind) no(S.notStep);
  if (kind === 'approval' || kind === 'conditions') {
    /* at most two Centres of Excellence (15.2), counted before the appraisal record is read */
    if (k === 'coe' && c.centres >= 2) no(S22.centres);
    if (k) rsdRead(k, rec); else if (canon(old.v3Rsd) !== canon(rec.v3Rsd)) no(S.notStep);
    const p = moneyProblem(withAssist(rec)); if (p) no(p);
    /* 2.2 keeps no conflict declaration (its Guidelines have none): the screens take away the one the marks bring */
    if (k && rec.coi != null) no(S.notStep);
  } else {
    if (canon(old.v3Rsd) !== canon(rec.v3Rsd)) no(S.notStep);
    if (!mx && canon(old.coi) !== canon(rec.coi)) no(S.notStep);
  }
  if (mx) {
    if (!isObj(rec.score) || canon(rec.score) === canon(old.score)) no(S.marksAll);
    const p = scoreProblem(rec); if (p) no(p);
    /* the marks are the acting official's, given now (v2 writes by, email and at with them) */
    const me = actingOfficial(c), s = rec.score;
    if (!keysAre(s, ['marks', 'total', 'by', 'email', 'at', 'remarks']) || typeof s.remarks !== 'string' || s.by !== me.name || s.email !== me.email) no(S.notStep);
    recent(s.at);
    /* with a rejection the declaration the marks bring stays: the acting official's own, added to (or replacing) theirs
       alone; the others' stay as they were */
    if (kind !== 'approval' && kind !== 'conditions') {
      const o = old.coi == null ? {} : old.coi, n = rec.coi;
      if (!isObj(o) || !isObj(n)) no(S.notStep);
      const keys = new Set([...Object.keys(o), me.email]);
      if (Object.keys(n).length !== keys.size || Object.keys(n).some(x => !keys.has(x))) no(S.notStep);
      if (Object.keys(o).some(x => x !== me.email && canon(o[x]) !== canon(n[x]))) no(S.notStep);
      if (!keysAre(n[me.email], ['name', 'at']) || n[me.email].name !== me.name) no(S.notStep);
      recent(n[me.email].at);
    }
  } else if (canon(old.score) !== canon(rec.score)) no(S.notStep);
}
/* the acting official as the screens write them into a record (their session's name and email, as the server keeps
   records: cleaned) */
const actingOfficial = (c: Ctx) => { const a: any = c.who.account || {}; return { name: cleanText(a.name ?? ''), email: cleanText(a.email ?? '') }; };
/* a time written with the step (see timeOk) */
const recent = (t: any) => timeOk(t);

/* 2.2 at the Department's Decision desk: what may be settled in the appraisal record, before the decision is checked */
function approve22(c: Ctx) {
  const k = strand22(c.old);
  if (!k) { if (canon(c.old.v3Rsd) !== canon(c.rec.v3Rsd)) no(S.notStep); return; }
  rsdApprove(k, c.old, c.rec);
  if (c.rec.coi != null) no(S.notStep);
}

/* what a 2.2 step may change: 2.2 keeps its own appraisal record (v3Rsd) and none of the other Sub-components' figures */
const FIELDS22: Record<string, string[]> = {
  recommend: ['stage', 'recKind', 'score', 'coi', 'assist', 'assistUnit', 'v3Rsd'],
  approve: ['stage', 'assist', 'assistUnit', 'life', 'coi', 'v3Rsd']
};

/* 2.2, research: the PMA's scrutiny desk records that a proposal on technical textiles has gone to the Ministry of
   Textiles (21.2): the line "Referred to the Ministry of Textiles" with the reference as its remarks, and the
   record v3Textile (reference, date, by, at). It is saved alone ("Record the referral"), or just before the forward to
   Appraisal in the same save (the forward pressed with the referral ticked); the forward is then checked as the step
   it is. It is a record, not a gate on the outcome. */
function referral22(who: Who, desk: string | null, old: any, rec: any, last: LastStep, need: LifeNeed, added: any[], acct: string): LastStep {
  const line = added[0], t = rec.v3Textile;
  if (who.kind !== 'official' || desk !== 'scrutiny' || strand22(old) !== 'res' || old.stage !== 'department_scrutiny' || old.deficiency) no(S22.texDesk);
  /* recorded once: the screens offer it only while there is none */
  if (old.v3Textile != null || !keysAre(t, ['ref', 'date', 'by', 'at']) || typeof t.ref !== 'string' || typeof t.by !== 'string' || tooLong(t.ref, 200)) no(S.notStep);
  if (!t.ref.trim()) no(S22.texRef);
  if (!isDay(t.date) || t.date > latestToday()) no(S22.texDate);
  timeOk(t.at);
  if (line.role !== 'department' || line.remarks !== t.ref) no(S.notStep);
  const mid = { ...old, v3Textile: t, history: [...(Array.isArray(old.history) ? old.history : []), line] };
  if (added.length > 1) return checkStep(who, desk, mid, rec, last, need);
  if (outside(changedKeys(mid, rec), []).length) no(S.notStep);
  return { name: 'referral', account: acct, at: new Date().toISOString() };
}

/* 2.2: the Department supports at most two Centres of Excellence (15.2). Version 3 counts the other Centres approved
   and not lapsed (centreCounts) before a Centre is recommended for approval, with or without conditions, and before
   it is approved, and then refuses with S22.centres when there are two. The count needs the other applications, so
   the save path makes it when centresToCount says the save needs it, and gives it to checkStep (centres), which
   refuses at the point of the step where Version 3 does: after the documents marked for resubmission, before the
   appraisal record is read, and at approval before anything else of 2.2. */
export const centresToCount = (old: any, rec: any) => strand22(old) === 'coe' && (
  (old.stage === 'sec_appraisal' && rec.stage === 'amc_review' && (rec.recKind === 'approval' || rec.recKind === 'conditions'))
  || (old.stage === 'amc_review' && rec.stage === 'sanctioned'));
export const centreCounts = (a: any, id: string) => !!a && a.id !== id && strand22(a) === 'coe' && a.stage === 'sanctioned' && !(a.life && a.life.lapsed);

/* ---------------- the steps ---------------- */
/* fields only a step may change; any other field (the screens' own working notes) may change with any step */
const CONTROLLED = ['stage', 'deficiency', 'deficiencyRemarks', 'resubmitCount', 'docs', 'otherDocs', 'recKind', 'score', 'coi', 'ruleChecks',
  'assist', 'assistUnit', 'eligibleCost', 'cuttingEdge', 'v3Rsd', 'life', 'deferredAt', 'values', 'title', 'group', 'applicantName',
  'entityName', 'eligibility', 'form', 'formAnnex', 'zoneId', 'zoneName', 'combinedFile', 'basic', 'amount', 'amountUnit', 'refNo', 'eligibleCost25',
  /* 1.2's appraisal record (its investment sets the Production Obligation), 2.2's referral to the Ministry of Textiles,
     and v2's ANRF referral, which Version 3 never writes */
  'v3Appraisal', 'v3Textile', 'referral',
  /* 2.3's appraisal record, which the Decision desk's panel and the Sanction Order read (v3-layer 5776-5801); the
     Appraisal desk writes it with its recommendation (5880-5894) */
  'v3Su'];

/* centres: for a 2.2 Centre of Excellence, the other Centres approved and not lapsed (0 when not counted) */
type Ctx = { who: Who; desk: string | null; old: any; rec: any; line: any; centres: number };
type Step = { name: string; by: 'applicant' | string; at: string[]; re: RegExp; fields: string[]; follow?: string[]; check?: (c: Ctx) => void };
const remarks = (c: Ctx) => String(c.line.remarks || '').trim();
/* the remarks the official typed. With a recommendation for approval or an approval the screens add the amount saved
   with it to the end of the line, "Recommended assistance: ₹5.00 Cr." (or "Sanctioned ..."), after a full stop when
   anything was typed (page-717 withAmount and its fmtAmt). A line that holds only that sentence had no remarks typed. */
const fmtAmt = (n: number, unit: string) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${unit}`;
const typed = (c: Ctx, label: 'Recommended' | 'Sanctioned') => {
  const r = remarks(c), a = c.rec.assist;
  return a != null && a !== '' && r === `${label} assistance: ${fmtAmt(+a, String(c.rec.assistUnit))}.` ? '' : r;
};

const STEPS: Step[] = [
  /* the applicant answers a return (at most twice) */
  { name: 'resubmit', by: 'applicant', at: ['department_scrutiny', 'sec_appraisal', 'amc_review'], re: /^Applicant resubmitted( documents)? \((\d+)\/(\d+)\)$/,
    fields: ['deficiency', 'deficiencyRemarks', 'resubmitCount', 'docs', 'otherDocs'], follow: ['docs', 'otherDocs'],
    check: c => {
      if (!c.old.deficiency || c.rec.deficiency) no(S.notStep);
      const n = (+c.old.resubmitCount || 0) + 1, m = /\((\d+)\/(\d+)\)$/.exec(c.line.action)!;
      if (+c.rec.resubmitCount !== n || +m[1] !== n || n > 2) no(S.notStep);
      if (!/Comment: \S/.test(remarks(c)) && !/^Responding to:/.test(remarks(c))) no(S.comment);
      docsKept(c.old, c.rec);
    } },
  /* the PMA's Scrutiny */
  { name: 'admit', by: 'scrutiny', at: ['department_scrutiny'], re: /^(Scrutiny complete · forwarded to |Verified by the Department · placed before the AMC \(para 12\.2\)$)/, fields: ['stage', 'ruleChecks', 'coi'], follow: ['ruleChecks', 'coi'],
    check: c => {
      if (pendingMarks(c.old)) no(S.marksPending);
      if (c.old.deficiency) no(S.notStep);
      /* the forward goes to Appraisal; only 1.1's additional zone goes from the Department's verification to the AMC
         (12.2), with its own line */
      const verified = /^Verified by the Department/.test(c.line.action);
      if (verified ? !(additionalZone(c.old) && c.rec.stage === 'amc_review') : c.rec.stage !== 'sec_appraisal') no(S.notStep);
    } },
  { name: 'return', by: 'scrutiny', at: ['department_scrutiny'], re: /^Returned for deficiency \(.+\)$/, fields: ['deficiency', 'deficiencyRemarks', 'docs', 'ruleChecks', 'coi'], follow: ['ruleChecks', 'docs', 'coi'],
    check: c => returned(c, S.bothUsedScrutiny) },
  { name: 'reject', by: 'scrutiny', at: ['department_scrutiny'], re: /^Rejected at preliminary scrutiny: a mandatory condition is not met$/, fields: ['stage', 'ruleChecks', 'coi'], follow: ['ruleChecks', 'coi'],
    check: c => { if (c.rec.stage !== 'rejected') no(S.notStep); if (!remarks(c)) no(S.remarksMand); } },
  { name: 'mark', by: 'scrutiny|appraisal', at: ['department_scrutiny', 'sec_appraisal'], re: /^Document marked for resubmission: /, fields: ['docs'],
    check: c => docsMarkedOnly(c.old, c.rec) },
  /* the PMA's Appraisal */
  { name: 'recommend', by: 'appraisal', at: ['sec_appraisal'], re: /^Appraisal complete · recommended to AMC: (approval|approval with conditions|deferment pending information|rejection)$/,
    fields: ['stage', 'recKind', 'score', 'coi', 'assist', 'assistUnit', 'eligibleCost', 'cuttingEdge', 'v3Rsd', 'v3Appraisal', 'ruleChecks', 'v3Su'],
    follow: ['recKind', 'score', 'coi', 'assist', 'assistUnit', 'eligibleCost', 'cuttingEdge', 'v3Rsd', 'v3Appraisal', 'ruleChecks', 'v3Su'],
    check: c => {
      if (c.old.deficiency) no(S.notWaitingApp);
      if (pendingMarks(c.old)) no(S.marksPending);
      const kind = { approval: 'approval', 'approval with conditions': 'conditions', 'deferment pending information': 'defer', rejection: 'reject' }[/: (.+)$/.exec(c.line.action)![1]];
      /* the screens offer approval, approval with conditions and rejection, never a deferment (the older screens' list,
         and Version 3 takes away any such choice) */
      if (kind === 'defer') no(S.notStep);
      if (c.rec.stage !== 'amc_review' || (c.rec.recKind != null && c.rec.recKind !== kind)) no(S.notStep);
      if (c.old.code === '2.2') recommend22(c, kind);
      if (kind !== 'approval' && !(kind === 'conditions' ? typed(c, 'Recommended') : remarks(c))) no(S.remarksRec);
    } },
  { name: 'return', by: 'appraisal', at: ['sec_appraisal'], re: /^Returned for deficiency \(.+\)$/, fields: ['deficiency', 'deficiencyRemarks', 'docs', 'coi'], follow: ['docs', 'coi'],
    check: c => returned(c, S.bothUsed) },
  /* the Department's Decision */
  { name: 'approve', by: 'decision', at: ['amc_review'], re: /^AMC approved( with conditions)? · the Department to issue the (Approval Letter|Sanction Letter|Sanction Order)$/,
    fields: ['stage', 'assist', 'assistUnit', 'life', 'coi', 'eligibleCost', 'cuttingEdge'], follow: ['assist', 'assistUnit', 'life', 'coi', 'eligibleCost', 'cuttingEdge'],
    check: c => {
      if (c.old.deficiency) no(S.notWaitingDec);
      const doc = /^1\.[123]$/.test(c.old.code) ? 'Approval Letter' : 'Sanction Order';
      if (c.rec.stage !== 'sanctioned' || !c.line.action.endsWith(doc)) no(S.notStep);
      /* 2.2: the count of Centres of Excellence, then what is settled in its appraisal record, are checked first, as
         Version 3 checks them first */
      if (c.old.code === '2.2' && strand22(c.old) === 'coe' && c.centres >= 2) no(S22.centres);
      if (c.old.code === '2.2') approve22(c);
      if (c.old.recKind === 'reject') no(/^1\.[34]$/.test(c.old.code) ? S.recRejected : S.committeeRejected);
      /* 2.2 reaches the Decision desk only by a recommendation of approval (the forward goes to Appraisal) */
      if (c.old.code === '2.2' && c.old.recKind !== 'approval' && c.old.recKind !== 'conditions') no(S.notStep);
      const mx = matrixOf(c.old);
      if (mx && mx.min != null && !(c.old.score && +c.old.score.total >= mx.min))
        no(c.old.code === '1.4' ? [`The proposal has not reached the minimum score ordinarily needed (para ${mx.minPara}). It cannot be approved. Reject it.`, `प्रस्ताव को सामान्यतः आवश्यक न्यूनतम अंक नहीं मिले हैं (पैरा ${mx.minPara})। यह अनुमोदित नहीं हो सकता। इसे अस्वीकार करें।`] : S.belowMin);
      /* 2.2: the amount sanctioned, even when it is the one recommended */
      if (c.old.code === '2.2') { const p = moneyProblem(withAssist(c.rec)); if (p) no(p); }
      /* the remarks last, as the older screens ask for them after every other check of the step */
      if (/with conditions/.test(c.line.action) && !typed(c, 'Sanctioned')) no(S.remarksDec);
    } },
  { name: 'decline', by: 'decision', at: ['amc_review'], re: /^AMC rejected the application$/, fields: ['stage', 'coi'], follow: ['coi'],
    check: c => { if (c.old.deficiency) no(S.notWaitingDec); if (c.rec.stage !== 'rejected') no(S.notStep); if (!remarks(c)) no(S.remarksDec); } },
  { name: 'send back', by: 'decision', at: ['amc_review'], re: /^Returned to .+ by AMC$/, fields: ['stage', 'coi'], follow: ['coi'],
    /* the Department's Decision desk asks why before anything else (v3-layer) */
    check: c => { if (c.old.deficiency) no(S.notWaitingDec); if (!remarks(c)) no(S.remarksBack);
      /* to the PMA's Recommendation; 1.1's additional zone, which has none (12.2), to the PMA's Scrutiny, which verified it */
      const direct = additionalZone(c.old);
      if (c.rec.stage !== (direct ? 'department_scrutiny' : 'sec_appraisal') || (c.line.action === 'Returned to PMA Scrutiny by AMC') !== direct) no(S.notStep); } },
  { name: 'defer', by: 'decision', at: ['amc_review'], re: /^AMC deferred the decision pending information$/, fields: [], check: () => no(S.noDefer) }
];

/* a return names what is wrong (asked first, by the PMA's desks), is one of the two the applicant may answer (used: the
   desk's own words when both are used), and the files the applicant gave stay as they were */
function returned(c: Ctx, used: Pair) {
  if (c.old.deficiency || !c.rec.deficiency) no(S.notStep);
  if (!remarks(c) || !String(c.rec.deficiencyRemarks || '').trim()) no(S.remarksRet);
  if ((+c.old.resubmitCount || 0) >= 2) no(used);
  docsMarkedOnly(c.old, c.rec);
}
/* officials only mark documents (flag and comment); the files stay the applicant's */
function docsMarkedOnly(old: any, rec: any) {
  const a = Array.isArray(old.docs) ? old.docs : [], b = Array.isArray(rec.docs) ? rec.docs : [];
  if (a.length !== b.length) no(S.notStep);
  const strip = (d: any) => { const x = { ...(d || {}) }; delete x.flagged; delete x.comment; return canon(x); };
  a.forEach((d: any, i: number) => { if (strip(d) !== strip(b[i])) no(S.notStep); });
}
/* Version 3 marks a document for resubmission as a working note on the document (pendingFlag: comment, by, at), with no
   history line, and may take the mark away again. The marks reach the history only when the desk returns the
   application: one line per marked document, then the return, in one save (marksThenReturn). Only the PMA's Scrutiny
   desk (at scrutiny) and Appraisal desk (at appraisal) mark, while the application is with them; a forward or a
   recommendation waits until the marks are returned or taken away (v3-layer 8025-8070). */
const MARKED = /^Document marked for resubmission: /;
const pendingMarks = (a: any) => (Array.isArray(a.docs) ? a.docs : []).some((d: any) => d && d.pendingFlag != null);
function flagsOnly(old: any, rec: any) {
  const a = Array.isArray(old.docs) ? old.docs : [], b = Array.isArray(rec.docs) ? rec.docs : [];
  if (a.length !== b.length) return false;
  const strip = (d: any) => { if (!isObj(d)) return canon(d); const x = { ...d }; delete x.pendingFlag; return canon(x); };
  return a.every((d: any, i: number) => strip(d) === strip(b[i]));
}
function markDesk(who: Who, desk: string | null, old: any) {
  const mine = deskOf(who, desk);
  if (old.deficiency || !((mine === 'scrutiny' && old.stage === 'department_scrutiny') || (mine === 'appraisal' && old.stage === 'sec_appraisal'))) no(S.marksDesk);
}
function flagChecks(who: Who, desk: string | null, old: any, rec: any) {
  markDesk(who, desk, old);
  const a = Array.isArray(old.docs) ? old.docs : [], b = Array.isArray(rec.docs) ? rec.docs : [];
  b.forEach((d: any, i: number) => {
    const p0 = isObj(a[i]) ? a[i].pendingFlag : undefined, p1 = isObj(d) ? d.pendingFlag : undefined;
    if (p1 == null || canon(p0) === canon(p1)) return;
    if ((+old.resubmitCount || 0) >= 2) no(S.marksUsed);
    if (!keysAre(p1, ['comment', 'by', 'at']) || typeof p1.comment !== 'string' || typeof p1.by !== 'string') no(S.notStep);
    if (!p1.comment.trim()) no(S.marksWhat);
    timeOk(p1.at);
  });
}
/* each history line as the screens write it (addHistory, page-f0 429): actor, role, action, remarks and the time, in the
   signed-in person's name (v3's session name, stored cleaned), and a time (see timeOk). An
   applicant's answer to a return carries the name on the application (page-f0 1173, v3-layer 7774), which is theirs. */
const LINE_KEYS = ['actor', 'role', 'action', 'remarks', 'at'];
function lineOk(who: Who, old: any, l: any) {
  if (!keysAre(l, LINE_KEYS) || LINE_KEYS.some(k => typeof l[k] !== 'string')) no(S.notStep);
  const me = cleanText(String(who.account?.name ?? ''));
  if (l.actor !== me && !(who.kind === 'applicant' && l.actor === old.applicantName)) no(S.notStep);
  timeOk(l.at);
  if ((who.kind === 'applicant') !== (l.role === 'applicant')) no(S.notStep);
}
function marksThenReturn(who: Who, desk: string | null, old: any, rec: any, last: LastStep, need: LifeNeed, added: any[]): LastStep {
  const k = added.length - 1, ret = added[k] || {};
  for (const l of added) lineOk(who, old, l);
  if (!/^Returned for deficiency \(.+\)$/.test(String(ret.action || ''))) no(S.oneStep);
  markDesk(who, desk, old);
  if ((+old.resubmitCount || 0) >= 2) no(S.notStep);
  const role = desk === 'scrutiny' ? 'department' : 'sec_incentives';
  const docs: any[] = Array.isArray(old.docs) ? old.docs : [];
  const marks = docs.filter(d => isObj(d) && d.pendingFlag != null);
  if (marks.length !== k) no(S.notStep);
  marks.forEach((d, j) => {
    const l = added[j] || {};
    if (l.action !== `Document marked for resubmission: ${d.name}` || String(l.remarks ?? '') !== String(d.pendingFlag.comment ?? '') || l.role !== role) no(S.notStep);
    timeOk(l.at);
  });
  const mid = {
    ...old, history: [...(Array.isArray(old.history) ? old.history : []), ...added.slice(0, k)],
    docs: docs.map(d => { if (!isObj(d) || d.pendingFlag == null) return d; const { pendingFlag, ...x } = d; return { ...x, flagged: true, comment: pendingFlag.comment }; })
  };
  return checkStep(who, desk, mid, rec, last, need);
}
/* in an answer to a return, a document may be replaced, but the earlier file stays listed among its versions */
function docsKept(old: any, rec: any) {
  const a = Array.isArray(old.docs) ? old.docs : [], b = Array.isArray(rec.docs) ? rec.docs : [];
  if (b.length < a.length) no(S.notStep);
  a.forEach((d: any, i: number) => {
    const n = b[i] || {};
    if (String(n.name || '') !== String(d.name || '')) no(S.notStep);
    const files = (x: any) => canon([x, ...(Array.isArray(x.more) ? x.more : [])].map((f: any) => [String(f?.fileName || ''), +f?.size || 0]));
    const same = files(n) === files(d);
    const kept = (Array.isArray(n.versions) ? n.versions : []).some((v: any) => v && String(v.fileName || '') === String(d.fileName || '') && canon(v.more ?? null) === canon(d.more ?? null));
    moreOk(n);
    if (!same && d.fileName && !kept) no(S.notStep);
  });
}

const deskOf = (who: Who, desk: string | null) => (who.kind === 'applicant' ? 'applicant' : desk || '');
const changedKeys = (old: any, rec: any) => [...new Set([...Object.keys(old || {}), ...Object.keys(rec || {})])]
  .filter(k => k !== 'history' && canon(old[k]) !== canon(rec[k]));
const outside = (keys: string[], allowed: string[]) => keys.filter(k => CONTROLLED.includes(k) && !allowed.includes(k));

export type LastStep = { name: string; account: string; at: string } | null;
const FOLLOW_MS = 15 * 60_000;

/* Checks one save of an existing application. Returns the step taken, or null when the save finished the last step
   (or, after approval, recorded a step of the after-approval record). Refuses anything else. centres: for a save of
   a 2.2 Centre of Excellence that centresToCount names, the other Centres approved and not lapsed (centreCounts). */
export function checkStep(who: Who, desk: string | null, old: any, rec: any, last: LastStep, need: LifeNeed = { files: [] }, centres = 0): LastStep {
  const n0 = Array.isArray(old.history) ? old.history.length : 0;
  const added = (Array.isArray(rec.history) ? rec.history : []).slice(n0);
  const sanctioned = old.stage === 'sanctioned';
  /* part 2: the after-approval steps (life.ts and each Sub-component's own file). A step there may write two lines
     (2.3's acceptance with the Project Lead's letter); its own rules say so. */
  const lifeRules = sanctioned && isLifeCode(old.code);
  /* 2.2: the referral to the Ministry of Textiles may come in the same save as the forward to Appraisal, the
     referral first (Version 3 records it when the forward is pressed with the referral ticked) */
  const textilePair = old.code === '2.2' && added.length === 2 && String((added[0] || {}).action || '') === REFERRED && FORWARDED.test(String((added[1] || {}).action || ''));
  /* the marked documents go into the history with the return (see marksThenReturn) */
  if (!sanctioned && added.length > 1 && MARKED.test(String((added[0] || {}).action || ''))) return marksThenReturn(who, desk, old, rec, last, need, added);
  if (added.length > 1 && !lifeRules && !textilePair) no(S.oneStep);
  const keys = changedKeys(old, rec), mine = deskOf(who, desk), acct = who.account!.id;
  const stamp = (name: string): LastStep => ({ name, account: acct, at: new Date().toISOString() });
  const afterApproval = (lines: any[]) => {
    const r = checkLife(who, desk, old, rec, lines, need);
    /* a step after approval changes the after-approval record, and only what the step itself names besides */
    if (keys.some(k => k !== 'life' && !r.top.includes(k))) no(S.notStep);
    return r.name === 'start' && last ? last : stamp(r.name);
  };

  /* the after-approval record: its steps are checked one by one in the next part; here only that nothing else changes */
  const lifeOnly = (ks: string[]) => { if (outside(ks, ['life']).length) no(S.notStep); };

  if (!added.length) {
    /* nothing but a remark added to the newest line (see sync.ts), or the screens' own working notes */
    if (!outside(keys, []).length) return last;
    /* a document marked for resubmission, or its mark taken away (no history line until the return) */
    if (!sanctioned && !outside(keys, ['docs']).length && flagsOnly(old, rec)) { flagChecks(who, desk, old, rec); return last; }
    /* 2.2 keeps no conflict declaration (its Guidelines have none), so the screens take one away */
    if (old.code === '2.2' && keys.length === 1 && keys[0] === 'coi' && rec.coi == null) return last;
    if (lifeRules && keys.includes('life')) return afterApproval([]);
    const st = last && STEPS.find(s => s.name === last.name);
    const fresh = !!last && last.account === acct && Date.now() - Date.parse(last.at) < FOLLOW_MS;
    /* 2.2 takes none (see the top of this file) */
    if (st && fresh && old.code !== '2.2' && !outside(keys, st.follow || []).length) { contentChecks(old, rec, st.name); return last; }
    if (sanctioned) { lifeOnly(keys); return last; }
    if (st && !fresh) no(S.late);
    no(S.notStep);
  }

  const line = added[0] || {};
  for (const l of added) lineOk(who, old, l);
  const action = String(line.action || '');
  /* 2.2, research: the referral to the Ministry of Textiles (21.2), alone or with the forward */
  if (old.code === '2.2' && action === REFERRED) return referral22(who, desk, old, rec, last, need, added, acct);
  if (lifeRules) return afterApproval(added);
  const st = STEPS.find(s => s.re.test(action) && s.by.split('|').includes(mine) && s.at.includes(old.stage));
  if (!st) {
    /* after approval: the steps of the after-approval record (letters, conditions, claims, releases and the rest) */
    if (sanctioned) { lifeOnly(keys); return { name: 'after approval', account: acct, at: new Date().toISOString() }; }
    /* a step of another desk, or at another stage */
    if (STEPS.some(s => s.re.test(action))) no(S.notYours);
    /* before approval Version 3 writes no line but those of the steps above (2.2's referral to the Ministry of
       Textiles is checked as a step of its own), so any other line, a near copy of one included, is not a step */
    return no(S.notStep);
  }
  if (outside(keys, (old.code === '2.2' && FIELDS22[st.name]) || st.fields).length) no(S.notStep);
  st.check?.({ who, desk, old, rec, line, centres });
  contentChecks(old, rec, st.name);
  return { name: st.name, account: acct, at: new Date().toISOString() };
}

/* what is recorded with a step: the amount within the Guidelines, the marks of the matrix */
function contentChecks(old: any, rec: any, step: string) {
  /* the after-approval record starts empty, at approval */
  if (old.stage !== 'sanctioned' && canon(old.life) !== canon(rec.life) && (old.life || !newLifeOk(old, rec))) no(S.notStep);
  const amountChanged = canon(old.assist) !== canon(rec.assist) || canon(old.assistUnit) !== canon(rec.assistUnit)
    || canon(old.eligibleCost) !== canon(rec.eligibleCost) || canon(old.cuttingEdge) !== canon(rec.cuttingEdge) || canon(old.v3Rsd) !== canon(rec.v3Rsd);
  if (amountChanged && rec.assist != null) {
    if (step === 'recommend' && (rec.recKind === 'defer' || rec.recKind === 'reject')) no(S.noAmount);
    const p = moneyProblem(rec); if (p) no(p);
  }
  /* 1.2: the investment the PMA accepts reaches the minimum, as the page asks */
  if (rec.code === '1.2' && rec.v3Appraisal != null && canon(old.v3Appraisal) !== canon(rec.v3Appraisal)
    && !(isObj(rec.v3Appraisal) && typeof rec.v3Appraisal.eci === 'number' && rec.v3Appraisal.eci >= leastEci(rec.values || {}))) no(S.eciLow);
  if (canon(old.score) !== canon(rec.score) || canon(old.recKind) !== canon(rec.recKind)) { const p = scoreProblem(rec); if (p) no(p); }
}

/* ---------------- a new application ---------------- */
/* the application windows (the owner, 7 December 2026), as the screens hold them (v2-layer: Calls for Proposals): they hold
   for a call the Department has not set itself */
const WINDOWS: Record<string, { opens: string; closes: string }> = {
  '1.1': { opens: '2026-12-31', closes: '2027-01-31' }, '1.2': { opens: '2027-01-31', closes: '2027-03-15' },
  '1.3': { opens: '2026-12-20', closes: '2027-02-28' }, '1.4': { opens: '2026-12-20', closes: '2027-01-31' },
  '2.1': { opens: '2026-12-20', closes: '2027-01-31' }, '2.2': { opens: '2026-12-20', closes: '' },
  '2.3': { opens: '2026-12-20', closes: '2027-01-31' }
};
/* the call of the Sub-component must be open. In the demonstration every call is open, whatever its dates, as the screens
   say ("Open for testing"; the owner: "keep calls open for testing") */
export function callOpen(code: string, set: any, demo: boolean) {
  if (demo) return true;
  const call = set || WINDOWS[code];
  if (!call) return false;
  /* open on some computer's "today" (see latestToday): a day from the earliest to the latest today lies in the call */
  if (!call.opens) return false;
  const from = call.opens > earliestToday() ? call.opens : earliestToday();
  const to = call.closes && call.closes < latestToday() ? call.closes : latestToday();
  return from <= to;
}

/* the registered kind of entity must be one that may apply for the Sub-component (Version 3's message) */
export function kindProblem(code: string, regType: string): Pair | null {
  const R = rules(), ok: string[] | undefined = R.who[code];
  const key = Object.keys(R.types).find(x => R.types[x][0] === regType) || R.legacy[regType] || '';
  if (!regType || !ok || ok.includes(key)) return null;
  if (code === '1.4' && ['park', 'assoc', 'sec8', 'coop', 'company', 'llp', 'firm', 'edu'].includes(key))
    return ['This Sub-component is applied for by a State Government corporation, agency, authority or SPV. Your kind of entity should submit its proposal through the State Government agency concerned.', 'यह उप-घटक राज्य सरकार के निगम, एजेंसी, प्राधिकरण या एसपीवी द्वारा आवेदन किया जाता है। आपकी संस्था को अपना प्रस्ताव संबंधित राज्य सरकार की एजेंसी के माध्यम से भेजना चाहिए।'];
  if (code === '2.3') return ['Start-up Support is applied for by a recognised Incubator on behalf of a DPIIT-recognised start-up. A start-up cannot apply directly.', 'स्टार्ट-अप सहायता के लिए आवेदन मान्यता प्राप्त इन्क्यूबेटर डीपीआईआईटी-मान्यता प्राप्त स्टार्ट-अप की ओर से करता है। स्टार्ट-अप सीधे आवेदन नहीं कर सकता।'];
  const names = (hi: boolean) => ok.map(k => R.types[k][hi ? 1 : 0]).join('; ');
  return [`This Sub-component is for: ${names(false)}. Your registered kind of entity is not among them.`, `यह उप-घटक इनके लिए है: ${names(true)}। आपकी पंजीकृत संस्था का प्रकार इनमें नहीं है।`];
}

/* 2.1: the last day on which a claim may be made for a certificate issued on this day (10.4): the same day of the month three
   months later, or the last day of that month where it is shorter */
export function lastClaimDay(issued: string) {
  const [y, m, d] = issued.split('-').map(Number), end = new Date(Date.UTC(y, m + 3, 0));
  if (end.getUTCDate() > d) end.setUTCDate(d);
  return end.toISOString().slice(0, 10);
}

/* what a new application must hold: the step "Application submitted", nothing that officials record, every document */
export function checkNewRecord(rec: any) {
  const h = Array.isArray(rec.history) ? rec.history : [];
  if (h.length !== 1 || h[0].action !== 'Application submitted' || h[0].role !== 'applicant') no(S.notStep);
  for (const k of ['recKind', 'score', 'coi', 'ruleChecks', 'assist', 'eligibleCost', 'cuttingEdge', 'v3Rsd', 'life', 'deferredAt']) if (rec[k] != null) no(S.notStep);
  const docs = Array.isArray(rec.docs) ? rec.docs : [];
  if (!docs.length && !(Array.isArray(rec.otherDocs) && rec.otherDocs.length) && !rec.combinedFile) no(S.docsMissing);
  if (docs.some((d: any) => !d || !d.uploaded || !d.fileName)) no(S.docsMissing);
  docs.forEach(moreOk);
  if (rec.code === '2.1') {
    const issued = (rec.values || {}).issued;
    if (!isDay(issued)) no(S.issuedDate);
    if (issued > latestToday()) no(S.issuedAhead);
    if (lastClaimDay(issued) < earliestToday()) no(S.issuedOver);
  }
}
/* a document uploaded as more than one file (the owner, 24 December 2026): the others are in its `more`, each with its name and size */
function moreOk(d: any) {
  if (!isObj(d) || d.more === undefined) return;
  if (!Array.isArray(d.more) || !d.more.length || d.more.length >= MAX_FILES) no(S.notStep);
  d.more.forEach((x: any) => {
    if (!isObj(x) || Object.keys(x).some(k => !['fileName', 'size', 'key'].includes(k)) || typeof x.fileName !== 'string' || !x.fileName || !(+x.size > 0)) no(S.docsMissing);
  });
}
