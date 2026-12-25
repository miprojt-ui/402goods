#!/usr/bin/env python3
"""Generate artwork variants + mockups for expanded 402 Goods catalog.

New shapes: hoodie square print, sweatshirt tall (0.64), zip hoodie back (0.8083),
tumbler wide (1.522), bottle wide (1.2067).
"""
import subprocess
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
DESIGNS = ROOT / "designs"
MOCKUPS = ROOT / "assets" / "mockups"
TMP = Path("/tmp/opencode/402goods-assets")
TMP.mkdir(parents=True, exist_ok=True)

FONT_SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
FONT_MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
WHITE = (255, 255, 255, 255)
BLACK = (11, 14, 20, 255)
SLUGS = ["402", "ship-it", "human-loop", "pipeline"]


def font(p, s):
    return ImageFont.truetype(p, s)


def fit_font(draw, text, path, max_w, max_size, min_size=24):
    size = max_size
    while size > min_size:
        f = font(path, size)
        b = draw.textbbox((0, 0), text, font=f)
        if b[2] - b[0] <= max_w:
            return f, b
        size -= 4
    f = font(path, min_size)
    return f, draw.textbbox((0, 0), text, font=f)


def text_center(draw, y, text, path, max_w, max_size, fill, W):
    f, b = fit_font(draw, text, path, max_w, max_size)
    w, h = b[2] - b[0], b[3] - b[1]
    draw.text(((W - w) // 2 - b[0], y - b[1]), text, font=f, fill=fill)
    return h


def tracked_center(draw, y, text, f, fill, tracking, W):
    widths = [draw.textlength(ch, font=f) for ch in text]
    total = sum(widths) + tracking * max(0, len(text) - 1)
    x = (W - total) / 2
    for ch, w in zip(text, widths):
        b = draw.textbbox((0, 0), ch, font=f)
        draw.text((x - b[0], y - b[1]), ch, font=f, fill=fill)
        x += w + tracking


def wide_image(slug, ink, W, H):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    k = H / 1971.0  # vertical scale reference (tumbler height)
    d.rounded_rectangle((60 * k, 60 * k, W - 60 * k, H - 60 * k), radius=int(60 * k), outline=ink, width=max(8, int(12 * k)))
    tracked_center(d, 150 * k, "402 GOODS", font(FONT_MONO_B, int(64 * k)), ink, int(14 * k), W)
    cy = 300 * k
    if slug == "402":
        text_center(d, cy, "402", FONT_SANS_B, W - 700, int(760 * k), ink, W)
        d.rounded_rectangle((W * 0.1, 1090 * k, W * 0.9, 1090 * k + max(8, int(16 * k))), radius=6, fill=ink)
        text_center(d, 1150 * k, "PAYMENT REQUIRED", FONT_SANS_B, W - 500, int(280 * k), ink, W)
    elif slug == "ship-it":
        text_center(d, cy - 60 * k, "SHIP IT", FONT_SANS_B, W - 650, int(640 * k), ink, W)
        tracked_center(d, 1180 * k, "PAYMENT SETTLED · PRODUCTION STARTED", font(FONT_MONO_B, int(62 * k)), ink, int(6 * k), W)
    elif slug == "human-loop":
        text_center(d, cy - 40 * k, "HUMAN IN", FONT_SANS_B, W - 650, int(430 * k), ink, W)
        text_center(d, 780 * k, "THE LOOP", FONT_SANS_B, W - 650, int(430 * k), ink, W)
        tracked_center(d, 1320 * k, "AUTOMATE THE REST", font(FONT_MONO_B, int(64 * k)), ink, int(8 * k), W)
    else:  # pipeline
        tracked_center(d, 330 * k, "THE PIPELINE", font(FONT_MONO_B, int(72 * k)), ink, int(16 * k), W)
        text_center(d, 460 * k, "PROMPT → PAY", FONT_SANS_B, W - 700, int(330 * k), ink, W)
        text_center(d, 880 * k, "PRINT → SHIP", FONT_SANS_B, W - 700, int(330 * k), ink, W)
        tracked_center(d, 1300 * k, "NO CART · NO ACCOUNT · NO CARD", font(FONT_MONO_B, int(56 * k)), ink, int(4 * k), W)
    tracked_center(d, H - 190 * k, "USDC ON BASE · PRINTED ON DEMAND", font(FONT_MONO_B, int(52 * k)), ink, int(4 * k), W)
    return img


def fit_center(src, W, H):
    im = Image.open(src).convert("RGBA")
    s = min(W / im.width, H / im.height)
    im2 = im.resize((int(im.width * s), int(im.height * s)), Image.LANCZOS)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    out.alpha_composite(im2, ((W - im2.width) // 2, (H - im2.height) // 2))
    return out


def make_artifacts():
    for slug in SLUGS:
        for ink in ("white", "black"):
            src = DESIGNS / f"{slug}-{ink}.png"
            fit_center(src, 3000, 3000).save(DESIGNS / f"{slug}-square-{ink}.png", optimize=True)
            fit_center(src, 3000, 3712).save(DESIGNS / f"{slug}-zip-{ink}.png", optimize=True)
            # tall: keep full width 3000, center vertically
            im = Image.open(src).convert("RGBA")
            tall = Image.new("RGBA", (3000, 4688), (0, 0, 0, 0))
            tall.alpha_composite(im, (0, (4688 - im.height) // 2))
            tall.save(DESIGNS / f"{slug}-sweat-{ink}.png", optimize=True)
            w = WHITE if ink == "white" else BLACK
            wide_image(slug, w, 3000, 1971).save(DESIGNS / f"{slug}-tumbler-{ink}.png", optimize=True)
            wide_image(slug, w, 3000, 2486).save(DESIGNS / f"{slug}-bottle-{ink}.png", optimize=True)
        print("artifacts", slug)


def garment_svg(kind, color):
    if color in ("black", "white") and kind != "tee":
        pass
    if color == "black":
        body, stroke, shade, light = "#17191f", "#3a3d47", "#0b0c10", "#23262e"
    else:
        body, stroke, shade, light = "#f2efe6", "#c9c5b8", "#ddd9cc", "#fbf9f2"
    if kind == "sweatshirt":
        return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1400" viewBox="0 0 1200 1400">
  <path d="M 430 120 C 500 90 700 90 770 120 L 1000 270 L 900 470 L 810 420 L 810 1310 C 810 1340 790 1355 760 1355 L 440 1355 C 410 1355 390 1340 390 1310 L 390 420 L 300 470 L 200 270 Z" fill="{body}" stroke="{stroke}" stroke-width="8"/>
  <path d="M 430 120 C 480 190 720 190 770 120" fill="none" stroke="{stroke}" stroke-width="16"/>
  <path d="M 390 420 L 390 1310 C 390 1340 410 1355 440 1355 L 500 1355 L 500 460 Z" fill="{shade}" opacity="0.3"/>
  <path d="M 200 270 L 300 470 L 335 435 L 245 250 Z" fill="{shade}"/>
  <path d="M 1000 270 L 900 470 L 865 435 L 955 250 Z" fill="{light}"/>
</svg>'''
    if kind == "zip-hoodie":
        return f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1400" viewBox="0 0 1200 1400">
  <path d="M 420 130 L 520 80 C 560 170 640 170 680 80 L 780 130 L 1040 320 L 925 520 L 835 450 L 835 1330 C 835 1355 815 1370 790 1370 L 410 1370 C 385 1370 365 1355 365 1330 L 365 450 L 275 520 L 160 320 Z" fill="{body}" stroke="{stroke}" stroke-width="8"/>
  <path d="M 420 130 C 445 280 545 370 600 370 C 655 370 755 280 780 130 C 725 100 660 90 600 90 C 540 90 475 100 420 130 Z" fill="{shade}" stroke="{stroke}" stroke-width="5"/>
  <path d="M 600 90 L 600 1370" fill="none" stroke="{stroke}" stroke-width="8"/>
  <path d="M 365 450 L 365 1330 C 365 1355 385 1370 410 1370 L 455 1370 L 455 500 Z" fill="{shade}" opacity="0.3"/>
  <path d="M 160 320 L 275 520 L 310 480 L 220 290 Z" fill="{shade}"/>
  <path d="M 1040 320 L 925 520 L 890 480 L 980 290 Z" fill="{light}"/>
</svg>'''
    raise ValueError(kind)


def make_garment_mockup(slug, product, color_hyphen):
    color = "black" if color_hyphen == "black" else "arctic-white"
    svg = TMP / f"{product}-{color}.svg"
    base = TMP / f"{product}-{color}.png"
    svg.write_text(garment_svg(product, color), encoding="utf-8")
    subprocess.run(["convert", "-background", "none", str(svg), str(base)], check=True)
    mock = Image.open(base).convert("RGBA")
    ink = "white" if color == "black" else "black"
    if product == "sweatshirt":
        art = Image.open(DESIGNS / f"{slug}-sweat-{ink}.png").convert("RGBA")
        art_w, art_top = 300, 430
    else:  # zip-hoodie: back print (shown flat front for mockup simplicity) use zip art
        art = Image.open(DESIGNS / f"{slug}-zip-{ink}.png").convert("RGBA")
        art_w, art_top = 300, 520
    art = art.resize((art_w, int(art.height * art_w / art.width)), Image.LANCZOS)
    mock.alpha_composite(art, ((1200 - art.width) // 2, art_top))
    d = ImageDraw.Draw(mock, "RGBA")
    d.ellipse((280, 1330, 920, 1400), fill=(0, 0, 0, 55))
    mock.resize((900, 1050), Image.LANCZOS).save(MOCKUPS / f"{slug}-{product}-{color_hyphen}.png", optimize=True)


def make_drink_mockup(slug, product, color):
    W, H = 1200, 1400
    bg = Image.new("RGBA", (W, H), (20, 22, 28, 255))
    d = ImageDraw.Draw(bg, "RGBA")
    d.ellipse((150, 90, 1050, 1250), fill=(32, 36, 46, 255))
    if color == "black":
        body, stroke, shade, light = "#1b1e25", "#3a3d47", "#0c0d11", "#2a2e38"
    else:
        body, stroke, shade, light = "#ece8dd", "#c9c5b8", "#d5d1c5", "#fbf9f2"
    if product == "tumbler":
        top_y, bot_y, tw, bw = 380, 1150, 330, 270
    else:  # bottle
        top_y, bot_y, tw, bw = 330, 1160, 300, 300
    # shadow
    d.ellipse((330, 1120, 870, 1230), fill=(0, 0, 0, 90))
    # body shape (tapered)
    pts = [(600 - tw // 2, top_y), (600 + tw // 2, top_y), (600 + bw // 2, bot_y), (600 - bw // 2, bot_y)]
    d.polygon(pts, fill=body)
    d.line(pts + [pts[0]], fill=stroke, width=10)
    # shading
    d.polygon([(600 - tw // 2, top_y), (600 - tw // 2 + 70, top_y), (600 - bw // 2 + 55, bot_y), (600 - bw // 2, bot_y)], fill=shade)
    # lid/cap
    lid_w = tw + 26 if product == "tumbler" else tw + 8
    d.rounded_rectangle((600 - lid_w // 2, top_y - 90, 600 + lid_w // 2, top_y + 20), radius=26, fill=shade, outline=stroke, width=8)
    if product == "bottle":
        d.rounded_rectangle((570, top_y - 150, 630, top_y - 80), radius=18, fill=shade, outline=stroke, width=6)
    # artwork overlay (wide art scaled to wrap width)
    ink = "white" if color == "black" else "black"
    art = Image.open(DESIGNS / f"{slug}-{product}-{ink}.png").convert("RGBA")
    aw = 320 if product == 'tumbler' else 290
    art = art.resize((aw, int(art.height * aw / art.width)), Image.LANCZOS)
    # clip artwork to body polygon via mask
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    layer.alpha_composite(art, (600 - art.width // 2, top_y + (bot_y - top_y) // 2 - art.height // 2 - 30))
    bg = Image.composite(layer, Image.new("RGBA", (W, H), (0, 0, 0, 0)), mask)
    out = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    base = Image.new("RGBA", (W, H), (20, 22, 28, 255))
    # rebuild: draw shape + art over base
    base = Image.new("RGBA", (W, H), (20, 22, 28, 255))
    dd = ImageDraw.Draw(base, "RGBA")
    dd.ellipse((150, 90, 1050, 1250), fill=(32, 36, 46, 255))
    dd.ellipse((330, 1120, 870, 1230), fill=(0, 0, 0, 90))
    dd.polygon(pts, fill=body)
    dd.line(pts + [pts[0]], fill=stroke, width=10)
    dd.polygon([(600 - tw // 2, top_y), (600 - tw // 2 + 70, top_y), (600 - bw // 2 + 55, bot_y), (600 - bw // 2, bot_y)], fill=shade)
    base.alpha_composite(Image.composite(layer, Image.new("RGBA", (W, H), (0, 0, 0, 0)), mask))
    dd = ImageDraw.Draw(base, "RGBA")
    dd.line(pts + [pts[0]], fill=stroke, width=10)
    dd.rounded_rectangle((600 - lid_w // 2, top_y - 90, 600 + lid_w // 2, top_y + 20), radius=26, fill=shade, outline=stroke, width=8)
    if product == "bottle":
        dd.rounded_rectangle((570, top_y - 150, 630, top_y - 80), radius=18, fill=shade, outline=stroke, width=6)
    base.convert("RGB").resize((900, 1050), Image.LANCZOS).save(MOCKUPS / f"{slug}-{product}-{color}.png", optimize=True)


def main():
    make_artifacts()
    for slug in SLUGS:
        for c in ("black", "arctic-white"):
            make_garment_mockup(slug, "sweatshirt", c)
            make_garment_mockup(slug, "zip-hoodie", c)
        for c in ("black", "white"):
            make_drink_mockup(slug, "tumbler", c)
            make_drink_mockup(slug, "bottle", c)
        print("mockups", slug)


if __name__ == "__main__":
    main()
