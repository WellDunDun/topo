# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow==12.1.1"]
# ///

"""Render Topo's browser and app icons from its small SVG mark.

Run with uv run scripts/smol-course/brand.py. Requires rsvg-convert (librsvg).
"""

import subprocess
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parents[2] / "public"
SIZE = 768


def place_mark(tile, width):
    raster = subprocess.run(
        ["rsvg-convert", "--width", str(width), PUBLIC / "topo-mark-small.svg"],
        check=True,
        stdout=subprocess.PIPE,
    )
    with Image.open(BytesIO(raster.stdout)) as mark:
        inset = (SIZE - width) // 2
        tile.alpha_composite(mark.convert("RGBA"), (inset, inset))


def square(image, size):
    return image.resize((size, size), Image.Resampling.LANCZOS)


def main():
    app = Image.new("RGBA", (SIZE, SIZE), "black")
    place_mark(app, SIZE * 3 // 4)
    for name, size in [
        ("apple-touch-icon.png", 180),
        ("android-chrome-192x192.png", 192),
        ("android-chrome-512x512.png", 512),
    ]:
        square(app, size).save(PUBLIC / name, optimize=True)

    favicon = Image.new("RGBA", (SIZE, SIZE))
    ImageDraw.Draw(favicon).rounded_rectangle((0, 0, SIZE - 1, SIZE - 1), 112, fill="black")
    place_mark(favicon, SIZE * 7 // 8)
    for size in (16, 32):
        square(favicon, size).save(PUBLIC / f"favicon-{size}x{size}.png", optimize=True)
    square(favicon, 48).save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])


if __name__ == "__main__":
    main()
