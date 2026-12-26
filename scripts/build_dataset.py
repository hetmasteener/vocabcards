#!/usr/bin/env python3
"""Build vocabcards v2.2 static JS bundles from curated lexicon shards, image waves, and theme packs.

Sources (default build):
  - words.txt                         Canonical ordered list of 1,263 NFC headwords
  - data/shards/shard_1..8.json       Optional 8 lexical shards -> data/lexicon.json
  - data/shards/clean_imgs_*.json     Optional clean image shards -> merged into data/clean_images.json
  - data/shards/vn_imgs_*.json        Optional Vietnamese-theme image shards -> merged into data/clean_images.json
  - data/shards/vn_wave*.json         Optional incremental Vietnamese wave shards -> merged into data/clean_images.json
  - data/shards/hi_imgs_*.json        Optional Hindi image caption shards -> merged into data/packs/hi.json
  - data/shards/zh_imgs_*.json        Optional Chinese image caption shards -> merged into data/packs/zh.json
  - data/lexicon.json                 Single source of truth (ordered JSON array)
  - data/clean_images.json            Verified text-free 16:9 800x450 WebP manifest
  - data/packs/hi.json                Optional 50-card Hindi cultural theme pack
  - data/packs/zh.json                Optional 50-card Chinese cultural theme pack
  - data/wordlists.json               Optional curated GRE & TOEFL exam wordlist decks
  - images/<word>.webp                Inspected live via Pillow for imgKind
  - images/themes/<theme>/<word>.webp Theme-specific 800x450 RGB WebPs -> meta.themeImgs & theme_packs.js

Outputs (written atomically via temp file + os.replace, 0644, UTF-8 no BOM, LF):
  - data/lexicon.json                 Only rewritten when merging shard_1..8.json
  - data/clean_images.json            Only rewritten when merging clean_imgs_*/vn_imgs_*/vn_wave*.json
  - data/packs/{hi,zh}.json           Only rewritten when merging {hi,zh}_imgs_*.json
  - definitions.js                    const WORDS = ...;\nconst DEFINITIONS = ...;\n
  - sentences.js                      const SENTENCES = ...;\n
  - enrichments.js                    const ENRICHMENTS = ...;\n (compact JSON)
  - theme_packs.js                    const THEME_PACKS = ...;\n (compact JSON)
  - wordlists.js                      const WORDLISTS = ...;\n (compact JSON, when data/wordlists.json exists)

Flags:
  --check           Verify emitted JS files match data/ + images/ byte-for-byte
                    without modifying any file.
  --cleanup-shards  Remove data/inputs/ and data/shards/ after a verified build.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import sys
import tempfile
import unicodedata
from pathlib import Path
from typing import Any

from PIL import Image, UnidentifiedImageError

ROOT = Path(__file__).resolve().parent.parent
WORDS_FILE = ROOT / "words.txt"
DATA_DIR = ROOT / "data"
INPUTS_DIR = DATA_DIR / "inputs"
SHARDS_DIR = DATA_DIR / "shards"
PACKS_DIR = DATA_DIR / "packs"
LEXICON_FILE = DATA_DIR / "lexicon.json"
CLEAN_IMAGES_FILE = DATA_DIR / "clean_images.json"
WORDLISTS_FILE = DATA_DIR / "wordlists.json"
IMAGES_DIR = ROOT / "images"
THEMES_IMAGES_DIR = IMAGES_DIR / "themes"

DEFINITIONS_JS = ROOT / "definitions.js"
SENTENCES_JS = ROOT / "sentences.js"
ENRICHMENTS_JS = ROOT / "enrichments.js"
THEME_PACKS_JS = ROOT / "theme_packs.js"
WORDLISTS_JS = ROOT / "wordlists.js"

LEX_SHARD_COUNT = 8
CLEAN_SIZE = (800, 450)
THEME_PACK_LANGS = ("hi", "zh")
VALID_WORDLIST_EXAMS = ("GRE", "TOEFL", "IELTS", "Academic")
WORDLIST_REQUIRED_KEYS = (
    "id",
    "name",
    "shortLabel",
    "exam",
    "description",
    "sourceTitle",
    "sourceAuthor",
    "sourceUrl",
    "totalInSource",
    "methodologyNote",
    "words",
)
WORDLIST_ID_RE = re.compile(r"^[a-z0-9][a-z0-9_-]*$")
HTTPS_URL_RE = re.compile(r"^https://[^\s/]+(?:/[^\s]*)?$")

CORE_KEYS = (
    "word",
    "pos",
    "ipa",
    "tone",
    "def",
    "collocation",
    "synonyms",
    "vi",
    "vi_tip",
    "s_global",
    "s_viet",
)
OPTIONAL_LEX_KEYS = ("ttsText", "matchForms")
BUILD_DERIVED_KEYS = ("cleanImg", "imgKind", "sceneCaption", "themeImgs")


def load_words() -> list[str]:
    if not WORDS_FILE.exists():
        raise FileNotFoundError(f"Missing {WORDS_FILE}")
    raw = WORDS_FILE.read_text(encoding="utf-8")
    words = [line.strip() for line in raw.splitlines() if line.strip()]
    if not words:
        raise ValueError("words.txt is empty")
    seen: set[str] = set()
    for idx, w in enumerate(words):
        if not unicodedata.is_normalized("NFC", w):
            raise ValueError(f"words.txt[{idx}] is not NFC-normalized: {w!r}")
        if w in seen:
            raise ValueError(f"Duplicate entry in words.txt: {w!r}")
        seen.add(w)
    return words


def load_json_strict(path: Path) -> Any:
    text = path.read_text(encoding="utf-8")
    return json.loads(text)


def atomic_write_text(path: Path, content: str) -> None:
    """Atomically write UTF-8 (no BOM) LF text via temp file + os.replace."""
    path.parent.mkdir(parents=True, exist_ok=True)
    data = content.replace("\r\n", "\n").replace("\r", "\n").encode("utf-8")
    fd, tmp_name = tempfile.mkstemp(
        dir=str(path.parent),
        prefix=f".{path.name}.",
        suffix=".tmp",
    )
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(str(tmp_path), 0o644)
        os.replace(str(tmp_path), str(path))
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def sanitize_lexicon_entry(entry: Any, idx: int) -> dict[str, Any]:
    if not isinstance(entry, dict):
        raise ValueError(f"Lexicon entry [{idx}] must be an object, got {type(entry).__name__}")
    for key in CORE_KEYS:
        if key not in entry:
            raise ValueError(f"Lexicon entry [{idx}] ({entry.get('word')!r}) missing core key {key!r}")
    for key in BUILD_DERIVED_KEYS:
        if key in entry:
            raise ValueError(
                f"Lexicon entry [{idx}] ({entry.get('word')!r}) must not contain build-derived key {key!r}; "
                "those belong only in enrichments.js"
            )
    cleaned: dict[str, Any] = {k: entry[k] for k in CORE_KEYS}
    for opt in OPTIONAL_LEX_KEYS:
        val = entry.get(opt)
        if opt == "ttsText" and isinstance(val, str) and val.strip():
            cleaned[opt] = val
        elif opt == "matchForms" and isinstance(val, list) and len(val) > 0:
            cleaned[opt] = val
        elif val is not None and val != "" and val != []:
            raise ValueError(
                f"Lexicon entry [{idx}] ({entry.get('word')!r}) has invalid optional {opt!r}: {val!r}"
            )
    extra = set(entry.keys()) - set(CORE_KEYS) - set(OPTIONAL_LEX_KEYS)
    if extra:
        raise ValueError(
            f"Lexicon entry [{idx}] ({entry.get('word')!r}) has unexpected keys: {sorted(extra)}"
        )
    return cleaned


def validate_lexicon_order(entries: Any, words: list[str], source: str) -> list[dict[str, Any]]:
    if not isinstance(entries, list):
        raise ValueError(f"{source} must be a JSON array, got {type(entries).__name__}")
    cleaned = [sanitize_lexicon_entry(e, i) for i, e in enumerate(entries)]
    lex_words = [e["word"] for e in cleaned]
    if lex_words != words:
        missing = [w for w in words if w not in set(lex_words)]
        extra = [w for w in lex_words if w not in set(words)]
        first_mismatch = None
        for i in range(min(len(words), len(lex_words))):
            if words[i] != lex_words[i]:
                first_mismatch = (i, words[i], lex_words[i])
                break
        raise ValueError(
            f"{source} word parity/order mismatch vs words.txt "
            f"(got {len(lex_words)}, expected {len(words)}, "
            f"missing={missing[:5]}, extra={extra[:5]}, first_mismatch={first_mismatch})"
        )
    return cleaned


def normalize_clean_images_manifest(raw: Any, word_set: set[str], source: str) -> dict[str, str]:
    manifest: dict[str, str] = {}
    if isinstance(raw, dict):
        for k, v in raw.items():
            if not isinstance(k, str):
                raise ValueError(f"{source} key must be string, got {k!r}")
            if k not in word_set:
                raise ValueError(f"{source} contains unknown word not in words.txt: {k!r}")
            if isinstance(v, str):
                manifest[k] = v.strip()
            elif isinstance(v, dict):
                caption = v.get("sceneCaption", "")
                if not isinstance(caption, str):
                    raise ValueError(f"{source}[{k!r}].sceneCaption must be string")
                manifest[k] = caption.strip()
            elif v is True or v is None:
                manifest[k] = ""
            else:
                raise ValueError(f"{source}[{k!r}] has unsupported value type {type(v).__name__}")
    elif isinstance(raw, list):
        for item in raw:
            if isinstance(item, str):
                if item not in word_set:
                    raise ValueError(f"{source} contains invalid word entry: {item!r}")
                manifest[item] = ""
            elif isinstance(item, dict) and isinstance(item.get("word"), str):
                w = item["word"]
                if w not in word_set:
                    raise ValueError(f"{source} contains unknown word not in words.txt: {w!r}")
                caption = item.get("sceneCaption", "")
                if not isinstance(caption, str):
                    raise ValueError(f"{source}[{w!r}].sceneCaption must be string")
                manifest[w] = caption.strip()
            else:
                raise ValueError(f"{source} contains invalid word entry: {item!r}")
    else:
        raise ValueError(f"{source} must be a JSON object or array, got {type(raw).__name__}")
    return manifest


def merge_lex_shards(words: list[str]) -> tuple[list[dict[str, Any]], bool]:
    shard_paths = [SHARDS_DIR / f"shard_{i}.json" for i in range(1, LEX_SHARD_COUNT + 1)]
    existing = [p for p in shard_paths if p.exists()]
    if not existing:
        return [], False
    if len(existing) != LEX_SHARD_COUNT:
        missing = [p.name for p in shard_paths if not p.exists()]
        raise FileNotFoundError(f"Incomplete lexical shards in {SHARDS_DIR}; missing: {missing}")

    merged: list[dict[str, Any]] = []
    for p in shard_paths:
        part = load_json_strict(p)
        if not isinstance(part, list):
            raise ValueError(f"{p} must be a JSON array")
        merged.extend(part)
    validated = validate_lexicon_order(merged, words, f"shard_1..{LEX_SHARD_COUNT}.json")
    return validated, True


def _natural_sort_key(path: Path) -> list[int | str]:
    return [int(tok) if tok.isdigit() else tok.lower() for tok in re.split(r"(\d+)", path.name)]


def merge_clean_img_shards(
    words: list[str],
    existing_clean: dict[str, str],
) -> tuple[dict[str, str], list[Path], int, int]:
    """Merge any clean_imgs_*.json, vn_imgs_*.json, and/or vn_wave*.json shards into existing_clean."""
    if not SHARDS_DIR.exists():
        return existing_clean, [], 0, 0

    clean_shards = sorted(SHARDS_DIR.glob("clean_imgs_*.json"), key=_natural_sort_key)
    vn_shards = sorted(SHARDS_DIR.glob("vn_imgs_*.json"), key=_natural_sort_key)
    vn_wave_shards = sorted(SHARDS_DIR.glob("vn_wave*.json"), key=_natural_sort_key)
    all_shards = clean_shards + vn_shards + vn_wave_shards
    if not all_shards:
        return existing_clean, [], 0, 0

    word_set = set(words)
    merged: dict[str, str] = dict(existing_clean)
    added_keys: set[str] = set()
    updated_keys: set[str] = set()

    for group_name, group_paths, allow_override in (
        ("clean_imgs", clean_shards, False),
        ("vn_imgs", vn_shards, False),
        ("vn_wave", vn_wave_shards, True),
    ):
        seen_in_group: set[str] = set()
        for p in group_paths:
            part = normalize_clean_images_manifest(load_json_strict(p), word_set, str(p))
            for k, v in part.items():
                if k in seen_in_group:
                    if not allow_override:
                        raise ValueError(f"Duplicate key {k!r} across {group_name} shards")
                    print(
                        f"NOTE: {p.name} overrides earlier {group_name} shard entry for {k!r}",
                        file=sys.stderr,
                    )
                seen_in_group.add(k)
                if k in existing_clean:
                    updated_keys.add(k)
                else:
                    added_keys.add(k)
                merged[k] = v

    # Preserve canonical words.txt order for deterministic JSON output.
    ordered = {w: merged[w] for w in words if w in merged}
    return ordered, all_shards, len(added_keys), len(updated_keys)


def verify_webp_800x450_rgb(img_path: Path) -> tuple[bool, str]:
    """Verify via Pillow that img_path is a readable 800x450 RGB WebP."""
    if not img_path.exists():
        return False, "missing"
    if img_path.stat().st_size == 0:
        return False, "0 bytes"
    try:
        with Image.open(img_path) as img:
            img.verify()
        with Image.open(img_path) as img:
            fmt = img.format
            iw, ih = img.size
            mode = img.mode
    except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
        return False, f"unreadable via Pillow: {exc}"
    if fmt != "WEBP" or (iw, ih) != CLEAN_SIZE or mode != "RGB":
        return False, f"{fmt} {iw}x{ih} mode={mode} (expected WEBP {CLEAN_SIZE[0]}x{CLEAN_SIZE[1]} RGB)"
    return True, "ok"


def discover_theme_images(word_set: set[str]) -> dict[str, dict[str, bool]]:
    """Scan images/themes/<theme>/<word>.webp and return {word: {theme: True}} for valid 800x450 RGB WebPs."""
    if not THEMES_IMAGES_DIR.is_dir():
        return {}
    by_word: dict[str, dict[str, bool]] = {}
    for theme_dir in sorted(THEMES_IMAGES_DIR.iterdir(), key=lambda p: p.name):
        if not theme_dir.is_dir() or theme_dir.name.startswith("."):
            continue
        theme_id = theme_dir.name
        for img_path in sorted(theme_dir.glob("*.webp"), key=lambda p: p.name):
            w = img_path.stem
            if w not in word_set:
                print(
                    f"WARNING: theme override {img_path.relative_to(ROOT)} does not match any headword in words.txt; skipping",
                    file=sys.stderr,
                )
                continue
            ok, reason = verify_webp_800x450_rgb(img_path)
            if not ok:
                print(
                    f"WARNING: theme override {img_path.relative_to(ROOT)} invalid ({reason}); skipping",
                    file=sys.stderr,
                )
                continue
            by_word.setdefault(w, {})[theme_id] = True
    return by_word


def discover_pack_langs() -> list[str]:
    """Return ordered list of theme pack language codes present in data/packs/."""
    if not PACKS_DIR.is_dir():
        return []
    found = {p.stem for p in PACKS_DIR.glob("*.json") if p.is_file() and not p.name.startswith(".")}
    ordered = [lang for lang in THEME_PACK_LANGS if lang in found]
    extras = sorted(found - set(ordered))
    return ordered + extras


def normalize_theme_pack(raw: Any, word_set: set[str], source: str) -> list[dict[str, Any]]:
    """Load and validate a cultural theme pack (array of objects or word-keyed object)."""
    entries_raw: list[dict[str, Any]] = []
    if isinstance(raw, list):
        for idx, item in enumerate(raw):
            if not isinstance(item, dict):
                raise ValueError(f"{source}[{idx}] must be an object, got {type(item).__name__}")
            entries_raw.append(item)
    elif isinstance(raw, dict):
        for w, item in raw.items():
            if not isinstance(w, str) or not isinstance(item, dict):
                raise ValueError(f"{source}[{w!r}] must map string word to object")
            merged = {"word": w, **item}
            entries_raw.append(merged)
    else:
        raise ValueError(f"{source} must be a JSON array or object, got {type(raw).__name__}")

    cleaned: list[dict[str, Any]] = []
    seen: set[str] = set()
    for idx, item in enumerate(entries_raw):
        w = item.get("word")
        if not isinstance(w, str) or not w:
            raise ValueError(f"{source}[{idx}] missing valid 'word'")
        if not unicodedata.is_normalized("NFC", w):
            raise ValueError(f"{source}[{idx}] word not NFC-normalized: {w!r}")
        if w not in word_set:
            raise ValueError(f"{source}[{idx}] unknown word not in words.txt: {w!r}")
        if w in seen:
            raise ValueError(f"{source} contains duplicate word: {w!r}")
        seen.add(w)

        gloss = item.get("gloss")
        if not isinstance(gloss, str) or not gloss.strip():
            raise ValueError(f"{source}[{w!r}] missing non-empty 'gloss'")
        tip = item.get("tip", "")
        if not isinstance(tip, str):
            raise ValueError(f"{source}[{w!r}].tip must be string")
        sentence = item.get("sentence")
        if not isinstance(sentence, str) or not sentence.strip():
            raise ValueError(f"{source}[{w!r}] missing non-empty 'sentence'")

        out: dict[str, Any] = {
            "word": w,
            "gloss": gloss.strip(),
            "tip": tip.strip(),
            "sentence": sentence.strip(),
        }
        if "sceneCaption" in item:
            cap = item["sceneCaption"]
            if cap is None:
                cap = ""
            if not isinstance(cap, str):
                raise ValueError(f"{source}[{w!r}].sceneCaption must be string")
            if cap.strip():
                out["sceneCaption"] = cap.strip()
        cleaned.append(out)
    return cleaned


def merge_theme_pack_img_shards(
    lang: str,
    word_set: set[str],
) -> tuple[list[dict[str, Any]] | None, list[Path], int, int, bool]:
    """Merge data/shards/<lang>_imgs_*.json into data/packs/<lang>.json (attaching/updating sceneCaption).

    Returns (entries_or_None, merged_shards, attached_count, updated_count, has_unmerged_shards).
    """
    pack_path = PACKS_DIR / f"{lang}.json"
    shards = (
        sorted(SHARDS_DIR.glob(f"{lang}_imgs_*.json"), key=_natural_sort_key)
        if SHARDS_DIR.exists()
        else []
    )
    if not pack_path.exists():
        if shards:
            print(
                f"WARNING: found {len(shards)} {lang}_imgs_*.json shard(s) in data/shards/ "
                f"but {pack_path.relative_to(ROOT)} does not exist yet; skipping merge",
                file=sys.stderr,
            )
            return None, [], 0, 0, True
        return None, [], 0, 0, False

    entries = normalize_theme_pack(load_json_strict(pack_path), word_set, str(pack_path.relative_to(ROOT)))
    if not shards:
        return entries, [], 0, 0, False

    by_word = {e["word"]: e for e in entries}
    attached = 0
    updated = 0
    changed = False
    for p in shards:
        part = normalize_clean_images_manifest(load_json_strict(p), word_set, str(p))
        for w, cap in part.items():
            if w not in by_word:
                print(
                    f"WARNING: {p.name} contains caption for {w!r}, which is not in {pack_path.relative_to(ROOT)}; skipping",
                    file=sys.stderr,
                )
                continue
            prev = (by_word[w].get("sceneCaption") or "").strip()
            if cap:
                if not prev:
                    attached += 1
                    changed = True
                elif prev != cap:
                    updated += 1
                    changed = True
                by_word[w]["sceneCaption"] = cap

    if changed:
        pack_text = json.dumps(entries, indent=2, ensure_ascii=False) + "\n"
        atomic_write_text(pack_path, pack_text)

    return entries, shards, attached, updated, False


def render_theme_packs(
    packs_by_lang: dict[str, list[dict[str, Any]]],
) -> tuple[str, dict[str, tuple[int, int]]]:
    """Compile data/packs/{hi,zh}.json + Pillow-verified images/themes/<lang>/<word>.webp into theme_packs.js."""
    compiled: dict[str, dict[str, dict[str, Any]]] = {}
    stats: dict[str, tuple[int, int]] = {}
    for lang, entries in packs_by_lang.items():
        lang_map: dict[str, dict[str, Any]] = {}
        clean_count = 0
        for entry in entries:
            w = entry["word"]
            img_path = THEMES_IMAGES_DIR / lang / f"{w}.webp"
            is_clean, reason = verify_webp_800x450_rgb(img_path)
            if is_clean:
                clean_count += 1
            else:
                print(
                    f"WARNING: theme pack {lang!r} word {w!r} image {img_path.relative_to(ROOT)} not ready ({reason}); cleanImg=false",
                    file=sys.stderr,
                )
            lang_map[w] = {
                "gloss": entry["gloss"],
                "tip": entry.get("tip", ""),
                "sentence": entry["sentence"],
                "sceneCaption": entry.get("sceneCaption", ""),
                "cleanImg": is_clean,
            }
        compiled[lang] = lang_map
        stats[lang] = (len(entries), clean_count)

    theme_packs_js = (
        f"const THEME_PACKS = {json.dumps(compiled, separators=(',', ':'), ensure_ascii=False)};\n"
    )
    return theme_packs_js, stats


def normalize_wordlists(raw: Any, word_set: set[str], source: str) -> list[dict[str, Any]]:
    """Validate data/wordlists.json against the strict exam wordlist schema."""
    if not isinstance(raw, list) or not raw:
        raise ValueError(f"{source} must be a non-empty JSON array, got {type(raw).__name__}")

    required_set = set(WORDLIST_REQUIRED_KEYS)
    cleaned: list[dict[str, Any]] = []
    seen_ids: set[str] = set()

    for idx, item in enumerate(raw):
        if not isinstance(item, dict):
            raise ValueError(f"{source}[{idx}] must be an object, got {type(item).__name__}")
        missing = [k for k in WORDLIST_REQUIRED_KEYS if k not in item]
        if missing:
            raise ValueError(f"{source}[{idx}] missing required key(s): {missing}")
        extra = sorted(set(item.keys()) - required_set)
        if extra:
            raise ValueError(f"{source}[{idx}] has unexpected key(s): {extra}")

        wl_id = item["id"]
        if not isinstance(wl_id, str) or not wl_id.strip():
            raise ValueError(f"{source}[{idx}] missing non-empty string 'id'")
        wl_id = wl_id.strip()
        if not unicodedata.is_normalized("NFC", wl_id):
            raise ValueError(f"{source}[{idx}].id is not NFC-normalized: {wl_id!r}")
        if not WORDLIST_ID_RE.match(wl_id):
            raise ValueError(f"{source}[{idx}].id has invalid slug format: {wl_id!r}")
        if wl_id in seen_ids:
            raise ValueError(f"{source} contains duplicate wordlist id: {wl_id!r}")
        seen_ids.add(wl_id)

        exam = item["exam"]
        if not isinstance(exam, str) or exam not in VALID_WORDLIST_EXAMS:
            raise ValueError(
                f"{source}[{wl_id!r}].exam must be one of {VALID_WORDLIST_EXAMS}, got {exam!r}"
            )

        str_fields: dict[str, str] = {}
        for key in ("name", "shortLabel", "description", "sourceTitle", "sourceAuthor", "methodologyNote"):
            val = item[key]
            if not isinstance(val, str) or not val.strip():
                raise ValueError(f"{source}[{wl_id!r}].{key} must be a non-empty string")
            val_clean = val.strip()
            if not unicodedata.is_normalized("NFC", val_clean):
                raise ValueError(f"{source}[{wl_id!r}].{key} is not NFC-normalized")
            str_fields[key] = val_clean

        source_url = item["sourceUrl"]
        if not isinstance(source_url, str) or not source_url.strip():
            raise ValueError(f"{source}[{wl_id!r}].sourceUrl must be a non-empty string")
        source_url = source_url.strip()
        if not HTTPS_URL_RE.match(source_url):
            raise ValueError(f"{source}[{wl_id!r}].sourceUrl must be a valid https:// URL: {source_url!r}")

        total_in_source = item["totalInSource"]
        if total_in_source is not None:
            if not isinstance(total_in_source, int) or isinstance(total_in_source, bool) or total_in_source <= 0:
                raise ValueError(
                    f"{source}[{wl_id!r}].totalInSource must be a positive integer or null, got {total_in_source!r}"
                )

        raw_words = item["words"]
        if not isinstance(raw_words, list) or not raw_words:
            raise ValueError(f"{source}[{wl_id!r}].words must be a non-empty array")
        wl_words: list[str] = []
        seen_words: set[str] = set()
        for w_idx, w in enumerate(raw_words):
            if not isinstance(w, str) or not w:
                raise ValueError(f"{source}[{wl_id!r}].words[{w_idx}] must be a non-empty string")
            if not unicodedata.is_normalized("NFC", w):
                raise ValueError(f"{source}[{wl_id!r}].words[{w_idx}] is not NFC-normalized: {w!r}")
            if w not in word_set:
                raise ValueError(f"{source}[{wl_id!r}].words[{w_idx}] unknown word not in words.txt: {w!r}")
            if w in seen_words:
                raise ValueError(f"{source}[{wl_id!r}].words contains duplicate word: {w!r}")
            seen_words.add(w)
            wl_words.append(w)

        cleaned.append(
            {
                "id": wl_id,
                "name": str_fields["name"],
                "shortLabel": str_fields["shortLabel"],
                "exam": exam,
                "description": str_fields["description"],
                "sourceTitle": str_fields["sourceTitle"],
                "sourceAuthor": str_fields["sourceAuthor"],
                "sourceUrl": source_url,
                "totalInSource": total_in_source,
                "methodologyNote": str_fields["methodologyNote"],
                "words": wl_words,
            }
        )
    return cleaned


def render_wordlists(wordlists: list[dict[str, Any]]) -> str:
    """Compile validated data/wordlists.json entries into compact wordlists.js."""
    return f"const WORDLISTS = {json.dumps(wordlists, separators=(',', ':'), ensure_ascii=False)};\n"


def inspect_image(word: str, clean_manifest: dict[str, str]) -> tuple[bool, str, str]:
    """Return (cleanImg, imgKind, sceneCaption) for words.txt headword."""
    img_path = IMAGES_DIR / f"{word}.webp"
    if not img_path.exists() or img_path.stat().st_size == 0:
        if word in clean_manifest:
            print(
                f"WARNING: {word!r} listed in clean_images.json but {img_path.name} missing or 0B",
                file=sys.stderr,
            )
        return False, "missing", ""

    try:
        with Image.open(img_path) as img:
            fmt = img.format
            w, h = img.size
    except (UnidentifiedImageError, OSError) as exc:
        print(f"WARNING: {img_path.name} unreadable via Pillow: {exc}", file=sys.stderr)
        return False, "missing", ""

    if h <= 0 or w <= 0:
        return False, "missing", ""

    if word in clean_manifest and fmt == "WEBP" and (w, h) == CLEAN_SIZE:
        return True, "clean", clean_manifest[word]

    if word in clean_manifest:
        print(
            f"WARNING: {word!r} listed in clean_images.json but {img_path.name} is {fmt} {w}x{h} "
            f"(expected WEBP {CLEAN_SIZE[0]}x{CLEAN_SIZE[1]}); marking non-clean",
            file=sys.stderr,
        )

    ratio = w / h
    if ratio >= 1.25:
        return False, "wide", ""
    if ratio >= 0.85:
        return False, "square", ""
    return False, "portrait", ""


def render_outputs(
    words: list[str],
    lexicon: list[dict[str, Any]],
    clean_manifest: dict[str, str],
    theme_images: dict[str, dict[str, bool]] | None = None,
) -> tuple[str, str, str, dict[str, int]]:
    definitions: dict[str, str] = {}
    sentences: dict[str, list[str]] = {}
    enrichments: dict[str, dict[str, Any]] = {}
    kind_counts: dict[str, int] = {"clean": 0, "wide": 0, "square": 0, "portrait": 0, "missing": 0}
    theme_lookup = theme_images or {}

    for entry in lexicon:
        w = entry["word"]
        definitions[w] = entry["def"]
        sentences[w] = [entry["s_global"], entry["s_viet"]]

        clean_img, img_kind, scene_caption = inspect_image(w, clean_manifest)
        kind_counts[img_kind] = kind_counts.get(img_kind, 0) + 1

        meta: dict[str, Any] = {
            "pos": entry["pos"],
            "ipa": entry["ipa"],
            "tone": entry["tone"],
            "collocation": entry["collocation"],
            "synonyms": entry["synonyms"],
            "vi": entry["vi"],
            "vi_tip": entry["vi_tip"],
            "cleanImg": clean_img,
            "imgKind": img_kind,
        }
        if clean_img and scene_caption:
            meta["sceneCaption"] = scene_caption
        if w in theme_lookup and theme_lookup[w]:
            meta["themeImgs"] = {t: True for t in sorted(theme_lookup[w])}
        if entry.get("ttsText"):
            meta["ttsText"] = entry["ttsText"]
        if entry.get("matchForms"):
            meta["matchForms"] = entry["matchForms"]
        enrichments[w] = meta

    definitions_js = (
        f"const WORDS = {json.dumps(words, indent=2, ensure_ascii=False)};\n"
        f"const DEFINITIONS = {json.dumps(definitions, indent=2, ensure_ascii=False)};\n"
    )
    sentences_js = (
        f"const SENTENCES = {json.dumps(sentences, indent=2, ensure_ascii=False)};\n"
    )
    enrichments_js = (
        f"const ENRICHMENTS = {json.dumps(enrichments, separators=(',', ':'), ensure_ascii=False)};\n"
    )
    return definitions_js, sentences_js, enrichments_js, kind_counts


def check_outputs(expected: dict[Path, str]) -> int:
    mismatches = 0
    for path, expected_text in expected.items():
        if not path.exists():
            print(f"[FAIL] Missing emitted file: {path.relative_to(ROOT)}", file=sys.stderr)
            mismatches += 1
            continue
        actual_bytes = path.read_bytes()
        expected_bytes = expected_text.encode("utf-8")
        if actual_bytes != expected_bytes:
            print(
                f"[FAIL] Drift detected in {path.relative_to(ROOT)} "
                f"(disk={len(actual_bytes)} B, expected={len(expected_bytes)} B)",
                file=sys.stderr,
            )
            mismatches += 1
    if mismatches:
        print("Run `python3 scripts/build_dataset.py` to regenerate.", file=sys.stderr)
        return 1
    print("[PASS] All emitted JS files match data/ + images/ byte-for-byte.")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build vocabcards v2.2 JS bundles.")
    parser.add_argument(
        "--check",
        action="store_true",
        help="Verify emitted JS files match data/ + images/ byte-for-byte without writing.",
    )
    parser.add_argument(
        "--cleanup-shards",
        action="store_true",
        help="Remove data/inputs/ and data/shards/ after a verified build.",
    )
    args = parser.parse_args()

    if args.check and args.cleanup_shards:
        parser.error("--check cannot be combined with --cleanup-shards")

    words = load_words()
    word_set = set(words)
    theme_images = discover_theme_images(word_set)

    if args.check:
        if not LEXICON_FILE.exists():
            print(f"[FAIL] Missing {LEXICON_FILE.relative_to(ROOT)}", file=sys.stderr)
            return 1
        lexicon = validate_lexicon_order(load_json_strict(LEXICON_FILE), words, str(LEXICON_FILE.relative_to(ROOT)))
        clean_manifest = (
            normalize_clean_images_manifest(load_json_strict(CLEAN_IMAGES_FILE), word_set, str(CLEAN_IMAGES_FILE.relative_to(ROOT)))
            if CLEAN_IMAGES_FILE.exists()
            else {}
        )
        defs_js, sents_js, enrich_js, kind_counts = render_outputs(words, lexicon, clean_manifest, theme_images)
        print(f"imgKind counts: {kind_counts}")
        if theme_images:
            print(f"themeImgs overrides: {len(theme_images)} word(s)")

        expected: dict[Path, str] = {
            DEFINITIONS_JS: defs_js,
            SENTENCES_JS: sents_js,
            ENRICHMENTS_JS: enrich_js,
        }

        pack_langs = discover_pack_langs()
        if pack_langs or THEME_PACKS_JS.exists():
            packs_by_lang: dict[str, list[dict[str, Any]]] = {}
            for lang in pack_langs:
                pack_path = PACKS_DIR / f"{lang}.json"
                packs_by_lang[lang] = normalize_theme_pack(
                    load_json_strict(pack_path), word_set, str(pack_path.relative_to(ROOT))
                )
            theme_packs_js, pack_stats = render_theme_packs(packs_by_lang)
            if pack_stats:
                summary = ", ".join(f"{lg}={tot} ({cln} cleanImg)" for lg, (tot, cln) in pack_stats.items())
                print(f"theme_packs counts: {summary}")
            expected[THEME_PACKS_JS] = theme_packs_js

        if WORDLISTS_FILE.exists():
            wordlists = normalize_wordlists(
                load_json_strict(WORDLISTS_FILE), word_set, str(WORDLISTS_FILE.relative_to(ROOT))
            )
            wordlists_js = render_wordlists(wordlists)
            wl_summary = ", ".join(f"{wl['id']}={len(wl['words'])}" for wl in wordlists)
            print(f"wordlists counts: {wl_summary}")
            expected[WORDLISTS_JS] = wordlists_js

        return check_outputs(expected)

    # Build mode: merge shards when present, otherwise load canonical data/*.json.
    merged_lex, used_lex_shards = merge_lex_shards(words)
    if used_lex_shards:
        lexicon = merged_lex
        lex_text = json.dumps(lexicon, indent=2, ensure_ascii=False) + "\n"
        atomic_write_text(LEXICON_FILE, lex_text)
        print(f"Merged shard_1..{LEX_SHARD_COUNT}.json -> {LEXICON_FILE.relative_to(ROOT)} ({len(lexicon)} entries)")
    else:
        if not LEXICON_FILE.exists():
            print(
                f"Error: neither data/shards/shard_1..{LEX_SHARD_COUNT}.json nor {LEXICON_FILE.relative_to(ROOT)} exists.",
                file=sys.stderr,
            )
            return 1
        lexicon = validate_lexicon_order(load_json_strict(LEXICON_FILE), words, str(LEXICON_FILE.relative_to(ROOT)))
        print(f"Loaded existing {LEXICON_FILE.relative_to(ROOT)} ({len(lexicon)} entries)")

    existing_clean: dict[str, str] = (
        normalize_clean_images_manifest(
            load_json_strict(CLEAN_IMAGES_FILE), word_set, str(CLEAN_IMAGES_FILE.relative_to(ROOT))
        )
        if CLEAN_IMAGES_FILE.exists()
        else {}
    )
    clean_manifest, merged_img_shards, added_count, updated_count = merge_clean_img_shards(words, existing_clean)
    if merged_img_shards:
        clean_text = json.dumps(clean_manifest, indent=2, ensure_ascii=False) + "\n"
        atomic_write_text(CLEAN_IMAGES_FILE, clean_text)
        shard_names = ", ".join(p.name for p in merged_img_shards)
        print(
            f"Merged [{shard_names}] into {CLEAN_IMAGES_FILE.relative_to(ROOT)} "
            f"(+{added_count} new, ~{updated_count} updated, total {len(clean_manifest)} entries)"
        )
    elif CLEAN_IMAGES_FILE.exists():
        print(f"Loaded existing {CLEAN_IMAGES_FILE.relative_to(ROOT)} ({len(clean_manifest)} entries)")
    else:
        print("No clean_imgs/vn_imgs/vn_wave shards or data/clean_images.json found; defaulting cleanImg=false")

    # Merge any {hi,zh}_imgs_*.json shards into data/packs/{hi,zh}.json and compile theme_packs.js.
    candidate_langs = list(THEME_PACK_LANGS)
    for lang in discover_pack_langs():
        if lang not in candidate_langs:
            candidate_langs.append(lang)

    packs_by_lang: dict[str, list[dict[str, Any]]] = {}
    has_unmerged_theme_shards = False
    for lang in candidate_langs:
        entries, merged_pack_shards, attached, updated, unmerged = merge_theme_pack_img_shards(lang, word_set)
        if unmerged:
            has_unmerged_theme_shards = True
        if entries is not None:
            packs_by_lang[lang] = entries
            if merged_pack_shards:
                shard_names = ", ".join(p.name for p in merged_pack_shards)
                print(
                    f"Merged [{shard_names}] into data/packs/{lang}.json "
                    f"(+{attached} attached, ~{updated} updated, total {len(entries)} entries)"
                )
            else:
                print(f"Loaded existing data/packs/{lang}.json ({len(entries)} entries)")

    wordlists: list[dict[str, Any]] | None = None
    if WORDLISTS_FILE.exists():
        wordlists = normalize_wordlists(
            load_json_strict(WORDLISTS_FILE), word_set, str(WORDLISTS_FILE.relative_to(ROOT))
        )
        print(f"Loaded existing {WORDLISTS_FILE.relative_to(ROOT)} ({len(wordlists)} deck(s))")

    defs_js, sents_js, enrich_js, kind_counts = render_outputs(words, lexicon, clean_manifest, theme_images)
    theme_packs_js, pack_stats = render_theme_packs(packs_by_lang)

    outputs: dict[Path, str] = {
        DEFINITIONS_JS: defs_js,
        SENTENCES_JS: sents_js,
        ENRICHMENTS_JS: enrich_js,
        THEME_PACKS_JS: theme_packs_js,
    }
    if wordlists is not None:
        outputs[WORDLISTS_JS] = render_wordlists(wordlists)

    for path, content in outputs.items():
        atomic_write_text(path, content)
        print(f"Wrote {path.relative_to(ROOT)} ({len(content.encode('utf-8')):,} B)")

    print(f"imgKind counts: {kind_counts}")
    if theme_images:
        print(f"themeImgs overrides: {len(theme_images)} word(s)")
    if pack_stats:
        summary = ", ".join(f"{lg}={tot} ({cln} cleanImg)" for lg, (tot, cln) in pack_stats.items())
        print(f"theme_packs counts: {summary}")
    if wordlists is not None:
        wl_summary = ", ".join(f"{wl['id']}={len(wl['words'])}" for wl in wordlists)
        print(f"wordlists counts: {wl_summary}")

    # Verify byte-for-byte before allowing shard cleanup.
    if check_outputs(outputs) != 0:
        return 1

    if args.cleanup_shards:
        if kind_counts.get("missing", 0) > 0:
            print(
                f"Refusing --cleanup-shards while {kind_counts['missing']} images are missing/unreadable.",
                file=sys.stderr,
            )
            return 1
        if has_unmerged_theme_shards:
            print(
                "Refusing --cleanup-shards while theme image shards remain unmerged (missing data/packs/<lang>.json).",
                file=sys.stderr,
            )
            return 1
        for d in (INPUTS_DIR, SHARDS_DIR):
            if d.exists():
                shutil.rmtree(d)
                print(f"Removed {d.relative_to(ROOT)}/")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
