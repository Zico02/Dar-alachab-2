"""The photos of the house and the real ingredients of the kitchen.
Usage: python scripts/make-maison.py [contact-sheet.png]

Reads the restaurant's photos in scripts/photos and writes:
  public/maison/<name>.webp   the photos, for the gallery in "La maison"
  public/market/<name>.webp   round crops of single ingredients, for the
                              "Dans la cuisine" strip
With an argument, also writes every ingredient crop side by side to that
file, to check the crops by eye.
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PHOTOS = os.path.join(HERE, "photos")

# gallery photo: source, longest side in pixels
GALLERY = {
    "grill": ("grill.webp", 1200),
    "chef": ("chef-tajine.webp", 900),
    "table": ("table.webp", 1100),
    "epinards": ("epinards.webp", 900),
    "marche": ("marche.webp", 1200),
}

# ingredient: source, centre x, centre y, radius, in source pixels
MARKET = {
    "epinards": ("epinards.webp", 290, 520, 105),
    "citron": ("epinards.webp", 45, 585, 48),
    "oignons": ("marche.webp", 545, 335, 70),
    "poivrons": ("marche.webp", 360, 315, 62),
    "herbes": ("marche.webp", 95, 285, 70),
    "piments": ("grill.webp", 515, 450, 50),
    "epices": ("grill.webp", 640, 428, 40),
    "olives": ("table.webp", 578, 945, 58),
    "amandes": ("table.webp", 442, 952, 52),
    "grenade": ("table.webp", 690, 840, 55),
    "melon": ("table.webp", 495, 730, 72),
}
SIZE = 192


def round_crop(im, cx, cy, r):
    c = im.crop((cx - r, cy - r, cx + r, cy + r)).resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    m = Image.new("L", (SIZE * 4, SIZE * 4), 0)
    ImageDraw.Draw(m).ellipse((4, 4, SIZE * 4 - 4, SIZE * 4 - 4), fill=255)
    c.putalpha(m.resize((SIZE, SIZE), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(0.5)))
    return c


os.makedirs(os.path.join(ROOT, "public", "maison"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "public", "market"), exist_ok=True)

for name, (src, longest) in GALLERY.items():
    im = Image.open(os.path.join(PHOTOS, src)).convert("RGB")
    im.thumbnail((longest, longest), Image.Resampling.LANCZOS)
    im.save(os.path.join(ROOT, "public", "maison", f"{name}.webp"), "WEBP", quality=84, method=6)
    print("maison", name, im.size)

crops = []
for name, (src, cx, cy, r) in MARKET.items():
    im = Image.open(os.path.join(PHOTOS, src)).convert("RGB")
    c = round_crop(im, cx, cy, r)
    c.save(os.path.join(ROOT, "public", "market", f"{name}.webp"), "WEBP", quality=86, method=6)
    crops.append(c)
    print("market", name)

if len(sys.argv) > 1:
    sheet = Image.new("RGB", (SIZE * len(crops), SIZE), "#f4eadc")
    for i, c in enumerate(crops):
        sheet.paste(c, (i * SIZE, 0), c)
    sheet.save(sys.argv[1])
