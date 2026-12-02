#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { generateCrossword, generateFindWords } from "./lib/games.mjs";
import { optimizeMedia, getStats as getMediaStats } from "./lib/media.mjs";
import {
  Translator,
  leftovers,
  ruLabels,
  sourceCyrillic,
} from "./lib/translate.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const EXTRACTED = path.join(ROOT, "reference", "extracted");
const DATA = path.join(ROOT, "data");
const COURSE_DIR = path.join(DATA, "course");
const MEDIA_DIR = path.join(DATA, "media");

const MEDIA_CACHE = path.join(ROOT, ".cache-media");
const OPTIMIZE = process.env.LT_NO_OPTIMIZE !== "1";

const translator = new Translator(path.join(ROOT, "scripts", "i18n"));

const HEADINGS = JSON.parse(
  fs.readFileSync(path.join(ROOT, "scripts", "i18n", "headings.json"), "utf8"),
);

const VOCAB_TITLES = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "scripts", "i18n", "ru", "vocab-titles.json"),
    "utf8",
  ),
);

const VOCAB_EXTRA = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "scripts", "i18n", "ru", "vocab-extra.json"),
    "utf8",
  ),
);

const CYRILLIC = /[А-Яа-яЁёІіЇїЄєҐґ]/;

const ENTITIES = {
  "&amp;": "&",
  "&quot;": '"',
  "&#039;": "'",
  "&#39;": "'",
  "&apos;": "'",
  "&lt;": "<",
  "&gt;": ">",
  "&nbsp;": " ",
  "&laquo;": "«",
  "&raquo;": "»",
};

