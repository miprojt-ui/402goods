#!/usr/bin/env python3
"""402 Goods — Drop 002 art direction. New typographic system (OFL fonts), textures, real-photo mockups."""
from __future__ import annotations
import math, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
DESIGNS = ROOT / "designs"
MOCKUPS = ROOT / "assets" / "mockups"
FONTS = ROOT / "fonts"
PHOTOS = ROOT / "assets" / "photos-src"
TMP = Path("/tmp/opencode/402goods-v2"); TMP.mkdir(parents=True, exist_ok=True)

ANTON = str(FONTS / "Anton-Regular.ttf")
ARCHIVO = str(FONTS / "ArchivoBlack-Regular.ttf")
BEBAS = str(FONTS / "BebasNeue-Regular.ttf")
MONO_B = str(FONTS / "SpaceMono-Bold.ttf")
MONO = str(FONTS / "SpaceMono-Regular.ttf")
MARKER = str(FONTS / "PermanentMarker-Regular.ttf")

WHITE = (247, 246, 241, 255)
BLACK = (15, 16, 20, 255)
LIME = (198, 255, 74, 255)
DARK = (11, 14, 20, 255)
PAPER = (244, 241, 232, 255)
W, H = 3000, 3768
SLUGS = ["402", "ship-it", "human-loop", "pipeline"]


def font(path, size): return ImageFont.truetype(path, size)


def fit(path, text, max_w, max_size, min_size=20):
    s = max_size
    while s > min_size:
        f = font(path, s); b = f.getbbox(text)
        if b[2] - b[0] <= max_w: return f
        s -= 4
    return font(path, min_size)


def text_w(d, text, f): 
    b = d.textbbox((0, 0), text, font=f); return b[2] - b[0], b[3] - b[1], b


def put_center(d, cy, text, f, fill, W_=W):
    w, h, b = text_w(d, text, f)
    d.text(((W_ - w) / 2 - b[0], cy - h / 2 - b[1]), text, font=f, fill=fill)
    return h


def put_left(d, x, cy, text, f, fill):
    w, h, b = text_w(d, text, f)
    d.text((x - b[0], cy - h / 2 - b[1]), text, font=f, fill=fill); return w


def put_right(d, xr, cy, text, f, fill):
    w, h, b = text_w(d, text, f)
    d.text((xr - w - b[0], cy - h / 2 - b[1]), text, font=f, fill=fill); return w


def tracked_center(d, cy, text, f, fill, tracking, W_=W):
    ws = [d.textlength(c, font=f) for c in text]
    tot = sum(ws) + tracking * max(0, len(text) - 1)
    x = (W_ - tot) / 2
    b0 = d.textbbox((0, 0), text, font=f); h = b0[3] - b0[1]
    for c, w in zip(text, ws):
        b = d.textbbox((0, 0), c, font=f)
        d.text((x - b[0], cy - h / 2 - b[1]), c, font=f, fill=fill)
        x += w + tracking


def tracked_left(d, x, cy, text, f, fill, tracking):
    ws = [d.textlength(c, font=f) for c in text]
    b0 = d.textbbox((0, 0), text, font=f); h = b0[3] - b0[1]
    for c, w in zip(text, ws):
        b = d.textbbox((0, 0), c, font=f)
        d.text((x - b[0], cy - h / 2 - b[1]), c, font=f, fill=fill)
        x += w + tracking
    return x


def tracked_right(d, xr, cy, text, f, fill, tracking):
    ws = [d.textlength(c, font=f) for c in text]
    tot = sum(ws) + tracking * max(0, len(text) - 1)
    tracked_left(d, xr - tot, cy, text, f, fill, tracking)


def barcode(d, x, y, w, h, fill, seed=7):
    rnd = random.Random(seed)
    bars = []
    cx = x
    while cx < x + w:
        bw = rnd.choice([6, 8, 10, 14, 18, 24])
        gap = rnd.choice([8, 10, 12, 16])
        if cx + bw > x + w: break
        bars.append((cx, bw)); cx += bw + gap
    for bx, bw in bars:
        d.rectangle((bx, y, bx + bw, y + h), fill=fill)


