import { existsSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { BookIndex, BookLesson, BookSupport } from '../data/types';
import { resolveRu } from './ruMode';

const readData = <T>(name: string): T =>
  JSON.parse(readFileSync(new URL(`../../../data/${name}`, import.meta.url), 'utf8')) as T;

const index = readData<BookIndex>('book/index.json');
const lesson = readData<BookLesson>('book/nd-01.json');
const lesson2 = readData<BookLesson>('book/nd-02.json');
const lesson3 = readData<BookLesson>('book/nd-03.json');
const lesson4 = readData<BookLesson>('book/nd-04.json');
const lesson5 = readData<BookLesson>('book/nd-05.json');
const lesson6 = readData<BookLesson>('book/nd-06.json');
const lesson7 = readData<BookLesson>('book/nd-07.json');
const lesson8 = readData<BookLesson>('book/nd-08.json');
const lesson9 = readData<BookLesson>('book/nd-09.json');
const lesson10 = readData<BookLesson>('book/nd-10.json');
const lesson11 = readData<BookLesson>('book/nd-11.json');
const lesson12 = readData<BookLesson>('book/nd-12.json');

function gapBodies(raw: string): string[] {
  return [...raw.matchAll(/\*([^*]+)\*/g)].map((match) => match[1] ?? '');
}

describe('data/book', () => {
  it('в индексе 12 глав и готовые главы описаны полностью', () => {
    expect(index.lessons).toHaveLength(12);
    for (const item of index.lessons) {
      expect(item.number).toBeGreaterThan(0);
      expect(item.title.length).toBeGreaterThan(0);
      expect(item.subtitle.length).toBeGreaterThan(0);
      expect(['full', 'instructions', 'onDemand', 'none']).toContain(item.support);
      if (item.status === 'ready') {
        expect(item.chapterCount).toBeGreaterThan(0);
        expect(item.chapters).toHaveLength(item.chapterCount);
        expect(item.blockCount).toBeGreaterThan(0);
      }
    }
  });

  it('у готовой главы стабильные id блоков и совпадает счёт', () => {
    expect(lesson.id).toBe('nd-01');
    expect(lesson.chapters.length).toBeGreaterThan(0);
    const ids = new Set<string>();
    let total = 0;
    lesson.chapters.forEach((chapter, chapterIndex) => {
      expect(chapter.index).toBe(chapterIndex);
      expect(chapter.title.length).toBeGreaterThan(0);
      for (const block of chapter.blocks) {
        expect(block.id).toMatch(new RegExp(`^nd-01/c${chapterIndex}/b\\d+$`));
        expect(ids.has(block.id)).toBe(false);
        ids.add(block.id);
        total += 1;
      }
    });
    const summary = index.lessons.find((item) => item.id === lesson.id);
    expect(summary?.blockCount).toBe(total);
    expect(summary?.chapterCount).toBe(lesson.chapters.length);
  });

  it('каждый диалог озвучен и файл на месте', () => {
    const dialogues = lesson.chapters.flatMap((chapter) =>
      chapter.blocks.filter((block) => block.kind === 'dialogue'),
    );
    expect(dialogues).toHaveLength(9);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.length).toBeGreaterThan(0);
      for (const line of block.params.lines) {
        expect(line.speaker.length).toBeGreaterThan(0);
        expect(line.lt.length).toBeGreaterThan(0);
        expect(line.ru?.length ?? 0).toBeGreaterThan(0);
      }
      expect(block.params.audio?.mime).toBe('audio/mpeg');
      expect(block.params.audio?.path).toMatch(/^\/book\/audio\/01-pokalbis-\d\.mp3$/);
      const file = new URL(`../../../data${block.params.audio?.path}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });

  it('в упражнениях нет парных ошибок и пустых ответов', () => {
    const blanks = lesson.chapters.flatMap((chapter) =>
      chapter.blocks.filter((block) => block.kind === 'blanks'),
    );
    expect(blanks.length).toBeGreaterThan(0);
    for (const block of blanks) {
      if (block.kind !== 'blanks') continue;
      const raw = [block.params.text ?? '', ...(block.params.questions ?? []).map(String)].join(
        '\n',
      );
      const stars = (raw.match(/\*/g) ?? []).length;
      expect(stars % 2).toBe(0);
      const bodies = gapBodies(raw);
      expect(bodies.length).toBeGreaterThan(0);
      for (const body of bodies) {
        expect(body.trim().length).toBeGreaterThan(0);
        expect(body.split('/').every((answer) => answer.trim().length > 0)).toBe(true);
      }
    }
  });

  it('в главе 1 полная структура книги', () => {
    expect(lesson.chapters.map((chapter) => chapter.title)).toEqual([
      'Susipažinkime!',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Skaitymas',
    ]);
    const kinds = new Set(
      lesson.chapters.flatMap((chapter) => chapter.blocks.map((block) => block.kind)),
    );
    for (const kind of [
      'match',
      'fillTable',
      'trueFalse',
      'openTask',
      'wordChain',
      'findWords',
      'audio',
    ]) {
      expect(kinds.has(kind as never)).toBe(true);
    }
  });

  it('задания на соединение и таблицы заполнены ответами', () => {
    const matches = lesson.chapters
      .flatMap((chapter) => chapter.blocks)
      .filter((block) => block.kind === 'match');
    expect(matches).toHaveLength(2);
    for (const block of matches) {
      if (block.kind !== 'match') continue;
      const options = block.params.options ?? block.params.pairs.map((pair) => pair.right);
      expect(block.params.pairs.length).toBeGreaterThan(0);
      expect(new Set(options).size).toBe(options.length);
      for (const pair of block.params.pairs) {
        expect(pair.left.length).toBeGreaterThan(0);
        expect(options).toContain(pair.right);
      }
      expect(options.length).toBeGreaterThan(block.params.pairs.length);
    }

    const tables = lesson.chapters
      .flatMap((chapter) => chapter.blocks)
      .filter((block) => block.kind === 'fillTable');
    expect(tables).toHaveLength(2);
    for (const block of tables) {
      if (block.kind !== 'fillTable') continue;
      expect(block.params.columns.length).toBeGreaterThan(1);
      let blanks = 0;
      for (const row of block.params.rows) {
        expect(row).toHaveLength(block.params.columns.length);
        for (const cell of row) {
          if (typeof cell === 'string') continue;
          blanks += 1;
          expect(cell.answers.length).toBeGreaterThan(0);
          for (const answer of cell.answers) expect(answer.trim().length).toBeGreaterThan(0);
        }
      }
      expect(blanks).toBeGreaterThan(0);
    }
  });

  it('чтение и творческие задания укомплектованы', () => {
    const blocks = lesson.chapters.flatMap((chapter) => chapter.blocks);
    const trueFalse = blocks.filter((block) => block.kind === 'trueFalse');
    expect(trueFalse).toHaveLength(1);
    for (const block of trueFalse) {
      if (block.kind !== 'trueFalse') continue;
      expect(block.params.statements).toHaveLength(6);
      expect(block.params.statements.filter((item) => item.correct)).toHaveLength(4);
    }

    const openTasks = blocks.filter((block) => block.kind === 'openTask');
    expect(openTasks.length).toBeGreaterThanOrEqual(2);
    for (const block of openTasks) {
      if (block.kind !== 'openTask') continue;
      const items = block.params.items ?? [];
      const samples = Array.isArray(block.params.sample)
        ? block.params.sample
        : block.params.sample
          ? [block.params.sample]
          : [];
      expect(samples.length).toBe(items.length);
    }

    const chains = blocks.filter((block) => block.kind === 'wordChain');
    expect(chains).toHaveLength(1);
    for (const block of chains) {
      if (block.kind !== 'wordChain') continue;
      expect(block.params.words).toHaveLength(12);
      expect(block.params.chain.length).toBeGreaterThan(40);
    }

    const games = blocks.filter((block) => block.kind === 'findWords');
    expect(games).toHaveLength(1);
    for (const block of games) {
      if (block.kind !== 'findWords') continue;
      expect(block.generated?.size).toBe(10);
      expect(block.generated?.words).toHaveLength(24);
      expect(block.generated?.grid.flat()).toHaveLength(100);
    }
  });

  it('аудио чтения на месте', () => {
    const audio = lesson.chapters
      .flatMap((chapter) => chapter.blocks)
      .find((block) => block.kind === 'audio');
    expect(audio?.kind).toBe('audio');
    if (audio?.kind !== 'audio') return;
    const file = audio.params.files?.[0];
    expect(file?.mime).toBe('audio/mpeg');
    expect(file?.path).toBe('/book/audio/01-skaitymas-1.mp3');
    const target = new URL(`../../../data${file?.path}`, import.meta.url);
    expect(existsSync(target)).toBe(true);
    expect(statSync(target).size).toBeGreaterThan(0);
  });

  it('в главе 1 включён полный русский слой', () => {
    const blocks = lesson.chapters.flatMap((chapter) => chapter.blocks);
    const ruTitles = blocks.filter((block) => block.ru?.title);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(ruTitles.length).toBeGreaterThan(0);
    expect(dialogues.length).toBeGreaterThan(0);
    expect(lesson.support).toBe('full');
  });
});

describe('data/book nd-02', () => {
  it('глава 2 собрана по структуре книги', () => {
    expect(lesson2.id).toBe('nd-02');
    expect(lesson2.chapters.map((chapter) => chapter.title)).toEqual([
      'Kaip sekasi?',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);
    const kinds = new Set(
      lesson2.chapters.flatMap((chapter) => chapter.blocks.map((block) => block.kind)),
    );
    for (const kind of [
      'dialogue',
      'findWords',
      'match',
      'fillTable',
      'trueFalse',
      'openTask',
      'audio',
      'vocab',
    ]) {
      expect(kinds.has(kind as never)).toBe(true);
    }
    const summary = index.lessons.find((item) => item.id === lesson2.id);
    expect(summary?.status).toBe('ready');
    expect(summary?.cover).toBe('/book/media/02-cover.webp');
    expect(summary?.chapterCount).toBe(lesson2.chapters.length);
    expect(summary?.blockCount).toBe(
      lesson2.chapters.reduce((sum, chapter) => sum + chapter.blockCount, 0),
    );
  });

  it('все 11 диалогов озвучены официальными записями', () => {
    const dialogues = lesson2.chapters
      .flatMap((chapter) => chapter.blocks)
      .filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(11);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.length).toBeGreaterThan(0);
      for (const line of block.params.lines) {
        expect(line.speaker.length).toBeGreaterThan(0);
        expect(line.lt.length).toBeGreaterThan(0);
        expect(line.ru?.length ?? 0).toBeGreaterThan(0);
      }
      expect(block.params.audio?.mime).toBe('audio/mpeg');
      expect(block.params.audio?.path).toMatch(/^\/book\/audio\/02-pokalbis-\d+\.mp3$/);
      const file = new URL(`../../../data${block.params.audio?.path}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });

  it('сетка слов, ответы и ключевые задания на месте', () => {
    const blocks = lesson2.chapters.flatMap((chapter) => chapter.blocks);
    const game = blocks.find((block) => block.kind === 'findWords');
    expect(game?.kind).toBe('findWords');
    if (game?.kind === 'findWords') {
      expect(game.generated?.size).toBe(11);
      expect(game.generated?.words).toHaveLength(28);
      expect(game.generated?.grid.flat()).toHaveLength(121);
    }

    const matches = blocks.filter((block) => block.kind === 'match');
    expect(matches.length).toBeGreaterThanOrEqual(5);
    for (const block of matches) {
      if (block.kind !== 'match') continue;
      const options = block.params.options ?? block.params.pairs.map((pair) => pair.right);
      for (const pair of block.params.pairs) expect(options).toContain(pair.right);
    }

    const tables = blocks.filter((block) => block.kind === 'fillTable');
    expect(tables.length).toBeGreaterThanOrEqual(6);
    for (const block of tables) {
      if (block.kind !== 'fillTable') continue;
      for (const row of block.params.rows) {
        expect(row).toHaveLength(block.params.columns.length);
      }
    }

    const open = blocks.filter((block) => block.kind === 'openTask');
    expect(open.length).toBeGreaterThanOrEqual(5);
    for (const block of open) {
      if (block.kind !== 'openTask') continue;
      const items = block.params.items ?? [];
      const samples = Array.isArray(block.params.sample)
        ? block.params.sample
        : block.params.sample
          ? [block.params.sample]
          : [];
      expect(samples).toHaveLength(items.length);
    }
  });

  it('аудирование и чтение укомплектованы', () => {
    const blocks = lesson2.chapters.flatMap((chapter) => chapter.blocks);
    const audio = blocks.filter((block) => block.kind === 'audio');
    expect(audio.length).toBeGreaterThanOrEqual(1);
    for (const block of audio) {
      if (block.kind !== 'audio') continue;
      const file = block.params.files?.[0];
      expect(file?.mime).toBe('audio/mpeg');
      expect(file?.path).toMatch(/^\/book\/audio\/02-(pokalbis|klausymas)-\d+\.mp3$/);
      const target = new URL(`../../../data${file?.path}`, import.meta.url);
      expect(existsSync(target)).toBe(true);
    }

    const listening = lesson2.chapters.find((chapter) => chapter.title === 'Klausymas');
    expect(listening?.blocks.some((block) => block.kind === 'fillTable')).toBe(true);

    const reading = lesson2.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const statements = (reading?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(statements).toHaveLength(6);
    expect(statements.filter((statement) => statement.correct)).toHaveLength(5);

    for (const name of ['02-cover.webp', '02-yra.webp', '02-nera.webp']) {
      const file = new URL(`../../../data/book/media/${name}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });
});

describe('data/book nd-03 and nd-04', () => {
  it('глава 3 собрана по структуре книги', () => {
    expect(lesson3.id).toBe('nd-03');
    expect(lesson3.support).toBe('instructions');
    expect(lesson3.chapters.map((chapter) => chapter.title)).toEqual([
      'Čia mano šeima',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);
    const summary = index.lessons.find((item) => item.id === lesson3.id);
    expect(summary?.status).toBe('ready');
    expect(summary?.support).toBe('instructions');
    expect(summary?.cover).toBe('/book/media/03-cover.webp');
    expect(summary?.chapterCount).toBe(lesson3.chapters.length);
    expect(summary?.blockCount).toBe(
      lesson3.chapters.reduce((sum, chapter) => sum + chapter.blockCount, 0),
    );
  });

  it('все 5 диалогов озвучены официальными записями', () => {
    const dialogues = lesson3.chapters
      .flatMap((chapter) => chapter.blocks)
      .filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(5);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      for (const line of block.params.lines) {
        expect(line.speaker.length).toBeGreaterThan(0);
        expect(line.lt.length).toBeGreaterThan(0);
        expect(line.ru?.length ?? 0).toBeGreaterThan(0);
      }
      expect(block.params.audio?.mime).toBe('audio/mpeg');
      expect(block.params.audio?.path).toMatch(/^\/book\/audio\/03-pokalbis-\d+\.mp3$/);
      const file = new URL(`../../../data${block.params.audio?.path}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });

  it('все 36 упражнений на месте, сетка прямоугольная', () => {
    const chapter = lesson3.chapters.find((item) => item.title === 'Užduotys');
    const blocks = chapter?.blocks ?? [];
    const numbers = new Set<number>();
    for (const block of blocks) {
      const match = /^(\d{1,2})\./.exec(block.title);
      if (match?.[1]) numbers.add(Number(match[1]));
    }
    expect([...numbers].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 36 }, (_, index) => index + 1),
    );

    const game = blocks.find((block) => block.kind === 'findWords');
    expect(game?.kind).toBe('findWords');
    if (game?.kind === 'findWords') {
      expect(game.generated?.size).toBe(9);
      expect(game.generated?.cols).toBe(10);
      expect(game.generated?.grid).toHaveLength(9);
      expect(game.generated?.grid.flat()).toHaveLength(90);
      expect(game.generated?.words).toHaveLength(22);
    }

    const open = blocks.filter((block) => block.kind === 'openTask');
    expect(open.length).toBeGreaterThanOrEqual(12);
    for (const block of open) {
      if (block.kind !== 'openTask') continue;
      const items = block.params.items ?? [];
      const samples = Array.isArray(block.params.sample)
        ? block.params.sample
        : block.params.sample
          ? [block.params.sample]
          : [];
      expect(samples).toHaveLength(items.length);
    }
  });

  it('аудирование, чтение и перевод укомплектованы', () => {
    const blocks = lesson3.chapters.flatMap((chapter) => chapter.blocks);
    const audio = blocks.filter((block) => block.kind === 'audio');
    expect(audio).toHaveLength(2);
    for (const block of audio) {
      if (block.kind !== 'audio') continue;
      const file = block.params.files?.[0];
      expect(file?.mime).toBe('audio/mpeg');
      expect(file?.path).toMatch(/^\/book\/audio\/03-klausymas-\d+\.mp3$/);
      const target = new URL(`../../../data${file?.path}`, import.meta.url);
      expect(existsSync(target)).toBe(true);
    }

    const listening = lesson3.chapters.find((chapter) => chapter.title === 'Klausymas');
    expect(listening?.blocks.filter((block) => block.kind === 'trueFalse')).toHaveLength(1);
    expect(listening?.blocks.filter((block) => block.kind === 'match')).toHaveLength(1);

    const reading = lesson3.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const statements = (reading?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(statements).toHaveLength(15);
    expect(statements.filter((statement) => statement.correct)).toHaveLength(7);

    const order = (reading?.blocks ?? []).find((block) => block.kind === 'match');
    expect(order?.kind).toBe('match');
    if (order?.kind === 'match') expect(order.params.pairs).toHaveLength(9);

    const readingText = (reading?.blocks ?? []).find(
      (block) => block.kind === 'text' && block.title === 'Šeimos nuotrauka',
    );
    expect(readingText?.kind).toBe('text');
    if (readingText?.kind === 'text') expect(readingText.params.ru?.length).toBeGreaterThan(500);

    for (const name of [
      '03-cover.webp',
      '03-seima.webp',
      '03-gimines.webp',
      '03-32.webp',
      '03-33a.webp',
      '03-33b.webp',
      '03-35.webp',
    ]) {
      const file = new URL(`../../../data/book/media/${name}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });

  it('в главе 4 все диалоги, задания и словарь на месте', () => {
    expect(lesson4.support).toBe('instructions');
    expect(lesson4.chapters.map((chapter) => chapter.title)).toEqual([
      'Kaip skanu!',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);

    const blocks = lesson4.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(8);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.length).toBeGreaterThan(0);
      for (const line of block.params.lines) {
        expect(line.ru?.length ?? 0).toBeGreaterThan(0);
      }
      expect(block.params.audio?.path).toBe(`/book/audio/04-pokalbis-${block.params.number}.mp3`);
      const file = new URL(`../../../data${block.params.audio?.path}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
    }

    const exercises = lesson4.chapters.find((chapter) => chapter.title === 'Užduotys');
    const taskNumbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(taskNumbers).size).toBe(38);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'openTask')).toHaveLength(15);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'fillTable')).toHaveLength(5);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'match')).toHaveLength(3);

    const vocab = lesson4.chapters.find((chapter) => chapter.title === 'Žodynas');
    const vocabRows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(vocabRows).toHaveLength(195);
    expect(vocabRows.every((row) => row.lt.length > 0 && row.tr.length > 0)).toBe(true);

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }

    const listening = lesson4.chapters.find((chapter) => chapter.title === 'Klausymas');
    const audio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(audio).toHaveLength(2);
    for (const block of audio) {
      if (block.kind !== 'audio') continue;
      const file = block.params.files?.[0];
      expect(file?.path).toMatch(/^\/book\/audio\/04-klausymas-\d+\.mp3$/);
      const target = new URL(`../../../data${file?.path}`, import.meta.url);
      expect(existsSync(target)).toBe(true);
    }

    const reading = lesson4.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const recipe = (reading?.blocks ?? []).find((block) => block.kind === 'blanks');
    expect(recipe?.kind).toBe('blanks');
    if (recipe?.kind === 'blanks') {
      const raw = (recipe.params.questions ?? []).map(String).join(' ');
      expect((raw.match(/\*/g) ?? []).length / 2).toBe(12);
    }
    const statements = (reading?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(statements).toHaveLength(6);
    expect(statements.filter((statement) => statement.correct)).toHaveLength(3);

    for (const name of [
      '04-cover.webp',
      '04-dairy.webp',
      '04-meat.webp',
      '04-fish.webp',
      '04-bread.webp',
      '04-fruit.webp',
      '04-veg.webp',
      '04-sweets.webp',
      '04-drinks.webp',
      '04-pantry.webp',
      '04-dishes.webp',
      '04-6.webp',
      '04-11-woman.webp',
      '04-12-food.webp',
      '04-13-animals.webp',
      '04-26-row1.webp',
      '04-26-row2.webp',
      '04-26-row3.webp',
      '04-26-row4.webp',
      '04-37.webp',
      '04-reading.webp',
    ]) {
      const file = new URL(`../../../data/book/media/${name}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });
});

describe('data/book nd-05 and nd-06', () => {
  const titles = [
    'Prašom paragauti!',
    'Pokalbiai',
    'Žodynas',
    'Gramatika',
    'Užduotys',
    'Klausymas',
    'Skaitymas',
  ];

  it('в главе 5 десять диалогов, 27 упражнений и 99 слов', () => {
    expect(lesson5.support).toBe('onDemand');
    expect(lesson5.chapters.map((chapter) => chapter.title)).toEqual(titles);

    const blocks = lesson5.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(10);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.length).toBeGreaterThan(0);
      for (const line of block.params.lines) expect(line.ru?.length ?? 0).toBeGreaterThan(0);
      expect(block.params.audio?.path).toBe(`/book/audio/05-pokalbis-${block.params.number}.mp3`);
      const file = new URL(`../../../data${block.params.audio?.path}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
    }

    const exercises = lesson5.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(27);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'openTask')).toHaveLength(8);

    const vocab = lesson5.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(99);
    expect(rows.every((row) => row.lt.length > 0 && row.tr.length > 0)).toBe(true);

    const findWords = blocks.find((block) => block.kind === 'findWords');
    expect(findWords?.kind).toBe('findWords');
    if (findWords?.kind === 'findWords') {
      expect(findWords.generated?.size).toBe(10);
      expect(findWords.generated?.grid).toHaveLength(10);
      expect(findWords.generated?.words.length).toBeGreaterThan(20);
    }

    const multi = blocks.find(
      (block) =>
        block.kind === 'match' && block.params.pairs.some((pair) => Array.isArray(pair.right)),
    );
    expect(multi?.kind).toBe('match');

    const listening = lesson5.chapters.find((chapter) => chapter.title === 'Klausymas');
    const audio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(audio).toHaveLength(4);
    for (const block of audio) {
      if (block.kind !== 'audio') continue;
      const file = block.params.files?.[0];
      expect(file?.path).toMatch(/^\/book\/audio\/05-klausymas-\d+\.mp3$/);
      expect(existsSync(new URL(`../../../data${file?.path}`, import.meta.url))).toBe(true);
    }
    const order = (listening?.blocks ?? []).find((block) => block.kind === 'ordering');
    expect(order?.kind).toBe('ordering');
    if (order?.kind === 'ordering') expect(order.params.items).toHaveLength(9);

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }

    const reading = lesson5.chapters.find((chapter) => chapter.title === 'Skaitymas');
    expect((reading?.blocks ?? []).some((block) => block.kind === 'audio')).toBe(true);
    const statements = (reading?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(statements).toHaveLength(7);
    expect(statements.filter((statement) => statement.correct)).toHaveLength(5);
  });

  it('в главе 6 одиннадцать диалогов, 25 упражнений и 150 слов', () => {
    expect(lesson6.support).toBe('onDemand');
    expect(lesson6.chapters.map((chapter) => chapter.title)).toEqual([
      'Eikite tiesiai!',
      ...titles.slice(1),
    ]);

    const blocks = lesson6.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(11);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.length).toBeGreaterThan(0);
      for (const line of block.params.lines) expect(line.ru?.length ?? 0).toBeGreaterThan(0);
      expect(block.params.audio?.path).toBe(`/book/audio/06-pokalbis-${block.params.number}.mp3`);
      expect(existsSync(new URL(`../../../data${block.params.audio?.path}`, import.meta.url))).toBe(
        true,
      );
    }

    const exercises = lesson6.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(25);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'openTask')).toHaveLength(4);

    const vocab = lesson6.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(150);
    expect(rows.every((row) => row.lt.length > 0 && row.tr.length > 0)).toBe(true);

    const findWords = blocks.find((block) => block.kind === 'findWords');
    expect(findWords?.kind).toBe('findWords');
    if (findWords?.kind === 'findWords') {
      expect(findWords.generated?.size).toBe(10);
      expect(findWords.generated?.words.length).toBeGreaterThan(20);
    }

    const listening = lesson6.chapters.find((chapter) => chapter.title === 'Klausymas');
    const audio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(audio).toHaveLength(5);
    for (const block of audio) {
      if (block.kind !== 'audio') continue;
      const file = block.params.files?.[0];
      expect(file?.path).toMatch(/^\/book\/audio\/06-klausymas-\d+\.mp3$/);
      expect(existsSync(new URL(`../../../data${file?.path}`, import.meta.url))).toBe(true);
    }

    const reading = lesson6.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const readingAudio = (reading?.blocks ?? []).find((block) => block.kind === 'audio');
    expect(readingAudio?.kind).toBe('audio');
    if (readingAudio?.kind === 'audio') {
      expect(readingAudio.params.files?.[0]?.path).toBe('/book/audio/06-skaitymas-2.mp3');
    }
    const order = (reading?.blocks ?? []).find((block) => block.kind === 'ordering');
    expect(order?.kind).toBe('ordering');
    if (order?.kind === 'ordering') {
      expect(order.params.items).toHaveLength(16);
      expect(order.params.items[0]).toBe('Mano diena prasideda šeštą valandą.');
    }
    const statements = (reading?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(statements).toHaveLength(6);
    expect(statements.filter((statement) => statement.correct)).toHaveLength(3);

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }

    for (const name of [
      '05-cover.webp',
      '05-packaging.webp',
      '05-colors.webp',
      '05-26-fruit.webp',
      '05-27-products.webp',
      '05-sakotis.webp',
      '06-cover.webp',
      '06-transport.webp',
      '06-place.webp',
      '06-map.webp',
      '06-154-1.webp',
      '06-154-2.webp',
    ]) {
      const file = new URL(`../../../data/book/media/${name}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });
});

describe('data/book nd-07 and nd-08', () => {
  const mediaNames = [
    '07-cover.webp',
    '07-house.webp',
    '07-yard.webp',
    '07-rooms.webp',
    '07-compare-houses.webp',
    '07-houses.webp',
    '07-room-empty.webp',
    '07-room-furnished.webp',
    '07-rooms-compare.webp',
    '08-cover.webp',
    '08-wardrobe.webp',
    '08-clothes-line.webp',
    '08-street.webp',
    '08-nightwear.webp',
    '08-underwear.webp',
    '08-jewelry.webp',
    '08-weather-ab.webp',
    '08-weather-cd.webp',
    '08-weather-map.webp',
    '08-people.webp',
    '08-shop.webp',
    '08-weather-pic.webp',
    '08-jurate.webp',
    '08-cinderella.webp',
    '08-hare.webp',
  ];

  it('глава 7 — 7 экранов, 5 диалогов, 133 слова и 41 задание', () => {
    expect(lesson7.support).toBe('none');
    expect(lesson7.chapters.map((chapter) => chapter.title)).toEqual([
      'Čia labai jauku!',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);

    const blocks = lesson7.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(5);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.every((line) => !('ru' in line))).toBe(true);
      expect(block.params.audio?.path).toBe(`/book/audio/07-pokalbis-${block.params.number}.mp3`);
      expect(existsSync(new URL(`../../../data${block.params.audio?.path}`, import.meta.url))).toBe(
        true,
      );
    }

    const exercises = lesson7.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(41);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'openTask')).toHaveLength(15);

    const vocab = lesson7.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(133);
    expect(rows.every((row) => row.lt.length > 0 && row.tr === '')).toBe(true);

    const findWords = blocks.find((block) => block.kind === 'findWords');
    expect(findWords?.kind).toBe('findWords');
    if (findWords?.kind === 'findWords') {
      expect(findWords.generated?.grid).toHaveLength(10);
      expect(findWords.generated?.words).toHaveLength(28);
    }

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }

    const listening = lesson7.chapters.find((chapter) => chapter.title === 'Klausymas');
    const audio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(audio).toHaveLength(1);
    expect(audio[0]?.kind === 'audio' ? audio[0].params.files?.[0]?.path : null).toBe(
      '/book/audio/07-klausymas-1.mp3',
    );
    const listeningStatements = (listening?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(listeningStatements).toHaveLength(7);
    expect(listeningStatements.filter((statement) => statement.correct)).toHaveLength(4);

    const reading = lesson7.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const readingAudio = (reading?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(readingAudio).toHaveLength(1);
    expect(readingAudio[0]?.kind === 'audio' ? readingAudio[0].params.files?.[0]?.path : null).toBe(
      '/book/audio/07-skaitymas-2.mp3',
    );
  });

  it('глава 8 — 6 экранов без грамматики, 8 диалогов, 137 слов и 24 задания', () => {
    expect(lesson8.support).toBe('none');
    expect(lesson8.chapters.map((chapter) => chapter.title)).toEqual([
      'Šiandien saulėta',
      'Pokalbiai',
      'Žodynas',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);

    const blocks = lesson8.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(8);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.every((line) => !('ru' in line))).toBe(true);
      expect(block.params.audio?.path).toBe(`/book/audio/08-pokalbis-${block.params.number}.mp3`);
      expect(existsSync(new URL(`../../../data${block.params.audio?.path}`, import.meta.url))).toBe(
        true,
      );
    }

    const exercises = lesson8.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(24);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'openTask')).toHaveLength(15);

    const vocab = lesson8.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(137);
    expect(rows.every((row) => row.lt.length > 0 && row.tr === '')).toBe(true);

    const listening = lesson8.chapters.find((chapter) => chapter.title === 'Klausymas');
    const audio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(audio).toHaveLength(5);
    for (const block of audio) {
      if (block.kind !== 'audio') continue;
      expect(block.params.files?.[0]?.path).toMatch(/^\/book\/audio\/08-klausymas-\d+\.mp3$/);
      expect(
        existsSync(new URL(`../../../data${block.params.files?.[0]?.path}`, import.meta.url)),
      ).toBe(true);
    }

    const reading = lesson8.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const readingAudio = (reading?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(readingAudio).toHaveLength(2);
    const readingPaths = readingAudio.map((block) =>
      block.kind === 'audio' ? block.params.files?.[0]?.path : null,
    );
    expect(readingPaths).toEqual([
      '/book/audio/08-skaitymas-2.mp3',
      '/book/audio/08-skaitymas-3.mp3',
    ]);
    const order = (reading?.blocks ?? []).find((block) => block.kind === 'ordering');
    expect(order?.kind).toBe('ordering');
    if (order?.kind === 'ordering') expect(order.params.items).toHaveLength(9);

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }
  });

  it('в главах 7 и 8 нет русского слоя и все медиа на месте', () => {
    for (const lesson of [lesson7, lesson8]) {
      for (const block of lesson.chapters.flatMap((chapter) => chapter.blocks)) {
        expect('ru' in block).toBe(false);
      }
    }
    for (const name of mediaNames) {
      const file = new URL(`../../../data/book/media/${name}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });
});

