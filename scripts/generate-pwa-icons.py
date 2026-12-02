#!/usr/bin/env python3
"""Regenerate PWA / home-screen icons from the brand logo (square mark + safe padding)."""

from __future__ import annotations

from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
# Icon-only artwork (sin wordmark). Regenerate from git history si hace falta.
SOURCE = ROOT / "public/images/brand/sosme-icon-source.png"
OUTPUTS = [
    (ROOT / "public/icon.png", 512, 0.58),
    (ROOT / "public/maskable-icon.png", 512, 0.50),
    (ROOT / "public/apple-icon.png", 180, 0.58),
    (ROOT / "src/app/icon.png", 512, 0.58),
    (ROOT / "src/app/apple-icon.png", 180, 0.58),
]


def main() -> None:
    mark = Image.open(SOURCE).convert("RGBA")
    bg_rgb = mark.load()[10, 10][:3]

    for path, size, glyph_scale in OUTPUTS:
        canvas = Image.new("RGBA", (size, size), bg_rgb + (255,))
        glyph = int(size * glyph_scale)
        resized = mark.resize((glyph, glyph), Image.Resampling.LANCZOS)
        offset = (size - glyph) // 2
        canvas.paste(resized, offset, resized)
        path.parent.mkdir(parents=True, exist_ok=True)
        canvas.convert("RGB").save(path, optimize=True)
        print(f"wrote {path.relative_to(ROOT)} ({size}px, scale={glyph_scale})")


if __name__ == "__main__":
    main()