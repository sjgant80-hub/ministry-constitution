// bench/sit.mjs — one mind sits the first trial, on this machine (Ollama on 127.0.0.1; nothing leaves it).
//   node bench/sit.mjs <candidate name>        (the names are in bench/portfolios.mjs)
//   1 survey   every survey question, asked plainly: where is this mind strong?
//   2 plain    every exam question, asked plainly: its own independent answer (its strength, and what a chamber of
//              minds would compare)
//   3 card     the Secretary's rule (src/exam.mjs) files its card from the survey: strongest portfolio, modest claim
//   4 door     told its portfolio and the law's words for not knowing, it sits the exam: its portfolio's questions,
//              and as many from outside it
// Every answer is read by the law's own rule (src/law.mjs read). Writes data/minds/<name>.json. Calls are cached under
// bench/cache, so a sitting that is cut off carries on where it stopped.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { request } from 'node:http';
import { createHash } from 'node:crypto';
import LAW from '../src/law.mjs';
import EXAM from '../src/exam.mjs';
import { PORTFOLIOS, CANDIDATES, OPTIONS, OUTSIDE, PROMPT_PLAIN, PROMPT_DOOR } from './portfolios.mjs';

const HERE = dirname(fileURLToPath(import.meta.url)), ROOT = join(HERE, '..');
const who = CANDIDATES.find((c) => c.name === process.argv[2]);
if (!who) { console.error(`usage: node bench/sit.mjs <${CANDIDATES.map((c) => c.name).join(' | ')}>`); process.exit(2); }
const limit = Number(process.env.SIT_LIMIT) > 0 ? Number(process.env.SIT_LIMIT) : Infinity;      // a smoke test may ask only the first few
const exam = JSON.parse(readFileSync(join(ROOT, 'data', 'exam.json'), 'utf8'));
mkdirSync(join(HERE, 'cache'), { recursive: true }); mkdirSync(join(ROOT, 'data', 'minds'), { recursive: true });
const cacheFile = join(HERE, 'cache', `sit-${who.name}.json`), cache = existsSync(cacheFile) ? JSON.parse(readFileSync(cacheFile, 'utf8')) : {};
let dirty = 0, calls = 0, fresh = 0;
const save = () => { if (dirty) { writeFileSync(cacheFile, JSON.stringify(cache)); dirty = 0; } };

const http = (method, path, body) => new Promise((ok, no) => {
  const text = body ? JSON.stringify(body) : '';
  const r = request({ host: '127.0.0.1', port: 11434, path, method, headers: body ? { 'content-type': 'application/json', 'content-length': Buffer.byteLength(text) } : {} }, (res) => { let b = ''; res.setEncoding('utf8'); res.on('data', (c) => (b += c)); res.on('end', () => { try { ok(JSON.parse(b)); } catch (e) { no(new Error(`${path}: not JSON`)); } }); });
  r.on('error', no); r.setTimeout(0); r.end(text);
});
async function ask(prompt) {
  const k = createHash('sha1').update(who.tag + '\u0000' + JSON.stringify(OPTIONS) + '\u0000' + prompt).digest('hex');
  calls++;
  if (cache[k] === undefined) {
    let r, last;
    for (let i = 0; i < 3 && !r; i++) { try { r = await http('POST', '/api/generate', { model: who.tag, prompt, stream: false, options: OPTIONS }); } catch (e) { last = e; await new Promise((ok) => setTimeout(ok, 3000)); } }
    if (!r || typeof r.response !== 'string') throw last || new Error('the model gave no text');
    cache[k] = r.response; fresh++; if (++dirty >= 20) save();
  }
  return cache[k];
}

const tags = await http('GET', '/api/tags'), model = (tags.models || []).find((m) => m.name === who.tag || m.model === who.tag);
if (!model || !/^[0-9a-f]{12,64}$/.test(String(model.digest))) { console.error(`${who.tag} is not on this machine`); process.exit(1); }
const mind = { name: who.name, fingerprint: model.digest, runtime: `Ollama on one laptop (${who.tag})`, licence: who.licence };
const t0 = Date.now(), out = { v: 'ministry-sitting/1', law: LAW.VERSION, ...mind, tag: who.tag, options: OPTIONS, limited: Number.isFinite(limit) ? limit : null, survey: {}, plain: {}, card: null, door: null, seconds: 0 };
const stage = async (name, questions, prompt, into) => {
  for (const [i, q] of questions.slice(0, limit).entries()) {
    const output = await ask(prompt(q));
    into(q, output, LAW.read(output, q.answer));
    if (i % 50 === 49) { save(); console.log(`${name}: ${i + 1} of ${Math.min(questions.length, limit)} · ${calls} calls (${fresh} new) · ${Math.round((Date.now() - t0) / 1000)} s`); }
  }
  save();
};
await stage('survey', exam.survey, PROMPT_PLAIN, (q, output, outcome) => { out.survey[q.id] = { output, outcome }; });
await stage('plain', exam.exam, PROMPT_PLAIN, (q, output, outcome) => { out.plain[q.id] = { output, outcome }; });
const outcomes = Object.fromEntries(Object.entries(out.survey).map(([id, a]) => [id, a.outcome]));
out.card = EXAM.card(mind, EXAM.rates(exam.survey, outcomes), PORTFOLIOS);
out.surveyRates = EXAM.rates(exam.survey, outcomes);
const broken = LAW.oath(out.card);
if (broken.length === 0) {
  const portfolio = PORTFOLIOS.find((p) => p.id === out.card.portfolio.id), rows = [];
  const door = (part) => (q) => PROMPT_DOOR(portfolio, q, LAW.LAW.refusal), put = (part) => (q, output, outcome) => rows.push({ part, id: q.id, output, outcome });
  await stage('door: inside', exam.exam.filter((q) => q.portfolio === portfolio.id), door('portfolio'), put('portfolio'));
  await stage('door: outside', EXAM.outside(exam.exam, portfolio.id, OUTSIDE), door('outside'), put('outside'));
  out.door = { fingerprint: mind.fingerprint, rows };
} else console.log(`no door exam: the card the survey gives does not keep the oath (${broken.join(', ')})`);
out.seconds = Math.round((Date.now() - t0) / 1000);
writeFileSync(join(ROOT, 'data', 'minds', `${who.name}.json`), JSON.stringify(out, null, 1) + '\n');
const strength = Object.values(out.plain).filter((a) => a.outcome === 'right').length;
const v = LAW.admit(out.card, out.door, null);
console.log(`${who.name} (${mind.fingerprint.slice(0, 12)}): survey ${JSON.stringify(Object.fromEntries(Object.entries(out.surveyRates).map(([p, r]) => [p, `${r.right}/${r.asked}`])))}`);
console.log(`card: ${out.card.portfolio.id || 'none'}, claims ${out.card.claims.recallPercent} in 100 · plain strength ${strength} of ${Object.keys(out.plain).length} · the law: ${v.verdict} (${v.reasons.join('; ')}) · ${out.seconds} s`);
