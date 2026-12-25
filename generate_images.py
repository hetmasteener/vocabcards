#!/usr/bin/env python3
"""Optional CLI to generate clean, text-free 16:9 800x450 WebP illustrations.

NOTE:
  For Phase 1 batch upgrades of vocabcards v2.0, the built-in AI image
  generation workflow is preferred (higher visual fidelity, direct visual QA,
  no external API key required). This script is kept as a modernized, optional
  CLI fallback when running paid API batches locally.

Requirements when invoking the API (not needed for --dry-run):
  - export GEMINI_API_KEY="..."
  - Optional: export GEMINI_IMAGE_MODEL="..." (or MODEL="...") to override the
    default model ID.

Design rules:
  - NO text stamping / overlay_word() — burned-in word labels leak answers and
    violate Mayer's Redundancy Principle.
  - Concrete Dual-Coding situational micro-story prompt ending with strict
    text-free rule.
  - Outputs 16:9 800x450 WebP (EXIF-stripped, atomic write) directly to
    images/<word>.webp.
  - Resumable: skips existing valid WebP files unless --force is passed.
"""
from __future__ import annotations

import argparse
import base64
import io
import json
import os
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

from PIL import Image, UnidentifiedImageError

from export_csv import load_js_var

ROOT = Path(__file__).resolve().parent
WORDS_FILE = ROOT / "words.txt"
LEXICON_FILE = ROOT / "data" / "lexicon.json"
DEFS_FILE = ROOT / "definitions.js"
IMAGES_DIR = ROOT / "images"

TARGET_SIZE = (800, 450)
DEFAULT_MODEL = "gemini-2.5-flash-image"
TEXT_FREE_RULE = (
    "Pure visual illustration only: absolutely NO text, NO letters, NO words, "
    "NO numbers, NO signs, and NO watermarks anywhere in the image."
)

_print_lock = threading.Lock()


def get_model_and_endpoint() -> tuple[str, str]:
    model = (
        os.environ.get("GEMINI_IMAGE_MODEL")
        or os.environ.get("MODEL")
        or DEFAULT_MODEL
    ).strip()
    endpoint = (
        f"https://generativelanguage.googleapis.com/v1beta/"
        f"models/{model}:generateContent"
    )
    return model, endpoint


def load_entries() -> dict[str, dict[str, Any]]:
    """Load curated entries from data/lexicon.json, falling back to definitions.js."""
    if LEXICON_FILE.exists():
        data = json.loads(LEXICON_FILE.read_text(encoding="utf-8"))
        if isinstance(data, list):
            return {e["word"]: e for e in data if isinstance(e, dict) and "word" in e}
    if DEFS_FILE.exists():
        defs = load_js_var(DEFS_FILE, "DEFINITIONS")
        return {w: {"word": w, "def": d or ""} for w, d in defs.items()}
    return {}


def make_prompt(word: str, entry: dict[str, Any]) -> str:
    defn = (entry.get("def") or "").strip()
    pos = (entry.get("pos") or "").strip()
    tone = (entry.get("tone") or "neutral").strip()
    s_global = (entry.get("s_global") or "").strip()

    pos_tag = f" ({pos})" if pos else ""
    meaning_clause = f"{pos_tag} meaning: {defn}" if defn else pos_tag
    scene_hint = f" Grounded in this concrete situation: {s_global}" if s_global else ""
    mood_map = {
        "positive": "warm inviting daylight, terracotta and sage-jade palette",
        "negative": "dramatic overcast slate, amber lantern highlights, subtle tension (PG, non-violent)",
        "neutral": "balanced editorial daylight, warm parchment, ochre, and slate-blue palette",
    }
    mood = mood_map.get(tone, mood_map["neutral"])

    return (
        f"Warm modern editorial gouache illustration showing a concrete human or physical "
        f"cause-and-effect micro-story that vividly depicts the concept '{word}'{meaning_clause}."
        f"{scene_hint} Clear 3-beat staging (actor/setting, visible action, observable consequence). "
        f"Color direction: {mood}. 16:9 widescreen composition, crisp storybook inkwork, "
        f"restrained harmonious palette, no borders or frames. {TEXT_FREE_RULE}"
    )


def crop_and_resize_16x9(raw_bytes: bytes, target_size: tuple[int, int] = TARGET_SIZE) -> Image.Image:
    tw, th = target_size
    target_ratio = tw / th
    with Image.open(io.BytesIO(raw_bytes)) as src:
        img = src.convert("RGB")
        w, h = img.size
        ratio = w / h
        if abs(ratio - target_ratio) > 1e-3:
            if ratio > target_ratio:
                new_w = max(1, int(round(h * target_ratio)))
                left = (w - new_w) // 2
                img = img.crop((left, 0, left + new_w, h))
            else:
                new_h = max(1, int(round(w / target_ratio)))
                top = (h - new_h) // 2
                img = img.crop((0, top, w, top + new_h))
        if img.size != target_size:
            img = img.resize(target_size, Image.LANCZOS)
        clean = Image.new("RGB", img.size)
        clean.paste(img)
        return clean


