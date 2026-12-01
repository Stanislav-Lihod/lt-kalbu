// Quiz capture: walks a Moodle quiz attempt through the web-service API,
// answers every question (best effort), finishes the attempt and dumps the review.
//
// Usage: node scripts/quiz-capture.js <token> <attemptid|new> [outfile]
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, 'quiz', '.work');
const BASE = 'https://openstudies.vdu.lt/webservice/rest/server.php';

const [token, attemptArg = 'new', outName = 'attempt1.json'] = process.argv.slice(2);
if (!token) {
  console.error('usage: node scripts/quiz-capture.js <token> <attemptid|new> [outfile]');
  process.exit(1);
}

async function ws(fn, params = {}) {
  const body = new URLSearchParams({ wstoken: token, wsfunction: fn, moodlewsrestformat: 'json' });
  for (const [k, v] of Object.entries(params)) body.append(k, v);
  const res = await fetch(BASE, { method: 'POST', body });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch (e) {
    throw new Error(`${fn}: non-JSON response: ${text.slice(0, 300)}`);
  }
  if (json && json.exception) throw new Error(`${fn}: ${json.message}`);
  return json;
}

function parseAttributes(tag) {
  const attrs = {};
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*=\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(tag))) attrs[m[1]] = m[2]
    .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  return attrs;
}

function parseFields(html) {
  const fields = { radios: new Map(), checkboxes: [], selects: [], texts: [], textareas: [], hidden: [] };

  for (const m of html.matchAll(/<input\b[^>]*>/gi)) {
    const a = parseAttributes(m[0]);
    if (!a.name) continue;
    if (a.type === 'hidden') { fields.hidden.push(a); continue; }
    if (a.type === 'radio') {
      if (!fields.radios.has(a.name)) fields.radios.set(a.name, []);
      fields.radios.get(a.name).push(a);
    } else if (a.type === 'checkbox') {
      fields.checkboxes.push(a);
    } else if (a.type === 'text' || a.type === 'number') {
      fields.texts.push(a);
    }
  }

  for (const m of html.matchAll(/<select\b[^>]*>([\s\S]*?)<\/select>/gi)) {
    const open = parseAttributes(m[0].slice(0, m[0].indexOf('>')));
    if (!open.name) continue;
    const options = [];
    for (const om of m[1].matchAll(/<option\b[^>]*>([\s\S]*?)<\/option>/gi)) {
      const oa = parseAttributes(om[0].slice(0, om[0].indexOf('>')));
      options.push({ value: oa.value !== undefined ? oa.value : '', selected: 'selected' in oa, label: om[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() });
    }
    fields.selects.push({ name: open.name, options });
  }

  for (const m of html.matchAll(/<textarea\b[^>]*>([\s\S]*?)<\/textarea>/gi)) {
    const a = parseAttributes(m[0].slice(0, m[0].indexOf('>')));
    if (a.name) fields.textareas.push({ name: a.name, value: m[1] });
  }

  return fields;
}

function buildAnswer(fields) {
  const data = [];
  const push = (name, value) => data.push({ name, value });

  for (const h of fields.hidden) {
    if (/^q\d+:\d+_:sequencecheck$/.test(h.name)) {
      push(h.name, h.value || '0');
    }
  }

  for (const [name, opts] of fields.radios) {
    const usable = opts.filter((o) => o.value !== '-1');
    const checked = opts.find((o) => 'checked' in o && o.value !== '-1');
    const pick = checked || usable[0] || opts[0];
    if (pick) push(name, pick.value);
  }

  // answer at most one checkbox per group (multiple-choice "select all" questions)
  const byName = new Map();
  for (const cb of fields.checkboxes) {
    if (/_:flagged(checkbox)?$/.test(cb.name)) continue;
    if (!byName.has(cb.name)) byName.set(cb.name, []);
    byName.get(cb.name).push(cb);
  }
  for (const [name, opts] of byName) {
    const checked = opts.find((o) => 'checked' in o);
    const pick = checked || opts[0];
    if (pick) push(name, pick.value || '1');
  }

  for (const s of fields.selects) {
    const chosen = s.options.find((o) => o.selected && o.value !== '') || s.options.find((o) => o.value !== '') || s.options[0];
    if (chosen) push(s.name, chosen.value);
  }

  for (const t of fields.texts) push(t.name, 'x');
  for (const t of fields.textareas) push(t.name, 'x');

  return data;
}

(async () => {
  fs.mkdirSync(WORK, { recursive: true });

  let attempt;
  if (attemptArg === 'new') {
    const started = await ws('mod_quiz_start_attempt', { quizid: '697' });
    attempt = started.attempt;
    console.log('started attempt', attempt.id, 'state', attempt.state);
  } else {
    attempt = { id: Number(attemptArg) };
    console.log('using attempt', attempt.id);
  }

  const pages = [];
  let page = 0;
  let guard = 0;
  while (guard++ < 200) {
    const d = await ws('mod_quiz_get_attempt_data', { attemptid: String(attempt.id), page: String(page) });
    const qs = d.questions || [];
    if (!qs.length) break;

    const data = [];
    for (const q of qs) {
      const type = (q.html.match(/class="que ([a-z_]+)/) || [])[1] || 'unknown';
      const fields = parseFields(q.html);
      const answers = buildAnswer(fields);
      data.push(...answers);
      pages.push({ slot: q.slot, page: q.page, type, status: q.status, maxmark: q.maxmark, html: q.html });
      const state = (q.html.match(/<div class="state">([^<]*)<\/div>/) || [])[1];
      console.log(`page ${page} slot ${q.slot} ${type} marks=${q.maxmark} state=${state} fields=${answers.length}`);
    }

    try {
      const payload = {
        attemptid: String(attempt.id),
        ...Object.fromEntries(data.flatMap((d, i) => [[`data[${i}][name]`, d.name], [`data[${i}][value]`, d.value]])),
      };
      if (process.env.DEBUG_SAVE) console.log('payload', page, JSON.stringify(payload));
      const saveRes = await ws('mod_quiz_save_attempt', payload);
      if (process.env.DEBUG_SAVE) console.log('saveRes', JSON.stringify(saveRes));
      const check = await ws('mod_quiz_get_attempt_data', { attemptid: String(attempt.id), page: String(page) });
      const saved = (check.questions || []).map((q) => q.status).join(',');
      if (/Neatsakyta/.test(saved)) {
        console.log('WARN page', page, 'not saved:', saved);
      }
    } catch (e) {
      console.log('SAVE FAILED page', page, e.message);
    }

    if (d.nextpage === undefined || d.nextpage <= page) break;
    page = d.nextpage;
  }

  const finished = await ws('mod_quiz_process_attempt', {
    attemptid: String(attempt.id),
    finishattempt: '1',
    timeup: '0',
  });
  const state = finished.attempt && finished.attempt.state;
  console.log('finished attempt, state =', state, 'sumgrades =', finished.attempt && finished.attempt.sumgrades);

  const out = { attemptId: attempt.id, state, pages };
  fs.writeFileSync(path.join(WORK, outName), JSON.stringify(out, null, 2));
  console.log('wrote', path.join(WORK, outName), 'questions:', pages.length);
})().catch((e) => {
  console.error('ERROR', e.message);
  process.exit(1);
});