def on_arc(img, text, f, center, radius, start_deg, end_deg, fill, tracking_px=0):
    """Draw text clockwise along an arc (0 deg = top)."""
    # measure widths in px
    tmp = ImageDraw.Draw(img)
    ws = [tmp.textlength(ch, font=f) for ch in text]
    gaps = tracking_px
    total = sum(ws) + gaps * (len(text) - 1)
    # convert total px to angle: arc length = R * angle
    # if total bigger than allowed, compress tracking
    span = math.radians(end_deg - start_deg)
    avail = radius * span
    if total > avail:
        gaps = max(0, (avail - sum(ws)) / max(1, len(text) - 1))
        total = sum(ws) + gaps * (len(text) - 1)
    ang = start_deg + (math.degrees(avail - total) / 2) / max(1e-6, math.degrees(1))  # not used
    # start so text is centered within [start,end]
    start_rad = math.radians(start_deg) + (span - total / radius) / 2
    cur = start_rad
    for ch, w in zip(text, ws):
        mid = cur + (w / 2) / radius
        # canvas glyph
        pad = int(f.size * 0.6) + 10
        gw, gh = int(w + 2 * pad), int(f.size * 1.6 + 2 * pad)
        glyph = Image.new("RGBA", (gw, gh), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glyph)
        bb = gd.textbbox((0, 0), ch, font=f)
        gd.text((pad - bb[0], pad - bb[1]), ch, font=f, fill=fill)
        # position: 0 deg = top; clockwise
        x = center[0] + radius * math.sin(mid)
        y = center[1] - radius * math.cos(mid)
        rot = -math.degrees(mid)
        gg = glyph.rotate(rot, resample=Image.BICUBIC, expand=True, center=(gw / 2, gh / 2))
        # anchor: glyph center corresponds to text center; shift so baseline center sits on circle
        img.alpha_composite(gg, (int(x - gg.width / 2), int(y - gg.height / 2)))
        cur += (w + gaps) / radius


def draw_arc_arrow(d, center, radius, start_deg, end_deg, width, fill, arrow_size):
    bbox = (center[0] - radius, center[1] - radius, center[0] + radius, center[1] + radius)
    d.arc(bbox, start=start_deg, end=end_deg, fill=fill, width=width)
    # arrowhead at end_deg (clockwise)
    a = math.radians(end_deg)
    tip_x = center[0] + radius * math.sin(a)
    tip_y = center[1] - radius * math.cos(a)
    # tangent direction (clockwise)
    tx, ty = math.cos(a), math.sin(a)
    # normal
    nx, ny = math.sin(a), -math.cos(a)
    base_x, base_y = tip_x, tip_y
    p1 = (base_x - tx * arrow_size + nx * arrow_size * 0.85, base_y - ty * arrow_size + ny * arrow_size * 0.85)
    p2 = (base_x - tx * arrow_size - nx * arrow_size * 0.85, base_y - ty * arrow_size - ny * arrow_size * 0.85)
    tip = (tip_x + tx * arrow_size * 0.35, tip_y + ty * arrow_size * 0.35)
    d.polygon([tip, p1, p2], fill=fill)