function decodeEntities(text) {
  return (text ?? "").replace(
    /&(?:amp|quot|apos|lt|gt|nbsp|laquo|raquo|#0?39|#x27);/g,
    (match) => ENTITIES[match] ?? match,
  );
}

function splitPair(text) {
  const value = decodeEntities(text);
  const match = CYRILLIC.exec(value);
  if (!match) return { lt: value.trim(), tr: "" };
  return {
    lt: value.slice(0, match.index).replace(/[\s/—-]+$/, ""),
    tr: value.slice(match.index).trim(),
  };
}

function isVocab(block) {
  if (block.kind !== "hotspots") return false;
  const spots = block.params?.hotspots ?? [];
  return (
    spots.some((spot) => CYRILLIC.test(spot.header ?? "")) ||
    CYRILLIC.test(block.title ?? "")
  );
}

function hotspotAudio(spot) {
  for (const item of spot?.content ?? []) {
    const file = item?.params?.files?.[0]?.path ?? item?.params?.file?.path;
    if (file) return file;
  }
  return null;
}

function applyVocab(file, sourceFile) {
  const srcChapters = sourceFile?.chapters ?? file.chapters ?? [];
  return {
    ...file,
    chapters: (file.chapters ?? []).map((chapter, ci) => ({
      ...chapter,
      blocks: chapter.blocks.map((block, bi) => {
        const extra = VOCAB_EXTRA[block.id];
        if (extra) {
          const rows = extra.rows.map((row) => {
            const out = {
              lt: row.lt,
              tr: row.ru ?? "",
            };
            return row.audio ? { ...out, audio: row.audio } : out;
          });
          return {
            id: block.id,
            kind: "vocab",
            library: block.library,
            title: block.title,
            params: {
              title: extra.title,
              titleTr: extra.titleRu,
              rows,
            },
          };
        }
        if (!isVocab(block)) return block;
        const srcBlock = srcChapters[ci]?.blocks?.[bi] ?? block;
        const srcSpots = srcBlock.params?.hotspots ?? [];
        const spots = block.params?.hotspots ?? [];

        const rawTitle = srcBlock.title ?? "";
        const titleParts = splitPair(rawTitle);
        const titled = !/^(Untitled|Be pavadinimo|\d+$)/i.test(titleParts.lt);
        const titleLt = titled ? titleParts.lt : "";
        let titleUk = titled ? titleParts.tr : "";

        const rows = [];
        spots.forEach((spot, i) => {
          const { lt } = splitPair(srcSpots[i]?.header ?? spot.header ?? "");
          const { tr } = splitPair(spot.header ?? "");
          if (!lt) return;
          if (titleLt && lt.toLowerCase() === titleLt.toLowerCase()) {
            if (!titleUk) titleUk = tr;
            return;
          }
          const audio = hotspotAudio(spot) ?? hotspotAudio(srcSpots[i] ?? {});
          rows.push(audio ? { lt, tr, audio } : { lt, tr });
        });
        if (!rows.length) return block;

        return {
          id: block.id,
          kind: "vocab",
          library: block.library,
          title: block.title,
          params: {
            title: titleLt,
            titleTr: VOCAB_TITLES[titleLt] ?? titleUk,
            rows,
          },
        };
      }),
    })),
  };
}

function assertLithuanian(ru, uk) {
  (ru.chapters ?? []).forEach((chapter, ci) => {
    chapter.blocks.forEach((block, bi) => {
      if (block.kind !== "vocab") return;
      const other = uk.chapters?.[ci]?.blocks?.[bi];
      if (!other || other.kind !== "vocab") return;
      const a = block.params.rows.map((row) => row.lt).join("\n");
      const b = other.params.rows.map((row) => row.lt).join("\n");
      if (a !== b) {
        throw new Error(
          `литовский текст разошёлся в ${block.id}: ${a.slice(0, 40)} != ${b.slice(0, 40)}`,
        );
      }
    });
  });
}

/** image-блок с заголовком раздела -> banner с русским текстом. */
function applyHeadings(file) {
  return {
    ...file,
    chapters: (file.chapters ?? []).map((chapter) => ({
      ...chapter,
      blocks: chapter.blocks.map((block) => {
        if (block.kind !== "image") return block;
        const heading = HEADINGS[block.params?.file?.path];
        if (!heading) return block;
        return {
          id: block.id,
          kind: "banner",
          library: block.library,
          title: block.title,
          params: {
            variant: heading.variant,
            text: heading.ru,
            icon: heading.icon,
            color: heading.color,
            ...(heading.number ? { number: heading.number } : {}),
          },
        };
      }),
    })),
  };
}
/** Сколько украинского осталось после перевода. */
const untranslated = new Map();
const audit = [];

const MIME_EXT = {
  "image/png": ".png",
  "image/jpeg": ".jpg",
  "image/gif": ".gif",
  "image/svg+xml": ".svg",
  "image/webp": ".webp",
  "audio/mpeg": ".mp3",
  "audio/mp3": ".mp3",
  "audio/mp4": ".m4a",
  "audio/ogg": ".ogg",
  "audio/wav": ".wav",
  "video/mp4": ".mp4",
  "video/webm": ".webm",
  "font/woff": ".woff",
  "font/woff2": ".woff2",
  "application/pdf": ".pdf",
};

const KIND_BY_LIBRARY = {
  "H5P.AdvancedText": "text",
  "H5P.Text": "text",
  "H5P.Image": "image",
  "H5P.Audio": "audio",
  "H5P.Table": "table",
  "H5P.Link": "link",
  "H5P.Blanks": "blanks",
  "H5P.MultiChoice": "choice",
  "H5P.SingleChoiceSet": "singleChoiceSet",
  "H5P.DragText": "dragText",
  "H5P.DragQuestion": "dragImage",
  "H5P.ImageHotspots": "hotspots",
  "H5P.MarkTheWords": "markWords",
  "H5P.Crossword": "crossword",
  "H5P.FindTheWords": "findWords",
  "H5P.Flashcards": "flashcards",
  "H5P.InteractiveBook": "book",
  "H5P.Column": "column",
};

/**
 * Ajoute les données calculées à la compilation pour les jeux autonomes :
 * grille de mots croisés et grille de mots mêlés, de taille maîtrisée.
 */
function enrichGame(block) {
  if (block.kind === "crossword") {
    block.generated = generateCrossword(block.params.words ?? [], 42);
  } else if (block.kind === "findWords") {
    const list = String(block.params.wordList ?? "")
      .split(",")
      .map((w) => w.trim())
      .filter(Boolean);
    block.generated = { ...generateFindWords(list, 7), wordList: list };
  }
  return block;
}

/** Clés de traduction/a11y inutiles côté SPA (et volumineuses). */
const DROP_KEYS = new Set([
  "a11y",
  "a11yCheck",
  "a11yShowSolution",
  "a11yRetry",
  "localize",
]);

/**
 * Métadonnées que Moodle/H5P ne contiennent pas : sous-titres traduits,
 * exercices rattachés à la leçon, dictionnaire PDF. Repris de reference/index.html.
 */
const LESSON_META = {
  "01": {
    lt: "Malonu susipažinti!",
    ru: "Приятно познакомиться!",
    extras: [],
    dict: "zodynas-01.pdf",
  },
  "02": {
    lt: "Mano šeima",
    ru: "Моя семья",
    extras: ["02-kryziazodis"],
    dict: "zodynas-02.pdf",
  },
  "03": {
    ru: "Приятного аппетита!",
    extras: ["03-flashcards", "03-kryziazodis"],
    dict: "zodynas-03.pdf",
  },
  "04": {
    lt: "Kur susitinkame?",
    ru: "Где встречаемся?",
    extras: [],
    dict: "zodynas-04.pdf",
  },
  "05": {
    lt: "Koks jaukus butas!",
    ru: "Какая уютная квартира!",
    extras: ["05-find-the-words"],
    dict: "zodynas-05.pdf",
  },
  "06": {
    lt: "Puikiai atrodai!",
    ru: "Отлично выглядишь!",
    extras: ["06-find-the-words"],
    dict: "zodynas-06.pdf",
  },
  "07": {
    lt: "Gydytojau!",
    ru: "Доктор!",
    extras: [],
    dict: "zodynas-07.pdf",
  },
  "08": {
    lt: "Gal galite padėti?",
    ru: "Вы можете помочь?",
    extras: [],
    dict: "zodynas-08.pdf",
  },
  "09": {
    lt: "Mano diena",
    ru: "Мой день",
    extras: [],
    dict: "zodynas-09.pdf",
  },
  10: {
    lt: "Mano laisvalaikis",
    ru: "Мой досуг",
    extras: [],
    dict: "zodynas-10.pdf",
  },
};

const media = new Map(); // sha1 -> { name, bytes, ext, used }
let mediaRefs = 0;
let mediaMissing = 0;

function listDirs(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

function readJSON(file) {
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function sha1(buf) {
  return crypto.createHash("sha1").update(buf).digest("hex");
}

/** Extension la plus fiable : celle du fichier, sinon le mime. */
function extFor(filePath, mime) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext) return ext;
  return MIME_EXT[mime] || "";
}

/**
 * Enregistre un fichier média dans data/media et retourne son URL publique.
 * Silencieux si déjà présent (déduplication par contenu).
 */
function registerMedia(pkgContentDir, relPath, mime) {
  const abs = path.resolve(pkgContentDir, relPath);
  if (!abs.startsWith(pkgContentDir)) return null;
  if (!fs.existsSync(abs)) {
    mediaMissing++;
    return null;
  }
  const buf = fs.readFileSync(abs);
  const hash = sha1(buf);
  let entry = media.get(hash);
  if (!entry) {
    const srcExt = extFor(relPath, mime);
    const optimized = OPTIMIZE
      ? optimizeMedia({
          hash,
          absPath: abs,
          ext: srcExt,
          cacheDir: MEDIA_CACHE,
          buf,
        })
      : null;
    const outBuf = optimized?.buf ?? buf;
    const ext = optimized?.ext ?? srcExt;
    const name = hash.slice(0, 16) + ext;
    const dest = path.join(MEDIA_DIR, name);
    if (!fs.existsSync(dest)) fs.writeFileSync(dest, outBuf);
    entry = {
      name,
      bytes: outBuf.length,
      sourceBytes: buf.length,
      ext,
      used: 0,
    };
    media.set(hash, entry);
  }
  entry.used++;
  mediaRefs++;
  return "/media/" + entry.name;
}

/** MIME des formats produits par l'optimisation (et des formats d'origine). */
const EXT_MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".gif": "image/gif",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
  ".mp3": "audio/mpeg",
  ".m4a": "audio/mp4",
  ".ogg": "audio/ogg",
  ".wav": "audio/wav",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
  ".pdf": "application/pdf",
};