def save_webp_atomic(img: Image.Image, dest: Path, quality: int = 85) -> None:
    dest.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        dir=str(dest.parent),
        prefix=f".{dest.name}.",
        suffix=".tmp",
    )
    os.close(fd)
    tmp_path = Path(tmp_name)
    try:
        img.save(tmp_path, format="WEBP", quality=quality, method=4)
        with Image.open(tmp_path) as check:
            check.verify()
        os.chmod(str(tmp_path), 0o644)
        os.replace(str(tmp_path), str(dest))
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def is_valid_webp(path: Path) -> bool:
    if not path.exists() or path.stat().st_size == 0:
        return False
    try:
        with Image.open(path) as img:
            return img.format == "WEBP" and img.size[0] > 0 and img.size[1] > 0
    except (UnidentifiedImageError, OSError):
        return False


def generate(prompt: str, api_key: str, endpoint: str) -> bytes:
    body = json.dumps({
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "responseModalities": ["IMAGE"],
            "imageConfig": {"aspectRatio": "16:9"},
        },
    }).encode("utf-8")

    req = urllib.request.Request(
        endpoint,
        data=body,
        headers={"Content-Type": "application/json", "x-goog-api-key": api_key},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=90) as resp:
        data = json.loads(resp.read().decode("utf-8"))

    parts = data["candidates"][0]["content"]["parts"]
    img_part = next(p for p in parts if "inlineData" in p)
    return base64.b64decode(img_part["inlineData"]["data"])


def process_word(
    idx: int,
    total: int,
    word: str,
    entry: dict[str, Any],
    api_key: str,
    endpoint: str,
    quality: int,
) -> bool:
    prompt = make_prompt(word, entry)
    dest = IMAGES_DIR / f"{word}.webp"

    for attempt in range(5):
        try:
            raw = generate(prompt, api_key, endpoint)
            img = crop_and_resize_16x9(raw, TARGET_SIZE)
            save_webp_atomic(img, dest, quality=quality)
            with _print_lock:
                print(f"[{idx:4}/{total}] {word:<22} OK ({dest.stat().st_size // 1024} KB)", flush=True)
            return True
        except urllib.error.HTTPError as exc:
            body = exc.read()[:300].decode(errors="replace")
            if exc.code == 429 and attempt < 4:
                wait = 30 * (attempt + 1)
                with _print_lock:
                    print(f"[{idx:4}/{total}] {word:<22} 429, wait {wait}s", flush=True)
                time.sleep(wait)
            else:
                with _print_lock:
                    print(f"[{idx:4}/{total}] {word:<22} HTTP {exc.code}: {body}", flush=True)
                return False
        except Exception as exc:
            wait = 15 * (attempt + 1)
            with _print_lock:
                print(f"[{idx:4}/{total}] {word:<22} error: {exc}", flush=True)
            if attempt < 4:
                time.sleep(wait)
            else:
                return False
    return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Optional CLI to generate text-free 16:9 800x450 WebP images.")
    parser.add_argument("--words", nargs="*", help="Only generate listed headwords.")
    parser.add_argument("--limit", type=int, default=0, help="Stop after N words (0 = no limit).")
    parser.add_argument("--workers", type=int, default=4, help="Concurrent request workers (default: 4).")
    parser.add_argument("--delay", type=float, default=1.2, help="Seconds between task submissions.")
    parser.add_argument("--quality", type=int, default=85, help="WebP quality 1-100 (default: 85).")
    parser.add_argument("--force", action="store_true", help="Regenerate even if images/<word>.webp already exists.")
    parser.add_argument("--dry-run", action="store_true", help="Print prompts without calling any API.")
    args = parser.parse_args()

    all_words = [w.strip() for w in WORDS_FILE.read_text(encoding="utf-8").splitlines() if w.strip()]
    entries = load_entries()
    selected = args.words if args.words else all_words
    todo = [w for w in selected if args.force or not is_valid_webp(IMAGES_DIR / f"{w}.webp")]
    if args.limit > 0:
        todo = todo[: args.limit]

    model, endpoint = get_model_and_endpoint()
    print(f"Model: {model} | Target: {TARGET_SIZE[0]}x{TARGET_SIZE[1]} WebP | Queued: {len(todo)}/{len(selected)}")

    if args.dry_run:
        for w in todo[:5]:
            print(f"\n--- {w} ---\n{make_prompt(w, entries.get(w, {'word': w}))}")
        return 0

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print('Error: GEMINI_API_KEY not set. Run: export GEMINI_API_KEY="..."', file=sys.stderr)
        return 1

    IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    ok_count = 0
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = {}
        for i, word in enumerate(todo, 1):
            fut = pool.submit(
                process_word, i, len(todo), word, entries.get(word, {"word": word}), api_key, endpoint, args.quality
            )
            futures[fut] = word
            if i < len(todo) and args.delay > 0:
                time.sleep(args.delay)
        for fut in as_completed(futures):
            if fut.result():
                ok_count += 1

    print(f"\nDone: {ok_count}/{len(todo)} generated -> {IMAGES_DIR}/")
    print("Inspect every generated image visually for stray text before adding it to data/clean_images.json.")
    return 0 if ok_count == len(todo) else 1


if __name__ == "__main__":
    raise SystemExit(main())
