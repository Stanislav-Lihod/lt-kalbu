/**
 * Русский слой контента.
 *
 * Архив H5P украинский: пояснения, задания, подписи, словарные пары. Перевод
 * живёт отдельно от данных, чтобы его можно было читать и править:
 *
 *   scripts/i18n/glossary.json   украинская словарная статья -> русская
 *                                (хотспоты, словари PDF)
 *   scripts/i18n/ru/titles.json  заголовки глав (одинаковые во всех уроках)
 *   scripts/i18n/ru/content.json любые другие строки: пояснение -> перевод
 *
 * Конвертер собирает только русский вариант: `01.json`. Украинский оригинал
 * остаётся в `reference/` и в поставку приложения не попадает.
 */

import fs from "node:fs";
import path from "node:path";

const CYRILLIC = /[\u0400-\u04FF]/;
const TABLE_CELL = /<(td|th)([^>]*)>([\s\S]*?)<\/\1>/gi;

/** Текст ячейки таблицы: без тегов, сущностей и лишних пробелов. */
function cellText(html) {
  return html
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;/g, "'")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function escapeHtml(text) {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}
/** Буквы, которых нет в русском: по ним и ловится непереведённое. */
const UKRAINIAN = /[іїєґІЇЄҐ]/;

/**
 * Украинские слова без «особых» букв («Завдання», «Вставте», «Де знаходиться»).
 * Только слова, которых нет в русском: «про», «тому», «чи» рядом с русскими
 * формами сюда не попадают.
 */
const UKRAINIAN_WORD = new RegExp(
  "(?<![а-яё])(?:" +
    [
      "що",
      "щоб",
      "якщо",
      "який",
      "яка",
      "яке",
      "які",
      "яких",
      "яку",
      "якій",
      "чи",
      "цей",
      "ця",
      "ці",
      "цього",
      "цієї",
      "треба",
      "завдання",
      "завдань",
      "наприклад",
      "приклад",
      "вставте",
      "вставити",
      "знайдіть",
      "знайти",
      "напишіть",
      "написати",
      "оберіть",
      "обрати",
      "скажіть",
      "сказати",
      "складіть",
      "скласти",
      "позначте",
      "позначити",
      "підкресліть",
      "прийменник",
      "прийменники",
      "сполучник",
      "прикметник",
      "прикметники",
      "прикметників",
      "види",
      "напрямки",
      "взуття",
      "аксесуари",
      "вулиця",
      "вулиці",
      "шосе",
      "фрази",
      "правильний",
      "правильну",
      "правильні",
      "неправильний",
      "завершити",
      "повторити",
      "зворотний",
      "перегрузити",
      "перезавантажуваних",
      "зв'язок",
      "зв’язок",
      "котра",
      "година",
      "скасувати",
      "підтвердити",
      "підказка",
      "показати",
      "варто",
      "зайве",
      "зайвий",
      "рядку",
      "папуга",
      "папуги",
      "знаходиться",
      "наступне",
      "наступний",
      "спробуйте",
      "закрити",
      "питання",
      "рішення",
      "зображення",
      "перегляньте",
      "також",
      "лише",
      "можна",
      "потрібно",
      "вивчаю",
      "вивчити",
      "дієслово",
      "іменник",
      "числівник",
      "відмінок",
      "родовий",
      "давальний",
      "орудний",
      "місцевий",
      "знахідний",
      "називний",
      "кличний",
      "теперішній",
      "майбутній",
      "минулий",
      "наказовий",
      "умовний",
      "ступінь",
      "звичайний",
      "вищий",
      "найвищий",
      "чоловічий",
      "жіночий",
      "середній",
    ].join("|") +
    ")(?![а-яё])",
  "i",
);

/** Строка ещё украинская? */
function isUkrainian(text) {
  return UKRAINIAN.test(text) || UKRAINIAN_WORD.test(text);
}

/** Короткие украинские вставки внутри длинных HTML-строк. */
const INLINE = [
  [/Наприклад/g, "Например"],
  [/Приклад/g, "Пример"],
];