def grain(img, strength=0.10, seed=3):
    """Coarse screen-print grain on ink pixels (4px blocks -> compresses well)."""
    arr = np.array(img)
    alpha = arr[..., 3].astype(np.float32)
    hh, ww = alpha.shape
    rng = np.random.default_rng(seed)
    coarse = rng.random((max(1, hh // 4), max(1, ww // 4)), dtype=np.float32)
    n = np.array(Image.fromarray((coarse * 255).astype(np.uint8)).resize((ww, hh), Image.NEAREST), dtype=np.float32) / 255.0
    n2 = np.clip((n - 0.12) / 0.88, 0, 1) ** 0.8
    mult = 1.0 - strength * (1.0 - n2)
    arr[..., 3] = np.clip(alpha * mult, 0, 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")


def art_402(ink, W_=W, H_=H):
    img = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    s = W_ / 3000.0
    put_left(d, int(170 * s), int(190 * s), "402 GOODS", font(MONO_B, int(78 * s)), ink)
    put_right(d, W_ - int(170 * s), int(190 * s), "HTTP / 402", font(MONO_B, int(78 * s)), ink)
    d.rectangle((int(170 * s), int(290 * s), W_ - int(170 * s), int(300 * s)), fill=ink)
    f_big = fit(ANTON, "402", int(2720 * s), int(2300 * s))
    w, h, b = text_w(d, "402", f_big)
    put_center(d, int(1280 * s), "402", f_big, ink, W_)
    # rule
    d.rectangle((int(170 * s), int(2350 * s), W_ - int(170 * s), int(2378 * s)), fill=ink)
    f_pay = fit(ARCHIVO, "PAYMENT", int(2500 * s), int(430 * s))
    put_center(d, int(2590 * s), "PAYMENT", f_pay, ink, W_)
    f_req = fit(ARCHIVO, "REQUIRED", int(2500 * s), int(430 * s))
    put_center(d, int(2990 * s), "REQUIRED", f_req, ink, W_)
    # bottom row
    bc_y = int(3310 * s)
    barcode(d, int(960 * s), bc_y, int(1080 * s), int(200 * s), ink, seed=42)
    tracked_center(d, int(3600 * s), "USDC ON BASE · PRINTED ON DEMAND", font(MONO_B, int(58 * s)), ink, int(6 * s), W_)
    return grain(img, 0.12, seed=11)


def art_ship_it(ink, W_=W, H_=H):
    img = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    s = W_ / 3000.0
    # label border
    m = int(150 * s); r = int(70 * s)
    d.rounded_rectangle((m, int(170 * s), W_ - m, H_ - int(150 * s)), radius=r, outline=ink, width=max(8, int(16 * s)))
    put_left(d, int(260 * s), int(290 * s), "SHIPPING LABEL", font(MONO_B, int(70 * s)), ink)
    put_right(d, W_ - int(260 * s), int(290 * s), "QTY 1", font(MONO_B, int(70 * s)), ink)
    d.rectangle((int(150 * s), int(390 * s), W_ - int(150 * s), int(402 * s)), fill=ink)
    # huge SHIP / IT
    f1 = fit(ANTON, "SHIP", int(2500 * s), int(1250 * s))
    put_center(d, int(1030 * s), "SHIP", f1, ink, W_)
    f2 = fit(ANTON, "IT", int(1400 * s), int(1150 * s))
    put_center(d, int(2070 * s), "IT", f2, ink, W_)
    d.rectangle((int(150 * s), int(2640 * s), W_ - int(150 * s), int(2656 * s)), fill=ink)
    # details
    put_left(d, int(260 * s), int(2780 * s), "PAID IN USDC ON BASE", font(MONO_B, int(92 * s)), ink)
    put_left(d, int(260 * s), int(2950 * s), "FROM  YOUR AGENT", font(MONO, int(76 * s)), ink)
    put_left(d, int(260 * s), int(3070 * s), "TO    THE REAL WORLD", font(MONO, int(76 * s)), ink)
    put_left(d, int(260 * s), int(3190 * s), "SERVICE  PRINT ON DEMAND", font(MONO, int(76 * s)), ink)
    barcode(d, int(260 * s), int(3330 * s), int(1020 * s), int(150 * s), ink, seed=9)
    put_right(d, W_ - int(260 * s), int(3410 * s), "402-GOODS-002", font(MONO_B, int(72 * s)), ink)
    # marker accent (right aligned, inside label)
    fm = font(MARKER, int(128 * s))
    note_txt = "no cart, no card"
    nb = d.textbbox((0, 0), note_txt, font=fm)
    nw, nh = nb[2] - nb[0], nb[3] - nb[1]
    nx = W_ - int(270 * s) - nw
    ny = int(3150 * s) - nh // 2
    d.text((nx - nb[0], ny - nb[1]), note_txt, font=fm, fill=ink)
    return grain(img, 0.12, seed=12)


def art_human_loop(ink, W_=W, H_=H):
    img = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    s = W_ / 3000.0
    cx, cy = W_ // 2, int(1880 * s)
    # outer ring
    R1 = int(1420 * s)
    d.ellipse((cx - R1, cy - R1, cx + R1, cy + R1), outline=ink, width=max(8, int(14 * s)))
    # circular text
    on_arc(img, "HUMAN IN THE LOOP", font(ARCHIVO, int(188 * s)), (cx, cy), int(1200 * s), -58, 58, ink, int(26 * s))
    on_arc(img, "AUTOMATE THE REST", font(ARCHIVO, int(152 * s)), (cx, cy), int(1210 * s), 128, 232, ink, int(24 * s))
    d = ImageDraw.Draw(img)
    # stars at sides
    for a in (-90 + 0, ):
        pass
    # loop arrow (almost full circle)
    R2 = int(880 * s)
    draw_arc_arrow(d, (cx, cy), R2, start_deg=-70, end_deg=215, width=max(10, int(54 * s)), fill=ink, arrow_size=int(150 * s))
    # inner text
    put_center(d, cy - int(310 * s), "HUMAN", fit(ANTON, "HUMAN", int(1080 * s), int(420 * s)), ink, W_)
    tracked_center(d, cy - int(15 * s), "IN THE", font(MONO_B, int(120 * s)), ink, int(26 * s), W_)
    put_center(d, cy + int(300 * s), "LOOP", fit(ANTON, "LOOP", int(1040 * s), int(470 * s)), ink, W_)
    tracked_center(d, int(3500 * s), "402 GOODS · HUMAN-IN-THE-LOOP", font(MONO_B, int(58 * s)), ink, int(6 * s), W_)
    return grain(img, 0.12, seed=13)


def art_pipeline(ink, W_=W, H_=H):
    img = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    s = W_ / 3000.0
    tracked_center(d, int(200 * s), "THE AGENT-COMMERCE PIPELINE", font(MONO_B, int(70 * s)), ink, int(12 * s), W_)
    d.rectangle((int(170 * s), int(300 * s), W_ - int(170 * s), int(312 * s)), fill=ink)
    rows = [("01", "PROMPT"), ("02", "PAY IN USDC"), ("03", "PRINT ON DEMAND"), ("04", "SHIP WORLDWIDE")]
    y = int(520 * s)
    rowh = int(735 * s)
    for i, (num, label) in enumerate(rows):
        fnum = font(MONO_B, int(110 * s))
        put_left(d, int(180 * s), y + int(70 * s), num, fnum, ink)
        f = fit(ANTON, label, int(2300 * s), int(420 * s))
        put_left(d, int(470 * s), y + int(300 * s), label, f, ink)
        if i < len(rows) - 1:
            d.rectangle((int(170 * s), y + rowh - int(30 * s), W_ - int(170 * s), y + rowh - int(20 * s)), fill=ink)
        y += rowh
    tracked_center(d, int(3620 * s), "NO CART · NO ACCOUNT · NO CARD", font(MONO_B, int(66 * s)), ink, int(8 * s), W_)
    return grain(img, 0.12, seed=14)


ART_FUNCS = {"402": art_402, "ship-it": art_ship_it, "human-loop": art_human_loop, "pipeline": art_pipeline}


def fit_center(src, Wt, Ht):
    im = Image.open(src).convert("RGBA")
    sc = min(Wt / im.width, Ht / im.height)
    im2 = im.resize((int(im.width * sc), int(im.height * sc)), Image.LANCZOS)
    out = Image.new("RGBA", (Wt, Ht), (0, 0, 0, 0))
    out.alpha_composite(im2, ((Wt - im2.width) // 2, (Ht - im2.height) // 2))
    return out


def wide_art(slug, ink, W_, H_):
    img = Image.new("RGBA", (W_, H_), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    k = H_ / 1971.0
    def F(path, size): return font(path, int(size * k))
    if slug == "402":
        d.rounded_rectangle((int(70*k), int(70*k), W_ - int(70*k), H_ - int(70*k)), radius=int(60*k), outline=ink, width=max(8, int(14*k)))
        put_left(d, int(150*k), int(180*k), "402 GOODS", F(MONO_B, 66), ink)
        put_right(d, W_ - int(150*k), int(180*k), "HTTP / 402", F(MONO_B, 66), ink)
        f = fit(ANTON, "402", int(1100*k), int(760*k)); put_left(d, int(180*k), H_ // 2, "402", f, ink)
        f2 = fit(ARCHIVO, "PAYMENT", int(1450*k), int(240*k)); put_left(d, int(1340*k), H_ // 2 - int(190*k), "PAYMENT", f2, ink)
        f3 = fit(ARCHIVO, "REQUIRED", int(1450*k), int(240*k)); put_left(d, int(1340*k), H_ // 2 + int(190*k), "REQUIRED", f3, ink)
    elif slug == "ship-it":
        d.rounded_rectangle((int(70*k), int(70*k), W_ - int(70*k), H_ - int(70*k)), radius=int(60*k), outline=ink, width=max(8, int(14*k)))
        put_left(d, int(150*k), int(180*k), "SHIPPING LABEL", F(MONO_B, 66), ink); put_right(d, W_ - int(150*k), int(180*k), "QTY 1", F(MONO_B, 66), ink)
        f = fit(ANTON, "SHIP IT", int(2500*k), int(820*k)); put_center(d, int(860*k), "SHIP IT", f, ink, W_)
        tracked_center(d, int(1480*k), "PAID IN USDC ON BASE · PRINTED ON DEMAND", F(MONO_B, 62), ink, int(6*k), W_)
    elif slug == "human-loop":
        cx, cy = W_ // 2, int(990*k)
        on_arc(img, "HUMAN IN THE LOOP · AUTOMATE THE REST", F(ARCHIVO, 115), (cx, cy), int(820*k), -75, 75, ink, int(12*k))
        d = ImageDraw.Draw(img)
        draw_arc_arrow(d, (cx, cy), int(600*k), start_deg=-60, end_deg=220, width=max(10, int(46*k)), fill=ink, arrow_size=int(120*k))
        put_center(d, cy, "HITL", fit(ANTON, "HITL", int(820*k), int(520*k)), ink, W_)
    else:
        tracked_center(d, int(250*k), "THE AGENT-COMMERCE PIPELINE", F(MONO_B, 60), ink, int(10*k), W_)
        f1 = fit(ANTON, "PROMPT → PAY", int(2500*k), int(520*k)); put_center(d, int(820*k), "PROMPT → PAY", f1, ink, W_)
        f2 = fit(ANTON, "PRINT → SHIP", int(2500*k), int(520*k)); put_center(d, int(1300*k), "PRINT → SHIP", f2, ink, W_)
        tracked_center(d, int(1740*k), "NO CART · NO ACCOUNT · NO CARD", F(MONO_B, 56), ink, int(6*k), W_)
    tracked_center(d, H_ - int(115 * k), "402 GOODS · USDC ON BASE", F(MONO_B, 44), ink, int(4*k), W_)
    return grain(img, 0.10, seed=hash(slug) % 1000)


def render_poster(slug, index):
    white = Image.open(DESIGNS / f"{slug}-white.png").convert("RGBA")
    bg = Image.new("RGBA", (3000, 3000), DARK)
    max_h = 2300; sc = min(1.0, max_h / white.height)
    art = white.resize((int(white.width * sc), int(white.height * sc)), Image.LANCZOS)
    bg.alpha_composite(art, ((3000 - art.width) // 2, 340))
    d = ImageDraw.Draw(bg)
    d.rounded_rectangle((64, 64, 3000 - 64, 3000 - 64), radius=48, outline=LIME, width=12)
    put_left(d, 140, 128, "402 GOODS", font(MONO_B, 64), LIME)
    put_right(d, 3000 - 140, 128, f"DROP 02 / PRINT {index:03d}", font(MONO_B, 56), PAPER)
    put_left(d, 140, 3000 - 180, "PRINTED ON DEMAND", font(MONO, 52), PAPER)
    put_right(d, 3000 - 140, 3000 - 180, "USDC ON BASE", font(MONO_B, 52), LIME)
    return bg.convert("RGB")


def generate_artifacts():
    for slug in SLUGS:
        for ink_name, ink in (("white", WHITE), ("black", BLACK)):
            master = ART_FUNCS[slug](ink)
            master.save(DESIGNS / f"{slug}-{ink_name}.png", optimize=True)
            src = DESIGNS / f"{slug}-{ink_name}.png"
            fit_center(src, 3000, 3000).save(DESIGNS / f"{slug}-square-{ink_name}.png", optimize=True)
            # tall 0.64: fit width, center vertically
            im = Image.open(src).convert("RGBA"); tall = Image.new("RGBA", (3000, 4688), (0, 0, 0, 0)); tall.alpha_composite(im, (0, (4688 - im.height) // 2)); tall.save(DESIGNS / f"{slug}-sweat-{ink_name}.png", optimize=True)
            wide_art(slug, ink, 3000, 1971).save(DESIGNS / f"{slug}-tumbler-{ink_name}.png", optimize=True)
            wide_art(slug, ink, 3000, 2486).save(DESIGNS / f"{slug}-bottle-{ink_name}.png", optimize=True)
        render_poster(slug, SLUGS.index(slug) + 1).save(DESIGNS / f"{slug}-poster.png", optimize=True)
        print("v2 art", slug)


if __name__ == "__main__":
    generate_artifacts()
