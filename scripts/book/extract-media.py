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
    (160, 0, "07-cover.png", 0, 0),
    (163, 1, "07-house.png", 0, 0),
    (165, 0, "07-yard.png", 0, 0),
    (190, 0, "08-cover.png", 0, 0),
    (212, 0, "09-cover.png", 0, 0),
    (236, 0, "10-cover.png", 0, 0),
    (222, 0, "09-pain-a.png", 0, 0),
    (222, 1, "09-pain-b.png", 0, 0),
    (226, 0, "09-hand.png", 0, 0),
    (227, 0, "09-ages.png", 0, 0),
    (228, 1, "09-people.png", 0, 0),
    (230, 2, "09-listening-a.png", 0, 0),
    (230, 3, "09-listening-b.png", 0, 0),
    (230, 1, "09-listening-c.png", 0, 0),
    (231, 1, "09-medicine.png", 0, 0),
    (232, 0, "09-honey.png", 0, 0),
    (233, 0, "09-rooster.png", 0, 0),
    (233, 1, "09-cat.png", 0, 0),
    (247, 0, "10-bag-student.png", 0, 0),
    (247, 1, "10-bag-woman.png", 0, 0),
    (247, 2, "10-bag-man.png", 0, 0),
    (248, 0, "10-desk-woman.png", 0, 0),
    (248, 1, "10-desk-office.png", 0, 0),
    (255, 4, "10-cv.png", 0, 0),
    (258, 3, "10-santa.png", 0, 0),
    (265, 1, "11-village.png", 0, 0),
    (268, 0, "11-winter.png", 0, 0),
    (269, 0, "11-tv.png", 0, 0),
    (279, 0, "11-pic-camp.png", 0, 0),
    (279, 1, "11-pic-tv.png", 0, 0),
    (279, 2, "11-pic-winter.png", 0, 0),
    (279, 3, "11-pic-chess.png", 0, 0),
    (280, 0, "11-comic-a.png", 0, 0),
    (280, 1, "11-comic-f.png", 0, 0),
    (280, 2, "11-comic-b.png", 0, 0),
    (280, 3, "11-comic-c.png", 0, 0),
    (280, 4, "11-comic-d.png", 0, 0),
    (280, 5, "11-comic-e.png", 0, 0),
    (308, 0, "12-garnys.png", 0, 0),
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
    (164, (55, 40, 520, 582), "07-rooms.png"),
    (182, (55, 555, 520, 770), "07-compare-houses.png"),
    (183, (55, 55, 520, 155), "07-houses.png"),
    (183, (55, 170, 520, 475), "07-room-empty.png"),
    (183, (55, 485, 520, 795), "07-room-furnished.png"),
    (184, (55, 330, 520, 565), "07-rooms-compare.png"),
    (194, (50, 255, 520, 660), "08-wardrobe.png"),
    (195, (55, 50, 520, 340), "08-clothes-line.png"),
    (195, (55, 370, 520, 660), "08-street.png"),
    (196, (175, 45, 520, 215), "08-nightwear.png"),
    (196, (175, 220, 520, 470), "08-underwear.png"),
    (196, (230, 470, 520, 760), "08-jewelry.png"),
    (197, (55, 140, 510, 305), "08-weather-ab.png"),
    (197, (55, 310, 510, 495), "08-weather-cd.png"),
    (204, (232, 74, 515, 452), "08-people.png"),
    (205, (58, 355, 520, 535), "08-shop.png"),
    (205, (78, 555, 330, 760), "08-weather-pic.png"),
    (208, (100, 145, 500, 290), "08-jurate.png"),
    (209, (382, 555, 505, 768), "08-cinderella.png"),
    (210, (315, 30, 495, 220), "08-hare.png"),
    (206, (78, 362, 470, 645), "08-weather-map.png"),
    (215, (58, 225, 545, 538), "09-body.png"),
    (215, (300, 535, 548, 733), "09-face.png"),
    (239, (50, 520, 382, 750), "10-stationery.png"),
    (262, (45, 245, 545, 600), "11-cover.png"),
    (267, (55, 90, 550, 365), "11-camp.png"),
    (290, (45, 270, 550, 560), "12-cover.png"),
    (304, (55, 90, 520, 215), "12-letters.png"),
    (307, (235, 555, 505, 755), "12-birthday.png"),
    (310, (350, 475, 515, 760), "12-christmas.png"),
    (216, (78, 45, 520, 350), "09-hair.png"),
    (244, (55, 145, 515, 660), "10-day.png"),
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