/** Un objet « fichier H5P » = { path, mime } (+ copies, dimensions, copyright). */
function isFileRef(o) {
  return (
    o &&
    typeof o === "object" &&
    !Array.isArray(o) &&
    typeof o.path === "string" &&
    typeof o.mime === "string"
  );
}

/**
 * Parcourt les params et réécrit toutes les références de fichiers vers
 * /media/<hash>.<ext>, en copiant les fichiers au passage.
 */
function rewriteMedia(node, pkgContentDir) {
  if (Array.isArray(node))
    return node.map((v) => rewriteMedia(v, pkgContentDir));
  if (!node || typeof node !== "object") return node;

  if (isFileRef(node)) {
    if (/^(https?:|data:|\/)/i.test(node.path)) return { ...node };
    const url = registerMedia(pkgContentDir, node.path, node.mime);
    if (!url) return { ...node };
    const mime = EXT_MIME[path.extname(url).toLowerCase()] ?? node.mime;
    return { ...node, path: url, mime, originalPath: node.path };
  }

  const out = {};
  for (const [k, v] of Object.entries(node)) {
    if (DROP_KEYS.has(k)) continue;
    out[k] = rewriteMedia(v, pkgContentDir);
  }
  return out;
}

function libraryName(lib) {
  return typeof lib === "string" ? lib.split(/\s+/)[0] : "";
}