function readJSON(file, fallback) {
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

export class Translator {
  constructor(dir) {
    this.dir = dir;
    this.glossary = readJSON(path.join(dir, "glossary.json"), {});
    this.titles = readJSON(path.join(dir, "ru", "titles.json"), {});
    this.blocks = readJSON(path.join(dir, "ru", "blocks.json"), {});
    // Строки интерфейса H5P (кнопки, подсказки, aria): в русском слое тоже русские,
    // хотя приложение рисует свои подписи из app/src/i18n.ts.
    this.content = {
      ...readJSON(path.join(dir, "ru", "ui.json"), {}),
      ...readJSON(path.join(dir, "ru", "content.json"), {}),
      // Остатки украинского без «особых» букв: задания, заголовки, H5P-подписи.
      ...readJSON(path.join(dir, "ru", "fixes.json"), {}),
    };
    this.tables = readJSON(path.join(dir, "ru", "tables.json"), {});
    this.stats = {
      titles: 0,
      content: 0,
      glossary: 0,
      cells: 0,
      missing: new Map(),
    };
  }

  /** Заголовок главы: точное совпадение. */
  title(text) {
    const ru = this.titles[text];
    if (ru) this.stats.titles++;
    return ru ?? text;
  }

  /** Заголовок блока: отдельный словарь, иначе обычный текст. */
  blockTitle(value) {
    const ru = this.blocks[value];
    if (ru) {
      this.stats.titles++;
      return ru;
    }
    return this.text(value);
  }

  /** Свободный текст: точное совпадение всей строки. */
  text(value) {
    const ru = this.content[value];
    if (ru) {
      this.stats.content++;
      return ru;
    }
    // «Наприклад:» внутри длинного задания — переводим вставку.
    for (const [pattern, replacement] of INLINE) {
      if (pattern.test(value)) {
        this.stats.content++;
        return value.replace(pattern, replacement);
      }
    }
    // «Lietuviškas žodis / Українське слово» — переводим хвост по глоссарию.
    return this.tail(value);
  }

  /** Строка с украинским хвостом после латиницы: переводим только хвост. */
  tail(value) {
    const match = CYRILLIC.exec(value);
    if (!match || match.index === 0) return value;
    const head = value.slice(0, match.index);
    const rest = value.slice(match.index);
    const ru = this.glossary[rest.trim()];
    if (!ru) return value;
    this.stats.glossary++;
    return head + ru;
  }

  miss(text) {
    if (!UKRAINIAN.test(text)) return;
    this.stats.missing.set(text, (this.stats.missing.get(text) ?? 0) + 1);
  }

  /** Ячейка таблицы без украинских букв (напр. «Добрий день») — тоже нужна. */
  missCell(text) {
    this.stats.missing.set(text, (this.stats.missing.get(text) ?? 0) + 1);
  }

  /** Таблица: переводим текст ячеек, структура и разметка не меняются. */
  table(block) {
    const params = { ...block.params };
    if (typeof params.text === "string")
      params.text = this.tableHtml(params.text);
    const title = block.title ? this.text(block.title) : block.title;
    return { ...block, title, params };
  }

  tableHtml(html) {
    return html
      .replace(TABLE_CELL, (whole, tag, attrs, inner) => {
        const source = cellText(inner);
        if (!source) return whole;
        const ru = this.tables[source];
        if (ru) {
          this.stats.cells++;
          return `<${tag}${attrs}>${escapeHtml(ru)}</${tag}>`;
        }
        if (CYRILLIC.test(source)) this.missCell(source);
        return whole;
      })
      .replace(/<div>([\s\S]*?)<\/div>/g, (whole, inner) => {
        const ru = this.content[inner];
        if (!ru) return whole;
        this.stats.content++;
        return `<div>${ru}</div>`;
      });
  }

  /** Рекурсивно переводит строки блока. */
  block(block) {
    if (block.kind === "table") return this.table(block);
    const params = this.walk(block.params);
    const title = block.title ? this.blockTitle(block.title) : block.title;
    return { ...block, title, params };
  }

  walk(node) {
    if (typeof node === "string") return this.text(node);
    if (Array.isArray(node)) return node.map((value) => this.walk(value));
    if (!node || typeof node !== "object") return node;
    const out = {};
    for (const [key, value] of Object.entries(node))
      out[key] = this.walk(value);
    return out;
  }

  /** Урок или отдельное задание -> русская копия. */
  lesson(file) {
    return {
      ...file,
      chapters: (file.chapters ?? []).map((chapter) => ({
        ...chapter,
        title: this.title(chapter.title),
        blocks: chapter.blocks.map((block) => this.block(block)),
      })),
    };
  }

  extra(file) {
    const title = file.title ? this.text(file.title) : file.title;
    return { ...file, title, params: this.walk(file.params) };
  }
}

/**
 * Метка «(укр. переклад)» после перевода врёт: внутри уже русский текст.
 * В русском слое она становится «(рус. …)».
 */
export function ruLabels(node) {
  if (typeof node === "string") {
    return node.replace(/[Уу]кр\./g, (match) =>
      match[0] === "У" ? "Рус." : "рус.",
    );
  }
  if (Array.isArray(node)) return node.map(ruLabels);
  if (!node || typeof node !== "object") return node;
  const out = {};
  for (const [key, value] of Object.entries(node)) out[key] = ruLabels(value);
  return out;
}

/** Остатки украинского в готовом русском файле — для отчёта о покрытии. */
export function leftovers(file) {
  const found = new Map();
  const scan = (node, where) => {
    if (typeof node === "string") {
      if (isUkrainian(node) && !found.has(node)) found.set(node, where);
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((value, index) => scan(value, `${where}[${index}]`));
      return;
    }
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node))
      scan(value, `${where}.${key}`);
  };
  for (const chapter of file.chapters ?? []) {
    for (const block of chapter.blocks) {
      scan(block.params, block.id);
      if (block.title) scan(block.title, `${block.id}.title`);
    }
  }
  if (!file.chapters) {
    scan(file.params, file.id ?? file.kind ?? "extra");
    if (file.title) scan(file.title, "title");
  }
  return found;
}

/**
 * Диагностика: строки, которые совпадают с исходным архивом и содержат
 * кириллицу. Так видно украинское, которое не поймали ни буквы, ни словарь.
 * Русские строки, которые в архиве уже были русскими, сюда тоже попадут.
 */
export function sourceCyrillic(file, source) {
  const found = new Map();
  const scan = (node, src, where) => {
    if (typeof node === "string") {
      if (
        node === src &&
        CYRILLIC.test(node) &&
        !found.has(node) &&
        node.trim()
      ) {
        found.set(node, where);
      }
      return;
    }
    if (Array.isArray(node)) {
      node.forEach((value, index) =>
        scan(value, src?.[index], `${where}[${index}]`),
      );
      return;
    }
    if (!node || typeof node !== "object") return;
    for (const [key, value] of Object.entries(node))
      scan(value, src?.[key], `${where}.${key}`);
  };
  (file.chapters ?? []).forEach((chapter, chapterIndex) => {
    const sourceChapter = source?.chapters?.[chapterIndex];
    chapter.blocks.forEach((block, blockIndex) => {
      const sourceBlock = sourceChapter?.blocks?.[blockIndex];
      scan(block.params, sourceBlock?.params, block.id);
      if (block.title)
        scan(block.title, sourceBlock?.title, `${block.id}.title`);
    });
  });
  return found;
}
