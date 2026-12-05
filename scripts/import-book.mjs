#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const SOURCE = path.join(ROOT, "scripts", "book");
const TARGET = path.join(ROOT, "data", "book");
const OFFICIAL_AUDIO = path.join(TARGET, "audio");
const TTS_AUDIO = path.join(ROOT, "data", "audio", "book.json");

const meta = JSON.parse(
  fs.readFileSync(path.join(SOURCE, "index.json"), "utf8"),
);

const audioEntries = fs.existsSync(TTS_AUDIO)
  ? (JSON.parse(fs.readFileSync(TTS_AUDIO, "utf8")).entries ?? {})
  : {};

const lessons = [];
const problems = [];
let dialogueOfficial = 0;
let dialogueTts = 0;
let dialogueMissing = 0;

function dialogueText(block) {
  return block.params.lines.map((line) => line.lt).join(" ");
}

function checkBlanks(where, params) {
  const raw = (params.questions ?? []).join("\n");
  const open = (raw.match(/\*/g) ?? []).length;
  if (open % 2 !== 0) problems.push(`${where}: непарные * в пропусках`);
  if (!raw.includes("*") && !(params.text ?? "").includes("*")) {
    problems.push(`${where}: нет ни одного пропуска`);
  }
  for (const match of raw.matchAll(/\*([^*]+)\*/g)) {
    if (!match[1].trim()) problems.push(`${where}: пустой ответ`);
  }
}

const acceptedOptions = (right) => (Array.isArray(right) ? right : [right]);

function checkMatch(where, params) {
  const pairs = params.pairs ?? [];
  const options = params.options ?? pairs.flatMap((pair) => acceptedOptions(pair.right));
  if (!pairs.length) problems.push(`${where}: нет пар`);
  if (new Set(options).size !== options.length) {
    problems.push(`${where}: повторяющиеся варианты справа`);
  }
  for (const pair of pairs) {
    const accepted = acceptedOptions(pair.right);
    if (!pair.left?.trim() || !accepted.length || accepted.some((item) => !item?.trim())) {
      problems.push(`${where}: пустая часть пары`);
    }
    for (const right of accepted) {
      if (!options.includes(right)) {
        problems.push(`${where}: нет варианта «${right}»`);
      }
    }
  }
}

function checkOrdering(where, params) {
  const items = params.items ?? [];
  if (items.length < 2) problems.push(`${where}: меньше двух пунктов`);
  if (items.some((item) => !String(item).trim())) {
    problems.push(`${where}: пустой пункт`);
  }
  const start = params.start;
  if (start) {
    const valid =
      start.length === items.length &&
      new Set(start).size === items.length &&
      start.every((value) => Number.isInteger(value) && value >= 0 && value < items.length);
    if (!valid) problems.push(`${where}: некорректный порядок start`);
  }
}

function checkFillTable(where, params) {
  const columns = params.columns ?? [];
  const rows = params.rows ?? [];
  if (!columns.length) problems.push(`${where}: нет колонок`);
  if (!rows.length) problems.push(`${where}: нет строк`);
  let blanks = 0;
  rows.forEach((row, index) => {
    if (row.length !== columns.length) {
      problems.push(
        `${where}: строка ${index + 1} — ${row.length} ячеек вместо ${columns.length}`,
      );
    }
    for (const cell of row) {
      if (typeof cell === "string") continue;
      blanks += 1;
      if (!cell.answers?.length || cell.answers.some((a) => !a.trim())) {
        problems.push(`${where}: пустой ответ в строке ${index + 1}`);
      }
    }
  });
  if (!blanks) problems.push(`${where}: нет полей для ответа`);
}

function checkTrueFalse(where, params) {
  const statements = params.statements ?? [];
  if (!statements.length) problems.push(`${where}: нет утверждений`);
  for (const statement of statements) {
    if (!statement.text?.trim()) problems.push(`${where}: пустое утверждение`);
    if (typeof statement.correct !== "boolean") {
      problems.push(`${where}: у утверждения нет correct`);
    }
  }
}