/**
 * У двух drag&drop украинские подписи колонок вшиты в фон-картинку. Убираем
 * фон и рисуем подписи HTML: `ru` для русской копии, `uk` для оригинала.
 */
const DND_LABELS = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "scripts", "i18n", "dnd-labels.json"),
    "utf8",
  ),
);

/**
 * Грамматические таблицы на украинском приходят картинками. Каждая описана
 * в `scripts/i18n/grammar-tables.json` (ключ — путь медиа) и заменяется на
 * живой HTML с русскими подписями; литовское содержимое сохраняется.
 */
const GRAMMAR_TABLES_PATH = path.join(
  ROOT,
  "scripts",
  "i18n",
  "grammar-tables.json",
);
const GRAMMAR_TABLES = fs.existsSync(GRAMMAR_TABLES_PATH)
  ? JSON.parse(fs.readFileSync(GRAMMAR_TABLES_PATH, "utf8"))
  : {};

function tableCell(cell, tag) {
  if (typeof cell === "string") return `<${tag}>${cell}</${tag}>`;
  const attrs = [];
  if (cell.colspan > 1) attrs.push(` colspan="${cell.colspan}"`);
  if (cell.rowspan > 1) attrs.push(` rowspan="${cell.rowspan}"`);
  if (cell.cls) attrs.push(` class="${cell.cls}"`);
  return `<${tag}${attrs.join("")}>${cell.text ?? ""}</${tag}>`;
}

function renderGrammarTable(spec) {
  const wide = spec.wide ? " grammar-table--wide" : "";
  const caption = spec.caption ? `<caption>${spec.caption}</caption>` : "";
  const head = spec.head?.length
    ? `<thead>${spec.head
        .map((row) => `<tr>${row.map((c) => tableCell(c, "th")).join("")}</tr>`)
        .join("")}</thead>`
    : "";
  const body = `<tbody>${spec.rows
    .map((row) => `<tr>${row.map((c) => tableCell(c, "td")).join("")}</tr>`)
    .join("")}</tbody>`;
  const note = spec.note ? `<p class="grammar-note">${spec.note}</p>` : "";
  return `<div class="table-scroll"><table class="Table grammar-table${wide}">${caption}${head}${body}</table></div>${note}`;
}

function applyGrammarTables(file) {
  if (!file.chapters) return file;
  return {
    ...file,
    chapters: file.chapters.map((chapter) => ({
      ...chapter,
      blocks: chapter.blocks.map((block) => {
        if (block.kind !== "image") return block;
        const src = block.params?.file?.path;
        const spec = src ? GRAMMAR_TABLES[src] : undefined;
        if (!spec) return block;
        if (spec.text) {
          return { ...block, kind: "text", params: { text: spec.text } };
        }
        return {
          ...block,
          kind: "table",
          library: "course.table",
          params: { text: renderGrammarTable(spec) },
          title: spec.caption ?? block.title,
        };
      }),
    })),
  };
}

/** Неиспользуемые украинские подписи зон drag&drop: чистим данные. */
function stripDropLabels(file) {
  if (!file.chapters) return file;
  return {
    ...file,
    chapters: file.chapters.map((chapter) => ({
      ...chapter,
      blocks: chapter.blocks.map((block) => {
        if (block.kind !== "dragImage") return block;
        const task = block.params?.question?.task;
        if (!Array.isArray(task?.dropZones)) return block;
        return {
          ...block,
          params: {
            ...block.params,
            question: {
              ...block.params.question,
              task: {
                ...task,
                dropZones: task.dropZones.map(({ label, ...rest }) => rest),
              },
            },
          },
        };
      }),
    })),
  };
}

/** Задания, вшитые в картинку-полосу: картинку убираем, текст рендерим HTML. */
const IMAGE_TASKS = JSON.parse(
  fs.readFileSync(
    path.join(ROOT, "scripts", "i18n", "image-tasks.json"),
    "utf8",
  ),
);

function applyDndLabels(file) {
  return {
    ...file,
    chapters: (file.chapters ?? []).map((chapter) => ({
      ...chapter,
      blocks: chapter.blocks.map((block) => {
        const task = IMAGE_TASKS[block.id];
        if (task) {
          const { image, ...params } = block.params;
          return {
            ...block,
            params: { ...params, question: task.ru },
          };
        }
        const conf = DND_LABELS[block.id];
        if (!conf) return block;
        const { background, ...settings } = block.params.question.settings;
        return {
          ...block,
          params: {
            ...block.params,
            question: {
              ...block.params.question,
              settings: {
                ...settings,
                canvasColor: conf.canvasColor,
                labelColor: conf.color,
                labels: conf.labels.map((label) => ({
                  x: label.x,
                  y: label.y,
                  text: label.ru,
                  bold: Boolean(conf.bold),
                })),
              },
            },
          },
        };
      }),
    })),
  };
}

