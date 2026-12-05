#!/usr/bin/env node

import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const DATA = path.join(ROOT, "data");
const AUDIO = path.join(DATA, "audio");
const CACHE = path.join(ROOT, ".cache-tts");
const WORKER = path.join(ROOT, "scripts", "tts", "worker.py");

const args = process.argv.slice(2);

const option = (name, fallback) => {
  const prefix = `--${name}=`;
  const hit = args.find((arg) => arg.startsWith(prefix));
  return hit ? hit.slice(prefix.length) : fallback;
};

const force = args.includes("--force");
const limit = Number(option("limit", "0")) || 0;
const scale = Number(option("scale", "1.3")) || 1.3;
const selected = new Set(
  option("sections", "speaking,writing,pictures,texts,words")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean),
);

const VOICE_DIR = path.resolve(
  process.env.TTS_VOICE_DIR ?? path.join(CACHE, "ingute"),
);
const PYTHON =
  process.env.TTS_PYTHON ?? path.join(CACHE, "venv", "bin", "python");
const VOICE = "ingute";

const readJSON = (file) =>
  JSON.parse(fs.readFileSync(path.join(DATA, file), "utf8"));
const normalize = (text) => text.normalize("NFC").replace(/\s+/g, " ").trim();
const hashOf = (text) =>
  createHash("sha1").update(normalize(text)).digest("hex").slice(0, 16);

function collectDictionary(bookId) {
  const book = readJSON(`dictionary/${bookId}.json`);
  const texts = [];
  const walk = (value) => {
    if (!value || typeof value !== "object") return;
    if (Array.isArray(value)) {
      value.forEach(walk);
      return;
    }
    if (typeof value.lt === "string" && value.kind !== "group")
      texts.push(value.lt);
    for (const [key, child] of Object.entries(value)) {
      if (
        key === "lt" ||
        key === "ru" ||
        key === "titleLt" ||
        key === "shortRu"
      )
        continue;
      if (key === "words" && Array.isArray(child)) {
        child.forEach((word) => {
          if (word && typeof word.lt === "string" && word.kind !== "group")
            texts.push(word.lt);
        });
        continue;
      }
      walk(child);
    }
  };
  walk(book);
  return texts;
}

function collect(section) {
  if (section === "speaking") {
    const data = readJSON("speaking.json");
    return data.questions.map((item) => item.question);
  }
  if (section === "writing") {
    const data = readJSON("writing.json");
    return [
      ...Object.values(data.starters),
      ...data.tasks.map((task) => task.modelLt),
    ];
  }
  if (section === "pictures") {
    const data = readJSON("pictures.json");
    return data.topics.flatMap((topic) =>
      topic.variants.map((variant) => variant.answer),
    );
  }
  if (section === "texts") {
    const data = readJSON("texts.json");
    return data.topics.flatMap((topic) =>
      topic.paragraphs.map((paragraph) => paragraph.lt),
    );
  }
  if (section === "words") {
    const data = readJSON("words.json");
    return data.words.filter((word) => !word.audio).map((word) => word.lt);
  }
  if (section.startsWith("dictionary-")) {
    return collectDictionary(section.slice("dictionary-".length));
  }
  return null;
}

function readManifest(section) {
  const file = path.join(AUDIO, `${section}.json`);
  if (!fs.existsSync(file)) return { entries: {} };
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function writeIndex() {
  const files = fs
    .readdirSync(AUDIO)
    .filter((name) => name.endsWith(".json") && name !== "index.json");
  const sections = Object.fromEntries(
    files.map((name) => {
      const manifest = JSON.parse(
        fs.readFileSync(path.join(AUDIO, name), "utf8"),
      );
      return [name.slice(0, -5), Object.keys(manifest.entries).length];
    }),
  );
  fs.writeFileSync(
    path.join(AUDIO, "index.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), sections }),
  );
}

function writeManifest(section, entries) {
  fs.mkdirSync(AUDIO, { recursive: true });
  const sorted = Object.fromEntries(
    Object.entries(entries).sort(([left], [right]) =>
      left.localeCompare(right, "lt"),
    ),
  );
  fs.writeFileSync(
    path.join(AUDIO, `${section}.json`),
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        voice: VOICE,
        scale,
        entries: sorted,
      },
      null,
      0,
    ),
  );
}

