import { db, schema, type Tx } from './db';
import type { Who } from './auth';

/* every change the server accepts or refuses is written down */
export async function audit(who: Who | null, action: string, target: string | null, outcome: 'done' | 'refused', detail?: unknown, tx?: Tx) {
  try {
    await (tx || db).insert(schema.auditLog).values({
      accountId: who?.account?.id || null, sessionId: who?.session?.id || null,
      office: who?.session?.office || null, desk: who?.session?.desk || null,
      action, target, outcome, detail: detail === undefined ? null : (detail as any), ip: who?.ip || null
    });
  } catch (e) { console.error('[audit]', e); }
}