/**
 * В drag&drop часть литовских слов была не текстом, а картинками. Картинки
 * режутся в квадратной плитке, плохо читаются на телефоне и не переведены
 * в текст. Заменяем их на H5P.AdvancedText с точной подписью из
 * `scripts/i18n/dnd-words.json` (ключ — путь к картинке).
 */
const DND_WORDS = JSON.parse(
  fs.readFileSync(path.join(ROOT, "scripts", "i18n", "dnd-words.json"), "utf8"),
);

function applyDragWords(params) {
  const elements = params?.question?.task?.elements;
  if (!Array.isArray(elements)) return params;
  return {
    ...params,
    question: {
      ...params.question,
      task: {
        ...params.question.task,
        elements: elements.map((element) => {
          const file = element?.type?.params?.file?.path;
          const word = file ? DND_WORDS[file] : undefined;
          if (!word) return element;
          return {
            ...element,
            type: {
              library: "H5P.AdvancedText 1.1",
              params: { text: `<p>${word}</p>` },
            },
          };
        }),
      },
    },
  };
}

/**
 * Aplatit les colonnes (les pages d'un InteractiveBook sont des Column)
 * et produit la liste plate des blocs d'un chapitre.
 */
function flattenItems(items, pkgContentDir, ctx) {
  const blocks = [];
  const walk = (list) => {
    for (const item of list ?? []) {
      const sub = item?.content ?? item;
      if (!sub || typeof sub !== "object") continue;
      const name = libraryName(sub.library);
      if (name === "H5P.Column") {
        walk(sub.params?.content);
        continue;
      }
      const kind = KIND_BY_LIBRARY[name] ?? "unknown";
      if (kind === "unknown") ctx.unknown.add(name || "(no library)");
      const rewritten = rewriteMedia(sub.params ?? {}, pkgContentDir);
      const params =
        kind === "dragImage" ? applyDragWords(rewritten) : rewritten;
      blocks.push(
        enrichGame({
          id: `${ctx.lessonId}/c${ctx.chapterIndex}/b${ctx.blockIndex++}`,
          kind,
          library: sub.library,
          params,
          title: sub.metadata?.title ?? "",
        }),
      );
    }
  };
  walk(items);
  return blocks;
}

function convertBook(slug, h5p, content) {
  const pkgContentDir = path.join(EXTRACTED, slug, "content");
  const lessonId = slug.slice(0, 2);
  const stats = { unknown: new Set(), counts: {}, blocks: 0 };
  const chapters = [];

  const rawChapters = content.chapters ?? [];
  rawChapters.forEach((chapter, i) => {
    const ctx = {
      lessonId,
      chapterIndex: i,
      blockIndex: 0,
      unknown: stats.unknown,
    };
    const blocks = flattenItems(chapter.params?.content, pkgContentDir, ctx);
    stats.blocks += blocks.length;
    for (const b of blocks)
      stats.counts[b.kind] = (stats.counts[b.kind] ?? 0) + 1;
    chapters.push({
      index: i,
      title: chapter.metadata?.title ?? "",
      blockCount: blocks.length,
      blocks,
    });
  });

  return {
    file: {
      id: lessonId,
      slug,
      title: h5p.title ?? slug,
      language: h5p.language ?? "lt",
      license: h5p.license ?? "",
      chapters,
    },
    stats,
  };
}

function convertStandalone(slug, h5p, content) {
  const pkgContentDir = path.join(EXTRACTED, slug, "content");
  const name = libraryName(h5p.mainLibrary);
  const kind = KIND_BY_LIBRARY[name] ?? "unknown";
  const params = rewriteMedia(content, pkgContentDir);
  const enriched = enrichGame({ id: slug, kind, params });
  const file = {
    slug,
    title: h5p.title ?? slug,
    kind,
    library: h5p.mainLibrary,
    params,
  };
  if (enriched.generated) file.generated = enriched.generated;
  return {
    file,
    stats: { blocks: 1, counts: { [kind]: 1 }, unknown: new Set() },
  };
}

/** PDF из архива, которые в приложении больше не используются. */
const PDF_EXCLUDE = new Set(["ms-lt-klaviatura.pdf"]);

