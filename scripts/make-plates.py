"""Cut round 'plate from above' images out of the restaurant photos.
Usage: python scripts/make-plates.py <source images dir> <output dir>
A source starting with "photos/" is read from scripts/photos instead
(photos that are not in the old site)."""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter

SRC, OUT = sys.argv[1], sys.argv[2]
SIZE = 640
# output file: (source, centre x, centre y, radius) in source pixels
PLATES = {
    "dish-01.webp": ("zitoun.png", 930, 334, 334),
    "dish-02.webp": ("entrer1.png", 751, 440, 180),
    "dish-03.webp": ("menu-tagine.png", 510, 727, 510),
    "dish-04.webp": ("bardor.png", 255, 238, 206),
    "dish-05.webp": ("fishtoos.png", 540, 620, 520),
    "dish-06.webp": ("saint.png", 259, 300, 259),
    "dish-07.webp": ("tea.png", 266, 249, 185),
    "dish-08.webp": ("swi.png", 505, 300, 247),
    "dish-09.webp": ("menu-fish.png", 288, 195, 160),
    "dish-10.webp": ("va.png", 380, 335, 290),
    "dish-11.webp": ("photos/jus-maison.webp", 545, 700, 360),
}
HERE = os.path.dirname(os.path.abspath(__file__))

for out, (src, cx, cy, r) in PLATES.items():
    path = os.path.join(HERE, src) if src.startswith("photos/") else f"{SRC}/{src}"
    im = Image.open(path).convert("RGB")
    box = (cx - r, cy - r, cx + r, cy + r)
    crop = im.crop(box).resize((SIZE, SIZE), Image.Resampling.LANCZOS)
    # soft round edge, drawn large then shrunk for clean antialiasing
    mask = Image.new("L", (SIZE * 4, SIZE * 4), 0)
    ImageDraw.Draw(mask).ellipse((4, 4, SIZE * 4 - 4, SIZE * 4 - 4), fill=255)
    mask = mask.resize((SIZE, SIZE), Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(0.6))
    crop.putalpha(mask)
    crop.save(f"{OUT}/{out}", "WEBP", quality=84, method=6)
    print(out, src)
