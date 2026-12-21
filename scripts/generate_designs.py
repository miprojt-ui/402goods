#!/usr/bin/env python3
"""Generate original 402 Goods print artwork and storefront mockups.

All artwork is generated locally from typography and geometric primitives.
No external images, fonts beyond DejaVu (system), or AI image services are used.
"""
from __future__ import annotations

import os
import random
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DESIGNS = ROOT / "designs"
MOCKUPS = ROOT / "assets" / "mockups"
TMP = Path("/tmp/opencode/402goods-assets")

FONT_SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"

WHITE = (255, 255, 255, 255)
BLACK = (11, 14, 20, 255)
PAPER = (244, 241, 232, 255)
LIME = (198, 255, 74, 255)
DARK_BG = (11, 14, 20, 255)

TW, TH = 3000, 3768
POSTER = 3000

SLUGS = ["402", "ship-it", "human-loop", "pipeline"]
NAMES = {
    "402": "402 Payment Required",
    "ship-it": "Ship It",
    "human-loop": "Human in the Loop",
    "pipeline": "Prompt → Pay → Print → Ship",
}


def font(path: str, size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(path, size)


def fit_font(draw: ImageDraw.ImageDraw, text: str, path: str, max_w: int, max_size: int, min_size: int = 30):
    size = max_size
    while size > min_size:
        f = font(path, size)
        box = draw.textbbox((0, 0), text, font=f)
        if box[2] - box[0] <= max_w:
            return f, box
        size -= 4
    f = font(path, min_size)
    return f, draw.textbbox((0, 0), text, font=f)


def text_center(draw: ImageDraw.ImageDraw, y: int, text: str, f, fill, canvas_w: int = TW, max_w: int | None = None):
    if max_w:
        f, box = fit_font(draw, text, getattr(f, "path", FONT_SANS_B), max_w, f.size)
    box = draw.textbbox((0, 0), text, font=f)
    w = box[2] - box[0]
    h = box[3] - box[1]
    draw.text(((canvas_w - w) // 2 - box[0], y - box[1]), text, font=f, fill=fill)
    return h


def text_left(draw: ImageDraw.ImageDraw, x: int, y: int, text: str, f, fill):
    box = draw.textbbox((0, 0), text, font=f)
    draw.text((x - box[0], y - box[1]), text, font=f, fill=fill)
    return box[2] - box[0]


def text_right(draw: ImageDraw.ImageDraw, x_right: int, y: int, text: str, f, fill):
    box = draw.textbbox((0, 0), text, font=f)
    w = box[2] - box[0]
    draw.text((x_right - w - box[0], y - box[1]), text, font=f, fill=fill)
    return w


def tracked_center(draw: ImageDraw.ImageDraw, y: int, text: str, f, fill, tracking: int = 14, canvas_w: int = TW):
    widths = [draw.textlength(ch, font=f) for ch in text]
    total = sum(widths) + tracking * max(0, len(text) - 1)
    x = (canvas_w - total) / 2
    for ch, w in zip(text, widths):
        box = draw.textbbox((0, 0), ch, font=f)
        draw.text((x - box[0], y - box[1]), ch, font=f, fill=fill)
        x += w + tracking


def rule(draw, x1, x2, y, fill, width=16):
    draw.rounded_rectangle((x1, y, x2, y + width), radius=width // 2, fill=fill)


def arrow_head(draw, tip_x, tip_y, angle_rad, size, fill):
    # angle is direction the arrow points toward
    import math
    left = (tip_x - size * math.cos(angle_rad - 0.55), tip_y - size * math.sin(angle_rad - 0.55))
    right = (tip_x - size * math.cos(angle_rad + 0.55), tip_y - size * math.sin(angle_rad + 0.55))
    draw.polygon([(tip_x, tip_y), left, right], fill=fill)


def draw_402(img: Image.Image, ink):
    d = ImageDraw.Draw(img)
    # outer ticket border
    d.rounded_rectangle((140, 140, TW - 140, TH - 140), radius=90, outline=ink, width=14)
    tracked_center(d, 330, "HTTP STATUS", font(FONT_MONO_B, 76), ink, tracking=18)
    rule(d, 460, 930, 378, ink, 10)
    rule(d, TW - 930, TW - 460, 378, ink, 10)

    f_big, _ = fit_font(d, "402", FONT_SANS_B, 2520, 1560)
    text_center(d, 620, "402", f_big, ink)

    rule(d, 390, TW - 390, 2080, ink, 22)
    f_pay, _ = fit_font(d, "PAYMENT", FONT_SANS_B, 2360, 470)
    text_center(d, 2190, "PAYMENT", f_pay, ink)
    f_req, _ = fit_font(d, "REQUIRED", FONT_SANS_B, 2360, 470)
    text_center(d, 2670, "REQUIRED", f_req, ink)

    tracked_center(d, 3300, "USDC ON BASE · PRINTED ON DEMAND", font(FONT_MONO_B, 68), ink, tracking=6)


def draw_ship_it(img: Image.Image, ink, accent=None):
    d = ImageDraw.Draw(img)
    accent = accent or ink
    # terminal window
    d.rounded_rectangle((260, 300, TW - 260, TH - 300), radius=84, outline=ink, width=16)
    # window dots
    for i, cx in enumerate((430, 545, 660)):
        d.ellipse((cx - 30, 470 - 30, cx + 30, 470 + 30), fill=accent if i == 0 else ink)
    text_center(d, 440, "402goods — checkout", font(FONT_MONO_B, 66), ink)
    rule(d, 300, TW - 300, 660, ink, 12)

    # terminal lines
    lines = [
        "$ pay --with usdc --network base",
        "> 402 Payment Required",
        "> payment settled ✓",
    ]
    y = 820
    for i, line in enumerate(lines):
        f = font(FONT_MONO_B, 82)
        text_left(d, 430, y, line, f, accent if i == 0 else ink)
        y += 135

    f_ship, _ = fit_font(d, "SHIP IT", FONT_SANS_B, 2260, 760)
    text_center(d, 1390, "SHIP IT", f_ship, ink)

    rule(d, 420, TW - 420, 2240, ink, 18)
    text_center(d, 2350, "PRINTED ON DEMAND", font(FONT_MONO_B, 112), ink, max_w=2200)
    text_center(d, 2530, "SHIPPED WORLDWIDE", font(FONT_MONO_B, 112), ink, max_w=2200)

    # barcode
    rnd = random.Random(402)
    x = 440
    y0, y1 = 2780, 3140
    while x < TW - 440:
        w = rnd.choice([8, 10, 14, 18, 24])
        if x + w > TW - 440:
            break
        d.rectangle((x, y0, x + w, y1), fill=ink)
        x += w + rnd.choice([10, 14, 18, 24])

    tracked_center(d, 3260, "402 GOODS · USDC ON BASE", font(FONT_MONO_B, 64), ink, tracking=8)


def draw_human_loop(img: Image.Image, ink, accent=None):
    import math
    d = ImageDraw.Draw(img)
    accent = accent or ink
    tracked_center(d, 300, "FOR HUMANS & AGENTS", font(FONT_MONO_B, 72), ink, tracking=10)

    cx, cy, r = TW // 2, 1020, 370
    bbox = (cx - r, cy - r, cx + r, cy + r)
    # two thick arcs with arrowheads
    for start, end in ((20, 155), (200, 335)):
        d.arc(bbox, start=start, end=end, fill=ink, width=48)
        a = math.radians(end)
        tip = (cx + (r + 24) * math.cos(a), cy + (r + 24) * math.sin(a))
        arrow_head(d, tip[0], tip[1], a + math.pi / 2, 96, ink)
    # 402 inside the loop
    f_in, _ = fit_font(d, "402", FONT_MONO_B, 460, 230)
    box = d.textbbox((0, 0), "402", font=f_in)
    d.text((cx - (box[2] - box[0]) / 2 - box[0], cy - (box[3] - box[1]) / 2 - box[1]), "402", font=f_in, fill=accent)

    f1, _ = fit_font(d, "HUMAN", FONT_SANS_B, 2420, 560)
    text_center(d, 1580, "HUMAN", f1, ink)
    f2, _ = fit_font(d, "IN THE", FONT_SANS_B, 1600, 310)
    text_center(d, 2190, "IN THE", f2, ink)
    f3, _ = fit_font(d, "LOOP", FONT_SANS_B, 2120, 560)
    text_center(d, 2560, "LOOP", f3, ink)

    rule(d, 900, TW - 900, 3260, ink, 16)
    tracked_center(d, 3340, "AUTOMATE THE REST", font(FONT_MONO_B, 84), ink, tracking=12)


def draw_pipeline(img: Image.Image, ink, accent=None):
    d = ImageDraw.Draw(img)
    accent = accent or ink
    d.rounded_rectangle((140, 140, TW - 140, TH - 140), radius=90, outline=ink, width=14)
    tracked_center(d, 320, "THE PIPELINE", font(FONT_MONO_B, 76), ink, tracking=18)
    rule(d, 460, 930, 368, ink, 10)
    rule(d, TW - 930, TW - 460, 368, ink, 10)

    rows = [
        ("01", "PROMPT"),
        ("02", "PAY IN USDC"),
        ("03", "PRINT ON DEMAND"),
        ("04", "SHIP WORLDWIDE"),
    ]
    y = 600
    row_h = 660
    for i, (num, label) in enumerate(rows):
        # number badge
        bx0, by0, bx1, by1 = 310, y + 150, 620, y + 360
        d.rounded_rectangle((bx0, by0, bx1, by1), radius=36, outline=accent, width=14)
        f_num = font(FONT_MONO_B, 132)
        box = d.textbbox((0, 0), num, font=f_num)
        d.text(((bx0 + bx1) / 2 - (box[2] - box[0]) / 2 - box[0], (by0 + by1) / 2 - (box[3] - box[1]) / 2 - box[1]),
               num, font=f_num, fill=accent)
        f_label, _ = fit_font(d, label, FONT_SANS_B, 1830, 360)
        box = d.textbbox((0, 0), label, font=f_label)
        h = box[3] - box[1]
        d.text((730 - box[0], y + 255 - h / 2 - box[1]), label, font=f_label, fill=ink)
        if i < len(rows) - 1:
            rule(d, 300, TW - 300, y + row_h - 20, ink, 8)
        y += row_h

    tracked_center(d, 3370, "NO CART · NO ACCOUNT · NO CARD", font(FONT_MONO_B, 70), ink, tracking=4)


def render_transparent(ink, slug):
    img = Image.new("RGBA", (TW, TH), (0, 0, 0, 0))
    if slug == "402":
        draw_402(img, ink)
    elif slug == "ship-it":
        draw_ship_it(img, ink)
    elif slug == "human-loop":
        draw_human_loop(img, ink)
    elif slug == "pipeline":
        draw_pipeline(img, ink)
    return img


def render_poster(slug, index):
    white = Image.open(DESIGNS / f"{slug}-white.png").convert("RGBA")
    bg = Image.new("RGBA", (POSTER, POSTER), DARK_BG)
    # fit white art inside safe area
    max_h = 2300
    scale = min(1.0, max_h / white.height)
    art = white.resize((int(white.width * scale), int(white.height * scale)), Image.LANCZOS)
    bg.alpha_composite(art, ((POSTER - art.width) // 2, 340))
    d = ImageDraw.Draw(bg)
    d.rounded_rectangle((64, 64, POSTER - 64, POSTER - 64), radius=48, outline=LIME, width=12)
    text_left(d, 140, 118, "402 GOODS", font(FONT_MONO_B, 64), LIME)
    text_right(d, POSTER - 140, 118, f"PRINT {index:03d} / 004", font(FONT_MONO_B, 56), PAPER)
    text_left(d, 140, POSTER - 170, "PRINTED ON DEMAND", font(FONT_MONO, 52), PAPER)
    text_right(d, POSTER - 140, POSTER - 170, "USDC ON BASE", font(FONT_MONO_B, 52), LIME)
    return bg.convert("RGB")


def render_tee_svg(color: str, path: Path):
    if color == "black":
        body, stroke, shade, light = "#17191f", "#3a3d47", "#0b0c10", "#23262e"
    else:
        body, stroke, shade, light = "#f2efe6", "#c9c5b8", "#ddd9cc", "#fbf9f2"
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1400" viewBox="0 0 1200 1400">
  <path d="M 420 90 L 520 60 C 555 150 645 150 680 60 L 780 90 L 1010 265 L 900 450 L 805 390 L 805 1320 C 805 1345 790 1360 765 1360 L 435 1360 C 410 1360 395 1345 395 1320 L 395 390 L 300 450 L 190 265 Z" fill="{body}" stroke="{stroke}" stroke-width="5"/>
  <path d="M 520 60 C 555 150 645 150 680 60" fill="none" stroke="{stroke}" stroke-width="14"/>
  <path d="M 300 450 L 190 265 L 235 235 L 340 405 Z" fill="{shade}"/>
  <path d="M 900 450 L 1010 265 L 965 235 L 860 405 Z" fill="{light}"/>
  <path d="M 395 390 L 395 1320 C 395 1345 410 1360 435 1360 L 470 1360 L 470 450 Z" fill="{shade}" opacity="0.35"/>
</svg>'''
    path.write_text(svg, encoding="utf-8")


def render_hoodie_svg(color: str, path: Path):
    if color == "black":
        body, stroke, shade, light = "#17191f", "#3a3d47", "#0b0c10", "#23262e"
    else:
        body, stroke, shade, light = "#f2efe6", "#c9c5b8", "#ddd9cc", "#fbf9f2"
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1400" viewBox="0 0 1200 1400">
  <path d="M 420 130 L 520 80 C 560 170 640 170 680 80 L 780 130 L 1040 320 L 925 520 L 835 450 L 835 1330 C 835 1355 815 1370 790 1370 L 410 1370 C 385 1370 365 1355 365 1330 L 365 450 L 275 520 L 160 320 Z" fill="{body}" stroke="{stroke}" stroke-width="5"/>
  <path d="M 420 130 C 445 280 545 370 600 370 C 655 370 755 280 780 130 C 725 100 660 90 600 90 C 540 90 475 100 420 130 Z" fill="{shade}" stroke="{stroke}" stroke-width="5"/>
  <path d="M 600 350 L 600 520" fill="none" stroke="{stroke}" stroke-width="10"/>
  <path d="M 548 360 L 540 570" fill="none" stroke="{light}" stroke-width="10"/>
  <path d="M 652 360 L 660 570" fill="none" stroke="{light}" stroke-width="10"/>
  <path d="M 455 955 L 745 955 L 780 1120 L 420 1120 Z" fill="{shade}" stroke="{stroke}" stroke-width="5" opacity="0.9"/>
  <path d="M 365 450 L 365 1330 C 365 1355 385 1370 410 1370 L 460 1370 L 460 500 Z" fill="{shade}" opacity="0.3"/>
  <path d="M 160 320 L 275 520 L 310 480 L 220 290 Z" fill="{shade}"/>
  <path d="M 1040 320 L 925 520 L 890 480 L 980 290 Z" fill="{light}"/>
</svg>'''
    path.write_text(svg, encoding="utf-8")


def make_mockup(design: str, product: str, color: str):
    TMP.mkdir(parents=True, exist_ok=True)
    svg = TMP / f"{product}-{color}.svg"
    base = TMP / f"{product}-{color}.png"
    if product == "tee":
        render_tee_svg(color, svg)
        art = Image.open(DESIGNS / f"{design}-{'white' if color == 'black' else 'black'}.png").convert("RGBA")
        art_w, art_top = 330, 430
    else:
        render_hoodie_svg(color, svg)
        art = Image.open(DESIGNS / f"{design}-{'white' if color == 'black' else 'black'}.png").convert("RGBA")
        art_w, art_top = 330, 545
    subprocess.run(["convert", "-background", "none", str(svg), str(base)], check=True)
    mock = Image.open(base).convert("RGBA")
    art = art.resize((art_w, int(art.height * art_w / art.width)), Image.LANCZOS)
    mock.alpha_composite(art, ((1200 - art.width) // 2, art_top))
    # soft floor shadow
    d = ImageDraw.Draw(mock, "RGBA")
    d.ellipse((280, 1330, 920, 1400), fill=(0, 0, 0, 55))
    out = MOCKUPS / f"{design}-{product}-{color}.png"
    mock.resize((900, 1050), Image.LANCZOS).save(out, optimize=True)


def make_poster_mockup(design: str):
    bg = Image.new("RGBA", (1200, 1400), (20, 22, 28, 255))
    d = ImageDraw.Draw(bg, "RGBA")
    # wall glow block
    d.ellipse((-250, 40, 900, 1300), fill=(40, 44, 54, 255))
    # shadow + frame
    d.rounded_rectangle((196, 268, 1044, 1116), radius=8, fill=(0, 0, 0, 110))
    d.rounded_rectangle((176, 240, 1024, 1088), radius=6, fill=(36, 39, 47, 255))
    poster = Image.open(DESIGNS / f"{design}-poster.png").convert("RGB").resize((820, 820), Image.LANCZOS)
    bg.paste(poster, (190, 254))
    # thin highlight
    d.rectangle((190, 254, 1010, 1074), outline=(255, 255, 255, 35), width=3)
    bg.convert("RGB").resize((900, 1050), Image.LANCZOS).save(MOCKUPS / f"{design}-poster.png", optimize=True)


def make_og():
    bg = Image.new("RGBA", (1200, 630), DARK_BG)
    d = ImageDraw.Draw(bg)
    # accent stripe
    d.rectangle((0, 0, 18, 630), fill=LIME)
    text_left(d, 70, 64, "402 GOODS", font(FONT_MONO_B, 42), LIME)
    f, _ = fit_font(d, "MERCH FOR THE", FONT_SANS_B, 700, 92)
    text_left(d, 70, 170, "MERCH FOR THE", f, PAPER)
    f, _ = fit_font(d, "AGENT ECONOMY", FONT_SANS_B, 700, 92)
    text_left(d, 70, 280, "AGENT ECONOMY", f, PAPER)
    text_left(d, 70, 450, "USDC ON BASE · PRINTED ON DEMAND", font(FONT_MONO, 28), PAPER)
    text_left(d, 70, 510, "no account · no card · no cart", font(FONT_MONO, 26), LIME)
    art = Image.open(DESIGNS / "402-white.png").convert("RGBA")
    art.thumbnail((420, 530), Image.LANCZOS)
    bg.alpha_composite(art, (1200 - art.width - 55, (630 - art.height) // 2))
    bg.convert("RGB").save(ROOT / "assets" / "og.png", optimize=True)


def main():
    DESIGNS.mkdir(parents=True, exist_ok=True)
    MOCKUPS.mkdir(parents=True, exist_ok=True)
    for slug in SLUGS:
        for name, ink in (("white", WHITE), ("black", BLACK)):
            img = render_transparent(ink, slug)
            img.save(DESIGNS / f"{slug}-{name}.png", optimize=True)
        # poster uses the white-ink layout on a dark background
        render_poster(slug, SLUGS.index(slug) + 1).save(DESIGNS / f"{slug}-poster.png", optimize=True)
        print("design", slug)

    for slug in SLUGS:
        for product, colors in (("tee", ["black", "white"]), ("hoodie", ["black", "arctic-white"])):
            for color in colors:
                make_mockup(slug, product, color)
        make_poster_mockup(slug)
        print("mockups", slug)

    make_og()
    print("done")


if __name__ == "__main__":
    main()
