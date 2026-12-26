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
  - Concrete Dual-Coding situational micro-story prompt tailored via
    data/themes.json (--theme vi|hi|zh|global) and ending with strict
    text-free rules.
  - Outputs 16:9 800x450 WebP (EXIF-stripped, atomic write) to images/<word>.webp
    (or images/themes/<theme>/<word>.webp when --themed-dir is passed, or a
    custom --out-dir).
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
THEMES_FILE = ROOT / "data" / "themes.json"
DEFS_FILE = ROOT / "definitions.js"
IMAGES_DIR = ROOT / "images"

TARGET_SIZE = (800, 450)
DEFAULT_MODEL = "gemini-2.5-flash-image"
DEFAULT_THEME = "vi"
TEXT_FREE_RULE = (
    "Pure visual illustration only: absolutely NO text, NO letters, NO words, "
    "NO numbers, NO shop signs, NO calligraphy, and NO watermarks anywhere in the image."
)

BUILTIN_THEMES: dict[str, dict[str, Any]] = {
    "vi": {
        "id": "vi",
        "name": "Vietnamese",
        "nativeName": "Tiếng Việt",
        "status": "active",
        "imageDir": "images/themes/vi",
        "fallbackImageDir": "images",
        "lexiconFields": {"contextSentence": "s_viet"},
        "artDirection": {
            "promptPrefix": (
                "Warm modern editorial gouache illustration set in authentic contemporary or heritage Vietnam "
                "(Hanoi shophouses and architecture studios, Saigon bookshop cafés and tech offices, "
                "Hoi An stone courtyards, Hue timber pavilions, Bat Trang ceramic workshops, or Mekong riverfronts), "
                "showing a concrete human or physical cause-and-effect micro-story"
            ),
            "palette": {
                "positive": "warm inviting daylight, lacquer terracotta, sage-jade, sunlit sandstone, and parchment tones",
                "negative": "dramatic overcast slate, warm amber lantern highlights, weathered timber, subtle tension (PG, non-violent)",
                "neutral": "balanced editorial daylight, warm parchment, ochre, celadon ceramic, and slate-blue palette",
            },
            "avoidPrompt": (
                "Avoid tourist clichés (no conical hats, rickshaws, street-food bowls, motorbike swarms, or fake calligraphy)."
            ),
        },
    },
    "hi": {
        "id": "hi",
        "name": "Hindi",
        "nativeName": "हिन्दी",
        "status": "preview",
        "imageDir": "images/themes/hi",
        "fallbackImageDir": "images",
        "packFile": "data/packs/hi.json",
        "lexiconFields": {"contextSentence": "sentence"},
        "artDirection": {
            "promptPrefix": (
                "Warm modern editorial gouache illustration set in dignified contemporary or heritage India "
                "(Bengaluru engineering and design studios, Delhi or Mumbai editorial workshops, Jaipur and Kutch craft ateliers, "
                "monsoon brick-and-stone verandas, or quiet university courtyards), "
                "showing a concrete human or physical cause-and-effect micro-story"
            ),
            "palette": {
                "positive": "warm sunlit sandstone, terracotta ochre, deep indigo, sage-leaf, and warm cream parchment",
                "negative": "moody monsoon slate, muted brass lamp highlights, wet basalt, restrained tension (PG, non-violent)",
                "neutral": "balanced editorial daylight, warm lime-plaster parchment, ochre, slate-blue, and teak tones",
            },
            "avoidPrompt": (
                "Avoid Bollywood melodrama and tourist clichés (no snake charmers, painted elephants, chaotic bazaar stereotypes, or postcard monuments)."
            ),
        },
    },
    "zh": {
        "id": "zh",
        "name": "Chinese",
        "nativeName": "中文",
        "status": "preview",
        "imageDir": "images/themes/zh",
        "fallbackImageDir": "images",
        "packFile": "data/packs/zh.json",
        "lexiconFields": {"contextSentence": "sentence"},
        "artDirection": {
            "promptPrefix": (
                "Warm modern editorial gouache illustration set in dignified contemporary or heritage China "
                "(Suzhou whitewashed courtyards, Shanghai or Shenzhen design and hardware studios, Jingdezhen ceramic kilns, "
                "misty mountain observatories, or quiet timber bookshops), "
                "showing a concrete human or physical cause-and-effect micro-story"
            ),
            "palette": {
                "positive": "soft morning mist, celadon jade, warm cedar timber, mineral ochre, and crisp rice-paper parchment",
                "negative": "overcast ink-slate, restrained warm lantern amber, wet grey roof tiles, subtle tension (PG, non-violent)",
                "neutral": "balanced editorial daylight, cool limestone, warm parchment, pine-slate, and terracotta clay accents",
            },
            "avoidPrompt": (
                "Avoid cliché dragon and red-lantern tropes (no neon Chinatowns, festival caricatures, scroll calligraphy, or red banners)."
            ),
        },
    },
    "global": {
        "id": "global",
        "name": "Global English",
        "nativeName": "English",
        "status": "active",
        "imageDir": "images",
        "fallbackImageDir": "images",
        "lexiconFields": {"contextSentence": "s_global"},
        "artDirection": {
            "promptPrefix": (
                "Warm modern editorial gouache illustration showing a concrete human or physical "
                "cause-and-effect micro-story"
            ),
            "palette": {
                "positive": "warm inviting daylight, terracotta and sage-jade palette",
                "negative": "dramatic overcast slate, amber lantern highlights, subtle tension (PG, non-violent)",
                "neutral": "balanced editorial daylight, warm parchment, ochre, and slate-blue palette",
            },
            "avoidPrompt": "Keep staging concrete, uncluttered, and dignified without national stereotypes.",
        },
    },
}

