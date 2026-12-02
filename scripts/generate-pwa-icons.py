#!/usr/bin/env python3
"""Regenerate PWA, favicon and home-screen icons from the brand mark."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/images/brand/sosme-icon-source.png"

# Fuente ya es el ícono final (cruz + fondo). Solo escalamos; maskable lleva un poco de margen.
OUTPUTS = [
    (ROOT / "public/icon.png", 512, 1.0),
    (ROOT / "public/maskable-icon.png", 512, 0.88),
    (ROOT / "public/apple-icon.png", 180, 1.0),
    (ROOT / "src/app/icon.png", 512, 1.0),
    (ROOT / "src/app/apple-icon.png", 180, 1.0),
]


def center_crop_square(image: Image.Image) -> Image.Image:
    w, h = image.size
    side = min(w, h)
    left = (w - side) // 2
    top = (h - side) // 2
    return image.crop((left, top, left + side, top + side))


def compose(mark: Image.Image, size: int, glyph_scale: float) -> Image.Image:
    square = center_crop_square(mark).convert("RGBA")
    bg = square.resize((size, size), Image.Resampling.LANCZOS)
    if glyph_scale >= 0.999:
        return bg

    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    glyph = int(size * glyph_scale)
    resized = bg.resize((glyph, glyph), Image.Resampling.LANCZOS)
    xy = (size - glyph) // 2
    canvas.paste(resized, (xy, xy), resized)
    return canvas


def write_favicons(icon_512: Image.Image) -> None:
    rgba = icon_512.convert("RGBA")
    sizes = [(16, 16), (32, 32), (48, 48)]
    icons = [rgba.resize(s, Image.Resampling.LANCZOS) for s in sizes]

    favicon_48 = ROOT / "public/favicon-48.png"
    icons[-1].save(favicon_48, optimize=True)

    ico_path = ROOT / "public/favicon.ico"
    icons[0].save(
        ico_path,
        format="ICO",
        sizes=[(s.width, s.height) for s in icons],
        append_images=icons[1:],
    )


def main() -> None:
    mark = Image.open(SOURCE)

    icon_512: Image.Image | None = None
    for path, size, glyph_scale in OUTPUTS:
        canvas = compose(mark, size, glyph_scale)
        path.parent.mkdir(parents=True, exist_ok=True)
        canvas.convert("RGB").save(path, optimize=True)
        print(f"wrote {path.relative_to(ROOT)} ({size}px, scale={glyph_scale})")
        if path.name == "icon.png" and path.parent.name == "public":
            icon_512 = canvas

    if icon_512 is None:
        icon_512 = compose(mark, 512, 1.0)
    write_favicons(icon_512)
    print("wrote public/favicon.ico, public/favicon-48.png")


if __name__ == "__main__":
    main()