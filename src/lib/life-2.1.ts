/* Sub-component 2.1, Certification and Testing Support: the steps after approval, as Version 3's screens take them.
   The rules are Version 3's own: its settings for 2.1 as the page loads (v3-layer 5924-5993), its 2.1 screens
   (v3-layer 6018-6073) and the block 2.1 shares with 2.3 (v3-layer 9440-9754), over v2's after-approval engine
   (v2-layer 4284-4740) and v3's checks when a button is pressed (v3-layer 3905-4056). "v2" and "v3" below are those
   two files.

   After approval a 2.1 application has one letter, the Sanction Order, and one claim: the application itself
   (Annexure III). Issuing the Order makes that claim, already approved for the sanctioned amount (v2 4655-4657). The
   Department's Letters and releases desk then records its release through PFMS, and the claim closes (18.2). The
   Letters desk, or the PMA's verification desk, may record an inspection at any time. Once money is released, the
   Letters desk may raise a recovery, which the applicant refunds and the Letters desk confirms. There is no acceptance,
   agreement, condition precedent, report, request or completion step (v3 5974-5992, 6038-6041).

   The release and recovery boxes are typed in lakh, but v3 turns them into crore before its checks and v2's steps read
   them (v3 9498-9505, 9725-9729), so the record keeps crore, as the shared checks expect. The history lines say lakh
   below one crore (v2 rs, 3859), as the shared withRs does. v3 rewords the approval line from "Sanction Letter" to
   "Sanction Order" (v3 9483-9495); v3words.ts does the same on both sides of every save.

   Each step also writes only what v2's screens write (see written() below): every box read trimmed and no longer than
   the box takes, a date the date box can give, an amount as v3's lakh box gives it, the history line and the file with
   their own keys, each name a text and the same as on the step's history line, and the amounts of one click in one
   language.

   New Hindi (Version 3 has these in English only: they are in neither CIPS_HI nor v2's table of after-approval words,
   v2 5040-5141, so a Hindi page shows them in English):
   - "Add the findings." (v2 4706): "निष्कर्ष जोड़ें।"
   - "Add the details." (v2 4719): "विवरण जोड़ें।" ("Details" is "विवरण" on 2.1's own screen, v3 6057)
   - "Enter an amount up to the {amount} approved." (v2 4696): "अनुमोदित {amount} तक की राशि दर्ज करें।" (the same
     Hindi as life-1.2.ts, life-1.4.ts, life-2.2.ts and life-2.3.ts) */
import { canon } from './canon';
import { clean } from './clean';
import { Refused } from './http';
import {
  register, act, h, S, M, no, clone, keysAre, sameText, trailOk, fresh, lettersDesk, isApplicant, atDesk, only, sumPositive,
  changedIndex, latestToday, isDay, txt, rsBoth, type Ctx, type Result, type Pair
} from './life';

/* v2's own words when a box is left empty and v3's check has passed (v2 4706, 4719); their Hindi is new (above) */
const FINDINGS: Pair = ['Add the findings.', 'निष्कर्ष जोड़ें।'];
const DETAILS: Pair = ['Add the details.', 'विवरण जोड़ें।'];

/* the keys v2 writes on the claim made with the Order (v2 4657), on an entry of a claim's trail (v2 tr, 4645), on a
   history line (addHistory, page-f0 428-430, through v2 hist, 4644) and on a file taken with a step (v2 fileOf, 4006,
   through the bridge's uploadNow) */
const CLAIM_KEYS = ['id', 'n', 'label', 'amount', 'approved', 'docs', 'on', 'chain', 'at', 'status', 'trail'];
const TRAIL_KEYS = ['what', 'remarks', 'by', 'role', 'at'];
const LINE_KEYS = ['actor', 'role', 'action', 'remarks', 'at'];
const FILE_KEYS = ['name', 'size', 'at', 'k'];

