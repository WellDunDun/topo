# /// script
# requires-python = ">=3.12"
# dependencies = ["pillow==12.1.1"]
# ///

"""Render the Fine-Tune Along browser and app icons."""

from pathlib import Path

from PIL import Image, ImageDraw

PUBLIC = Path(__file__).resolve().parents[2] / "public"
GRID = 96
SCALE = 8
SIZE = GRID * SCALE
IVORY = "#f4eee1"
ACCENT = "#cfaa72"
CHARCOAL = "#101112"


def monogram():
    mark = Image.new("RGBA", (SIZE, SIZE))
    draw = ImageDraw.Draw(mark)
    draw.rectangle((24 * SCALE, 19 * SCALE, 37 * SCALE, 77 * SCALE), fill=IVORY)
    draw.rectangle((24 * SCALE, 19 * SCALE, 73 * SCALE, 31 * SCALE), fill=IVORY)
    draw.rectangle((24 * SCALE, 43 * SCALE, 58 * SCALE, 55 * SCALE), fill=IVORY)
    draw.rectangle((65 * SCALE, 43 * SCALE, 73 * SCALE, 55 * SCALE), fill=ACCENT)
    return mark


def square(image, size):
    return image.resize((size, size), Image.Resampling.LANCZOS)


def main():
    mark = monogram()

    app = Image.new("RGBA", mark.size, CHARCOAL)
    app.alpha_composite(mark)
    for name, size in [
        ("apple-touch-icon.png", 180),
        ("android-chrome-192x192.png", 192),
        ("android-chrome-512x512.png", 512),
    ]:
        square(app, size).save(PUBLIC / name, optimize=True)

    favicon = Image.new("RGBA", mark.size)
    ImageDraw.Draw(favicon).rounded_rectangle((0, 0, SIZE - 1, SIZE - 1), 14 * SCALE, fill=CHARCOAL)
    favicon.alpha_composite(mark)
    for size in (16, 32):
        square(favicon, size).save(PUBLIC / f"favicon-{size}x{size}.png", optimize=True)
    square(favicon, 48).save(PUBLIC / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48)])


if __name__ == "__main__":
    main()
