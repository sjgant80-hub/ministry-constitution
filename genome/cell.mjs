// cell.mjs — this build's three answers for the estate genome's birth check (seed.json, genome/).
//
// judge  the Constitution's own ruling on one filing { card, exam, grant }: verified when the law would seat the mind
//        (proposed, or seated on a person's grant); unverified when the law refuses it; refused when what is given
//        is not a filing the law can rule on.
// lane   in lane when what is given is a card with a whole oath and an exam large enough to rule on.
// health the repository cannot see its page's visitors or callers from inside it, so it says so.
import { admit, oath } from '../src/law.mjs';

const get = (o, k) => { try { return o == null ? undefined : o[k]; } catch { return undefined; } };
const ruling = (input) => admit(get(input, 'card'), get(input, 'exam'), get(input, 'grant')).verdict;

export async function inLane(input) {
  return oath(get(input, 'card')).length === 0 && ruling(input) !== 'unexamined';
}

export async function judge(input) {
  if (!(await inLane(input))) return 'refused';
  return ruling(input) === 'refused' ? 'unverified' : 'verified';
}

export async function health() {
  return { used: null, dependedOn: null, lastEarned: null };
}