const isObj = (x: any) => !!x && typeof x === 'object' && !Array.isArray(x);
/* a save that adds one entry to a list and changes nothing else in it */
const adds = (a: any, b: any) => Array.isArray(b) && b.length === (a || []).length + 1 && canon(b.slice(0, -1)) === canon(a || []);
/* A box as v2 reads it: trimmed (val, v2 4642) and no longer than the box takes (maxlength: every remarks box 2000,
   4412; the PFMS reference 40, 4522; the UTR 30, 4589). The boxes of the Order's items take any length (4425). */
const typed = (s: any, max = 2000) => typeof s === 'string' && s === s.trim() && s.length <= max;
/* a day the date box can give (v2 4523, 4563, 4585, 4589 are type="date"): a day of the calendar, not 2026-02-30 */
const realDay = (d: any) => { if (!isDay(d)) return false; const t = Date.parse(`${d}T00:00:00Z`); return isFinite(t) && new Date(t).toISOString().slice(0, 10) === d; };
/* A day the date box cannot give is answered as a date box left empty (v3's "no date" words, 3904-3906, 4003, 4042,
   4049), at the place v3 asks for the date: the shared step is shown it as none, so everything v3 asks before the
   date is asked first. */
const noDay = (c: Ctx, d: any, put: (L: any) => void): Ctx => {
  if (!isDay(d) || realDay(d)) return c;
  const L1 = clone(c.L1); put(L1);
  return { ...c, L1 };
};

/* What one step writes, as v2 writes it. It runs once the step's own checks have passed, so a save the screens make
   is never refused here and one they never make is, as "not a step of the workflow". The names: v2 writes the
   signed-in person's name (who, 3851) on the step's entry and on its history line in the same click, so they are the
   same text; whether that is the account's own name is for the shared engine. */
function written(c: Ctx, r: Result): Result {
  const { L0, L1, line } = c;
  const bad = (x: unknown) => { if (x) no(M.notStep); };
  const named = (by: any) => bad(typeof by !== 'string' || !line || by !== line.actor);
  /* the file the bridge sent at the click, as its answer names it (so sync.ts always has its size to compare) */
  const upload = (f: any) => { bad(!keysAre(f, FILE_KEYS) || typeof f.name !== 'string' || typeof f.size !== 'number' || typeof f.at !== 'string'); fresh(f.at); };
  /* v3 9725-9726: a lakh box is turned into crore, rounded to nine places, before v2 reads it */
  const lakhBox = (v: any) => bad(typeof v !== 'number' || Math.round(v * 1e9) / 1e9 !== v);
  for (const l of c.lines) bad(!keysAre(l, LINE_KEYS) || typeof l.actor !== 'string' || typeof l.remarks !== 'string');
  switch (r.name) {
    case 'issue': {                                                                                                   /* 4650 */
      const x = L1.letters[L0.letters.length];
      bad(!typed(x.note) || x.items.some((it: any) => it.value !== it.value.trim()));
      named(x.by);
      break;
    }
    case 'release': {                                                                                                 /* 4697-4698 */
      const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i], c1 = L1.claims[i], rel = c1.release, t = c1.trail[c1.trail.length - 1];
      named(rel.by);
      lakhBox(rel.amount);
      /* v2 rs (3859) takes the page's language, which one click cannot change: the trail and the line say it alike */
      const en = rsBoth(+rel.amount)[0];
      bad(sameText(c.old, `Released ${en} through PFMS`, t.what) !== sameText(c.old, `${c0.label}: ${en} released through PFMS`, line.action, 'action'));
      break;
    }
    case 'inspection': {                                                                                              /* 4706: a file, or none */
      const x = L1.inspections[L1.inspections.length - 1];
      bad(!typed(x.findings));
      if (x.file !== null) upload(x.file);
      named(x.by);
      break;
    }
    case 'recovery': {                                                                                                /* 4719 */
      const x = L1.recoveries[L1.recoveries.length - 1];
      bad(!typed(x.note));
      lakhBox(x.amount);
      named(x.by);
      break;
    }
    case 'refund received':                                                                                           /* 4721 */
      named(L1.recoveries[changedIndex(L0.recoveries || [], L1.recoveries)].confirmed.by);
      break;
  }
  return r;
}

