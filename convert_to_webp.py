#!/usr/bin/env python3
"""Safely convert PNG files in images/ to stripped-EXIF WebP.

Hardening over legacy script:
  - Skips 0-byte and corrupt/unreadable PNGs cleanly BEFORE backing up to images_orig/.
  - Strips EXIF metadata when encoding WebP.
  - Supports optional center-crop to exact aspect ratio (e.g., --aspect 16:9 --width 800).
  - Writes WebP atomically via temp file + os.replace and verifies it before deleting PNG.
  - Restartable: skips PNGs that already have a valid WebP + backup.
"""
from __future__ import annotations

import argparse
import os
import shutil
import tempfile
from pathlib import Path

from PIL import Image, UnidentifiedImageError

ROOT = Path(__file__).resolve().parent


def parse_aspect(value: str | None) -> tuple[int, int] | None:
    if not value:
        return None
    parts = value.split(":")
    if len(parts) != 2:
        raise argparse.ArgumentTypeError(f"Invalid aspect ratio {value!r}; expected W:H (e.g., 16:9)")
    w, h = int(parts[0]), int(parts[1])
    if w <= 0 or h <= 0:
        raise argparse.ArgumentTypeError("Aspect ratio components must be positive integers")
    return w, h


def crop_to_aspect(img: Image.Image, aspect: tuple[int, int]) -> Image.Image:
    aw, ah = aspect
    target_ratio = aw / ah
    w, h = img.size
    ratio = w / h
    if abs(ratio - target_ratio) < 1e-3:
        return img
    if ratio > target_ratio:
        new_w = max(1, int(round(h * target_ratio)))
        left = (w - new_w) // 2
        return img.crop((left, 0, left + new_w, h))
    new_h = max(1, int(round(w / target_ratio)))
    top = (h - new_h) // 2
    return img.crop((0, top, w, top + new_h))


def strip_exif(img: Image.Image) -> Image.Image:
    """Return a pixel copy without EXIF or embedded metadata."""
    mode = "RGBA" if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info) else "RGB"
    converted = img.convert(mode)
    clean = Image.new(mode, converted.size)
    clean.paste(converted)
    return clean


def verify_image_file(path: Path) -> tuple[bool, str]:
    try:
        if path.stat().st_size == 0:
            return False, "0-byte file"
        with Image.open(path) as img:
            img.verify()
        with Image.open(path) as img:
            img.load()
        return True, ""
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        return False, str(exc)


def save_webp_atomic(img: Image.Image, dest: Path, quality: int) -> None:
    fd, tmp_name = tempfile.mkstemp(
        dir=str(dest.parent),
        prefix=f".{dest.name}.",
        suffix=".tmp",
    )
    os.close(fd)
    tmp_path = Path(tmp_name)
    try:
        img.save(tmp_path, format="WEBP", quality=quality, method=4)
        ok, err = verify_image_file(tmp_path)
        if not ok:
            raise OSError(f"Encoded WebP failed verification: {err}")
        os.chmod(str(tmp_path), 0o644)
        os.replace(str(tmp_path), str(dest))
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify, back up, and convert images/*.png to WebP.")
    parser.add_argument("--src", type=Path, default=ROOT / "images", help="Source image directory.")
    parser.add_argument("--orig", type=Path, default=ROOT / "images_orig", help="Backup directory for verified PNGs.")
    parser.add_argument("--width", type=int, default=800, help="Maximum output width in pixels (default: 800).")
    parser.add_argument("--quality", type=int, default=85, help="WebP quality 1-100 (default: 85).")
    parser.add_argument("--aspect", type=parse_aspect, default=None, help="Optional center-crop aspect ratio, e.g. 16:9.")
    parser.add_argument("--keep-png", action="store_true", help="Do not delete source PNG after conversion.")
    args = parser.parse_args()

    src_dir: Path = args.src
    orig_dir: Path = args.orig
    orig_dir.mkdir(parents=True, exist_ok=True)

    pngs = sorted(src_dir.glob("*.png"))
    print(f"Found {len(pngs)} PNG file(s) in {src_dir}\n")

    total_before = 0
    total_after = 0
    skipped: list[str] = []
    failed: list[tuple[str, str]] = []

    for png in pngs:
        webp = png.with_suffix(".webp")
        dest_orig = orig_dir / png.name

        if webp.exists() and dest_orig.exists():
            ok_webp, _ = verify_image_file(webp)
            if ok_webp:
                print(f"  [skip] {png.name}")
                skipped.append(png.name)
                continue

        ok, err = verify_image_file(png)
        if not ok:
            print(f"  [FAIL] {png.name}: {err} (not backed up, not converted)")
            failed.append((png.name, err))
            continue

        if not dest_orig.exists():
            shutil.copy2(png, dest_orig)

        before = png.stat().st_size
        try:
            with Image.open(png) as raw_img:
                img = strip_exif(raw_img)
                if args.aspect is not None:
                    img = crop_to_aspect(img, args.aspect)
                    target_w = args.width
                    target_h = max(1, int(round(target_w * args.aspect[1] / args.aspect[0])))
                    if img.size != (target_w, target_h):
                        img = img.resize((target_w, target_h), Image.LANCZOS)
                elif img.width > args.width:
                    new_h = max(1, int(round(img.height * args.width / img.width)))
                    img = img.resize((args.width, new_h), Image.LANCZOS)
                save_webp_atomic(img, webp, args.quality)
        except Exception as exc:
            print(f"  [FAIL] {png.name}: {exc}")
            failed.append((png.name, str(exc)))
            continue

        after = webp.stat().st_size
        total_before += before
        total_after += after
        saving = (1 - after / before) * 100 if before else 0.0
        print(f"  {png.stem:35s} {before / 1024:6.0f}KB -> {after / 1024:5.0f}KB  ({saving:.0f}% smaller)")

        if not args.keep_png:
            png.unlink()

    print(f"\nTotal: {total_before / 1024**2:.1f} MB -> {total_after / 1024**2:.1f} MB", end="")
    if total_before:
        print(f"  ({(1 - total_after / total_before) * 100:.0f}% reduction)")
    else:
        print()
    if skipped:
        print(f"Skipped (already converted): {len(skipped)}")
    if failed:
        print(f"Failed/corrupt ({len(failed)}):")
        for name, reason in failed:
            print(f"  - {name}: {reason}")
        return 1
    print(f"Originals saved to: {orig_dir}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