function checkOpenTask(where, params) {
  const items = params.items ?? [];
  const samples = Array.isArray(params.sample)
    ? params.sample
    : params.sample
      ? [params.sample]
      : [];
  if (items.some((item) => !item.trim())) {
    problems.push(`${where}: пустой пункт задания`);
  }
  if (samples.length && items.length && samples.length !== items.length) {
    problems.push(
      `${where}: образцов ${samples.length}, пунктов ${items.length}`,
    );
  }
}

function checkWordChain(where, params) {
  if (!(params.chain ?? "").trim()) problems.push(`${where}: пустая цепочка`);
  const words = params.words ?? [];
  if (!words.length) problems.push(`${where}: нет слов`);
  if (new Set(words).size !== words.length) {
    problems.push(`${where}: повторяющиеся слова`);
  }
  for (const word of words) {
    if (!word.trim()) problems.push(`${where}: пустое слово`);
  }
}

function checkFindWords(where, block) {
  const generated = block.generated;
  if (!generated?.size || !generated?.grid?.length) {
    problems.push(`${where}: нет сгенерированной сетки`);
    return;
  }
  const rows = generated.size;
  const cols = generated.cols ?? generated.size;
  if (generated.grid.length !== rows) {
    problems.push(`${where}: высота сетки не совпадает с size`);
  }
  const flat = generated.grid.flat();
  if (flat.length !== rows * cols) {
    problems.push(
      `${where}: в сетке ${flat.length} букв вместо ${rows * cols}`,
    );
  }
  for (const [index, row] of generated.grid.entries()) {
    if (row.length !== cols) {
      problems.push(
        `${where}: в строке ${index} ${row.length} букв вместо ${cols}`,
      );
    }
  }
  const directions = [
    [0, 1],
    [0, -1],
    [1, 0],
    [-1, 0],
    [1, 1],
    [-1, -1],
    [1, -1],
    [-1, 1],
  ];
  const hasWord = (word) => {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        for (const [dr, dc] of directions) {
          let found = true;
          for (let i = 0; i < word.length; i++) {
            const cell = generated.grid[r + dr * i]?.[c + dc * i];
            if (cell !== word[i]) {
              found = false;
              break;
            }
          }
          if (found) return true;
        }
      }
    }
    return false;
  };
  for (const word of generated.words ?? []) {
    if (!hasWord(word.toLocaleUpperCase("lt"))) {
      problems.push(`${where}: слова «${word}» нет в сетке`);
    }
  }
}