if (!fs.existsSync(PYTHON)) {
  console.error(
    `Нет Python в ${PYTHON}. Сначала запустите scripts/tts/setup.sh`,
  );
  process.exit(1);
}

if (!fs.existsSync(VOICE_DIR)) {
  console.error(
    `Нет голоса в ${VOICE_DIR}. Сначала запустите scripts/tts/setup.sh`,
  );
  process.exit(1);
}

const model = fs.readdirSync(VOICE_DIR).find((name) => name.endsWith(".onnx"));
if (!model) {
  console.error(`В ${VOICE_DIR} нет файла .onnx`);
  process.exit(1);
}

const jobs = [];
const sections = [...selected];
let skipped = 0;

for (const section of sections) {
  const texts = collect(section);
  if (!texts) {
    console.error(`Неизвестный раздел: ${section}`);
    process.exit(1);
  }
  const manifest = readManifest(section);
  const seen = new Set();
  let added = 0;
  for (const raw of texts) {
    const text = normalize(raw);
    if (!text || seen.has(text)) continue;
    seen.add(text);
    const existing = manifest.entries[text];
    if (
      !force &&
      existing &&
      fs.existsSync(path.join(DATA, existing.file.replace(/^\//, "")))
    ) {
      skipped += 1;
      continue;
    }
    if (limit && added >= limit) break;
    const hash = hashOf(text);
    const file = `/audio/${section}/${hash}.m4a`;
    jobs.push({
      section,
      text,
      hash,
      file,
      absolute: path.join(DATA, file.replace(/^\//, "")),
    });
    added += 1;
  }
  console.log(`${section}: ${seen.size} текстов, к синтезу ${added}`);
}

if (!jobs.length) {
  writeIndex();
  console.log(`Нечего синтезировать, готовых ${skipped}`);
  process.exit(0);
}

fs.mkdirSync(CACHE, { recursive: true });
const workDir = path.join(CACHE, "work");
const resultPath = path.join(CACHE, "result.json");
const configPath = path.join(CACHE, "jobs.json");
fs.mkdirSync(workDir, { recursive: true });
fs.rmSync(resultPath, { force: true });

const config = {
  voiceDir: VOICE_DIR,
  model,
  scale,
  workDir,
  resultPath,
  jobs: jobs.map((job) => ({ text: job.text, file: job.absolute })),
};
fs.writeFileSync(configPath, JSON.stringify(config));

console.log(`Синтез: ${jobs.length} файлов`);

const result = spawnSync(PYTHON, [WORKER, configPath], { stdio: "inherit" });
if (result.status !== 0) process.exit(result.status ?? 1);
if (!fs.existsSync(resultPath)) {
  console.error("Синтез не вернул результат");
  process.exit(1);
}

const produced = JSON.parse(fs.readFileSync(resultPath, "utf8"));
const bySection = new Map();
for (const job of jobs) {
  if (!bySection.has(job.section)) bySection.set(job.section, []);
  bySection.get(job.section).push(job);
}

const duration = new Map(produced.map((item) => [item.file, item.duration]));
let total = 0;
let totalSeconds = 0;

for (const [section, sectionJobs] of bySection) {
  const manifest = readManifest(section);
  for (const job of sectionJobs) {
    const seconds = duration.get(job.absolute);
    if (seconds === undefined) continue;
    manifest.entries[job.text] = {
      file: job.file,
      duration: Number(seconds.toFixed(2)),
    };
    total += 1;
    totalSeconds += seconds;
  }
  writeManifest(section, manifest.entries);
}

writeIndex();

console.log(
  `Готово: ${total} файлов, ${(totalSeconds / 60).toFixed(1)} мин, пропущено ${skipped}`,
);
