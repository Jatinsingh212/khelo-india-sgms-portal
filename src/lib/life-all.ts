/* The after-approval checks of every Sub-component: the shared engine (life.ts, with 1.1) and each one's own rules,
   which register themselves when loaded. The rest of the server takes the checks from here. */
import './life-1.2';
import './life-1.3';
import './life-1.4';
import './life-2.1';
import './life-2.2';
import './life-2.3';
export { checkLife, newLifeOk, normalRecord, isLifeCode, type LifeNeed } from './life';