function checkFiles(where, params) {
  for (const file of params.files ?? []) {
    if (!file.path?.startsWith("/book/")) continue;
    const target = path.join(TARGET, file.path.replace(/^\/book\//, ""));
    if (!fs.existsSync(target) || fs.statSync(target).size === 0) {
      problems.push(`${where}: нет файла ${file.path}`);
    }
  }
}

function prepare(entry) {
  const fileName = `${String(entry.number).padStart(2, "0")}.json`;
  const file = path.join(SOURCE, fileName);
  if (!fs.existsSync(file)) return null;
  const source = JSON.parse(fs.readFileSync(file, "utf8"));
  if (!Array.isArray(source.chapters) || !source.chapters.length) {
    throw new Error(`${fileName}: нет глав`);
  }

  const chapters = source.chapters.map((chapter, chapterIndex) => {
    if (!chapter.title)
      throw new Error(`${fileName}: глава ${chapterIndex} без названия`);
    if (!Array.isArray(chapter.blocks) || !chapter.blocks.length) {
      throw new Error(`${fileName}: глава ${chapterIndex} без блоков`);
    }
    const blocks = chapter.blocks.map((block, blockIndex) => {
      const id = `${entry.id}/c${chapterIndex}/b${blockIndex}`;
      const prepared = {
        ...block,
        id,
        library: `Book.${block.kind}`,
        title: block.title ?? "",
      };
      if (block.kind === "dialogue") {
        const officialFile = `${String(entry.number).padStart(2, "0")}-pokalbis-${block.params.number}.mp3`;
        const official = path.join(OFFICIAL_AUDIO, officialFile);
        if (fs.existsSync(official) && fs.statSync(official).size > 0) {
          prepared.params = {
            ...block.params,
            audio: { path: `/book/audio/${officialFile}`, mime: "audio/mpeg" },
          };
          dialogueOfficial += 1;
        } else {
          const text = dialogueText(block);
          const audio = audioEntries[text];
          if (audio) {
            prepared.params = {
              ...block.params,
              audio: { path: audio.file, mime: "audio/mp4" },
            };
            dialogueTts += 1;
          } else {
            dialogueMissing += 1;
            problems.push(
              `${id}: нет аудио для диалога ${block.params.number}`,
            );
          }
        }
      }
      if (block.kind === "blanks") checkBlanks(id, block.params);
      if (block.kind === "match") checkMatch(id, block.params);
      if (block.kind === "ordering") checkOrdering(id, block.params);
      if (block.kind === "fillTable") checkFillTable(id, block.params);
      if (block.kind === "trueFalse") checkTrueFalse(id, block.params);
      if (block.kind === "openTask") checkOpenTask(id, block.params);
      if (block.kind === "wordChain") checkWordChain(id, block.params);
      if (block.kind === "findWords") checkFindWords(id, block);
      if (block.kind === "audio") checkFiles(id, block.params);
      return prepared;
    });
    return {
      index: chapterIndex,
      title: chapter.title,
      ...(chapter.titleRu ? { titleRu: chapter.titleRu } : {}),
      blockCount: blocks.length,
      blocks,
    };
  });

  return {
    id: entry.id,
    slug: `${entry.id}-${entry.title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")}`,
    number: entry.number,
    title: entry.title,
    subtitle: entry.subtitle,
    support: entry.support,
    ...(entry.cover ? { cover: entry.cover } : {}),
    language: "lt",
    chapters,
  };
}

fs.mkdirSync(TARGET, { recursive: true });

for (const entry of meta.lessons) {
  if (entry.status !== "ready") continue;
  const lesson = prepare(entry);
  if (!lesson) {
    problems.push(`${entry.id}: нет файла ${entry.number}.json`);
    continue;
  }
  fs.writeFileSync(
    path.join(TARGET, `${lesson.id}.json`),
    JSON.stringify(lesson),
  );
  lessons.push({
    id: lesson.id,
    slug: lesson.slug,
    number: lesson.number,
    title: lesson.title,
    subtitle: lesson.subtitle,
    support: lesson.support,
    ...(lesson.cover ? { cover: lesson.cover } : {}),
    status: "ready",
    chapterCount: lesson.chapters.length,
    blockCount: lesson.chapters.reduce(
      (sum, chapter) => sum + chapter.blockCount,
      0,
    ),
    chapters: lesson.chapters.map((chapter) => ({
      title: chapter.title,
      ...(chapter.titleRu ? { titleRu: chapter.titleRu } : {}),
      blockCount: chapter.blockCount,
    })),
  });
}

for (const entry of meta.lessons) {
  if (entry.status === "ready") continue;
  lessons.push({
    id: entry.id,
    slug: entry.id,
    number: entry.number,
    title: entry.title,
    subtitle: entry.subtitle,
    support: entry.support,
    status: "soon",
    chapterCount: 0,
    blockCount: 0,
    chapters: [],
  });
}

lessons.sort((left, right) => left.number - right.number);

const index = {
  generatedAt: new Date().toISOString(),
  source: meta.source,
  lessons,
};

fs.writeFileSync(
  path.join(TARGET, "index.json"),
  JSON.stringify(index, null, 2),
);

const ready = lessons.filter((lesson) => lesson.status === "ready");
console.log(
  `Книга: ${ready.length} из ${lessons.length} глав, блоков ${ready.reduce(
    (sum, lesson) => sum + lesson.blockCount,
    0,
  )}, аудио: официальных ${dialogueOfficial}, TTS ${dialogueTts}, без аудио ${dialogueMissing}`,
);

if (problems.length) {
  console.error(`Проблемы (${problems.length}):`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