_print_lock = threading.Lock()


def load_themes() -> dict[str, dict[str, Any]]:
    """Load cultural theme presets from data/themes.json merged over built-in fallbacks."""
    merged: dict[str, dict[str, Any]] = {
        k: json.loads(json.dumps(v)) for k, v in BUILTIN_THEMES.items()
    }
    if not THEMES_FILE.exists():
        return merged
    try:
        raw = json.loads(THEMES_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"Warning: could not parse {THEMES_FILE.name} ({exc}); using built-in theme presets.", file=sys.stderr)
        return merged

    themes_obj = raw.get("themes") if isinstance(raw, dict) and isinstance(raw.get("themes"), dict) else raw
    if not isinstance(themes_obj, dict):
        return merged

    for tid, cfg in themes_obj.items():
        if not isinstance(tid, str) or not isinstance(cfg, dict):
            continue
        base = merged.get(tid, {})
        combined = {**base, **cfg}
        if isinstance(base.get("artDirection"), dict) and isinstance(cfg.get("artDirection"), dict):
            art = {**base["artDirection"], **cfg["artDirection"]}
            if isinstance(base["artDirection"].get("palette"), dict) and isinstance(cfg["artDirection"].get("palette"), dict):
                art["palette"] = {**base["artDirection"]["palette"], **cfg["artDirection"]["palette"]}
            combined["artDirection"] = art
        if isinstance(base.get("lexiconFields"), dict) and isinstance(cfg.get("lexiconFields"), dict):
            combined["lexiconFields"] = {**base["lexiconFields"], **cfg["lexiconFields"]}
        merged[tid] = combined
    return merged


def resolve_out_dir(
    theme_id: str,
    theme_cfg: dict[str, Any],
    out_dir_arg: str | None,
    themed_dir: bool,
) -> Path:
    """Resolve output directory based on --out-dir, --themed-dir, and theme config."""
    if out_dir_arg:
        p = Path(out_dir_arg)
        return p if p.is_absolute() else (ROOT / p)
    if themed_dir and theme_id != "global":
        rel = theme_cfg.get("imageDir") or f"images/themes/{theme_id}"
        p = Path(rel)
        return p if p.is_absolute() else (ROOT / p)
    return IMAGES_DIR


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


