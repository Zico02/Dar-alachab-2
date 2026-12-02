"""
Turns the illustrations in scripts/photos/stickers (drawn on white) into
transparent stickers in public/stickers.

The white is removed only where it touches the edge of the picture (a flood
fill from the border), so the white inside a drawing (an eye, a bowl's rim)
stays. The edge is softened and the white fringe taken out of the colours.

    python scripts/make-stickers.py
"""
from pathlib import Path

from PIL import Image, ImageChops, ImageDraw, ImageFilter

HERE = Path(__file__).parent
SRC = HERE / "photos" / "stickers"
OUT = HERE.parent / "public" / "stickers"
LONG = 640  # the longest side of a sticker, in pixels
LIGHT = 247  # how close to white the background is (the paper is 254-255; a silver belly is lighter than you think)


def white_mask(rgb: Image.Image, light: int = 0) -> Image.Image:
    """255 where a pixel is close to white and nearly grey, else 0."""
    r, g, b = rgb.split()
    lo = ImageChops.darker(ImageChops.darker(r, g), b)
    hi = ImageChops.lighter(ImageChops.lighter(r, g), b)
    light = lo.point(lambda v: 255 if v >= (light or LIGHT) else 0)
    grey = ImageChops.subtract(hi, lo).point(lambda v: 255 if v <= 22 else 0)
    return ImageChops.multiply(light, grey)


GAP = 11  # outline gaps narrower than this are closed while filling, so a white belly behind two fins stays
REACH = 4  # then the background reaches this far back into the closed gaps
# drawings with no white inside them can let the background into every gap
GAP_FOR = {"lotte": 3}
# drawings with a soft grey shadow round them: a lower threshold takes the shadow off too
LIGHT_FOR = {"poisson-grille": 214}


def background(mask: Image.Image, gap: int = GAP) -> Image.Image:
    """the near-white pixels connected to the border: 255 there, else 0."""
    # the drawing with its narrow gaps closed
    subject = ImageChops.invert(mask).filter(ImageFilter.MaxFilter(gap)).filter(ImageFilter.MinFilter(gap))
    outside = flood(ImageChops.multiply(mask, ImageChops.invert(subject)))
    # back into the gaps' edges, through white only
    near = outside.filter(ImageFilter.MaxFilter(2 * REACH + 1))
    return ImageChops.multiply(near, mask)


def flood(mask: Image.Image) -> Image.Image:
    """the 255 pixels of `mask` connected to the border."""
    m = mask.copy()
    w, h = m.size
    px = m.load()
    border = [(x, 0) for x in range(w)] + [(x, h - 1) for x in range(w)] + [(0, y) for y in range(h)] + [(w - 1, y) for y in range(h)]
    for p in border:
        if px[p] == 255:
            ImageDraw.floodfill(m, p, 128, thresh=0)
    return m.point(lambda v: 255 if v == 128 else 0)


def sticker(path: Path) -> Image.Image:
    rgb = Image.open(path).convert("RGB")
    bg = background(white_mask(rgb, LIGHT_FOR.get(path.stem, 0)), GAP_FOR.get(path.stem, GAP))
    # a band two pixels wide round the drawing, where the alpha fades with the whiteness
    band = ImageChops.subtract(bg.filter(ImageFilter.MaxFilter(5)), bg)
    lo = ImageChops.darker(ImageChops.darker(*rgb.split()[:2]), rgb.split()[2])
    fade = lo.point(lambda v: 255 - max(0, min(255, int((v - 150) * 255 / 105))))
    alpha = Image.new("L", rgb.size, 255)
    alpha.paste(fade, mask=band)
    alpha.paste(0, mask=bg)
    alpha = alpha.filter(ImageFilter.GaussianBlur(0.6))
    alpha.paste(0, mask=bg.filter(ImageFilter.MinFilter(3)))

    # take the white out of half-transparent edge pixels: c = (c - (1 - a) * 255) / a
    out = Image.new("RGBA", rgb.size)
    sp, ap, op = rgb.load(), alpha.load(), out.load()
    w, h = rgb.size
    for y in range(h):
        for x in range(w):
            a = ap[x, y]
            if a == 0:
                op[x, y] = (0, 0, 0, 0)
            elif a == 255:
                op[x, y] = (*sp[x, y], 255)
            else:
                f = a / 255
                op[x, y] = tuple(max(0, min(255, round((c - (1 - f) * 255) / f))) for c in sp[x, y]) + (a,)

    out = out.crop(out.getbbox())
    scale = LONG / max(out.size)
    if scale < 1:
        out = out.resize((round(out.width * scale), round(out.height * scale)), Image.Resampling.LANCZOS)
    return out


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    for path in sorted(SRC.iterdir()):
        s = sticker(path)
        dest = OUT / f"{path.stem}.webp"
        s.save(dest, "WEBP", quality=86, method=6)
        print(f"{dest.name}: {s.width}x{s.height}")


if __name__ == "__main__":
    main()
