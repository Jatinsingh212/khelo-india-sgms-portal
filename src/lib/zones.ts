/* The register of designated Sports Goods Manufacturing Zones, for the applicants of Anchor Investment Support (1.2).
   A zone is on it once its own application (1.1) is approved and the Approval Letter of its designation is there, and until
   that designation lapses: the officials' screens read the same from the applications themselves (v3-head, v3Zones). An
   applicant is given only the zone's name, the id its application is kept under, and how many other Anchor Investors are
   approved in it; nothing else of the applications behind it. */
import { and, asc, eq, inArray, sql } from 'drizzle-orm';
import { schema, type Db, type Tx } from './db';

const T = schema;
export type Zone = { id: string; name: string; investors: number };

/* the number of a zone's application, as the screens show it (v2-layer: cipsRefOf) */
const numberOf = (id: string, sent: string | null) => {
  const d = new Date(sent || Date.now()), y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `KISGMS/SGMZ/${y}-${String(y + 1).slice(2)}/${id.slice(-4)}`;
};

/* me: the account that asks. Its own projects do not count: at most four investors may be in a zone, each with one project or more */
export async function designatedZones(q: Db | Tx, me?: string): Promise<Zone[]> {
  const A = T.applications, R = A.record, text = (path: string) => sql<string | null>`${R} #>> ${path}`;
  const rows = await q.select({ id: A.id, code: A.code, name: text('{zoneName}'), entity: text('{entityName}'), zoneId: text('{zoneId}'), regId: text('{regId}'), email: text('{applicantEmail}'),
    account: A.applicantAccount, sent: text('{submittedAt}'), begun: text('{life,started}'), letter: text('{life,letters,0,kind}'), lapsed: text('{life,lapsed}') }).from(A)
    .where(and(inArray(A.code, ['1.1', '1.2']), eq(A.stage, 'sanctioned'))).orderBy(asc(A.submittedAt), asc(A.id));
  const live = rows.filter(r => r.begun && !r.lapsed);
  const investor = (r: (typeof live)[number]) => r.regId || String(r.email || '').toLowerCase();
  const own = new Set(live.filter(r => me && r.account === me).map(investor));
  const inZone = (id: string) => new Set(live.filter(r => r.code === '1.2' && r.zoneId === id).map(investor).filter(k => !own.has(k))).size;
  const list = live.filter(r => r.code === '1.1' && r.letter).map(r => ({ r, name: r.name || `${r.entity} zone` }));
  /* two zones of one body, both without a name of their own: the number of the application tells them apart */
  const twice = (n: string) => list.filter(z => z.name === n).length > 1;
  return list.map(({ r, name }) => ({ id: r.id, name: twice(name) ? `${name} (${numberOf(r.id, r.sent)})` : name, investors: inZone(r.id) }));
}
