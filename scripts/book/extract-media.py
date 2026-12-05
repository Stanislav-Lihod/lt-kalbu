#!/usr/bin/env python3

import pathlib
import sys

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
DEFAULT_PDF = pathlib.Path.home() / "Documents" / "Ne_dienos_be_lietuviu_kalbos_2020.pdf"

TARGETS = [
    (14, "01-cover.png"),
    (25, "01-map.png"),
    (30, "02-cover.png"),
    (47, "02-yra.png"),
    (48, "02-nera.png"),
]


def main() -> None:
    pdf_path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PDF
    document = pymupdf.open(pdf_path)
    ASSETS.mkdir(parents=True, exist_ok=True)

    for page_number, name in TARGETS:
        page = document[page_number - 1]
        images = page.get_images(full=True)
        if not images:
            raise SystemExit(f"На странице {page_number} нет изображений")
        rects = page.get_image_rects(images[0][0])
        if not rects:
            raise SystemExit(f"Не найден прямоугольник изображения на странице {page_number}")
        pixmap = page.get_pixmap(clip=rects[0], dpi=200)
        target = ASSETS / name
        pixmap.save(target)
        print(f"{target.name}: {pixmap.width}x{pixmap.height}")


if __name__ == "__main__":
    main()
