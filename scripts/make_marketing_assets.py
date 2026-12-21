#!/usr/bin/env python3
"""Generate reusable 402 Goods marketing graphics (local, deterministic)."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
ASSETS = ROOT / "assets"
SANS_B = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
MONO_B = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono-Bold.ttf"
MONO = "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"
BG = (11, 14, 20, 255)
PANEL = (19, 24, 36, 255)
LINE = (40, 49, 68, 255)
TEXT = (244, 241, 232, 255)
MUTED = (154, 165, 184, 255)
LIME = (198, 255, 74, 255)
CYAN = (120, 220, 255, 255)


def font(path, size):
    return ImageFont.truetype(path, size)


def label(draw, xy, text, path, size, fill, tracking=0):
    x, y = xy
    f = font(path, size)
    for ch in text:
        draw.text((x, y), ch, font=f, fill=fill)
        x += draw.textlength(ch, font=f) + tracking


def make_how_it_works():
    W, H = 1200, 675
    img = Image.new("RGBA", (W, H), BG)
    d = ImageDraw.Draw(img)
    # background accent
    d.ellipse((820, -260, 1400, 320), fill=(24, 31, 44, 255))
    d.rectangle((0, 0, 16, H), fill=LIME)
    label(d, (58, 46), "402 GOODS", MONO_B, 34, LIME, 4)
    d.text((56, 96), "How it works", font=font(SANS_B, 68), fill=TEXT)
    d.text((60, 180), "Print-on-demand merch your agent can buy over HTTP.", font=font(MONO, 22), fill=MUTED)

    steps = [
        ("01", "PICK", "Tee · hoodie · poster", "Original 402 Goods drops."),
        ("02", "QUOTE", "Live all-in USD", "Product + shipping for your country."),
        ("03", "PAY", "USDC on Base", "x402 exact. Wallet signs. No account."),
        ("04", "SHIP", "Prodigi POD", "Printed on demand, tracked order."),
    ]
    x0, y0, gap, bw, bh = 58, 270, 20, 257, 270
    for i, (num, head, big, small) in enumerate(steps):
        x = x0 + i * (bw + gap)
        d.rounded_rectangle((x, y0, x + bw, y0 + bh), radius=20, fill=PANEL, outline=LINE, width=2)
        d.rounded_rectangle((x + 18, y0 + 18, x + 70, y0 + 62), radius=10, outline=LIME, width=2)
        d.text((x + 29, y0 + 25), num, font=font(MONO_B, 24), fill=LIME)
        d.text((x + 18, y0 + 88), head, font=font(SANS_B, 42), fill=TEXT)
        d.text((x + 20, y0 + 152), big, font=font(MONO_B, 20), fill=LIME)
        # wrap small text
        words = small.split()
        lines, cur = [], ""
        f = font(MONO, 17)
        for w in words:
            test = (cur + " " + w).strip()
            if d.textlength(test, font=f) > bw - 40 and cur:
                lines.append(cur); cur = w
            else:
                cur = test
        if cur: lines.append(cur)
        for j, ln in enumerate(lines[:3]):
            d.text((x + 20, y0 + 190 + j * 25), ln, font=f, fill=MUTED)
        if i < 3:
            ax = x + bw + 3
            ay = y0 + bh // 2
            d.polygon([(ax, ay - 8), (ax + 14, ay), (ax, ay + 8)], fill=LIME)

    d.line((58, 584, 1142, 584), fill=LINE, width=1)
    d.text((60, 606), "402goods · miprojt-ui.github.io/402goods", font=font(MONO_B, 22), fill=TEXT)
    d.text((900, 606), "NO ACCOUNT · NO CARD", font=font(MONO_B, 18), fill=LIME)
    img.convert("RGB").save(ASSETS / "how-it-works.png", optimize=True)


def make_promo_square():
    W = H = 1080
    img = Image.new("RGBA", (W, H), BG)
    d = ImageDraw.Draw(img)
    d.ellipse((-200, 540, 620, 1360), fill=(23, 29, 42, 255))
    d.rectangle((0, 0, W, 14), fill=LIME)
    label(d, (64, 52), "DROP 001", MONO_B, 28, LIME, 4)
    d.text((60, 112), "MERCH FOR THE", font=font(SANS_B, 68), fill=TEXT)
    d.text((60, 188), "AGENT ECONOMY", font=font(SANS_B, 68), fill=LIME)
    d.text((64, 288), "Pay in USDC on Base via x402.\nPrinted & shipped on demand.", font=font(MONO, 24), fill=MUTED, spacing=8)
    # paste black tee mockup right/bottom
    tee = Image.open(ASSETS / "mockups" / "402-tee-black.png").convert("RGBA")
    tee.thumbnail((620, 720), Image.LANCZOS)
    img.alpha_composite(tee, (W - tee.width + 10, 250))
    # bottom bar
    d.rounded_rectangle((56, 910, 730, 1014), radius=22, fill=PANEL, outline=LINE, width=2)
    d.text((82, 932), "miprojt-ui.github.io/402goods", font=font(MONO_B, 28), fill=TEXT)
    d.text((82, 970), "No account · no card · no cart", font=font(MONO, 20), fill=LIME)
    img.convert("RGB").save(ASSETS / "promo-square.png", optimize=True)


if __name__ == "__main__":
    make_how_it_works()
    make_promo_square()
    print("marketing assets generated")
