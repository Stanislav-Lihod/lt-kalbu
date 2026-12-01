#!/usr/bin/env python3
"""
Пересобирает PDF курса на русский язык (LT–RU).

  python3 scripts/make-pdf.py

Словари (`zodynas-*.pdf`) собираются из `scripts/i18n/dict/*.json` и
`scripts/i18n/glossary.json`: слева литовское слово, справа русский перевод,
A4, как в оригинале. Грамматика берётся из `reference/raw/gramatika.pdf`:
украинские подписи заменяются русскими на месте, таблицы и линии остаются.

Нужен PyMuPDF (fitz). На этой машине он есть у python@3.13:
  /opt/homebrew/opt/python@3.13/bin/python3.13 scripts/make-pdf.py
"""

import json
import pathlib
import re
import sys

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parent.parent
PDF_DIR = ROOT / "data" / "pdf"
RAW_DIR = ROOT / "reference" / "raw"
I18N_DIR = ROOT / "scripts" / "i18n"

FONT_REG = "/System/Library/Fonts/Supplemental/Times New Roman.ttf"
FONT_BOLD = "/System/Library/Fonts/Supplemental/Times New Roman Bold.ttf"

REG = pymupdf.Font(fontfile=FONT_REG)
BOLD = pymupdf.Font(fontfile=FONT_BOLD)

A4 = pymupdf.paper_rect("a4")
W, H = A4.width, A4.height
CYRILLIC = re.compile(r"[\u0400-\u04FF]")

# Поля словарей: слева литовское слово, справа перевод.
MARGIN = 57
RIGHT = 28

PAGE_TITLE = "ŽODYNAS / СЛОВАРЬ"
COMMON_TITLE_LT = "LIETUVIŲ–RUSŲ KALBŲ A1–A2 LYGMENS ŽODYNAS"
COMMON_TITLE_RU = "ЛИТОВСКО-РУССКИЙ СЛОВАРЬ УРОВНЯ A1–A2"


def put(page, x, y, text, size, bold=False, color=(0, 0, 0)):
    page.insert_text(
        (x, y),
        text,
        fontname="LTBOLD" if bold else "LTREG",
        fontfile=FONT_BOLD if bold else FONT_REG,
        fontsize=size,
        color=color,
    )


def put_center(page, y, text, size, bold=False, color=(0, 0, 0)):
    font = BOLD if bold else REG
    width = font.text_length(text, size)
    put(page, (W - width) / 2, y, text, size, bold, color)


def wrap(text, font, size, width):
    words = text.split(" ")
    lines = []
    current = ""
    for word in words:
        candidate = word if not current else f"{current} {word}"
        if font.text_length(candidate, size) <= width:
            current = candidate
            continue
        if current:
            lines.append(current)
        current = word
        while font.text_length(current, size) > width and len(current) > 1:
            cut = len(current) - 1
            while cut > 1 and font.text_length(current[:cut], size) > width:
                cut -= 1
            lines.append(current[:cut])
            current = current[cut:]
    if current:
        lines.append(current)
    return lines or [""]


def new_page(doc, header=None):
    page = doc.new_page(width=W, height=H)
    if header:
        put_center(page, 30, header, 8, color=(0.45, 0.45, 0.45))
        page.draw_line(
            (MARGIN, 38), (W - RIGHT, 38), color=(0.82, 0.82, 0.82), width=0.5
        )
    return page


def finish_page(doc, page):
    number = doc.page_count
    put_center(page, H - 26, str(number), 9, color=(0.45, 0.45, 0.45))


def draw_rows(doc, page, rows, y, lt_x, ru_x, lt_w, ru_w, size=12, leading=15.5):
    bottom = H - 45
    for lt, ru in rows:
        lt_lines = wrap(lt, REG, size, lt_w)
        ru_lines = wrap(ru, REG, size, ru_w)
        height = max(len(lt_lines), len(ru_lines)) * leading
        if y + height > bottom:
            finish_page(doc, page)
            page = new_page(doc, PAGE_TITLE)
            y = 60
        for index, line in enumerate(lt_lines):
            put(page, lt_x, y + index * leading, line, size)
        for index, line in enumerate(ru_lines):
            put(page, ru_x, y + index * leading, line, size)
        y += height
    return page, y