/** Copie les PDF et les données du test qui ne viennent pas des paquets H5P. */
function copyStatic() {
  const pdfSrc = path.join(ROOT, "reference", "raw");
  const pdfDest = path.join(DATA, "pdf");
  fs.mkdirSync(pdfDest, { recursive: true });
  let pdfs = 0;
  if (fs.existsSync(pdfSrc)) {
    for (const file of fs.readdirSync(pdfSrc)) {
      if (!file.toLowerCase().endsWith(".pdf")) continue;
      const dest = path.join(pdfDest, file);
      if (PDF_EXCLUDE.has(file)) {
        fs.rmSync(dest, { force: true });
        continue;
      }
      // Пересобранные LT–RU PDF не затираются оригиналом при каждом прогоне.
      if (!fs.existsSync(dest)) {
        fs.copyFileSync(path.join(pdfSrc, file), dest);
      }
      pdfs++;
    }
  }

  const quizSrc = path.join(ROOT, "reference", "quiz", "data.json");
  if (fs.existsSync(quizSrc)) {
    fs.copyFileSync(quizSrc, path.join(COURSE_DIR, "quiz.json"));
  }

  // Снапшоты страниц Moodle в приложении не используются — чистим прошлые сборки.
  fs.rmSync(path.join(DATA, "pages"), { recursive: true, force: true });

  console.log(`  PDF: ${pdfs} | quiz: ${fs.existsSync(quizSrc) ? "ok" : "—"}`);
}

/**
 * Удаляет из data/media файлы, на которые больше не ссылается ни один файл
 * данных. Заголовки, заменённые HTML-блоком `banner`, регистрируются как
 * медиа при разборе архива, но в итоговых JSON их путей уже нет.
 */
function pruneMedia() {
  const refs = new Set();
  const pattern = /\/media\/([0-9a-f]{8,}\.[a-z0-9]+)/gi;
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (abs === MEDIA_DIR) continue;
        walk(abs);
        continue;
      }
      if (!/\.(json|html|css|js|txt|md)$/i.test(entry.name)) continue;
      for (const match of fs.readFileSync(abs, "utf8").matchAll(pattern)) {
        refs.add(match[1]);
      }
    }
  };
  walk(DATA);

  let removed = 0;
  let bytes = 0;
  for (const name of fs.readdirSync(MEDIA_DIR)) {
    if (!/^[0-9a-f]{8,}\.[a-z0-9]+$/i.test(name)) continue;
    if (refs.has(name)) continue;
    const abs = path.join(MEDIA_DIR, name);
    bytes += fs.statSync(abs).size;
    fs.rmSync(abs, { force: true });
    removed++;
  }
  return { refs, removed, bytes };
}

/**
 * Словарь курса для карточек слов: собирается из блоков `vocab` всех уроков.
 * Одна и та же пара встречается в нескольких уроках — склеиваем по `lt|tr`,
 * список уроков храним для режима «карточки урока». `id` — стабильный хеш
 * пары, чтобы прогресс не терялся при пересборке данных.
 */