/* A step 2.1's screens never offer. Each button is one person's, so v3 asks first whether the person may press it, then
   finds that nothing is due; which button a save would be is seen from what it writes. */
const notDue = (c: Ctx, letters: boolean) => { if (letters) lettersDesk(c); else isApplicant(c); return no(M.state); };

register('2.1', {
  /* v3 5924-5993: 2.1's data as the page has it once loaded. Left out, as no check reads them: the 21 rules
     (5927-5970), shown before approval only, and the claim's window, computation and limits (5983-5988), which are
     words on the screen. The Hindi that block adds to v3's dictionary is for the screens. */
  loaded(sp) {
    const so = (sp.letters || []).find((l: any) => /Sanction Order/.test(l.kind));
    if (so) so.para = '18.1, 18.2, 4.12';                                         /* 5972-5973 */
    sp.conditionsPrecedent = [];                    /* 5974: the bank details are in Annexure III, Part E */
    sp.reports = [];                                                              /* 5975 */
    sp.changes = [];                                                              /* 5976 */
    const c = sp.claims;
    if (c) {
      c.closesOnRelease = true;                     /* 5980: the claim closes when its release is recorded */
      c.para = '10, 16, 18';                                                      /* 5981 */
      c.form = '';                                  /* 5982: the claim is the application itself */
      c.verification = ['Department'];              /* 5989: so the claim's desks are the Department alone (v2 4319) */
      (c.instalments || []).forEach((i: any) => { i.condition = 'Sanction Order issued.'; });   /* 5990 */
    }
    sp.closure = { documents: [], rule: 'The claim closes when the reimbursement is released through PFMS and recorded.', para: '18.2' };   /* 5992 */
  },

  /* No narrowing for one application: none of v3's window.v3Spec hooks (v3-head 49-67; v3 6315-6319, 7164-7170,
     9172-9188) changes 2.1's data, and none of the engine's hooks (v3AfterRelease, v3Closable, v3ClaimChain,
     v3NextIndex, v3Share, v3DocNeeded, v3NoMoneyZone) acts for 2.1. */

  helpers: {
    /* the grounds of a recovery: v2's list holds 2.1's own grounds, then the common ones, each chosen by its place in
       the list (v2 4317, 4584, 4719); v3 6055 takes the common ones off the screen, so only 2.1's own can be chosen */
    recoveryKinds: base => app => base(app).slice(0, (S(app).recovery || []).length)
  },

  /* Issuing the Order also adds the claim, so a save that issues a letter is the issue, whatever else it adds (the
     shared order looks at the claims first, and would take it for a claim filed by the applicant). */
  route(c, changed) {
    if (changed.includes('letters')) return act(c, 'issue');
  },

  actions: {
    /* The Sanction Order (v3 3934-3946, then v2 4649-4659). */
    issue: (c, base) => {
      const { old, L0, L1 } = c, H = h(old);
      const k = (L0.letters || []).length, s = H.sanctioned(old), spec = H.claimsSpec(old);
      /* the letter, its number, its history line and v3's checks, as for every Sub-component; its claim is looked at
         below */
      const r = base({ ...c, L1: { ...L1, claims: L0.claims } });
      const l = H.letters(old)[k], x = L1.letters[k];
      /* v2 4425, 4650: one box for each item of the Order, in the order the data lists them, labelled with the item */
      const items = (l.contents || []).filter((t: string) => !/number and date|letter number/i.test(t));
      if (x.items.length !== items.length || x.items.some((it: any, i: number) => !keysAre(it, ['label', 'value']) || !sameText(old, it.label, items[i]) || typeof it.value !== 'string')) no(M.notStep);
      /* v2 4655-4657: the first letter of a reimbursement makes its one claim, approved for the sanctioned amount, at
         the desks that verify claims (the Department alone, v3 5989), with no papers of its own (they came with the
         application). The same officer writes the letter and the claim's first entry (v2 4651, 4645). */
      if (!(k === 0 && spec && spec.kind === 'reimbursement' && !(L0.claims || []).length && s != null)) {
        if (canon(L1.claims) !== canon(L0.claims)) no(M.notStep);
        return written(c, r);
      }
      const cl = Array.isArray(L1.claims) && L1.claims.length === 1 ? L1.claims[0] : null;
      if (!keysAre(cl, CLAIM_KEYS) || !Array.isArray(cl.trail) || cl.trail.length !== 1 || !keysAre(cl.trail[0], TRAIL_KEYS)) no(M.notStep);
      const t = cl.trail[0];
      trailOk(c, t, `Sanctioned in the ${l.kind}`);
      fresh(cl.on);
      const want = {
        id: 'CL-01', n: 0, label: 'Reimbursement', amount: s, approved: s, docs: [], on: cl.on, chain: H.verifiers(old), at: 0, status: 'approved',
        trail: [{ what: `Sanctioned in the ${l.kind}`, remarks: '', by: x.by, role: c.role, at: t.at }]
      };
      if (canon(clean(want)) !== canon(cl)) no(M.notStep);
      return written(c, r);
    },

    /* A claim that arrives already released is the Letters desk's release of a claim that is not there to release
       (v3 3995-3997: the desk, an amount sanctioned, then "not awaiting release"); any other is filed by the applicant. */
    fileClaim: (c, base) => {
      const cl = c.L1.claims[c.L1.claims.length - 1];
      if (isObj(cl) && (cl.status === 'released' || cl.release != null)) { lettersDesk(c); sumPositive(c); no(M.notAwaiting); }
      return base(c);
    },

    /* The claim is born approved, so the one move the screens offer is its release (v2 4520, 4693-4699). */
    claimMove: (c, base) => {
      const { L0, L1 } = c;
      const i = changedIndex(L0.claims, L1.claims), c0 = L0.claims[i] || {}, c1 = L1.claims[i] || {};
      if (!(c0.status === 'approved' && !c0.release && c1.status === 'released')) {
        /* the release changed once made: the Letters desk, then "not awaiting release" (v3 3996-3997) */
        if (c0.release && canon(c0.release) !== canon(c1.release)) { lettersDesk(c); sumPositive(c); no(M.notAwaiting); }
        /* verified, returned, rejected or answered: the claim is never under verification or returned, so the step is
           not due (v3 3981-3994) */
        if (c1.status !== c0.status) no(M.state);
        return base(c);
      }
      /* v3 3995-3996 first: the Letters desk, and an amount sanctioned. The reference is then the one typed in its box
         (v2 4697: text, at most 40 characters), which v3 measures (4001) and the history line repeats. */
      lettersDesk(c); sumPositive(c);
      const rel = isObj(c1.release) ? c1.release : {};
      if (!typed(rel.pfms, 40)) no(M.notStep);
      const r = base(noDay(c, rel.date, L => { L.claims[i].release.date = ''; }));
      /* the release adds one entry to the claim's trail, with v2's five keys, by the officer who records the release */
      const tr = c1.trail[c1.trail.length - 1];
      if (!keysAre(tr, TRAIL_KEYS) || tr.by !== rel.by) no(M.notStep);
      /* v2 4696: after v3's checks, v2's own step takes at most the amount approved, to the paisa (v3's check, 4006,
         and the shared one allow ₹10 over, as they do for the balance) */
      if (+rel.amount > +c0.approved + 1e-9) {
        const [en, hi] = rsBoth(+c0.approved);
        no([`Enter an amount up to the ${en} approved.`, `अनुमोदित ${hi} तक की राशि दर्ज करें।`]);
      }
      return written(c, r);
    },

    /* An inspection: v3's check (v3 4010: the desk, then the date), then v2's step asks for the findings (v2 4706). */
    inspection: (c, base) => {
      if (!(atDesk(c, 'letters') || atDesk(c, 'verify'))) only('verify');
      const { L0, L1 } = c;
      if (adds(L0.inspections, L1.inspections)) {
        const x = L1.inspections[L1.inspections.length - 1];
        if (isObj(x)) {
          if (!realDay(x.date) || x.date > latestToday()) no(M.date);
          if (!txt(x.findings)) no(FINDINGS);
        }
      }
      return written(c, base(c));
    },

    /* Recoveries and refunds (v3 4037-4051, then v2 4719-4721). */
    recoveryStep: (c, base) => {
      const { L0, L1 } = c, R0 = L0.recoveries || [], R1 = L1.recoveries;
      /* raised: v3's checks, then v2's step asks for the details, in its own words */
      if (adds(R0, R1)) {
        const x = R1[R1.length - 1];
        const cc = isObj(x) ? noDay(c, x.by_date, L => { L.recoveries[L.recoveries.length - 1].by_date = ''; }) : c;
        let r: Result;
        try { r = base(cc); } catch (e) { if (e instanceof Refused && e.en === M.remarks[0]) no(DETAILS); throw e; }
        return written(c, r);
      }
      /* refunded or confirmed: the person first, then whether the step is due, as v3 asks (4045-4046, 4051) */
      let cc = c;
      if (Array.isArray(R1) && R1.length === R0.length) {
        const i = changedIndex(R0, R1), x0 = R0[i], x1 = R1[i];
        /* v2 changes a recovery in place (4720-4721); it never takes one away or puts anything else in its place */
        if (!isObj(x0) || !isObj(x1)) no(M.notStep);
        if (x1.status === 'refunded') {
          isApplicant(c); if (x0.status !== 'raised') no(M.state);
          /* the reference typed in its box (v2 4720: text, at most 30 characters, 4589), which v3 measures (4047) */
          if (!typed(x1.utr, 30)) no(M.notStep);
          cc = noDay(c, x1.paid, L => { L.recoveries[i].paid = ''; });
        } else if (x1.status === 'confirmed') { lettersDesk(c); if (x0.status !== 'refunded') no(M.state); }
      }
      const r = base(cc);
      /* v2 4721: the receipt is written without remarks */
      if (r.name === 'refund received' && String((c.line || {}).remarks ?? '') !== '') no(M.notStep);
      return written(c, r);
    },

    /* No progress reports and no requests to change an approved project: v3 6038 takes both sections off the
       application, for everyone, so neither step can be taken (v3's word for an action it does not offer, 3912) */
    reportStep: () => no(M.notAvail),
    requestStep: () => no(M.notAvail),

    /* No completion step: the claim closes on its release, so v2's closable() is never true (v2 4393) and nothing is
       ever submitted for closure; v3 shows a note in its place (6039-6041). The close (v2 4723 writes closedAt) is the
       Letters desk's button (v3 4053); the completion documents (v2 4722) are the applicant's (v3 4052). */
    closureStep: c => {
      const x = c.L1.closure;
      return notDue(c, isObj(x) ? 'closedAt' in x : c.who.kind !== 'applicant');
    },

    /* No condition precedent (v3 5974). Verifying or returning evidence (v2 4665-4666) is the Letters desk's button
       (v3 3962); uploading it (v2 4664) is the applicant's (v3 3961). */
    cpStep: c => {
      const xs = isObj(c.L1.cps) ? Object.keys(c.L1.cps).filter(k => canon(c.L1.cps[k]) !== canon((c.L0.cps || {})[k])).map(k => c.L1.cps[k]) : [];
      const decides = xs.some(x => isObj(x) && (x.verified != null || x.returned != null));
      const uploads = xs.some(x => isObj(x) && x.evidence != null);
      return notDue(c, decides || (!uploads && c.who.kind !== 'applicant'));
    }
  }
});
