#!/usr/bin/env python3
"""Regenerate PWA, favicon and home-screen icons from the brand mark."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "public/images/brand/sosme-icon-source.png"

# `any`: más grande en inicio (iOS usa apple-icon / icon). `maskable`: margen para recorte Android.
OUTPUTS = [
    (ROOT / "public/icon.png", 512, 0.82),
    (ROOT / "public/maskable-icon.png", 512, 0.62),
    (ROOT / "public/apple-icon.png", 180, 0.82),
    (ROOT / "src/app/icon.png", 512, 0.82),
    (ROOT / "src/app/apple-icon.png", 180, 0.82),
]


def compose(mark: Image.Image, bg_rgb: tuple[int, int, int], size: int, glyph_scale: float) -> Image.Image:
    canvas = Image.new("RGBA", (size, size), bg_rgb + (255,))
    glyph = int(size * glyph_scale)
    resized = mark.resize((glyph, glyph), Image.Resampling.LANCZOS)
    xy = (size - glyph) // 2
    canvas.paste(resized, (xy, xy), resized)
    return canvas


def write_favicons(icon_512: Image.Image) -> None:
    rgb = icon_512.convert("RGB")
    sizes = [(16, 16), (32, 32), (48, 48)]
    icons = [rgb.resize(s, Image.Resampling.LANCZOS) for s in sizes]

    favicon_48 = ROOT / "public/favicon-48.png"
    icons[-1].save(favicon_48, optimize=True)

    for path in (ROOT / "public/favicon.ico", ROOT / "src/app/favicon.ico"):
        path.parent.mkdir(parents=True, exist_ok=True)
        icons[0].save(
            path,
            format="ICO",
            sizes=[(s.width, s.height) for s in icons],
            append_images=icons[1:],
        )


def main() -> None:
    mark = Image.open(SOURCE).convert("RGBA")
    bg_rgb = mark.load()[10, 10][:3]

    icon_512: Image.Image | None = None
    for path, size, glyph_scale in OUTPUTS:
        canvas = compose(mark, bg_rgb, size, glyph_scale)
        path.parent.mkdir(parents=True, exist_ok=True)
        canvas.convert("RGB").save(path, optimize=True)
        print(f"wrote {path.relative_to(ROOT)} ({size}px, scale={glyph_scale})")
        if path.name == "icon.png" and path.parent.name == "public":
            icon_512 = canvas

    if icon_512 is None:
        icon_512 = compose(mark, bg_rgb, 512, 0.82)
    write_favicons(icon_512)
    print("wrote public/favicon.ico, src/app/favicon.ico, public/favicon-48.png")


if __name__ == "__main__":
    main()