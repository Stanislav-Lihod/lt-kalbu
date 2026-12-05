#!/usr/bin/env python3

import pathlib
import sys

import pymupdf

ROOT = pathlib.Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
DEFAULT_PDF = pathlib.Path.home() / "Documents" / "Ne_dienos_be_lietuviu_kalbos_2020.pdf"

TARGETS = [
    (14, 0, "01-cover.png", 0, 0),
    (25, 0, "01-map.png", 0, 0),
    (30, 0, "02-cover.png", 0, 0),
    (47, 0, "02-yra.png", 0, 0),
    (48, 0, "02-nera.png", 0, 0),
    (54, 0, "03-cover.png", 0, 0),
    (56, 2, "03-seima.png", 64, 10),
    (56, 0, "03-gimines.png", 36, 8),
    (72, 0, "03-32.png", 0, 0),
    (73, 0, "03-33a.png", 0, 0),
    (73, 1, "03-33b.png", 0, 0),
    (74, 0, "03-35.png", 0, 0),
]


def main() -> None:
    pdf_path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PDF
    only = {arg for arg in sys.argv[2:] if arg.startswith("03-")}
    document = pymupdf.open(pdf_path)
    ASSETS.mkdir(parents=True, exist_ok=True)

    for page_number, image_index, name, pad_left, pad_top in TARGETS:
        if only and name.removesuffix(".png") not in only:
            continue
        page = document[page_number - 1]
        images = page.get_images(full=True)
        if len(images) <= image_index:
            raise SystemExit(f"На странице {page_number} нет изображения {image_index}")
        rects = page.get_image_rects(images[image_index][0])
        if not rects:
            raise SystemExit(f"Не найден прямоугольник изображения на странице {page_number}")
        rect = rects[0]
        clip = pymupdf.Rect(
            rect.x0 - pad_left,
            rect.y0 - pad_top,
            rect.x1,
            rect.y1,
        )
        pixmap = page.get_pixmap(clip=clip, dpi=200)
        target = ASSETS / name
        pixmap.save(target)
        print(f"{target.name}: {pixmap.width}x{pixmap.height}")


if __name__ == "__main__":
    main()
