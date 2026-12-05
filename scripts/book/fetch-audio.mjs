#!/usr/bin/env node

import fs from "node:fs";
import path from "node:path";

const PAGE =
  "https://www.vu.lt/leidyba/knygos/vadovelis-ne-dienos-be-lietuviu-kalbos";
const ROOT = path.resolve(import.meta.dirname, "..", "..");
const TARGET = path.join(ROOT, "data", "book", "audio");

const KINDS = {
  "1P": "pokalbis",
  "2K": "klausymas",
  "3S": "skaitymas",
};

const args = process.argv.slice(2);
const force = args.includes("--force");
const all = args.includes("--all");
const wanted = new Set(
  args
    .filter((arg) => /^\d{1,2}$/.test(arg))
    .map((arg) => String(Number(arg)).padStart(2, "0")),
);
if (!all && !wanted.size) wanted.add("01");

const response = await fetch(PAGE);
if (!response.ok) {
  console.error(`${PAGE}: HTTP ${response.status}`);
  process.exit(1);
}
const html = await response.text();

const links = [...html.matchAll(/<source[^>]+src="([^"]+\.mp3)"/gi)].map(
  (match) => match[1].replaceAll("&amp;", "&"),
);

const jobs = [];
for (const link of links) {
  const name = decodeURIComponent(link.split("/").pop() ?? "");
  const match = name.match(
    /^(\d[A-Z])\s+(\d+)\s*[Ss]kyrius\s+(\d+)\s*(.*)\.mp3$/i,
  );
  if (!match) continue;
  const chapter = String(Number(match[2])).padStart(2, "0");
  if (!all && !wanted.has(chapter)) continue;
  const kind = KINDS[(match[1] ?? "").toUpperCase()];
  if (!kind) continue;
  const number = Number(match[3]);
  jobs.push({
    chapter,
    url: new URL(link, PAGE).href,
    file: `${chapter}-${kind}-${number}.mp3`,
  });
}

if (!jobs.length) {
  console.error("На странице не нашлось подходящих записей");
  process.exit(1);
}

fs.mkdirSync(TARGET, { recursive: true });

let downloaded = 0;
let skipped = 0;
let bytes = 0;

for (const job of jobs) {
  const target = path.join(TARGET, job.file);
  if (!force && fs.existsSync(target) && fs.statSync(target).size > 0) {
    skipped += 1;
    continue;
  }
  const audio = await fetch(job.url);
  if (!audio.ok) {
    console.error(`${job.file}: HTTP ${audio.status}`);
    continue;
  }
  const buffer = Buffer.from(await audio.arrayBuffer());
  fs.writeFileSync(target, buffer);
  downloaded += 1;
  bytes += buffer.length;
  console.log(`${job.file}: ${(buffer.length / 1024).toFixed(0)} КБ`);
}

console.log(
  `Готово: скачано ${downloaded}, пропущено ${skipped}, ${(bytes / 1024 / 1024).toFixed(1)} МБ`,
);
