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
    (78, 0, "04-cover.png", 0, 0),
    (81, 0, "04-dairy.png", 0, 0),
    (82, 0, "04-meat.png", 0, 0),
    (82, 1, "04-fish.png", 0, 0),
    (82, 2, "04-bread.png", 0, 0),
    (83, 0, "04-fruit.png", 0, 0),
    (83, 1, "04-veg.png", 0, 0),
    (84, 0, "04-sweets.png", 0, 0),
    (84, 1, "04-drinks.png", 0, 0),
    (84, 2, "04-pantry.png", 0, 0),
    (85, 0, "04-dishes.png", 0, 0),
    (104, 0, "04-37.png", 0, 0),
    (106, 1, "04-reading.png", 0, 0),
    (108, 0, "05-cover.png", 0, 0),
    (111, 1, "05-packaging.png", 0, 0),
    (129, 1, "05-sakotis.png", 0, 0),
    (147, 0, "06-map.png", 0, 0),
]

CLIPS = [
    (91, (250, 85, 500, 370), "04-6.png"),
    (93, (410, 50, 505, 215), "04-11-woman.png"),
    (93, (70, 250, 370, 420), "04-12-food.png"),
    (93, (70, 545, 490, 660), "04-13-animals.png"),
    (99, (75, 80, 465, 195), "04-26-row1.png"),
    (99, (70, 235, 465, 350), "04-26-row2.png"),
    (99, (70, 400, 465, 530), "04-26-row3.png"),
    (99, (75, 560, 470, 700), "04-26-row4.png"),
    (112, (60, 88, 490, 260), "05-colors.png"),
    (127, (135, 80, 402, 302), "05-26-fruit.png"),
    (127, (100, 365, 442, 600), "05-27-products.png"),
    (132, (100, 255, 470, 578), "06-cover.png"),
    (135, (56, 325, 450, 590), "06-transport.png"),
    (140, (203, 360, 505, 629), "06-place.png"),
    (155, (86, 416, 486, 500), "06-154-1.png"),
    (155, (76, 539, 500, 648), "06-154-2.png"),
]


def main() -> None:
    pdf_path = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PDF
    only = set(sys.argv[2:])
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

    for page_number, box, name in CLIPS:
        if only and name.removesuffix(".png") not in only:
            continue
        page = document[page_number - 1]
        pixmap = page.get_pixmap(clip=pymupdf.Rect(*box), dpi=200)
        target = ASSETS / name
        pixmap.save(target)
        print(f"{target.name}: {pixmap.width}x{pixmap.height}")


if __name__ == "__main__":
    main()
