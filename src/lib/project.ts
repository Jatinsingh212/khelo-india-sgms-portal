/* After the server accepts a change, the parts of the record are copied into their own tables (documents, history,
   returns, rule checks and everything after approval), so they can be read, searched and reported on.
   The history is only ever added to: lines already kept are never rewritten. */
import { and, eq, sql } from 'drizzle-orm';
import { schema, type Tx } from './db';

const T = schema;
const when = (v: unknown) => { if (!v) return null; const d = new Date(String(v)); return isNaN(+d) ? null : d; };
const amount = (v: unknown) => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : String(Number(v)));
const text = (v: unknown) => (v === null || v === undefined ? null : String(v));
const int = (v: unknown) => (v === null || v === undefined || v === '' || !isFinite(Number(v)) ? null : Math.round(Number(v)));
const list = (v: unknown): any[] => (Array.isArray(v) ? v : []);
const obj = (v: unknown): Record<string, any> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, any>) : {});

/* the columns of the application row that come from its record */
export function appColumns(rec: any) {
  const L = obj(rec.life);
  return {
    code: String(rec.code), stage: String(rec.stage), deficiency: !!rec.deficiency, resubmitCount: int(rec.resubmitCount) || 0,
    applicantEmail: String(rec.applicantEmail || ''), registrationId: text(rec.regId), entityName: text(rec.entityName),
    score: amount(obj(rec.score).total), submittedAt: when(rec.submittedAt),
    acceptedAt: when(obj(L.accepted).at || (typeof L.accepted === 'string' ? L.accepted : null)),
    closedAt: when(obj(L.closure).closedAt || obj(L.closure).at), lapsedAt: when(obj(L.lapsed).at || (typeof L.lapsed === 'string' ? L.lapsed : null))
  };
}

