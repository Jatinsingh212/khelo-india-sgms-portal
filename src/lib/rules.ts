/* Version 3's own rule data (each Sub-component's rules, evaluation matrix, letters, conditions, claims and limits, and
   who may apply), taken from the page by npm run import:v3 into legacy/rules.json */
/* built into the program (not read from disk when the server runs), so it works on Cloudflare Workers too */
import RULES from '../../legacy/rules.json';

export function rules(): any {
  return RULES;
}

/* an amount in crore, as Version 3 writes it in its messages (cipsFmtAmt, page-6d2b 26: no rounding first) */
export const fmt = (n: number) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Cr`;
