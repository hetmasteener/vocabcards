#!/usr/bin/env python3
"""
Back up original PNGs to images_orig/, then convert images/ to
resized WebP (max 800px wide, quality 85).

Restartable: skips PNGs already backed up + converted.
Resilient: logs bad files and continues.
"""

import shutil
from pathlib import Path
from PIL import Image, UnidentifiedImageError

base = Path(__file__).parent
src_dir  = base / "images"
orig_dir = base / "images_orig"

orig_dir.mkdir(exist_ok=True)

pngs = sorted(src_dir.glob("*.png"))
print(f"Found {len(pngs)} PNG files\n")

total_before = 0
total_after  = 0
skipped      = []
failed       = []

for png in pngs:
    webp = png.with_suffix(".webp")

    # Already done — webp exists and original is backed up
    if webp.exists() and (orig_dir / png.name).exists():
        print(f"  [skip] {png.name}")
        continue

    # Back up original
    dest_orig = orig_dir / png.name
    if not dest_orig.exists():
        shutil.copy2(png, dest_orig)

    before = png.stat().st_size
    total_before += before

    try:
        with Image.open(png) as img:
            w, h = img.size
            if w > 800:
                img = img.resize((800, int(h * 800 / w)), Image.LANCZOS)
            img.save(webp, "WEBP", quality=85)
    except (UnidentifiedImageError, Exception) as e:
        print(f"  [FAIL] {png.name}: {e}")
        failed.append(png.name)
        total_before -= before  # don't count it
        continue

    after = webp.stat().st_size
    total_after += after
    saving = (1 - after / before) * 100
    print(f"  {png.stem:35s} {before/1024:6.0f}KB → {after/1024:5.0f}KB  ({saving:.0f}% smaller)")

    png.unlink()

print(f"\nTotal: {total_before/1024**2:.1f} MB → {total_after/1024**2:.1f} MB", end="")
if total_before:
    print(f"  ({(1 - total_after/total_before)*100:.0f}% reduction)")
else:
    print()

if failed:
    print(f"\nFailed ({len(failed)}):")
    for f in failed:
        print(f"  {f}")

print(f"\nOriginals saved to: {orig_dir}")
