// Builds manifest.json: file list with sizes, sha256, and course mapping.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const RAW = path.join(ROOT, 'raw');

const LESSONS = [
  { n: 1, lt: 'Malonu susipažinti!', uk: 'Приємно познайомитися!', book: '01-malonu-susipazinti.h5p', extra: [], dict: 'zodynas-01.pdf' },
  { n: 2, lt: 'Mano šeima', uk: 'Моя сім’я', book: '02-mano-seima.h5p', extra: ['02-kryziazodis.h5p'], dict: 'zodynas-02.pdf' },
  { n: 3, lt: 'Skanaus!', uk: 'Смачного!', book: '03-skanaus.h5p', extra: ['03-flashcards.h5p', '03-kryziazodis.h5p'], dict: 'zodynas-03.pdf' },
  { n: 4, lt: 'Kur susitinkame?', uk: 'Де зустрічаємося?', book: '04-kur-susitinkame.h5p', extra: [], dict: 'zodynas-04.pdf' },
  { n: 5, lt: 'Koks jaukus butas!', uk: 'Яка затишна квартира!', book: '05-koks-jaukus-butas.h5p', extra: ['05-find-the-words.h5p'], dict: 'zodynas-05.pdf' },
  { n: 6, lt: 'Puikiai atrodai!', uk: 'Чудово виглядаєш!', book: '06-puikiai-atrodai.h5p', extra: ['06-find-the-words.h5p'], dict: 'zodynas-06.pdf' },
  { n: 7, lt: 'Gydytojau!', uk: 'Лікарю!', book: '07-gydytojau.h5p', extra: [], dict: 'zodynas-07.pdf' },
  { n: 8, lt: 'Gal galite padėti?', uk: 'Можете допомогти?', book: '08-gal-galite-padeti.h5p', extra: [], dict: 'zodynas-08.pdf' },
  { n: 9, lt: 'Mano diena', uk: 'Мій день', book: '09-mano-diena.h5p', extra: [], dict: 'zodynas-09.pdf' },
  { n: 10, lt: 'Mano laisvalaikis', uk: 'Моє дозвілля', book: '10-mano-laisvalaikis.h5p', extra: [], dict: 'zodynas-10.pdf' },
];

function info(file) {
  const p = path.join(RAW, file);
  if (!fs.existsSync(p)) return { file, missing: true };
  const buf = fs.readFileSync(p);
  return {
    file,
    bytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
  };
}

const used = new Set();
const lessons = LESSONS.map((l) => {
  used.add(l.book); used.add(l.dict);
  l.extra.forEach((e) => used.add(e));
  return {
    lesson: l.n,
    titleLt: l.lt,
    titleUk: l.uk,
    book: info(l.book),
    extras: l.extra.map(info),
    dictionary: info(l.dict),
  };
});

const extras = ['zodynas-bendras.pdf', 'gramatika.pdf', 'ms-lt-klaviatura.pdf'].map(info);
extras.forEach((e) => used.add(e.file));

const unlisted = fs.readdirSync(RAW).filter((f) => !used.has(f));

const manifest = {
  course: {
    title: 'Lietuvių kalba ukrainiečiams (A1–A2)',
    source: 'https://openstudies.vdu.lt/course/view.php?id=216',
    author: 'VDU (Vytauto Didžiojo universitetas), L. Kamandulytė-Merfeldienė, T. Ringailienė, J. Kazlauskas',
    license: 'Права принадлежат VDU и авторам. Личная офлайн-копия; распространение запрещено.',
  },
  created: new Date().toISOString(),
  counts: {
    lessons: lessons.length,
    h5p: lessons.reduce((a, l) => a + 1 + l.extras.length, 0),
    pdf: lessons.length + extras.length,
  },
  lessons,
  extraMaterials: extras,
  unlistedFiles: unlisted,
  player: 'h5p-standalone 3.8.2 (player/)',
};

fs.writeFileSync(path.join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log('manifest.json written:', manifest.counts);
if (unlisted.length) console.log('unlisted:', unlisted);
