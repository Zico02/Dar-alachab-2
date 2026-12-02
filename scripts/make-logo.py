"""The logo for dark parts of the page: the restaurant's emblem, which is
already transparent, trimmed to its edges and made smaller.
Usage: python scripts/make-logo.py   (reads scripts/photos/logo.webp,
writes public/logo-mark.webp)"""
import os
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
im = Image.open(os.path.join(HERE, "photos", "logo.webp")).convert("RGBA")
im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
im.thumbnail((360, 360), Image.Resampling.LANCZOS)
im.save(os.path.join(os.path.dirname(HERE), "public", "logo-mark.webp"), "WEBP", quality=92, method=6)
print(im.size)
