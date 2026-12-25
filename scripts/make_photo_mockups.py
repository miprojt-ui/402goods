#!/usr/bin/env python3
"""Composite Drop 002 artwork onto real garment photos (Unsplash License) for realistic mockups."""
import sys, importlib.util
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
DESIGNS = ROOT / "designs"; MOCKUPS = ROOT / "assets" / "mockups"; PHOTOS = ROOT / "assets" / "photos-src"
SLUGS = ["402", "ship-it", "human-loop", "pipeline"]

# (product, color_mockup, src, crop_box, art_width, art_cx, art_cy, ink)
SPECS = [
    ("tee", "black", "tee-black.jpg", (300, 0, 1100, 933), 400, 450, 430, "white"),
    ("tee", "white", "tee-white.jpg", (100, 0, 1300, 1400), 440, 450, 420, "black"),
    ("hoodie", "black", "hoodie-black.jpg", (0, 250, 1400, 1883), 225, 555, 415, "white"),
    ("hoodie", "arctic-white", "hoodie-white.jpg", (250, 0, 1150, 1052), 260, 450, 470, "black"),
    ("sweatshirt", "black", "sweatshirt-black.jpg", (0, 250, 1400, 1883), 195, 455, 565, "white"),
    ("sweatshirt", "arctic-white", "sweatshirt-white.jpg", (250, 0, 1150, 1052), 350, 450, 405, "black"),
]


def compose(design, product, color, src, crop, aw, cx, cy, ink):
    im = Image.open(PHOTOS / src).convert("RGB").crop(crop).resize((900, 1050), Image.LANCZOS).convert("RGBA")
    art = Image.open(DESIGNS / f"{design}-{ink}.png").convert("RGBA")
    ah = int(art.height * aw / art.width)
    art = art.resize((aw, ah), Image.LANCZOS)
    a = art.split()[3].point(lambda v: int(v * 0.94)); art.putalpha(a)
    im.alpha_composite(art, (int(cx - aw / 2), int(cy - ah / 2)))
    im.convert("RGB").save(MOCKUPS / f"{design}-{product}-{color}.png", optimize=True)


def main():
    for slug in SLUGS:
        for product, color, src, crop, aw, cx, cy, ink in SPECS:
            compose(slug, product, color, src, crop, aw, cx, cy, ink)
            if product == "hoodie":
                compose(slug, "womens-hoodie", color, src, crop, aw, cx, cy, ink)
        print("photo mockups", slug)
    # regenerate drink mockups (vector, using the new wide art)
    spec = importlib.util.spec_from_file_location("cea", ROOT / "scripts" / "catalog_expand_assets.py")
    cea = importlib.util.module_from_spec(spec); spec.loader.exec_module(cea)
    for slug in SLUGS:
        for c in ("black", "white"):
            cea.make_drink_mockup(slug, "tumbler", c)
            cea.make_drink_mockup(slug, "bottle", c)
        print("drink mockups", slug)


if __name__ == "__main__":
    main()