export async function projectApplication(tx: Tx, rec: any, by: { account: string | null; desk: string | null }) {
  const id = String(rec.id), where = <C extends { applicationId: any }>(t: C) => eq(t.applicationId, id);
  const replace = async (table: any, rows: any[]) => { await tx.delete(table).where(where(table)); if (rows.length) await tx.insert(table).values(rows); };

  /* documents: the application's own list and the other documents */
  await replace(T.applicationDocuments, [
    ...list(rec.docs).map((d, i) => ({ list: 'docs', d, i })),
    /* the other files of a document uploaded as more than one: document 3's third file is at position 201 */
    ...list(rec.docs).flatMap((d, i) => list(obj(d).more).map((x, j) => ({ list: 'docs-more', d: { ...obj(x), name: obj(d).name }, i: i * 100 + j }))),
    ...list(rec.otherDocs).map((d, i) => ({ list: 'other', d, i }))
  ].filter(x => x.d && typeof x.d === 'object').map(({ list: l, d, i }) => ({
    applicationId: id, position: i, list: l, name: text(d.name), fileName: text(d.fileName || d.name), size: int(d.size),
    fileKey: text(d.key), flagged: !!d.flagged, comment: text(d.comment), versions: Array.isArray(d.versions) ? d.versions : null
  })));

  /* history: only the new lines are added */
  const hist = list(rec.history);
  const [{ n }] = await tx.select({ n: sql<number>`count(*)::int` }).from(T.applicationHistory).where(where(T.applicationHistory));
  if (n > 0 && hist[n - 1]) await tx.update(T.applicationHistory).set({ remarks: text(hist[n - 1].remarks) })
    .where(and(eq(T.applicationHistory.applicationId, id), eq(T.applicationHistory.seq, n - 1)));
  const add = hist.slice(n);
  if (add.length) await tx.insert(T.applicationHistory).values(add.map((h, j) => ({
    applicationId: id, seq: n + j, at: when(h?.at), actor: text(h?.actor), role: text(h?.role), action: text(h?.action), remarks: text(h?.remarks),
    savedBy: by.account, savedDesk: by.desk
  })));

  /* returns to the applicant, read from the history: each return opens a round, the applicant's answer closes it */
  const rounds: any[] = [];
  hist.forEach(h => {
    const a = String(h?.action || '');
    if (/^Returned for deficiency/i.test(a)) rounds.push({ applicationId: id, round: rounds.length + 1, returnedAt: when(h.at), returnedBy: text(h.actor), remarks: text(h.remarks), answeredAt: null, answer: null });
    else if (/^Applicant resubmitted/i.test(a) && rounds.length) { const r = rounds[rounds.length - 1]; r.answeredAt = when(h.at); r.answer = text(h.remarks); }
  });
  await replace(T.applicationReturns, rounds);

  /* rules ticked by officials, with their notes */
  await replace(T.applicationRuleChecks, Object.entries(obj(rec.ruleChecks)).map(([ruleId, v]) => ({
    applicationId: id, ruleId, by: text(obj(v).by), at: when(obj(v).at), note: text(obj(v).note), data: v ?? null
  })));

  /* after approval */
  const L = obj(rec.life);
  const items = (arr: any[], idOf: (x: any, i: number) => string) => arr.map((x, i) => ({ x, i, key: idOf(x, i) })).filter(e => e.x && typeof e.x === 'object');
  await replace(T.applicationLetters, items(list(L.letters), (_, i) => String(i)).map(({ x, key }) => ({ applicationId: id, itemId: key, kind: text(x.kind), issuedAt: when(x.at || x.issuedAt || x.date), data: x })));
  await replace(T.applicationAgreements, Object.entries(obj(L.agreements)).map(([k, v]) => ({ applicationId: id, itemId: k, data: v ?? null })));
  await replace(T.applicationConditions, Object.entries(obj(L.cps)).map(([k, v]) => ({ applicationId: id, itemId: k, data: v ?? null })));
  const claims = items(list(L.claims), (x, i) => String(x.id || 'claim-' + i) + '#' + i);
  await replace(T.applicationClaims, claims.map(({ x, key }) => ({ applicationId: id, itemId: key, label: text(x.label), status: text(x.status), amount: amount(x.amount), approved: amount(x.approved), filedAt: when(x.on || x.at0), data: x })));
  await replace(T.applicationReleases, claims.filter(({ x }) => x.release && typeof x.release === 'object').map(({ x, key }) => ({
    applicationId: id, itemId: key, amount: amount(x.release.amount), pfms: text(x.release.pfms), releaseDate: text(x.release.date), by: text(x.release.by), at: when(x.release.at), data: x.release
  })));
  await replace(T.applicationRecoveries, items(list(L.recoveries), (x, i) => String(x.id || 'rc-' + i) + '#' + i).map(({ x, key }) => ({ applicationId: id, itemId: key, amount: amount(x.amount), status: text(x.status), data: x })));
  await replace(T.applicationRequests, items(list(L.requests), (x, i) => String(x.id || 'rq-' + i) + '#' + i).map(({ x, key }) => ({ applicationId: id, itemId: key, kind: text(x.kind), status: text(x.status), data: x })));
  await replace(T.applicationReports, items(list(L.reports), (x, i) => String(x.id || 'pr-' + i) + '#' + i).map(({ x, key }) => ({ applicationId: id, itemId: key, period: text(x.period), at: when(x.at), data: x })));
  await replace(T.applicationInspections, items(list(L.inspections), (_, i) => String(i)).map(({ x, key }) => ({ applicationId: id, itemId: key, date: text(x.date), data: x })));

  /* the uploaded files named in the application are tied to it */
  await tx.execute(sql`update files f set application_id = ${id}
    from application_documents d where d.application_id = ${id} and f.application_id is null
    and (f.key = d.file_key or (coalesce(d.file_key, '') = '' and f.name = d.file_name and f.size = d.size))
    and f.uploaded_by_account is not distinct from (select applicant_account from applications where id = ${id})`);
  /* the Department's evaluation documents: tied to it for the officials to open (boot.ts and the file's address keep them
     from the applicant) */
  for (const f of list(rec.evalDocs)) if (f && f.k) await tx.execute(sql`update files set application_id = ${id} where key = ${String(f.k)} and application_id is null`);
  /* a letter is uploaded by an officer: its file is tied to the application too, so that the applicant can open it */
  await tx.execute(sql`update files f set application_id = ${id}
    from application_letters l where l.application_id = ${id} and f.application_id is null and f.key = l.data->'file'->>'k'`);
}

export async function forgetApplication(tx: Tx, id: string) {
  for (const t of [T.applicationDocuments, T.applicationHistory, T.applicationReturns, T.applicationRuleChecks, T.applicationLetters,
    T.applicationAgreements, T.applicationConditions, T.applicationClaims, T.applicationReleases, T.applicationRecoveries,
    T.applicationRequests, T.applicationReports, T.applicationInspections] as any[]) await tx.delete(t).where(eq(t.applicationId, id));
  await tx.delete(T.applications).where(eq(T.applications.id, id));
}
