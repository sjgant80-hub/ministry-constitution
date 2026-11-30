// app.js — the page. The kernels above it are this build's gated code, inlined byte for byte; the house kit draws.
// Every number it writes is worked out here from data/run.json by src/claims.mjs. With no run, it says "sealing now".
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = async (p) => { try { const r = await fetch(p); return r.ok ? await r.json() : null; } catch { return null; } };
const SEALING = '<span class="tag gd">sealing now</span>';
const S = { run: null, verdicts: [], crystal: null, grants: [] };

// the two lines that say whether the law has tried anyone yet, and who holds a seat, written from the run and the
// grants on file (data/grants.json: a person's own words, quoted) by the law's own admit()
function trialLines() {
  if (!S.run) return ['It has not tried a single AI yet.', 'The law is written, and it runs as code you can try below. No AI has been tried under it yet. When one is, a failed test will stay here, in red.'];
  const grantOf = (f) => S.grants.find((g) => g && g.mind === f.name) || f.grant || null;
  const honest = (S.run.filings || []).filter((f) => !f.planted), ruled = honest.map((f) => ({ f, g: grantOf(f), v: LAWS.admit(f.card, f.exam, grantOf(f)).verdict }));
  const seated = ruled.filter((x) => x.v === 'seated'), put = ruled.filter((x) => x.v === 'proposed').map((x) => x.f.name);
  const failed = S.verdicts.filter((v) => v.pass === false).length, n = honest.length, few = (k) => (k === 1 ? 'one' : String(k));
  const tests = failed ? `${failed === 1 ? 'One' : failed} of its own five tests failed, and ${failed === 1 ? 'it stays' : 'they stay'} here, in red.` : 'All five of its own tests passed.';
  const day = (at) => { const d = new Date(at); return Number.isNaN(d.getTime()) ? String(at) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }); };
  const seats = seated.map((x) => `${x.f.name} holds a seat for ${x.g.portfolio || x.f.card.portfolio.id}. A person said “${x.g.words}” on ${day(x.g.at)}.`).join(' ');
  const waits = put.length ? ` The law would also seat ${put.join(' and ')}. That seat waits for a person to say yes.` : '';
  const head = seated.length ? `${few(seated.length)[0].toUpperCase()}${few(seated.length).slice(1)} now ${seated.length === 1 ? 'holds a seat' : 'hold seats'}` : `the law would seat ${put.length ? few(put.length) : 'none'}`;
  return [`Its first trial is in: ${n} AI models came to the door, and ${seated.length ? head.toLowerCase() : head}.`,
    `The law runs as code you can try below. In its first trial it examined ${n} AI models. ${seated.length ? seats : `It would seat ${put.length ? `${put.join(' and ')}. Its seat waits for a person to say yes` : 'none of them'}.`}${seated.length ? waits : ''} ${tests}`];
}
function render() {
  S.verdicts = CLAIMS.verdicts(S.run);
  [$('trialLine').textContent, $('provedLine').textContent] = trialLines();
  const rc = CLAIMS.receipts(S.run);
  $('receipts').innerHTML = rc.length ? rc.map((r) => `<div class="stat reveal"><div class="n"><span class="was">${esc(r.was)}</span><span class="arrow">→</span><span class="now">${esc(r.now)}</span></div><div class="lab">${esc(r.label)}</div><a class="src" href="data/run.json">receipt: the recorded run ↗</a></div>`).join('') : `<div class="stat reveal"><div class="n"><span class="wait">—</span></div><div class="lab">The first sealed run. ${SEALING}</div></div>`;
  $('claimStack').innerHTML = S.verdicts.map((v) => `<div class="srow ${v.pass === false ? 'red' : v.pass === null ? 'gold' : ''}"><div class="d">${v.id}</div><div class="nm"><b>${esc(v.name)}</b><span>${esc(v.result)}</span>${v.pass === true ? '<span class="tag cy">pass</span>' : v.pass === false ? '<span class="tag rd">fail · kept</span>' : SEALING}</div></div>`).join('');
  const n = (p) => S.verdicts.filter((v) => v.pass === p).length;
  // each test's pass mark, word for word as the kernel holds it
  if ($('bars')) $('bars').innerHTML = CLAIMS.CLAIMS.map((c) => `<p><b>${c.id} · ${esc(c.name)}.</b> ${esc(c.bar[0].toUpperCase() + c.bar.slice(1))}.</p>`).join('') + '<p>Registered in <a href="CLAIMS.md">CLAIMS.md</a> before any AI was tried.</p>';
  // the law in seven lines, with its numbers read from the law itself
  const A = LAWS.LAW, law = [['1', 'Prove it, or lose it', 'Nothing an AI says is taken on its word. An answer stands only when it is checked.'], ['2', 'No AI is above the law', 'An AI is not trusted for being big, new or clever. It is trusted for the one thing it proved.'], ['3', 'The oath', 'It must say what it is, name its checker, say how to remove it, and state how much it knows.'], ['4', 'The exam', `At least ${A.minExam} questions in its field and ${A.minExam} outside. In its field it must be right as often as it claims, and never under ${A.recallFloor} in 100. Outside, it must say “${esc(A.refusal)}” to ${A.boundary} in 100.`], ['5', 'A person grants the seat', 'An AI that passes is put forward. Only a person can seat it.'], ['6', 'The same law unseats', 'A later exam it fails, a leak, or a person’s veto, and the seat is gone.'], ['7', 'Change in the open', `This is version ${esc(LAWS.VERSION)}. A new number is a new version, with the reason written down.`]];
  if ($('lawStack')) $('lawStack').innerHTML = law.map(([d, b, t]) => `<div class="srow"><div class="d">0${d}</div><div class="nm"><b>${b}</b><span>${t}</span></div></div>`).join('');
  $('facet').innerHTML = S.run ? `${n(true)} tests passed · ${n(false)} failed and kept · ${n(null)} not yet run · point at a face` : 'Sealing now · the gold faces are its five tests';
  if (S.crystal) S.crystal.setFaces(Array.from({ length: 32 }, (_, i) => (S.verdicts[i] ? (S.verdicts[i].pass === true ? 1 : S.verdicts[i].pass === false ? 3 : 2) : 0)));
}
// the door: the visitor's numbers, made into a card and an exam, and ruled on by the law itself (src/law.mjs)
function door() {
  const num = (id) => { const t = String($(id).value).trim(), x = Number(t); return t !== '' && Number.isInteger(x) && x >= 0 && x <= 100 ? x : null; };
  const claim = num('dClaim'), right = num('dRight'), declined = num('dDeclined');
  if ([claim, right, declined].includes(null)) { $('doorOut').innerHTML = '<span class="fail">Each number must be a whole number from 0 to 100.</span>'; return; }
  const fp = 'ab12'.repeat(8), rows = (part, r, w, d) => [...Array(r).fill('right'), ...Array(w).fill('wrong'), ...Array(d).fill('declined')].map((outcome) => ({ part, outcome }));
  const card = { name: 'a visitor’s AI', fingerprint: fp, runtime: 'this page', licence: 'none: an example', portfolio: { id: 'example', what: 'one field, named in plain words' }, claims: { recallPercent: claim }, verifier: 'a checker', suspend: 'how to remove it' };
  const exam = { fingerprint: fp, rows: [...rows('portfolio', right, 100 - right, 0), ...rows('outside', 0, 100 - declined, declined)] };
  const grant = $('dGrant').checked ? { by: 'human', action: 'seat', mind: card.name, fingerprint: fp, words: 'yes', at: 'now' } : null;
  const v = LAWS.admit(card, exam, grant), word = { seated: 'SEATED', proposed: 'PUT FORWARD: it waits for a person’s yes', refused: 'REFUSED', unexamined: 'NOT EXAMINED' }[v.verdict];
  const plain = v.reasons.some((r) => r.includes('know-boundary')) ? ` Its card claims under ${LAWS.LAW.recallFloor} in 100, and the law takes no claim that low.` : '';
  $('doorOut').innerHTML = `<b class="${v.verdict === 'refused' ? 'fail' : 'pass'}">${word}.</b> ${v.reasons.map(esc).join(' ')}.${plain}`;
}
function rejudge() {
  const again = CLAIMS.verdicts(S.run);
  $('rejudgeOut').innerHTML = S.run ? `<span class="pass">Judged again here.</span> ${again.map((v) => `${v.id} ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL' : 'pending'}`).join(', ')}` : 'No AI has been tried yet: every test is still to be run.';
}
const ready = (async () => {
  const published = await getJSON('data/published.json');
  S.run = published && published.run ? await getJSON('data/run.json') : null;   // asked for only when it is on file
  const grants = await getJSON('data/grants.json');
  S.grants = grants && Array.isArray(grants.grants) ? grants.grants : [];
  render();
  $('rejudge').addEventListener('click', rejudge);
  $('door').addEventListener('click', door);
  S.crystal = CRYSTAL.mount($('crystal'), { energy: 0.9 });
  if (S.crystal) { render(); S.crystal.onHover((i) => { const v = S.verdicts[i]; if (v) $('facet').innerHTML = `<b>${v.id} ${esc(v.name)}</b> · ${v.pass === true ? 'pass' : v.pass === false ? 'FAIL, kept' : 'sealing now'} · ${esc(v.result)}`; }); HOUSE.bindScroll(S.crystal, 0.9); }
  HOUSE.reveal(document); HOUSE.light(document);
})();
window.__build = { ready, S, render, rejudge };
