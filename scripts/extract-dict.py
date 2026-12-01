#!/usr/bin/env python3
"""
Извлекает статьи из PDF-словарей курса (LT–UK) в JSON для пересборки на русском.

Каждая статья в PDF — отдельный блок текста вида «литовское слово \n\n\n украинский
перевод». Литовская часть — латиница, украинская — кириллица, поэтому граница
находится по первому кириллическому символу.

  python3 scripts/extract-dict.py

Результат: scripts/i18n/dict/<имя>.json — [{"lt": "...", "uk": "..."}, ...]
плюс scripts/i18n/dict/_uk-strings.txt — все уникальные украинские строки
(из словарей и заголовков хотспотов), которые нужно перевести.
"""

import json
import pathlib
import re
import sys

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parent.parent
PDF_DIR = ROOT / "data" / "pdf"
OUT_DIR = ROOT / "scripts" / "i18n" / "dict"
COURSE_DIR = ROOT / "data" / "course"

CYRILLIC = re.compile(r"[\u0400-\u04FF]")


def read_pdf(path):
    doc = pymupdf.open(path)
    entries = []
    for page in doc:
        for block in page.get_text("blocks"):
            lines = [line.strip() for line in block[4].split("\n")]
            lines = [line for line in lines if line]
            first_cyr = next((i for i, line in enumerate(lines) if CYRILLIC.search(line)), None)
            if first_cyr is None:
                continue
            lt = " ".join(lines[:first_cyr]).strip()
            uk = " ".join(lines[first_cyr:]).strip()
            if lt and uk:
                entries.append({"lt": lt, "uk": uk})
    return entries


def hotspot_pairs():
    """Заголовки хотспотов: «Lietuviškas žodis\t\tУкраїнське слово»."""
    if not COURSE_DIR.exists():
        return []
    pairs = []
    for path in sorted(COURSE_DIR.glob("*.json")):
        if path.name in ("index.json", "quiz.json"):
            continue
        data = json.loads(path.read_text())
        chapters = data.get("chapters")
        if not chapters:
            continue
        for chapter in chapters:
            for block in chapter.get("blocks", []):
                if block.get("kind") != "hotspots":
                    continue
                for spot in block["params"].get("hotspots", []):
                    header = (spot.get("header") or "").strip()
                    match = CYRILLIC.search(header)
                    if not match:
                        continue
                    uk = re.sub(r"^[\s\t–—-]+", "", header[match.start():]).strip()
                    lt = header[: match.start()].strip()
                    if uk:
                        pairs.append({"lt": lt, "uk": uk})
    return pairs


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    seen = {}
    for path in sorted(PDF_DIR.glob("zodynas-*.pdf")):
        entries = read_pdf(path)
        (OUT_DIR / f"{path.stem}.json").write_text(
            json.dumps(entries, ensure_ascii=False, indent=0) + "\n"
        )
        print(f"{path.name:24} {len(entries):4} статей")
        for entry in entries:
            seen.setdefault(entry["uk"], entry["lt"])

    hotspots = hotspot_pairs()
    for entry in hotspots:
        seen.setdefault(entry["uk"], entry["lt"])
    print(f"хотспоты                {len(hotspots):4} пар")

    strings = sorted(seen)
    (OUT_DIR / "_uk-strings.txt").write_text("\n".join(strings) + "\n")
    print(f"уникальных украинских строк: {len(strings)}, символов: {sum(map(len, strings))}")


if __name__ == "__main__":
    sys.exit(main())