def load_entries(theme_cfg: dict[str, Any] | None = None) -> dict[str, dict[str, Any]]:
    """Load curated entries from data/lexicon.json (merged with any theme packFile), falling back to definitions.js."""
    entries: dict[str, dict[str, Any]] = {}
    if LEXICON_FILE.exists():
        data = json.loads(LEXICON_FILE.read_text(encoding="utf-8"))
        if isinstance(data, list):
            entries = {e["word"]: dict(e) for e in data if isinstance(e, dict) and "word" in e}
    elif DEFS_FILE.exists():
        defs = load_js_var(DEFS_FILE, "DEFINITIONS")
        entries = {w: {"word": w, "def": d or ""} for w, d in defs.items()}

    pack_rel = theme_cfg.get("packFile") if isinstance(theme_cfg, dict) else None
    if isinstance(pack_rel, str) and pack_rel.strip():
        pack_path = Path(pack_rel)
        if not pack_path.is_absolute():
            pack_path = ROOT / pack_path
        if pack_path.exists():
            try:
                pack_items = json.loads(pack_path.read_text(encoding="utf-8"))
            except (OSError, json.JSONDecodeError) as exc:
                print(f"Warning: could not parse {pack_path.name} ({exc}); falling back to lexicon.", file=sys.stderr)
                pack_items = []
            if isinstance(pack_items, list):
                for item in pack_items:
                    if isinstance(item, dict) and isinstance(item.get("word"), str):
                        word = item["word"]
                        base = entries.get(word, {"word": word})
                        merged_entry = {**base}
                        for k in ("gloss", "tip", "sentence", "sceneCaption"):
                            if item.get(k):
                                merged_entry[k] = item[k]
                        entries[word] = merged_entry
    return entries