function buildWords() {
  const byKey = new Map();
  const files = fs
    .readdirSync(COURSE_DIR)
    .filter((name) => /^\d{2}\.json$/.test(name))
    .sort();
  for (const name of files) {
    const lesson = name.slice(0, 2);
    const data = JSON.parse(
      fs.readFileSync(path.join(COURSE_DIR, name), "utf8"),
    );
    for (const chapter of data.chapters ?? []) {
      for (const block of chapter.blocks ?? []) {
        if (block.kind !== "vocab") continue;
        for (const row of block.params?.rows ?? []) {
          const lt = (row.lt ?? "").trim();
          const tr = (row.tr ?? "").trim();
          if (!lt || !tr) continue;
          const key = `${lt}\u0000${tr}`;
          const existing = byKey.get(key);
          if (existing) {
            if (!existing.lessons.includes(lesson))
              existing.lessons.push(lesson);
            if (!existing.audio && row.audio) existing.audio = row.audio;
            continue;
          }
          byKey.set(key, {
            id:
              "w_" +
              crypto.createHash("sha1").update(key).digest("hex").slice(0, 10),
            lessons: [lesson],
            lt,
            tr,
            audio: row.audio || undefined,
          });
        }
      }
    }
  }
  const words = [...byKey.values()].map((word) => ({
    ...word,
    lessons: word.lessons.sort(),
  }));
  fs.writeFileSync(
    path.join(COURSE_DIR, "words.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), words }),
  );
  return words;
}

function main() {
  if (!fs.existsSync(EXTRACTED)) {
    console.error(
      "reference/extracted introuvable. Lance le script depuis la copie lt-spa-kursas.",
    );
    process.exit(1);
  }

  fs.rmSync(MEDIA_DIR, { recursive: true, force: true });
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
  fs.mkdirSync(COURSE_DIR, { recursive: true });
  copyStatic();

  const lessons = [];
  const extras = [];
  const unknown = new Set();
  const totals = {};
  let totalBlocks = 0;

  for (const slug of listDirs(EXTRACTED)) {
    const dir = path.join(EXTRACTED, slug);
    const h5pPath = path.join(dir, "h5p.json");
    const contentPath = path.join(dir, "content", "content.json");
    if (!fs.existsSync(h5pPath) || !fs.existsSync(contentPath)) continue;

    const h5p = readJSON(h5pPath);
    const content = readJSON(contentPath);
    const mainLib = libraryName(h5p.mainLibrary);

    if (mainLib === "H5P.InteractiveBook") {
      const { file, stats } = convertBook(slug, h5p, content);
      const ruBase = translator.lesson(file);
      const ru = ruLabels(
        applyGrammarTables(
          stripDropLabels(
            applyDndLabels(applyHeadings(applyVocab(ruBase, file), file)),
          ),
        ),
      );
      // Слой без перевода: нужен только для сверки литовского текста.
      const source = stripDropLabels(
        applyDndLabels(applyHeadings(applyVocab(file, file), file)),
      );
      assertLithuanian(ru, source);
      fs.writeFileSync(
        path.join(COURSE_DIR, file.id + ".json"),
        JSON.stringify(ru),
      );
      for (const [text, where] of leftovers(ru)) {
        untranslated.set(text, { where, lesson: file.id });
      }
      if (process.env.LT_AUDIT) {
        for (const [text, where] of sourceCyrillic(ru, source)) {
          audit.push({ lesson: file.id, where, text });
        }
      }
      totalBlocks += stats.blocks;
      for (const [k, v] of Object.entries(stats.counts))
        totals[k] = (totals[k] ?? 0) + v;
      for (const u of stats.unknown) unknown.add(u);
      const meta = LESSON_META[file.id] ?? {
        lt: file.title,
        ru: "",
        extras: [],
        dict: "",
      };
      lessons.push({
        id: file.id,
        slug,
        title: meta.lt ?? file.title,
        subtitle: meta.ru,
        extras: meta.extras,
        dict: meta.dict,
        blockCount: stats.blocks,
        chapters: (ru.chapters ?? []).map((c) => ({
          title: c.title,
          blockCount: c.blockCount,
        })),
      });
      console.log(
        `  ${file.id}  ${file.title.padEnd(28)} ${file.chapters.length} гл.  ${String(stats.blocks).padStart(4)} блоков`,
      );
    } else {
      const { file, stats } = convertStandalone(slug, h5p, content);
      const ru = ruLabels(translator.extra(file));
      fs.writeFileSync(
        path.join(COURSE_DIR, "extra-" + slug + ".json"),
        JSON.stringify(ru),
      );
      for (const [text, where] of leftovers(ru)) {
        untranslated.set(text, { where, lesson: "extra-" + slug });
      }
      for (const [k, v] of Object.entries(stats.counts))
        totals[k] = (totals[k] ?? 0) + v;
      extras.push({
        slug,
        title: ru.title,
        kind: file.kind,
        library: file.library,
      });
    }
  }

  // Интерфейс только русский: удаляем украинский слой прошлых прогонов.
  for (const name of fs.readdirSync(COURSE_DIR)) {
    if (name.endsWith(".uk.json")) {
      fs.unlinkSync(path.join(COURSE_DIR, name));
    }
  }

  const pruned = pruneMedia();
  for (const [hash, entry] of media) {
    if (!pruned.refs.has(entry.name)) media.delete(hash);
  }

  const mediaBytes = [...media.values()].reduce((a, m) => a + m.bytes, 0);
  const mediaSourceBytes = [...media.values()].reduce(
    (a, m) => a + (m.sourceBytes ?? m.bytes),
    0,
  );
  // Итоговая статистика по готовым файлам: hotspots уже стали vocab.
  for (const key of Object.keys(totals)) delete totals[key];
  let finalBlocks = 0;
  for (const name of fs.readdirSync(COURSE_DIR)) {
    if (!name.endsWith(".json") || name.endsWith(".uk.json")) continue;
    if (name === "index.json") continue;
    const data = JSON.parse(
      fs.readFileSync(path.join(COURSE_DIR, name), "utf8"),
    );
    for (const chapter of data.chapters ?? []) {
      for (const block of chapter.blocks ?? []) {
        totals[block.kind] = (totals[block.kind] ?? 0) + 1;
        finalBlocks++;
      }
    }
  }
  totalBlocks = finalBlocks;

  const words = buildWords();

  const mediaStats = getMediaStats();
  const index = {
    generatedAt: new Date().toISOString(),
    source: {
      course: "openstudies.vdu.lt/course/view.php?id=216",
      title: "Литовский язык A1–A2",
      license: "U (personal use only)",
    },
    lessons: lessons.sort((a, b) => a.id.localeCompare(b.id)),
    extras,
    totals: {
      lessons: lessons.length,
      chapters: lessons.reduce((a, l) => a + l.chapters.length, 0),
      blocks: totalBlocks,
      words: words.length,
      byKind: Object.fromEntries(
        Object.entries(totals).sort((a, b) => b[1] - a[1]),
      ),
      media: media.size,
      mediaRefs,
      mediaBytes,
      mediaMissing,
      unknownLibraries: [...unknown],
    },
  };
  fs.writeFileSync(
    path.join(COURSE_DIR, "index.json"),
    JSON.stringify(index, null, 2),
  );

  console.log("");
  console.log(
    "блоков:",
    totalBlocks,
    "| глав:",
    index.totals.chapters,
    "| уроков:",
    lessons.length,
  );
  console.log("типы:", JSON.stringify(index.totals.byKind));
  console.log(
    "слова:",
    words.length,
    "| с аудио:",
    words.filter((w) => w.audio).length,
  );
  console.log(
    "медиа:",
    media.size,
    "файлов,",
    (mediaBytes / 1024 / 1024).toFixed(1),
    "МБ, ссылок:",
    mediaRefs,
    mediaMissing ? `| отсутствует: ${mediaMissing}` : "",
  );
  if (pruned.removed) {
    console.log(
      `очистка: удалено ${pruned.removed} неиспользуемых файлов (${(pruned.bytes / 1024 / 1024).toFixed(1)} МБ)`,
    );
  }
  if (mediaStats.enabled) {
    const mb = (n) => (n / 1024 / 1024).toFixed(1);
    const saved = mediaSourceBytes
      ? Math.round((1 - mediaBytes / mediaSourceBytes) * 100)
      : 0;
    const audio = mediaStats.byKind.audio;
    const image = mediaStats.byKind.image;
    console.log(
      `сжатие: ${mb(mediaSourceBytes)} МБ -> ${mb(mediaBytes)} МБ (-${saved}%)` +
        ` | аудио ${audio.count} файлов ${mb(audio.sourceBytes)}->${mb(audio.outputBytes)} МБ` +
        ` | картинки ${image.count} файлов ${mb(image.sourceBytes)}->${mb(image.outputBytes)} МБ` +
        (mediaStats.skipped ? ` | без выигрыша: ${mediaStats.skipped}` : "") +
        (mediaStats.failed ? ` | ошибок: ${mediaStats.failed}` : ""),
    );
  }
  if (unknown.size)
    console.log("НЕИЗВЕСТНЫЕ БИБЛИОТЕКИ:", [...unknown].join(", "));

  const tr = translator.stats;
  console.log(
    `перевод: заголовков ${tr.titles}, строк ${tr.content}, пар ${tr.glossary}, ячеек ${tr.cells}` +
      (tr.missing.size ? ` | глоссарий не нашёл: ${tr.missing.size}` : ""),
  );
  if (untranslated.size) {
    console.log(`ОСТАЛОСЬ УКРАИНСКОГО: ${untranslated.size} строк(и)`);
    for (const [text, info] of untranslated) {
      console.log(
        `  [${info.lesson} ${info.where}] ${text.replace(/\s+/g, " ").slice(0, 110)}`,
      );
    }
  } else {
    console.log("перевод: украинских строк не осталось");
  }
  let ukrLabels = 0;
  for (const name of fs.readdirSync(COURSE_DIR)) {
    if (!name.endsWith(".json") || name.endsWith(".uk.json")) continue;
    if (name === "index.json") continue;
    const raw = fs.readFileSync(path.join(COURSE_DIR, name), "utf8");
    ukrLabels += (raw.match(/[Уу]кр\./g) ?? []).length;
  }
  console.log(`метки «укр.» в русском слое: ${ukrLabels}`);
  if (process.env.LT_AUDIT) {
    console.log(`аудит источника: ${audit.length} строк(и) совпали с архивом`);
    for (const entry of audit.slice(0, 2000)) {
      console.log(
        `  [${entry.lesson} ${entry.where}] ${entry.text.replace(/\s+/g, " ").slice(0, 110)}`,
      );
    }
  }
  console.log(
    "доп. задания:",
    extras.map((e) => `${e.slug} (${e.kind})`).join(", "),
  );
}

main();
