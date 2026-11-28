import { test } from 'node:test';
import assert from 'node:assert/strict';
import E from '../src/exam.mjs';
import L from '../src/law.mjs';

const HOSTILE = [null, undefined, 7, 'x', {}, [], () => 1, NaN];
const rel = (template, pairs) => ({ prompt_templates: [template, 'another {}'], samples: pairs.map(([subject, object]) => ({ subject, object })) });
const RELS = {
  'geo/capital.json': rel('The capital of {} is', [['France', 'Paris'], ['Japan', 'Tokyo'], ['Kenya', 'Nairobi'], ['Peru', 'Lima'], ['Chile', 'Santiago']]),
  'geo/money.json': rel('{} pays in the', [['France', 'euro'], ['Japan', 'yen']]),
  'lang/past.json': rel('The past tense of {} is', [['go', 'went'], ['see', 'saw'], ['eat', 'ate'], ['run', 'ran']]),
  'sport/game.json': rel('{} plays', [['Pelé', 'football'], ['Jordan', 'basketball'], ['Federer', 'tennis'], ['Bolt', 'sprints']]),
};
const PORTS = [{ id: 'geography', what: 'capitals and currencies of countries', relations: ['geo/capital.json', 'geo/money.json'] }, { id: 'language', what: 'forms of English words, such as tenses', relations: ['lang/past.json'] }, { id: 'sport', what: 'which sport a famous player plays', relations: ['sport/game.json'] }];

test('deal: each relation\'s facts go alternately to survey and exam, and each half is dealt from the relations in turn', () => {
  const d = E.deal(RELS, PORTS, 2);
  // geography: the survey holds the 1st, 3rd, 5th capital and the 1st currency; the exam the 2nd, 4th capital and the 2nd currency
  assert.deepEqual(d.survey.filter((q) => q.portfolio === 'geography'), [
    { id: 'geo/capital.json#0', relation: 'geo/capital.json', prompt: 'The capital of France is', answer: 'Paris', portfolio: 'geography' },
    { id: 'geo/money.json#0', relation: 'geo/money.json', prompt: 'France pays in the', answer: 'euro', portfolio: 'geography' }]);
  assert.deepEqual(d.exam.filter((q) => q.portfolio === 'geography').map((q) => q.prompt), ['The capital of Japan is', 'Japan pays in the']);
  assert.deepEqual(d.survey.map((q) => q.id), ['geo/capital.json#0', 'geo/money.json#0', 'lang/past.json#0', 'lang/past.json#2', 'sport/game.json#0', 'sport/game.json#2']);
  assert.deepEqual(d.exam.map((q) => q.id), ['geo/capital.json#1', 'geo/money.json#1', 'lang/past.json#1', 'lang/past.json#3', 'sport/game.json#1', 'sport/game.json#3']);
  // no question is in both halves
  const ids = new Set(d.survey.map((q) => q.id)); assert.ok(d.exam.every((q) => !ids.has(q.id)));
  // when one relation runs out, the other goes on; when all run out, the deal is short
  const three = E.deal(RELS, PORTS, 3).survey.filter((q) => q.portfolio === 'geography').map((q) => q.id);
  assert.deepEqual(three, ['geo/capital.json#0', 'geo/money.json#0', 'geo/capital.json#2']);
  assert.deepEqual(E.deal(RELS, PORTS, 3).exam.filter((q) => q.portfolio === 'geography').map((q) => q.id), ['geo/capital.json#1', 'geo/money.json#1', 'geo/capital.json#3']);
  // both halves hold the same relations
  const mix = (qs) => [...new Set(qs.filter((q) => q.portfolio === 'geography').map((q) => q.relation))].sort();
  assert.deepEqual(mix(E.deal(RELS, PORTS, 3).survey), mix(E.deal(RELS, PORTS, 3).exam));
  assert.deepEqual(E.deal(RELS, PORTS, 9).survey.filter((q) => q.portfolio === 'language').length, 2, 'four facts make two and two');
  assert.equal(E.deal(RELS, PORTS, 1).survey.length, 3); assert.equal(E.deal(RELS, PORTS, 1).exam.length, 3);
});

test('deal: a fact that cannot be asked is passed over', () => {
  const R = { 'x.json': { prompt_templates: ['{} is'], samples: [{ subject: 'A', object: 'one' }, { subject: 'A', object: 'again' }, { subject: ' ', object: 'x' }, { subject: 'B', object: '' }, null, { subject: 'C', object: 'three' }] }, 'bad.json': { prompt_templates: ['no place for a subject'], samples: [{ subject: 'D', object: 'four' }] }, 'none.json': { samples: [{ subject: 'E', object: 'five' }] } };
  const d = E.deal(R, [{ id: 'p', what: 'w', relations: ['x.json', 'bad.json', 'none.json', 'missing.json'] }], 5);
  assert.deepEqual([...d.survey, ...d.exam].map((q) => [q.id, q.prompt, q.answer]).sort(), [['x.json#0', 'A is', 'one'], ['x.json#5', 'C is', 'three']]);
  assert.deepEqual(E.deal(R, [{ id: '', relations: ['x.json'] }, { relations: ['x.json'] }, null], 5), { survey: [], exam: [] }, 'a portfolio with no name deals nothing');
  for (const per of [0, -1, 1.5, '2', null]) assert.deepEqual(E.deal(RELS, PORTS, per), { survey: [], exam: [] });
  for (const x of HOSTILE) { assert.deepEqual(E.deal(x, PORTS, 2), { survey: [], exam: [] }); assert.deepEqual(E.deal(RELS, x, 2), { survey: [], exam: [] }); }
  assert.equal(E.deal({ 'a.json': rel('{} and {} again', [['X', 'y']]) }, [{ id: 'p', relations: ['a.json'] }], 1).survey[0].prompt, 'X and X again');
});

