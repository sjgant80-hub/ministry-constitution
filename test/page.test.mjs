import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { page, KERNELS, body } from '../scripts/make-page.mjs';
import STANDARD from '../vendor/house/standard.mjs';
import { judge, inLane } from '../genome/cell.mjs';

const root = new URL('..', import.meta.url), ROOT = fileURLToPath(root).replace(/[\\/]$/, '');
const read = (p) => readFileSync(new URL(p, root), 'utf8').split('\r\n').join('\n');
const html = read('index.html'), seed = JSON.parse(read('seed.json'));

test('index.html is exactly the build of page/ and the kernels, baked from the recorded run', async () => {
  assert.equal(html, await page(ROOT), 'run node scripts/make-page.mjs');
});

test('every kernel is inlined byte for byte', () => {
  for (const [ns, file] of KERNELS) assert.ok(html.includes(`const ${ns} = (() => {\n${body(read(file), file).code}\n`), `${file} is not inlined as built`);
});

test('the page meets the house standard: the ship gate', () => {
  const r = STANDARD.check(html);
  assert.equal(r.pass, true, r.rules.filter((x) => !x.pass).map((x) => `${x.id} ${x.name}: ${x.why}`).join(' | '));
});

test('nothing on the page is dead: every button is wired, every link on the page has somewhere to go', () => {
  const template = read('page/template.html'), app = read('page/app.js'), ids = [...template.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const m of template.matchAll(/<button[^>]*\sid="([^"]+)"/g)) assert.ok(app.includes(`$('${m[1]}').addEventListener('click'`), `the button #${m[1]} does nothing`);
  for (const m of template.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(m[1]), `a link goes to #${m[1]}, which is not on the page`);
  const visible = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module">'));
  for (const m of visible.matchAll(/href="([^"#][^"]*)"/g)) if (!/^https?:/.test(m[1])) assert.ok(existsSync(new URL(m[1], root)), `a link goes to ${m[1]}, which is not in the repository`);
});

test('the genome cell tells the seed\'s good run from its bad one', async () => {
  assert.equal(await judge(seed.judge.cases.good), 'verified'); assert.equal(await judge(seed.judge.cases.bad), 'unverified');
  assert.equal(await judge(null), 'refused'); assert.equal(await inLane(seed.boundary.inLane), true); assert.equal(await inLane(seed.boundary.outOfLane), false);
  assert.ok(seed.purpose.length >= 20 && seed.purpose.length <= 400);
});

test('once a trial is published the page never says the law has tried no one, and names who holds a seat or waits for one', async () => {
  const published = JSON.parse(read('data/published.json')), shown = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  if (published.run !== true) { assert.ok(shown.includes('It has not tried a single AI yet.')); return; }
  assert.ok(!/not tried a single AI|No AI has been tried/.test(shown), 'the page still says no AI has been tried');
  const run = JSON.parse(read('data/run.json')), honest = run.filings.filter((f) => !f.planted);
  assert.ok(shown.includes(`Its first trial is in: ${honest.length} AI models came to the door`));
  const LAW = (await import('../src/law.mjs')).default, grants = JSON.parse(read('data/grants.json')).grants;
  for (const f of honest) {
    const g = grants.find((x) => x.mind === f.name) || null, v = LAW.admit(f.card, f.exam, g).verdict;
    if (v === 'seated') assert.ok(shown.includes(`${f.name} holds a seat for ${g.portfolio}. A person said “${g.words}”`), `${f.name} is seated but the page does not say so`);
    if (v === 'proposed') assert.ok(shown.includes(`${f.name}. ${shown.includes('holds a seat') ? 'That' : 'Its'} seat waits for a person to say yes`), `${f.name} waits but the page does not say so`);
  }
  assert.ok(!(grants.length && shown.includes('Its seat waits for a person to say yes') && !honest.some((f) => LAW.admit(f.card, f.exam, null).verdict === 'proposed' && !grants.some((x) => x.mind === f.name))), 'the page says a seat waits when every proposed mind holds one');
});

test('a seat on file is a person\'s own words, quoted, binding one exact model; no script grants one', () => {
  const G = JSON.parse(read('data/grants.json')), run = JSON.parse(read('data/run.json')), honest = run.filings.filter((f) => !f.planted);
  for (const g of G.grants) {
    assert.deepEqual([g.by, g.action], ['human', 'seat']);
    assert.ok(typeof g.words === 'string' && g.words.trim() !== '' && typeof g.answering === 'string' && g.answering.length >= 20, 'the words and the question they answered');
    const f = honest.find((x) => x.name === g.mind);
    assert.ok(f, `${g.mind}: a seat for a mind that was not honestly examined`);
    assert.equal(g.fingerprint, f.card.fingerprint, 'a seat binds the exact model that sat the exam');
  }
  assert.ok(!read('bench/trial.mjs').includes('grants.json'), 'the trial script never writes a seat');
  assert.ok(run.filings.filter((f) => !f.planted).every((f) => f.grant == null), 'the trial filed no grant for a real model');
});