describe('data/book nd-09 and nd-10', () => {
  const mediaNames = [
    '09-cover.webp',
    '09-body.webp',
    '09-face.webp',
    '09-hair.webp',
    '09-pain-a.webp',
    '09-pain-b.webp',
    '09-ages.webp',
    '09-people.webp',
    '09-hand.webp',
    '09-listening-a.webp',
    '09-listening-b.webp',
    '09-listening-c.webp',
    '09-medicine.webp',
    '09-honey.webp',
    '09-rooster.webp',
    '09-cat.webp',
    '10-cover.webp',
    '10-stationery.webp',
    '10-bag-student.webp',
    '10-bag-woman.webp',
    '10-bag-man.webp',
    '10-desk-woman.webp',
    '10-desk-office.webp',
    '10-cv.webp',
    '10-santa.webp',
    '10-day.webp',
  ];

  it('глава 9 — 7 экранов, 7 диалогов, 138 слов и 27 заданий', () => {
    expect(lesson9.support).toBe('none');
    expect(lesson9.chapters.map((chapter) => chapter.title)).toEqual([
      'Jaučiuosi puikiai!',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);

    const blocks = lesson9.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(7);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.every((line) => !('ru' in line))).toBe(true);
      expect(block.params.audio?.path).toBe(`/book/audio/09-pokalbis-${block.params.number}.mp3`);
      expect(existsSync(new URL(`../../../data${block.params.audio?.path}`, import.meta.url))).toBe(
        true,
      );
    }

    const exercises = lesson9.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(27);

    const vocab = lesson9.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(138);
    expect(rows.every((row) => row.lt.length > 0 && row.tr === '')).toBe(true);

    const findWords = blocks.find((block) => block.kind === 'findWords');
    expect(findWords?.kind).toBe('findWords');
    if (findWords?.kind === 'findWords') {
      expect(findWords.generated?.grid).toHaveLength(10);
      expect(findWords.generated?.grid.every((row) => row.length === 10)).toBe(true);
      expect(findWords.generated?.words).toHaveLength(31);
    }

    const listening = lesson9.chapters.find((chapter) => chapter.title === 'Klausymas');
    const listeningAudio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(listeningAudio).toHaveLength(3);
    const listeningStatements = (listening?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(listeningStatements).toHaveLength(0);

    const reading = lesson9.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const readingStatements = (reading?.blocks ?? [])
      .filter((block) => block.kind === 'trueFalse')
      .flatMap((block) => (block.kind === 'trueFalse' ? block.params.statements : []));
    expect(readingStatements).toHaveLength(8);
    expect(readingStatements.filter((statement) => statement.correct)).toHaveLength(4);
    const readingAudio = (reading?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(readingAudio).toHaveLength(3);

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }
  });

  it('глава 10 — 7 экранов, 10 диалогов, 131 слово и 27 заданий', () => {
    expect(lesson10.support).toBe('none');
    expect(lesson10.chapters.map((chapter) => chapter.title)).toEqual([
      'Ką veiki šiandien?',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);

    const blocks = lesson10.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(10);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.every((line) => !('ru' in line))).toBe(true);
      expect(block.params.audio?.path).toBe(`/book/audio/10-pokalbis-${block.params.number}.mp3`);
      expect(existsSync(new URL(`../../../data${block.params.audio?.path}`, import.meta.url))).toBe(
        true,
      );
    }

    const exercises = lesson10.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(27);
    expect((exercises?.blocks ?? []).filter((block) => block.kind === 'fillTable')).toHaveLength(2);

    const vocab = lesson10.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(131);
    expect(rows.every((row) => row.lt.length > 0 && row.tr === '')).toBe(true);

    const listening = lesson10.chapters.find((chapter) => chapter.title === 'Klausymas');
    const audio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(audio).toHaveLength(2);
    for (const block of audio) {
      if (block.kind !== 'audio') continue;
      expect(block.params.files?.[0]?.path).toMatch(/^\/book\/audio\/10-klausymas-\d+\.mp3$/);
      expect(
        existsSync(new URL(`../../../data${block.params.files?.[0]?.path}`, import.meta.url)),
      ).toBe(true);
    }

    const reading = lesson10.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const readingAudio = (reading?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(readingAudio).toHaveLength(3);
    const readingPaths = readingAudio.map((block) =>
      block.kind === 'audio' ? block.params.files?.[0]?.path : null,
    );
    expect(readingPaths).toEqual([
      '/book/audio/10-skaitymas-1.mp3',
      '/book/audio/10-skaitymas-2.mp3',
      '/book/audio/10-skaitymas-3.mp3',
    ]);

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }
  });

  it('в главах 9 и 10 нет русского слоя и все медиа на месте', () => {
    for (const bookLesson of [lesson9, lesson10]) {
      for (const block of bookLesson.chapters.flatMap((chapter) => chapter.blocks)) {
        expect('ru' in block).toBe(false);
      }
    }
    for (const name of mediaNames) {
      const file = new URL(`../../../data/book/media/${name}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });
});

describe('data/book nd-11 and nd-12', () => {
  const mediaNames = [
    '11-cover.webp',
    '11-village.webp',
    '11-camp.webp',
    '11-winter.webp',
    '11-tv.webp',
    '11-pic-camp.webp',
    '11-pic-tv.webp',
    '11-pic-winter.webp',
    '11-pic-chess.webp',
    '11-comic-a.webp',
    '11-comic-b.webp',
    '11-comic-c.webp',
    '11-comic-d.webp',
    '11-comic-e.webp',
    '11-comic-f.webp',
    '12-cover.webp',
    '12-letters.webp',
    '12-birthday.webp',
    '12-garnys.webp',
    '12-christmas.webp',
  ];

  it('глава 11 — 7 экранов, 6 диалогов, 180 слов и 26 заданий', () => {
    expect(lesson11.support).toBe('none');
    expect(lesson11.chapters.map((chapter) => chapter.title)).toEqual([
      'Kaip smagu!',
      'Pokalbiai',
      'Žodynas',
      'Gramatika',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);

    const blocks = lesson11.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(6);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.every((line) => !('ru' in line))).toBe(true);
      expect(block.params.audio?.path).toBe(`/book/audio/11-pokalbis-${block.params.number}.mp3`);
      expect(existsSync(new URL(`../../../data${block.params.audio?.path}`, import.meta.url))).toBe(
        true,
      );
    }

    const exercises = lesson11.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(26);

    const vocab = lesson11.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(180);
    expect(rows.every((row) => row.lt.length > 0 && row.tr === '')).toBe(true);

    const findWords = blocks.find((block) => block.kind === 'findWords');
    expect(findWords?.kind).toBe('findWords');
    if (findWords?.kind === 'findWords') {
      expect(findWords.generated?.grid).toHaveLength(10);
      expect(findWords.generated?.grid.every((row) => row.length === 10)).toBe(true);
      expect(findWords.generated?.words).toHaveLength(25);
    }

    const listening = lesson11.chapters.find((chapter) => chapter.title === 'Klausymas');
    const listeningAudio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(listeningAudio).toHaveLength(4);
    const listeningPaths = listeningAudio.map((block) =>
      block.kind === 'audio' ? block.params.files?.[0]?.path : null,
    );
    expect(listeningPaths).toEqual([
      '/book/audio/11-klausymas-1.mp3',
      '/book/audio/11-klausymas-2.mp3',
      '/book/audio/11-klausymas-3.mp3',
      '/book/audio/11-klausymas-4.mp3',
    ]);

    const reading = lesson11.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const readingAudio = (reading?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(readingAudio).toHaveLength(2);
    expect(
      readingAudio.map((block) => (block.kind === 'audio' ? block.params.files?.[0]?.path : null)),
    ).toEqual(['/book/audio/11-skaitymas-2.mp3', '/book/audio/11-skaitymas-3.mp3']);

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }
  });

  it('глава 12 — 6 экранов, 5 диалогов, 85 слов и 16 заданий', () => {
    expect(lesson12.support).toBe('none');
    expect(lesson12.chapters.map((chapter) => chapter.title)).toEqual([
      'Sveikinu!',
      'Pokalbiai',
      'Žodynas',
      'Užduotys',
      'Klausymas',
      'Skaitymas',
    ]);

    const blocks = lesson12.chapters.flatMap((chapter) => chapter.blocks);
    const dialogues = blocks.filter((block) => block.kind === 'dialogue');
    expect(dialogues).toHaveLength(5);
    for (const block of dialogues) {
      if (block.kind !== 'dialogue') continue;
      expect(block.params.lines.every((line) => !('ru' in line))).toBe(true);
      expect(block.params.audio?.path).toBe(`/book/audio/12-pokalbis-${block.params.number}.mp3`);
      expect(existsSync(new URL(`../../../data${block.params.audio?.path}`, import.meta.url))).toBe(
        true,
      );
    }

    const exercises = lesson12.chapters.find((chapter) => chapter.title === 'Užduotys');
    const numbers = (exercises?.blocks ?? [])
      .map((block) => Number(block.title.split('.')[0]))
      .filter((number) => Number.isFinite(number) && number > 0);
    expect(new Set(numbers).size).toBe(16);

    const vocab = lesson12.chapters.find((chapter) => chapter.title === 'Žodynas');
    const rows = (vocab?.blocks ?? [])
      .filter((block) => block.kind === 'vocab')
      .flatMap((block) => (block.kind === 'vocab' ? block.params.rows : []));
    expect(rows).toHaveLength(85);
    expect(rows.every((row) => row.lt.length > 0 && row.tr === '')).toBe(true);

    const findWords = blocks.find((block) => block.kind === 'findWords');
    expect(findWords?.kind).toBe('findWords');
    if (findWords?.kind === 'findWords') {
      expect(findWords.generated?.grid).toHaveLength(10);
      expect(findWords.generated?.grid.every((row) => row.length === 10)).toBe(true);
      expect(findWords.generated?.words).toHaveLength(23);
    }

    const listening = lesson12.chapters.find((chapter) => chapter.title === 'Klausymas');
    const listeningAudio = (listening?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(listeningAudio).toHaveLength(5);

    const reading = lesson12.chapters.find((chapter) => chapter.title === 'Skaitymas');
    const readingAudio = (reading?.blocks ?? []).filter((block) => block.kind === 'audio');
    expect(
      readingAudio.map((block) => (block.kind === 'audio' ? block.params.files?.[0]?.path : null)),
    ).toEqual(['/book/audio/12-skaitymas-2.mp3', '/book/audio/12-skaitymas-3.mp3']);

    const hymns = (exercises?.blocks ?? []).filter(
      (block) => block.kind === 'audio' && block.title.startsWith('14.'),
    );
    expect(hymns).toHaveLength(1);
    expect(hymns[0]?.kind === 'audio' ? hymns[0].params.files?.[0]?.path : null).toBe(
      '/book/audio/12-skaitymas-1.mp3',
    );

    for (const block of blocks) {
      if (block.kind !== 'blanks') continue;
      const raw = (block.params.questions ?? []).map(String).join('\n');
      expect((raw.match(/\*/g) ?? []).length % 2).toBe(0);
    }
  });

  it('в главах 11 и 12 нет русского слоя и все медиа на месте', () => {
    for (const bookLesson of [lesson11, lesson12]) {
      for (const block of bookLesson.chapters.flatMap((chapter) => chapter.blocks)) {
        expect('ru' in block).toBe(false);
      }
    }
    for (const name of mediaNames) {
      const file = new URL(`../../../data/book/media/${name}`, import.meta.url);
      expect(existsSync(file)).toBe(true);
      expect(statSync(file).size).toBeGreaterThan(0);
    }
  });
});

describe('resolveRu', () => {
  const support: BookSupport[] = ['full', 'instructions', 'onDemand', 'none'];

  it('auto включает переводы только при поддержке full', () => {
    for (const level of support) {
      const result = resolveRu('auto', level);
      expect(result.showRu).toBe(level === 'full');
      expect(result.showTasks).toBe(level === 'full' || level === 'instructions');
    }
  });

  it('always и hide перекрывают уровень главы, кроме none', () => {
    for (const level of support) {
      if (level === 'none') {
        expect(resolveRu('always', level)).toEqual({ showRu: false, showTasks: false });
        expect(resolveRu('hide', level)).toEqual({ showRu: false, showTasks: false });
        continue;
      }
      expect(resolveRu('always', level)).toEqual({ showRu: true, showTasks: true });
      expect(resolveRu('hide', level)).toEqual({ showRu: false, showTasks: false });
    }
  });
});
