// Builds quiz/data.json from the captured review page and, optionally,
// replays a fresh attempt answering everything correctly (verification).
//
// Usage:
//   node scripts/quiz-build.js            -> writes quiz/data.json
//   node scripts/quiz-build.js --solve <token>  -> also takes a perfect attempt
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const WORK = path.join(ROOT, 'quiz', '.work');
const BASE = 'https://openstudies.vdu.lt/webservice/rest/server.php';

const review = JSON.parse(fs.readFileSync(path.join(WORK, 'review1.json'), 'utf8'));

function decode(s) {
  return s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ');
}

// drop scripts/styles/flag widgets, keep the visible question markup
function cleanHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '');
}

function extractQuestion(html) {
  const qtextMatch = html.match(/<div class="qtext">([\s\S]*?)<\/div>\s*<fieldset/);
  const qtext = qtextMatch ? qtextMatch[1] : (html.match(/<div class="qtext">([\s\S]*?)<\/div>/) || [])[1] || '';

  const options = [];
  // option blocks look like: <div class="r0 correct"> ... <input ... value="1" ...> ... <label text>
  for (const m of html.matchAll(/<div class="r(\d+)([^"]*)">([\s\S]*?)(?=<div class="r\d+|<\/fieldset>)/g)) {
    const block = m[3];
    const input = block.match(/<input[^>]*value="([^"]*)"[^>]*>/);
    if (!input) continue;
    const value = input[1];
    const labelMatch = block.match(/data-region="answer-label">\s*<div[^>]*>([\s\S]*?)<\/div>/);
    let label = labelMatch ? labelMatch[1] : block.replace(/<[^>]+>/g, ' ');
    label = decode(label).replace(/\s+/g, ' ').trim();
    const correct = /class="r\d+\s+correct"/.test(m[0]);
    options.push({ value, label, correct });
  }

  const rightMatch = html.match(/<div class="rightanswer">([\s\S]*?)<\/div>/);
  const rightAnswer = rightMatch
    ? decode(rightMatch[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
      .replace(/^Teisingas atsakymas:\s*/i, '').trim()
    : '';

  const feedbackMatch = html.match(/<div class="feedback">([\s\S]*?)<\/div>\s*<\/div>/);
  const feedback = feedbackMatch
    ? decode(feedbackMatch[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim()
    : '';

  const qidMatch = html.match(/qid=(\d+)&(?:amp;)?slot=/);
  const qid = qidMatch ? Number(qidMatch[1]) : null;

  return { qtext: decode(qtext).trim(), options, rightAnswer, feedback, qid };
}

const questions = review.questions.map((q) => {
  const { qtext, options, rightAnswer, feedback, qid } = extractQuestion(q.html);
  let correctIndex = options.findIndex((o) => o.correct);
  if (correctIndex < 0 && rightAnswer) {
    const norm = (v) => v.replace(/\s+/g, ' ').trim().toLowerCase();
    correctIndex = options.findIndex((o) => norm(o.label) === norm(rightAnswer));
    if (correctIndex < 0) correctIndex = options.findIndex((o) => norm(rightAnswer).includes(norm(o.label)) && norm(o.label).length > 1);
  }
  return {
    qid,
    slot: q.slot,
    number: q.number,
    type: q.type,
    maxmark: q.maxmark,
    status: q.status,
    mark: q.mark,
    text: qtext,
    options: options.map(({ value, label, correct }, i) => ({ value, label, correct: i === correctIndex })),
    correctIndex,
    answer: options[correctIndex] ? options[correctIndex].label : '',
    rightAnswer,
    feedback,
  };
}).sort((a, b) => a.number - b.number);

const missing = questions.filter((q) => q.correctIndex < 0);
console.log('questions:', questions.length, 'without correct answer:', missing.length);
if (missing.length) console.log(missing.map((q) => q.slot));

const data = {
  meta: {
    title: 'Savikontrolės testas',
    course: 'Lietuvių kalba ukrainiečiams (A1–A2)',
    source: 'https://openstudies.vdu.lt/mod/quiz/view.php?id=17821',
    capturedAt: new Date().toISOString(),
    questionCount: questions.length,
    sumgrades: questions.reduce((a, q) => a + Number(q.maxmark || 1), 0),
    note: 'Личная офлайн-копия для повторения. Материалы принадлежат VDU и авторам курса.',
  },
  questions,
};

fs.mkdirSync(path.join(ROOT, 'quiz'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'quiz', 'data.json'), JSON.stringify(data, null, 2));
console.log('wrote quiz/data.json');

// --- optional: perfect replay to verify the captured answers ---
if (process.argv.includes('--solve')) {
  const token = process.argv[process.argv.indexOf('--solve') + 1];

  async function ws(fn, params = {}) {
    const body = new URLSearchParams({ wstoken: token, wsfunction: fn, moodlewsrestformat: 'json' });
    for (const [k, v] of Object.entries(params)) body.append(k, v);
    const res = await fetch(BASE, { method: 'POST', body });
    const json = JSON.parse(await res.text());
    if (json.exception) throw new Error(`${fn}: ${json.message}`);
    return json;
  }

  (async () => {
    const started = await ws('mod_quiz_start_attempt', { quizid: '697' });
    const attemptId = started.attempt.id;
    console.log('verification attempt', attemptId);

    let page = 0;
    let guard = 0;
    while (guard++ < 200) {
      const d = await ws('mod_quiz_get_attempt_data', { attemptid: String(attemptId), page: String(page) });
      const qs = d.questions || [];
      if (!qs.length) break;

      const data = [];
      for (const q of qs) {
        const qidMatch = q.html.match(/qid=(\d+)&(?:amp;)?slot=/);
        const qid = qidMatch ? Number(qidMatch[1]) : null;
        const found = questions.find((x) => x.qid === qid);
        if (!found) continue;

        const norm = (v) => String(v).replace(/\s+/g, ' ').trim().toLowerCase();
        const options = [];
        for (const m of q.html.matchAll(/<div class="r\d+[^"]*">([\s\S]*?)(?=<div class="r\d+|<\/fieldset>)/g)) {
          const block = m[1];
          const input = block.match(/name="([^"]+)"[^>]*value="([^"]*)"/);
          const label = block.match(/data-region="answer-label">\s*<div[^>]*>([\s\S]*?)<\/div>/);
          if (!input || !label) continue;
          options.push({ name: input[1], value: input[2], label: label[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() });
        }
        const chosen = options.find((o) => norm(o.label) === norm(found.answer));
        if (!chosen) { console.log('NO MATCH qid', qid, found.answer); continue; }
        data.push({ name: chosen.name, value: chosen.value });
        const seq = q.html.match(/name="([^"]*_:sequencecheck)" value="([^"]*)"/);
        if (seq) data.push({ name: seq[1], value: seq[2] });
      }

      await ws('mod_quiz_save_attempt', {
        attemptid: String(attemptId),
        ...Object.fromEntries(data.flatMap((d, i) => [[`data[${i}][name]`, d.name], [`data[${i}][value]`, d.value]])),
      });

      if (d.nextpage === undefined || d.nextpage <= page) break;
      page = d.nextpage;
    }

    const fin = await ws('mod_quiz_process_attempt', { attemptid: String(attemptId), finishattempt: '1', timeup: '0' });
    const attempts = await ws('mod_quiz_get_user_attempts', { quizid: '697', status: 'all' });
    const mine = attempts.attempts.find((a) => a.id === attemptId);
    console.log('verification result: sumgrades', mine && mine.sumgrades, 'of', mine && mine.maxmark, 'grade', mine && mine.grade);
  })().catch((e) => { console.error('solve ERROR', e.message); process.exit(1); });
}