def read_dict(name):
    entries = json.loads((I18N_DIR / "dict" / f"{name}.json").read_text())
    glossary = json.loads((I18N_DIR / "glossary.json").read_text())
    rows = []
    seen = set()
    for entry in entries:
        lt = entry["lt"].strip()
        ru = glossary.get(entry["uk"])
        if not ru:
            raise SystemExit(f"{name}: нет перевода для {entry['uk']!r}")
        if (lt, ru) in seen:
            continue
        seen.add((lt, ru))
        rows.append((lt, ru))
    return rows


def lesson_subtitle(lesson_id):
    index = ROOT / "data" / "course" / "index.json"
    if not index.exists():
        return f"{int(lesson_id)} pamoka / Урок {int(lesson_id)}"
    data = json.loads(index.read_text())
    for lesson in data.get("lessons", []):
        if lesson["id"] == lesson_id:
            return f"{int(lesson_id)} pamoka / Урок {int(lesson_id)} · {lesson['title']}"
    return f"{int(lesson_id)} pamoka / Урок {int(lesson_id)}"


def build_lesson_dict(lesson_id):
    rows = read_dict(f"zodynas-{lesson_id}")
    doc = pymupdf.open()
    page = new_page(doc)
    put_center(page, 70, PAGE_TITLE, 18, bold=True)
    put_center(page, 92, lesson_subtitle(lesson_id), 10, color=(0.35, 0.35, 0.35))
    page.draw_line((MARGIN, 104), (W - RIGHT, 104), color=(0.8, 0.8, 0.8), width=0.5)
    page, _ = draw_rows(doc, page, rows, 130, 57, 283, 210, 267)
    finish_page(doc, page)
    doc.set_metadata(
        {
            "title": f"Žodynas / Словарь — {lesson_id}",
            "author": "VDU",
            "subject": "Литовский язык A1–A2, LT–RU",
        }
    )
    path = PDF_DIR / f"zodynas-{lesson_id}.pdf"
    doc.subset_fonts()
    doc.save(path, garbage=3, deflate=True)
    check_rows(path, rows)
    return len(rows)


def build_common_dict():
    rows = read_dict("zodynas-bendras")
    doc = pymupdf.open()
    cover = new_page(doc)
    put_center(cover, 190, "LIETUVIŲ–RUSŲ KALBŲ", 22, bold=True)
    put_center(cover, 222, "A1–A2 LYGMENS", 22, bold=True)
    put_center(cover, 254, "ŽODYNAS", 26, bold=True)
    cover.draw_line((130, 285), (W - 130, 285), color=(0.6, 0.6, 0.6), width=0.8)
    put_center(cover, 330, "ЛИТОВСКО-РУССКИЙ СЛОВАРЬ", 20, bold=True)
    put_center(cover, 360, "УРОВНЯ A1–A2", 20, bold=True)
    finish_page(doc, cover)

    page = new_page(doc, PAGE_TITLE)
    y = 60
    bottom = H - 45
    for lt, ru in rows:
        lt_lines = wrap(lt, REG, 11.5, 240)
        ru_lines = wrap(ru, REG, 11.5, 245)
        height = max(len(lt_lines), len(ru_lines)) * 14.5
        if y + height > bottom:
            finish_page(doc, page)
            page = new_page(doc, PAGE_TITLE)
            y = 60
        for index, line in enumerate(lt_lines):
            put(page, 57, y + index * 14.5, line, 11.5)
        for index, line in enumerate(ru_lines):
            put(page, 316, y + index * 14.5, line, 11.5)
        y += height
    finish_page(doc, page)
    doc.set_metadata(
        {
            "title": "Lietuvių–rusų kalbų A1–A2 lygmens žodynas",
            "author": "VDU",
            "subject": "Литовский язык A1–A2, LT–RU",
        }
    )
    path = PDF_DIR / "zodynas-bendras.pdf"
    doc.subset_fonts()
    doc.save(path, garbage=3, deflate=True)
    check_rows(path, rows)
    return len(rows)


