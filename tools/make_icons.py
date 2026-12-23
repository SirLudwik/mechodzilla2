#!/usr/bin/env python3
"""Generator ikon PWA dla MEGA GODZILLA.

Rysuje trzy pliki PNG bez zewnętrznych zależności poza Pillow:
  assets/icons/icon-192.png
  assets/icons/icon-512.png
  assets/icons/icon-maskable-512.png

Uruchom z katalogu głównego gry:  python3 tools/make_icons.py
"""

import os

from PIL import Image, ImageDraw

OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                   "assets", "icons")

BG_TOP = (13, 21, 38)
BG_BOT = (6, 10, 18)
TITAN = (77, 124, 74)
TITAN_DARK = (34, 56, 31)
SPIKE = (201, 214, 122)
EYE = (255, 224, 102)
ACCENT = (86, 255, 189)


def lerp(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def draw_icon(size: int, maskable: bool = False) -> Image.Image:
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # tło z gradientem pionowym
    for y in range(size):
        d.line([(0, y), (size, y)], fill=lerp(BG_TOP, BG_BOT, y / size))

    # przy maskowalnej ikonie treść trzymamy w bezpiecznym środku (80%)
    scale = 0.78 if maskable else 0.92
    cx = cy = size / 2
    R = size * scale / 2

    def pt(x, y):
        """Współrzędne względne (-1..1) na piksele."""
        return (cx + x * R, cy + y * R)

    # sylwetka tytana
    d.ellipse([pt(-0.62, -0.25)[0], pt(-0.62, -0.25)[1],
               pt(0.62, 0.78)[0], pt(0.62, 0.78)[1]], fill=TITAN)

    # brzuch
    d.ellipse([pt(-0.28, 0.05)[0], pt(-0.28, 0.05)[1],
               pt(0.30, 0.72)[0], pt(0.30, 0.72)[1]], fill=TITAN_DARK)

    # głowa
    d.ellipse([pt(-0.05, -0.78)[0], pt(-0.05, -0.78)[1],
               pt(0.72, -0.22)[0], pt(0.72, -0.22)[1]], fill=TITAN)

    # kolce grzbietowe
    for i in range(5):
        t = i / 4
        base_y = -0.72 + t * 0.95
        height = 0.30 - abs(t - 0.4) * 0.16
        x0, y0 = pt(-0.42, base_y)
        x1, y1 = pt(-0.80, base_y - height)
        x2, y2 = pt(-0.40, base_y - height * 0.35)
        d.polygon([(x0, y0), (x1, y1), (x2, y2)], fill=SPIKE)

    # oko
    d.ellipse([pt(0.20, -0.62)[0], pt(0.20, -0.62)[1],
               pt(0.42, -0.44)[0], pt(0.42, -0.44)[1]], fill=EYE)
    d.ellipse([pt(0.28, -0.58)[0], pt(0.28, -0.58)[1],
               pt(0.36, -0.48)[0], pt(0.36, -0.48)[1]], fill=(20, 12, 6))

    # paszcza z zębami
    d.rectangle([pt(0.30, -0.30)[0], pt(0.30, -0.30)[1],
                 pt(0.66, -0.20)[0], pt(0.66, -0.20)[1]], fill=TITAN_DARK)
    for i in range(4):
        bx = 0.34 + i * 0.08
        d.polygon([pt(bx, -0.31), pt(bx + 0.03, -0.21), pt(bx + 0.06, -0.31)],
                  fill=(248, 245, 234))

    # pierścień energii
    d.arc([pt(-0.98, -0.98)[0], pt(-0.98, -0.98)[1],
           pt(0.98, 0.98)[0], pt(0.98, 0.98)[1]],
          start=200, end=340, fill=ACCENT, width=max(2, size // 64))

    return img


def main():
    os.makedirs(OUT, exist_ok=True)
    jobs = [(192, False, "icon-192.png"),
            (512, False, "icon-512.png"),
            (512, True, "icon-maskable-512.png")]

    for size, maskable, name in jobs:
        path = os.path.join(OUT, name)
        draw_icon(size, maskable).save(path, "PNG", optimize=True)
        print(f"zapisano {path} ({os.path.getsize(path)} B)")


if __name__ == "__main__":
    main()