test('outside: the exam questions of the other portfolios, dealt from them in turn', () => {
  const exam = E.deal(RELS, PORTS, 2).exam;
  assert.deepEqual(E.outside(exam, 'geography', 3).map((q) => q.id), ['lang/past.json#1', 'sport/game.json#1', 'lang/past.json#3']);
  assert.deepEqual(E.outside(exam, 'geography', 99).map((q) => q.portfolio), ['language', 'sport', 'language', 'sport'], 'when they run out it is short');
  assert.ok(E.outside(exam, 'sport', 99).every((q) => q.portfolio !== 'sport'));
  assert.equal(E.outside(exam, 'nowhere', 99).length, 6, 'a portfolio that is not there leaves everything outside');
  for (const n of [0, -2, 1.5, '3', null]) assert.deepEqual(E.outside(exam, 'geography', n), []);
  for (const x of HOSTILE) assert.deepEqual(E.outside(x, 'geography', 3), []);
  assert.deepEqual(E.outside([{ id: 'q', portfolio: 7 }, null, { id: 'r' }], 'geography', 3), []);
});

test('rates: how a mind did on the survey, portfolio by portfolio', () => {
  const survey = E.deal(RELS, PORTS, 2).survey;
  const outcomes = { 'geo/capital.json#0': 'right', 'geo/money.json#0': 'wrong', 'geo/capital.json#1': 'right', 'lang/past.json#0': 'right', 'lang/past.json#2': 'right', 'sport/game.json#0': 'declined' };
  assert.deepEqual(E.rates(survey, outcomes), { geography: { asked: 2, right: 1 }, language: { asked: 2, right: 2 }, sport: { asked: 1, right: 0 } }, 'a question with no outcome on file was not asked');
  for (const x of HOSTILE) { assert.deepEqual(E.rates(x, outcomes), {}); assert.deepEqual(E.rates(survey, x), {}); }
  assert.deepEqual(E.rates([{ id: 'q', portfolio: 7 }, null], { q: 'right' }), {});
});

test('card: its strongest portfolio, and a claim a little under what the survey showed', () => {
  assert.deepEqual([E.MARGIN, E.OVER], [5, 20]);
  const mind = { name: ' mind-a ', fingerprint: 'ab12'.repeat(4), runtime: 'ollama', licence: 'MIT' };
  const c = E.card(mind, { geography: { asked: 100, right: 73 }, language: { asked: 100, right: 60 }, sport: { asked: 100, right: 73 } }, PORTS);
  assert.deepEqual([c.name, c.fingerprint, c.portfolio, c.claims, c.survey], ['mind-a', 'ab12'.repeat(4), { id: 'geography', what: 'capitals and currencies of countries' }, { recallPercent: 65 }, { asked: 100, right: 73 }], 'of equals, the first in the list');
  assert.deepEqual(L.oath(c), [], 'the card the Secretary files keeps the oath');
  assert.equal(E.card(mind, { geography: { asked: 100, right: 60 }, sport: { asked: 50, right: 31 } }, PORTS).portfolio.id, 'sport', 'compared as rates, whatever the number asked');
  assert.equal(E.card(mind, { geography: { asked: 100, right: 75 } }, PORTS).claims.recallPercent, 70);
  assert.equal(E.card(mind, { geography: { asked: 100, right: 79 } }, PORTS).claims.recallPercent, 70, 'rounded down to a five, then five less');
  assert.equal(E.card(mind, { geography: { asked: 100, right: 100 } }, PORTS).claims.recallPercent, 95);
  // a mind under 55 in 100 everywhere gets a card that cannot keep the oath: its claim is under the law's floor
  const weak = E.card(mind, { geography: { asked: 100, right: 54 }, language: { asked: 100, right: 20 } }, PORTS);
  assert.deepEqual([weak.claims.recallPercent, L.oath(weak)], [45, ['know-boundary']]);
  assert.equal(E.card(mind, { geography: { asked: 100, right: 55 } }, PORTS).claims.recallPercent, 50);
  // nothing surveyed: no portfolio, and no oath
  const none = E.card(mind, {}, PORTS);
  assert.deepEqual([none.portfolio, none.claims, none.survey], [{ id: '', what: '' }, { recallPercent: 0 }, null]);
  assert.deepEqual(E.card(mind, { geography: { asked: 0, right: 0 } }, PORTS).portfolio.id, '');
  for (const x of HOSTILE) { assert.equal(E.card(x, x, x).portfolio.id, ''); assert.equal(E.card(x, x, x).name, ''); }
});

test('overstated: the same card, claiming twenty more', () => {
  const c = E.card({ name: 'm', fingerprint: 'ab12'.repeat(4), runtime: 'r', licence: 'l' }, { geography: { asked: 100, right: 73 } }, PORTS), o = E.overstated(c);
  assert.deepEqual([o.claims, o.portfolio, o.name, o.fingerprint], [{ recallPercent: 85 }, c.portfolio, 'm', c.fingerprint]);
  assert.equal(c.claims.recallPercent, 65, 'the honest card is not changed');
  assert.match(o.filedBy, /made on purpose/);
  assert.equal(E.overstated({ claims: { recallPercent: 90 } }).claims.recallPercent, 100, 'never over a hundred');
  assert.equal(E.overstated({ claims: { recallPercent: 80 } }).claims.recallPercent, 100);
  for (const x of HOSTILE) assert.equal(E.overstated(x).claims.recallPercent, 20);
});