def build_grammar():
    mapping = json.loads((I18N_DIR / "pdf.json").read_text())["grammar"]
    doc = pymupdf.open(RAW_DIR / "gramatika.pdf")
    replaced = 0
    for page in doc:
        spans = []
        for block in page.get_text("dict")["blocks"]:
            for line in block.get("lines", []):
                line_spans = [s for s in line["spans"] if s["text"].strip()]
                for index, span in enumerate(line_spans):
                    raw = span["text"]
                    text = raw.strip()
                    if not text or not CYRILLIC.search(text):
                        continue
                    translated = mapping.get(text)
                    if translated is None:
                        raise SystemExit(f"gramatika: нет перевода для {text!r}")
                    if translated == text:
                        continue
                    # Пробел в конце разделяет соседний курсивный фрагмент.
                    suffix = raw[len(raw.rstrip()) :]
                    next_x = (
                        line_spans[index + 1]["bbox"][0]
                        if index + 1 < len(line_spans)
                        else None
                    )
                    spans.append((span, translated + suffix, next_x))
        if not spans:
            continue
        for span, _, _ in spans:
            rect = pymupdf.Rect(span["bbox"])
            rect.x0 -= 0.6
            rect.y0 -= 0.6
            rect.x1 += 0.6
            rect.y1 += 0.6
            page.add_redact_annot(rect)
        page.apply_redactions(
            images=pymupdf.PDF_REDACT_IMAGE_NONE,
            graphics=pymupdf.PDF_REDACT_LINE_ART_NONE,
            text=pymupdf.PDF_REDACT_TEXT_REMOVE,
        )
        for span, translated, next_x in spans:
            x, y = span["origin"]
            bold = "Bold" in span["font"]
            font = BOLD if bold else REG
            size = span["size"]
            old_width = span["bbox"][2] - span["bbox"][0]
            fit_text = translated.rstrip()
            if abs(x - 28) < 2:
                new_x = x
                max_width = W - new_x - 18
                if next_x is not None:
                    max_width = min(max_width, next_x - x - 2)
            else:
                # Держим подпись в границах исходной ячейки, а не наезжаем на
                # рамку. Небольшой запас компенсирует то, что русский текст
                # обычно длиннее украинского; минимум 64 pt — для падежей.
                max_width = max(old_width * 1.15, 64)
            while font.text_length(fit_text, size) > max_width and size > 8:
                size -= 0.5
            if abs(x - 28) >= 2:
                new_x = x + (old_width - font.text_length(fit_text, size)) / 2
                new_x = max(new_x, 30)
            put(page, new_x, y, translated, size, bold)
            replaced += 1
    doc.subset_fonts()
    doc.save(PDF_DIR / "gramatika.pdf", garbage=3, deflate=True)
    return replaced


def norm(text):
    return (
        text.replace("\xa0", " ")
        .replace("\u00ad", "-")
        .replace("\r", "")
    )


def check_pdf(path, forbidden):
    doc = pymupdf.open(path)
    text = norm("\n".join(page.get_text() for page in doc))
    flat = re.sub(r"\s+", " ", text)
    for source, translated in forbidden.items():
        if translated != source and re.sub(r"\s+", " ", source) in flat:
            raise SystemExit(f"{path.name}: осталось {source!r}")
    if re.search(r"[іїєґІЇЄҐ]", text):
        raise SystemExit(f"{path.name}: остались украинские буквы")
    return doc.page_count


def check_rows(path, rows):
    doc = pymupdf.open(path)
    flat = re.sub(
        r"\s+",
        " ",
        norm("\n".join(page.get_text() for page in doc)),
    )
    missing = []
    for lt, ru in rows:
        if re.sub(r"\s+", " ", lt) not in flat:
            missing.append(lt)
        elif re.sub(r"\s+", " ", ru) not in flat:
            missing.append(ru)
    if missing:
        raise SystemExit(f"{path.name}: не найдено {len(missing)}: {missing[:3]!r}")
    return doc.page_count


def main():
    PDF_DIR.mkdir(parents=True, exist_ok=True)
    counts = {}
    for number in [f"{i:02d}" for i in range(1, 11)]:
        counts[f"zodynas-{number}"] = build_lesson_dict(number)
    counts["zodynas-bendras"] = build_common_dict()
    counts["gramatika"] = build_grammar()

    mapping = json.loads((I18N_DIR / "pdf.json").read_text())
    grammar_pages = check_pdf(PDF_DIR / "gramatika.pdf", mapping["grammar"])
    pages = 0
    for name in counts:
        doc = pymupdf.open(PDF_DIR / f"{name}.pdf")
        pages += doc.page_count
    print(
        "PDF: 12 файлов, "
        f"{pages} страниц | статей: "
        + ", ".join(f"{k}={v}" for k, v in counts.items() if k.startswith("zodynas"))
    )
    print(f"грамматика: {grammar_pages} стр., заменено подписей: {counts['gramatika']}")


if __name__ == "__main__":
    main()