def make_prompt(
    word: str,
    entry: dict[str, Any],
    theme_id: str = DEFAULT_THEME,
    theme_cfg: dict[str, Any] | None = None,
) -> str:
    cfg = theme_cfg or BUILTIN_THEMES.get(theme_id, BUILTIN_THEMES["global"])
    art = cfg.get("artDirection") if isinstance(cfg.get("artDirection"), dict) else {}
    lex_fields = cfg.get("lexiconFields") if isinstance(cfg.get("lexiconFields"), dict) else {}

    defn = (entry.get("def") or "").strip().rstrip(".")
    pos = (entry.get("pos") or "").strip()
    tone = (entry.get("tone") or "neutral").strip()

    ctx_key = lex_fields.get("contextSentence") or ("s_viet" if theme_id == "vi" else "s_global")
    scene_src = (entry.get(ctx_key) or entry.get("s_global") or "").strip()

    pos_tag = f" ({pos})" if pos else ""
    meaning_clause = f"{pos_tag} meaning: {defn}" if defn else pos_tag
    scene_hint = f" Grounded in this concrete situation: {scene_src}" if scene_src else ""

    default_palette = BUILTIN_THEMES["global"]["artDirection"]["palette"]
    palette = art.get("palette") if isinstance(art.get("palette"), dict) else default_palette
    mood = palette.get(tone) or palette.get("neutral") or default_palette["neutral"]

    prefix = (
        art.get("promptPrefix")
        or BUILTIN_THEMES["global"]["artDirection"]["promptPrefix"]
    ).strip()
    avoid = (art.get("avoidPrompt") or "").strip()
    avoid_clause = f" {avoid}" if avoid else ""

    return (
        f"{prefix} that vividly depicts the concept '{word}'{meaning_clause}."
        f"{scene_hint} Clear 3-beat staging (actor/setting, visible action, observable consequence). "
        f"Color direction: {mood}. 16:9 widescreen composition, crisp storybook inkwork, "
        f"restrained harmonious palette, no borders or frames.{avoid_clause} {TEXT_FREE_RULE}"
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
            if img.format != "WEBP" or img.size != TARGET_SIZE:
                return False
            img.verify()
        return True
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
    out_dir: Path,
    theme_id: str,
    theme_cfg: dict[str, Any],
) -> bool:
    prompt = make_prompt(word, entry, theme_id=theme_id, theme_cfg=theme_cfg)
    dest = out_dir / f"{word}.webp"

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
    themes = load_themes()
    theme_choices = list(themes.keys())

    parser = argparse.ArgumentParser(
        description="Optional CLI to generate text-free 16:9 800x450 WebP images with cultural theme presets."
    )
    parser.add_argument(
        "--theme",
        choices=theme_choices,
        default=DEFAULT_THEME,
        help="Cultural art-direction preset from data/themes.json (default: vi).",
    )
    parser.add_argument(
        "--out-dir",
        default=None,
        help="Explicit output directory (overrides --themed-dir; defaults to images/).",
    )
    parser.add_argument(
        "--themed-dir",
        action="store_true",
        help="Write to images/themes/<theme>/ (from data/themes.json) instead of images/ (global always uses images/).",
    )
    parser.add_argument("--words", nargs="*", help="Only generate listed headwords.")
    parser.add_argument("--limit", type=int, default=0, help="Stop after N words (0 = no limit).")
    parser.add_argument("--workers", type=int, default=4, help="Concurrent request workers (default: 4).")
    parser.add_argument("--delay", type=float, default=1.2, help="Seconds between task submissions.")
    parser.add_argument("--quality", type=int, default=85, help="WebP quality 1-100 (default: 85).")
    parser.add_argument("--force", action="store_true", help="Regenerate even if target <word>.webp already exists.")
    parser.add_argument("--dry-run", action="store_true", help="Print prompts without calling any API.")
    args = parser.parse_args()

    theme_id = args.theme
    theme_cfg = themes[theme_id]
    out_dir = resolve_out_dir(theme_id, theme_cfg, args.out_dir, args.themed_dir)

    all_words = [w.strip() for w in WORDS_FILE.read_text(encoding="utf-8").splitlines() if w.strip()]
    entries = load_entries(theme_cfg)
    selected = args.words if args.words else all_words
    todo = [w for w in selected if args.force or not is_valid_webp(out_dir / f"{w}.webp")]
    if args.limit > 0:
        todo = todo[: args.limit]

    model, endpoint = get_model_and_endpoint()
    try:
        display_out = str(out_dir.relative_to(ROOT))
    except ValueError:
        display_out = str(out_dir)
    print(
        f"Model: {model} | Theme: {theme_id} ({theme_cfg.get('name', theme_id)}) | "
        f"Out: {display_out}/ | Target: {TARGET_SIZE[0]}x{TARGET_SIZE[1]} WebP | "
        f"Queued: {len(todo)}/{len(selected)}"
    )

    if args.dry_run:
        sample = todo[:5] if todo else selected[:5]
        for w in sample:
            print(f"\n--- {w} [{theme_id}] ---\n{make_prompt(w, entries.get(w, {'word': w}), theme_id, theme_cfg)}")
        return 0

    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        print('Error: GEMINI_API_KEY not set. Run: export GEMINI_API_KEY="..."', file=sys.stderr)
        return 1

    out_dir.mkdir(parents=True, exist_ok=True)
    ok_count = 0
    with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
        futures = {}
        for i, word in enumerate(todo, 1):
            fut = pool.submit(
                process_word,
                i,
                len(todo),
                word,
                entries.get(word, {"word": word}),
                api_key,
                endpoint,
                args.quality,
                out_dir,
                theme_id,
                theme_cfg,
            )
            futures[fut] = word
            if i < len(todo) and args.delay > 0:
                time.sleep(args.delay)
        for fut in as_completed(futures):
            if fut.result():
                ok_count += 1

    print(f"\nDone: {ok_count}/{len(todo)} generated -> {display_out}/")
    print("Inspect every generated image visually for stray text before adding it to data/clean_images.json.")
    return 0 if ok_count == len(todo) else 1


if __name__ == "__main__":
    raise SystemExit(main())
