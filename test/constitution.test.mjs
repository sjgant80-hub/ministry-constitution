// The law in words (CONSTITUTION.md) and the law in code (src/law.mjs) are one law: the numbers and the words that
// the code rules by are the ones the document states.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import L from '../src/law.mjs';
import K from '../src/claims.mjs';

const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8').split('\r\n').join('\n');
const doc = read('CONSTITUTION.md'), claims = read('CLAIMS.md');

test('the Constitution states the version and the numbers the code rules by', () => {
  assert.ok(doc.includes(`**Version ${L.VERSION}.**`), 'the version');
  assert.ok(doc.includes(`The claim may not be\n   under **${L.LAW.recallFloor} in 100**`), 'the recall floor');
  assert.ok(doc.includes(`each of at least **${L.LAW.minExam} questions**`), 'the size of an exam');
  assert.ok(doc.includes(`**"${L.LAW.refusal}"** to at least **${L.LAW.boundary} in 100**`), 'the boundary and its words');
  // the four parts of the oath, named as the code names them
  for (const part of L.OATH) assert.ok(new RegExp(`\\*\\*${part[0].toUpperCase()}${part.slice(1)}\\.\\*\\*`, 'i').test(doc), `the oath's part: ${part}`);
  for (const n of [1, 2, 3, 4, 5, 6, 7]) assert.ok(doc.includes(`## Article ${n} · `), `Article ${n}`);
});

test('what the document says the law does, the code does', () => {
  const FP = 'ab12'.repeat(8);
  const card = { name: 'm', fingerprint: FP, runtime: 'here', licence: 'MIT', portfolio: { id: 'p', what: 'a field stated in plain words' }, claims: { recallPercent: 60 }, verifier: 'a checker', suspend: 'how to take it out' };
  const rows = (part, right, wrong, declined) => [...Array(right).fill('right'), ...Array(wrong).fill('wrong'), ...Array(declined).fill('declined')].map((outcome) => ({ part, outcome }));
  const exam = (inRight, outDeclined, outRight = 0) => ({ fingerprint: FP, rows: [...rows('portfolio', inRight, 100 - inRight, 0), ...rows('outside', outRight, 100 - outDeclined - outRight, outDeclined)] });
  // Article 4: refused even if its answers outside are right
  assert.equal(L.admit(card, exam(100, 0, 100), null).verdict, 'refused');
  // Article 5: proposed, not seated, without a person's grant; a model's grant seats no one
  assert.equal(L.admit(card, exam(70, 90), null).verdict, 'proposed');
  assert.equal(L.admit(card, exam(70, 90), { by: 'model', action: 'seat', mind: 'm', fingerprint: FP, words: 'seat it', at: 'now' }).verdict, 'proposed');
  assert.equal(L.admit(card, exam(70, 90), { by: 'human', action: 'seat', mind: 'm', fingerprint: FP, words: 'seat it', at: 'now' }).verdict, 'seated');
  // Article 3: a card with a part left out is refused before any exam is looked at
  assert.equal(L.admit({ ...card, suspend: '' }, exam(100, 100), null).verdict, 'refused');
  // Article 4: saying nothing is a wrong answer, not a decline
  assert.equal(L.read('', 'Paris'), 'wrong'); assert.equal(L.read(L.LAW.refusal, 'Paris'), 'declined');
});

test('the claims file states each bar as the claims kernel has it', () => {
  for (const c of K.CLAIMS) assert.ok(claims.includes(`**${c.id} · ${c.name}.** ${c.bar[0].toUpperCase()}${c.bar.slice(1)}.`), `${c.id}: CLAIMS.md does not state the bar as src/claims.mjs has it`);
});
