// bench/build-exam.mjs — the first trial's questions, dealt by rule (src/exam.mjs) from the public fact set.
//   node bench/build-exam.mjs <folder holding the fact set>          write data/exam.json
//   node bench/build-exam.mjs <folder holding the fact set> --check  the file on disk is exactly what the rule gives
// The fact set is not copied into this repository. data/raw-manifest.json names its source, its commit and the
// SHA-256 of every file; a file that does not match its hash stops the build.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import EXAM from '../src/exam.mjs';
import { PORTFOLIOS, PER } from './portfolios.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), dir = process.argv[2];
if (!dir) { console.error('usage: node bench/build-exam.mjs <folder holding the fact set> [--check]'); process.exit(2); }
const sha = (b) => createHash('sha256').update(b).digest('hex');
const manifest = JSON.parse(readFileSync(join(ROOT, 'data', 'raw-manifest.json'), 'utf8')), relations = {};
for (const f of new Set(PORTFOLIOS.flatMap((p) => p.relations))) {
  const b = readFileSync(join(dir, f));
  if (!manifest.files[f] || sha(b) !== manifest.files[f].sha256) throw new Error(`${f}: not the file the manifest names`);
  relations[f] = JSON.parse(b.toString('utf8'));
}
const dealt = EXAM.deal(relations, PORTFOLIOS, PER);
const count = (qs) => Object.fromEntries(PORTFOLIOS.map((p) => [p.id, qs.filter((q) => q.portfolio === p.id).length]));
const short = PORTFOLIOS.filter((p) => count(dealt.survey)[p.id] < PER || count(dealt.exam)[p.id] < PER).map((p) => p.id);
if (short.length) throw new Error(`not enough facts for ${PER} survey and ${PER} exam questions in: ${short.join(', ')}`);
const ids = new Set(dealt.survey.map((q) => q.id));
if (dealt.exam.some((q) => ids.has(q.id))) throw new Error('a question is in both halves');
const out = { v: 'ministry-exam/1', source: manifest.source, commit: manifest.commit, licence: manifest.licence, per: PER, portfolios: PORTFOLIOS.map((p) => ({ id: p.id, what: p.what, relations: p.relations })), counts: { survey: count(dealt.survey), exam: count(dealt.exam) }, survey: dealt.survey, exam: dealt.exam };
const text = JSON.stringify(out, null, 1) + '\n', at = join(ROOT, 'data', 'exam.json');
if (process.argv.includes('--check')) { const same = existsSync(at) && readFileSync(at, 'utf8') === text; console.log(same ? 'data/exam.json is exactly what the rule gives' : 'data/exam.json is NOT what the rule gives'); process.exit(same ? 0 : 1); }
writeFileSync(at, text);
console.log(`survey ${dealt.survey.length}, exam ${dealt.exam.length}: ${JSON.stringify(out.counts.exam)} · sha256 ${sha(text).slice(0, 12)}`);
