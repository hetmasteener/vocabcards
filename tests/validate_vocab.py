#!/usr/bin/env python3
"""Automated CI validator for vocabcards v2.2 (PRD section 8.2).

Usage:
  python3 tests/validate_vocab.py          # Core dataset, image, code-safety checks
  python3 tests/validate_vocab.py --full   # Also runs build_dataset.py --check & export_csv.py smoke test

Exits 0 when all hard invariants pass (warnings do not fail), 1 otherwise.
"""
from __future__ import annotations

import argparse
import csv
import gzip
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path
from typing import Any

from PIL import Image, UnidentifiedImageError

ROOT = Path(__file__).resolve().parent.parent
WORDS_FILE = ROOT / "words.txt"
DATA_DIR = ROOT / "data"
PACKS_DIR = DATA_DIR / "packs"
LEXICON_FILE = DATA_DIR / "lexicon.json"
CLEAN_IMAGES_FILE = DATA_DIR / "clean_images.json"
THEMES_FILE = DATA_DIR / "themes.json"
WORDLISTS_FILE = DATA_DIR / "wordlists.json"
IMAGES_DIR = ROOT / "images"
THEMES_IMAGES_DIR = IMAGES_DIR / "themes"
DEFS_JS = ROOT / "definitions.js"
SENTS_JS = ROOT / "sentences.js"
ENRICH_JS = ROOT / "enrichments.js"
THEME_PACKS_JS = ROOT / "theme_packs.js"
WORDLISTS_JS = ROOT / "wordlists.js"
INDEX_HTML = ROOT / "index.html"
STYLES_CSS = ROOT / "styles.css"
APP_JS = ROOT / "app.js"
MANIFEST_FILE = ROOT / "manifest.webmanifest"
SW_JS = ROOT / "sw.js"
ICONS_DIR = ROOT / "icons"
AUDIO_WORDS_DIR = ROOT / "audio" / "words"
README_MD = ROOT / "README.md"
BUILD_SCRIPT = ROOT / "scripts" / "build_dataset.py"
EXPORT_SCRIPT = ROOT / "export_csv.py"

EXPECTED_WORD_COUNT = 1263
MIN_PHASE1_CLEAN_IMAGES = 44
CLEAN_SIZE = (800, 450)
RAW_BUDGET_BYTES = 1_200_000
GZ_BUDGET_BYTES = 360_000

REQUIRED_THEMES = ("vi", "hi", "zh", "global")
THEME_PACK_LANGS = ("hi", "zh")
VALID_THEME_STATUSES = {"active", "preview", "planned", "beta"}
VALID_WORDLIST_EXAMS = {"GRE", "TOEFL", "IELTS", "Academic"}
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
VALID_POS = {"n.", "v.", "adj.", "adv.", "prep.", "phr.", "interj."}
VALID_TONE = {"positive", "negative", "neutral"}
BUILD_DERIVED_KEYS = {"cleanImg", "imgKind", "sceneCaption", "themeImgs"}
EXPECTED_CSV_COLUMNS = [
    "Word",
    "POS",
    "IPA",
    "Connotation",
    "Definition",
    "Collocations",
    "Synonyms",
    "Vietnamese_HanViet",
    "Usage_Tip_VI",
    "Sentence_Global",
    "Sentence_Viet_Context",
]

HARD_CLICHES = [
    "phở",
    "pho",
    "bánh mì",
    "banh mi",
    "nón lá",
    "non la",
    "áo dài",
    "ao dai",
    "xích lô",
    "cyclo",
    "street-food",
    "street food",
    "egg coffee",
    "cà phê sữa đá",
    "ca phe sua da",
    "iced coffee",
    "motorbike",
    "conical hat",
    "rickshaw",
]
WARN_CLICHES = ["bamboo", "lantern", "pagoda", "lotus", "incense"]
HI_HARD_CLICHES = [
    "snake charmer",
    "painted elephant",
    "bollywood",
    "taj mahal",
    "rickshaw",
    "curry",
    "slumdog",
    "fakir",
]
HI_WARN_CLICHES = ["elephant", "bazaar", "turban"]
ZH_HARD_CLICHES = [
    "fortune cookie",
    "kung fu",
    "red dragon",
    "chinatown",
    "chop suey",
    "dim sum",
    "rickshaw",
    "red lantern",
]
ZH_WARN_CLICHES = ["dragon", "lantern", "martial arts", "emperor"]

FALSE_FRIENDS = [
    "bác sĩ",
    "khốn nạn",
    "thủ thuật",
    "biểu tình",
    "tự ái",
    "cứu cánh",
    "phong lưu",
]
NO_HAN_VIET_WORDS = {
    "goosebumps",
    "gumption",
    "bloviated",
    "slovenly",
    "finagled",
    "flummoxed",
    "humbuggery",
    "sashayed",
    "slatternly",
    "skulduggery",
    "trifling",
    "wily",
    "quibble",
}
LEGACY_PURPLE_HEXES = [
    "#0f0f1a",
    "#1a1a2e",
    "#a78bfa",
    "#ec4899",
    "#e0d7ff",
    "#c0b8d8",
    "#9d93b8",
]
PURPLE_KEYWORD_RE = re.compile(r"\b(?:purple|violet|fuchsia|magenta)\b", re.IGNORECASE)
CIA_BANNED_RE = re.compile(r"\bCIA\b", re.IGNORECASE)
CJK_RE = re.compile(r"[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]")
DEVANAGARI_RE = re.compile(r"[\u0900-\u097F]")
VI_DIACRITIC_RE = re.compile(r"[\u00C0-\u024F\u1E00-\u1EFF]")
VOWEL_NUCLEUS_RE = re.compile(
    r"(?:aɪər|aʊər|ɔɪər|eɪ|aɪ|ɔɪ|aʊ|oʊ|ɪə|ɛə|ʊə|ɑː|ɔː|ɜː|iː|uː|[aeiouæɑɔəɛɜɪʊʌ])"
)
AUTHOR_TAIL_RE = re.compile(r"\s[-–—]\s*[A-Z][A-Za-z.' ]{1,40}$")
GCIDE_RE = re.compile(r"\\|\bv\.\s*[ti]\.|\[imp\.|\bp\.\s*pr\.|\bp\.\s*p\.")
LEADING_PREFIX_RE = re.compile(r"^\(([^)]+)\)\s*")
LEMMA_FROM_PREFIX_RE = re.compile(
    r"(?:of|standard spelling:|spelling:)\s+([A-Za-zÀ-ÿ'-]+(?:\s+[A-Za-zÀ-ÿ'-]+)?)",
    re.IGNORECASE,
)


class Report:
    def __init__(self) -> None:
        self.errors: list[str] = []
        self.warnings: list[str] = []

    def fail(self, section: str, msg: str) -> None:
        self.errors.append(f"[{section}] {msg}")

    def warn(self, section: str, msg: str) -> None:
        self.warnings.append(f"[{section}] {msg}")


def is_word_boundary_char(ch: str) -> bool:
    return ch.isalnum() or ch in "_-"


def unicode_find_all(text: str, forms: list[str]) -> list[tuple[int, int, str]]:
    """Mirror JS /(?<![\\p{L}\\p{N}_-])(?:forms)(?![\\p{L}\\p{N}_-])/giu exactly."""
    ordered = sorted({f for f in forms if f}, key=len, reverse=True)
    if not ordered:
        return []
    pat = re.compile("(?:" + "|".join(re.escape(f) for f in ordered) + ")", re.IGNORECASE)
    matches: list[tuple[int, int, str]] = []
    pos = 0
    while pos <= len(text):
        m = pat.search(text, pos)
        if not m:
            break
        s, e = m.start(), m.end()
        left_ok = s == 0 or not is_word_boundary_char(text[s - 1])
        right_ok = e == len(text) or not is_word_boundary_char(text[e])
        if left_ok and right_ok:
            matches.append((s, e, m.group(0)))
            pos = e
        else:
            pos = s + 1
    return matches


def unicode_contains(text: str, terms: list[str]) -> list[str]:
    found: list[str] = []
    for t in terms:
        if unicode_find_all(text, [t]):
            found.append(t)
    return found


def ascii_fold(text: str) -> str:
    nfd = unicodedata.normalize("NFD", text)
    stripped = "".join(ch for ch in nfd if not unicodedata.combining(ch))
    return stripped.replace("đ", "d").replace("Đ", "D")


def _regular_forms_for_stem(stem: str) -> set[str]:
    out = {stem}
    if len(stem) < 4 or " " in stem or "-" in stem:
        return out
    low = stem.lower()
    # Inflections from base form.
    out.update({low + "s", low + "es", low + "ed", low + "d", low + "ing"})
    if low.endswith("e"):
        no_e = low[:-1]
        out.update({no_e + "ing", no_e + "ed", no_e + "er", no_e + "es"})
    if low.endswith("y") and len(low) > 2 and low[-2] not in "aeiou":
        base_y = low[:-1]
        out.update({base_y + "ies", base_y + "ied", base_y + "ier"})
    if (
        len(low) >= 4
        and low[-1] not in "aeiouwxy"
        and low[-2] in "aeiou"
        and low[-3] not in "aeiou"
    ):
        dbl = low + low[-1]
        out.update({dbl + "ed", dbl + "ing"})
    return out


def build_match_forms(word: str, entry: dict[str, Any]) -> list[str]:
    forms: set[str] = {word, ascii_fold(word)}
    for mf in entry.get("matchForms") or []:
        if isinstance(mf, str) and mf.strip():
            forms.add(mf.strip())
            forms.add(ascii_fold(mf.strip()))
    # Include base lemma extracted from def prefix (e.g., (past/pp. of ameliorate)).
    defn = str(entry.get("def") or "")
    pm = LEADING_PREFIX_RE.match(defn)
    if pm:
        lm = LEMMA_FROM_PREFIX_RE.search(pm.group(1))
        if lm:
            lemma = lm.group(1).strip()
            forms.update(_regular_forms_for_stem(lemma))
    # Regular inflections / base lemma strip when len >= 4.
    base_seeds = list(forms)
    for seed in base_seeds:
        if len(seed) < 4 or " " in seed:
            continue
        forms.update(_regular_forms_for_stem(seed))
        low = seed.lower()
        if low.endswith("ied") and len(low) > 4:
            forms.update(_regular_forms_for_stem(low[:-3] + "y"))
        elif low.endswith("ed") and len(low) > 4:
            forms.update(_regular_forms_for_stem(low[:-2]))
            forms.update(_regular_forms_for_stem(low[:-1]))
            if len(low) > 5 and low[-3] == low[-4]:
                forms.update(_regular_forms_for_stem(low[:-3]))
        elif low.endswith("ing") and len(low) > 5:
            stem_ing = low[:-3]
            forms.update(_regular_forms_for_stem(stem_ing))
            forms.update(_regular_forms_for_stem(stem_ing + "e"))
            if len(stem_ing) > 3 and stem_ing[-1] == stem_ing[-2]:
                forms.update(_regular_forms_for_stem(stem_ing[:-1]))
        elif low.endswith("ies") and len(low) > 4:
            forms.update(_regular_forms_for_stem(low[:-3] + "y"))
        elif low.endswith("es") and len(low) > 4:
            forms.update(_regular_forms_for_stem(low[:-2]))
            forms.update(_regular_forms_for_stem(low[:-1]))
        elif low.endswith("s") and not low.endswith(("ss", "us", "is", "os", "as")) and len(low) > 4:
            forms.update(_regular_forms_for_stem(low[:-1]))
    # Keep longest first for exact greedy replacement.
    return sorted({f for f in forms if f}, key=len, reverse=True)


def parse_strict_js_var(path: Path, varname: str, report: Report, section: str) -> Any | None:
    if not path.exists():
        report.fail(section, f"Missing {path.relative_to(ROOT)}")
        return None
    raw_bytes = path.read_bytes()
    if raw_bytes.startswith(b"\xef\xbb\xbf"):
        report.fail(section, f"{path.relative_to(ROOT)} has UTF-8 BOM (must be no BOM)")
    if b"\r\n" in raw_bytes:
        report.fail(section, f"{path.relative_to(ROOT)} has CRLF line endings (must be LF)")
    text = raw_bytes.decode("utf-8")
    m = re.search(rf"\bconst\s+{re.escape(varname)}\s*=\s*", text)
    if not m:
        report.fail(section, f"const {varname} not found in {path.relative_to(ROOT)}")
        return None
    payload = text[m.end():]
    try:
        value, _ = json.JSONDecoder().raw_decode(payload)
        return value
    except json.JSONDecodeError as exc:
        report.fail(section, f"Strict JSON parse failed for {varname} in {path.relative_to(ROOT)}: {exc}")
        return None


def brackets_balanced(text: str) -> bool:
    stack: list[str] = []
    pairs = {")": "(", "]": "["}
    for ch in text:
        if ch in "([":
            stack.append(ch)
        elif ch in ")]":
            if not stack or stack[-1] != pairs[ch]:
                return False
            stack.pop()
    return not stack


def strip_js_comments(text: str) -> str:
    """Strip // and /* */ comments while preserving string literals."""
    out: list[str] = []
    i = 0
    n = len(text)
    in_str: str | None = None
    escaped = False
    while i < n:
        ch = text[i]
        if in_str:
            out.append(ch)
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == in_str:
                in_str = None
            i += 1
            continue
        if ch in ('"', "'", "`"):
            in_str = ch
            out.append(ch)
            i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "/":
            while i < n and text[i] != "\n":
                i += 1
            continue
        if ch == "/" and i + 1 < n and text[i + 1] == "*":
            i += 2
            while i + 1 < n and not (text[i] == "*" and text[i + 1] == "/"):
                if text[i] == "\n":
                    out.append("\n")
                i += 1
            i += 2
            continue
        out.append(ch)
        i += 1
    return "".join(out)


def strip_html_comments(text: str) -> str:
    return re.sub(r"<!--.*?-->", "", text, flags=re.DOTALL)


def strip_css_comments(text: str) -> str:
    return re.sub(r"/\*.*?\*/", "", text, flags=re.DOTALL)


def count_words(sentence: str) -> int:
    tokens = [t for t in sentence.split() if any(c.isalnum() for c in t)]
    return len(tokens)


def check_meta_def(
    word: str,
    text: str,
    match_forms: list[str],
    lemma: str | None,
    *,
    is_def: bool = False,
) -> list[str]:
    hits: list[str] = []
    candidates = {word}
    candidates.update(mf for mf in match_forms if mf)
    if lemma:
        candidates.add(lemma)
    alt = "|".join(re.escape(c) for c in sorted(candidates, key=len, reverse=True))

    # 1. <word/matchForms/lemma> (literally) means
    p_means = re.compile(rf"(?<![\w-])(?:{alt})\s+(?:literally\s+)?means(?![\w-])", re.IGNORECASE)
    if p_means.search(text):
        hits.append("'<word> means'")

    # 2. ^To <w> (oneself) is to
    p_to = re.compile(r"^\s*To\s+[A-Za-zÀ-ÿ'-]+(?:\s+oneself)?\s+is\s+to(?![\w-])", re.IGNORECASE)
    if p_to.search(text):
        hits.append("'To <word> is to'")

    # 3. originally meant / literally means / is defined as / refers to / describes a|an|someone
    p_phrases = re.compile(
        r"(?<![\w-])(?:originally meant|literally means|means to|is defined as|refers to|describes (?:a|an|someone))(?![\w-])",
        re.IGNORECASE,
    )
    pm = p_phrases.search(text)
    if pm:
        hits.append(f"'{pm.group(0)}'")

    # 4. ^(A|An|The) <word/matchForms/lemma> is ...
    if not is_def:
        p_article = re.compile(
            rf"^\s*(?:A|An|The)\s+(?:{alt})\s+is\s+(?:a|an|the|someone|something|one|very|really|simply|extremely)(?![\w-])",
            re.IGNORECASE,
        )
        if p_article.search(text):
            hits.append("'A/An/The <word> is ...'")
    return hits


def check_images(words: list[str], enrichments: dict[str, Any] | None, report: Report) -> None:
    if not IMAGES_DIR.exists():
        report.fail("images", "Missing images/ directory")
        return

    files = sorted(IMAGES_DIR.iterdir(), key=lambda p: p.name)
    pngs = [p.name for p in files if p.suffix.lower() == ".png"]
    if pngs:
        report.fail("images", f"Found {len(pngs)} leftover .png file(s): {pngs[:10]}")

    non_webp = [p.name for p in files if p.is_file() and p.suffix.lower() != ".webp"]
    if non_webp:
        report.fail("images", f"Found {len(non_webp)} non-.webp file(s): {non_webp[:10]}")

    zero_byte = [p.name for p in files if p.is_file() and p.stat().st_size == 0]
    if zero_byte:
        report.fail("images", f"Found {len(zero_byte)} 0-byte image file(s): {zero_byte[:10]}")

    non_nfc = [p.name for p in files if not unicodedata.is_normalized("NFC", p.name)]
    if non_nfc:
        report.fail("images", f"Found {len(non_nfc)} non-NFC image filename(s): {non_nfc[:10]}")

    actual_names = {p.name for p in files if p.is_file()}
    expected_names = {f"{w}.webp" for w in words}
    missing = sorted(expected_names - actual_names)
    extra = sorted(actual_names - expected_names)
    if missing:
        report.fail("images", f"Missing {len(missing)} image(s): {missing[:10]}")
    if extra:
        report.fail("images", f"Extra {len(extra)} unexpected image(s): {extra[:10]}")

    clean_manifest: dict[str, str] = {}
    if not CLEAN_IMAGES_FILE.exists():
        report.fail("images", "Missing data/clean_images.json")
    else:
        try:
            raw_clean = json.loads(CLEAN_IMAGES_FILE.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            report.fail("images", f"data/clean_images.json invalid JSON: {exc}")
            raw_clean = None
        if isinstance(raw_clean, dict):
            word_set = set(words)
            for k, v in raw_clean.items():
                if k not in word_set:
                    report.fail("images", f"data/clean_images.json has unknown word {k!r}")
                    continue
                cap = v if isinstance(v, str) else (v.get("sceneCaption", "") if isinstance(v, dict) else "")
                clean_manifest[k] = cap
                if cap and count_words(cap) > 12:
                    report.warn("images", f"sceneCaption for {k!r} exceeds 12 words ({count_words(cap)})")
                elif cap and count_words(cap) > 10:
                    report.warn("images", f"sceneCaption for {k!r} exceeds 10-word target ({count_words(cap)})")
        else:
            report.fail("images", "data/clean_images.json must be a JSON object")

        if len(clean_manifest) < MIN_PHASE1_CLEAN_IMAGES:
            report.fail(
                "images",
                f"data/clean_images.json has {len(clean_manifest)} entries (Phase 1 requires >= {MIN_PHASE1_CLEAN_IMAGES})",
            )

    kind_mismatches = 0
    for w in words:
        p = IMAGES_DIR / f"{w}.webp"
        if not p.exists() or p.stat().st_size == 0:
            continue
        try:
            with Image.open(p) as img:
                img.verify()
            with Image.open(p) as img:
                fmt = img.format
                iw, ih = img.size
        except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
            report.fail("images", f"{p.name} unreadable via Pillow: {exc}")
            continue

        if fmt != "WEBP":
            report.fail("images", f"{p.name} has actual format {fmt}, expected WEBP")
            continue

        if w in clean_manifest:
            if (iw, ih) != CLEAN_SIZE:
                report.fail(
                    "images",
                    f"Clean image {p.name} is {iw}x{ih}, expected {CLEAN_SIZE[0]}x{CLEAN_SIZE[1]}",
                )
            expected_clean = True
            expected_kind = "clean"
        else:
            expected_clean = False
            ratio = iw / ih if ih else 0
            if ratio >= 1.25:
                expected_kind = "wide"
            elif ratio >= 0.85:
                expected_kind = "square"
            else:
                expected_kind = "portrait"

        if enrichments and w in enrichments:
            meta = enrichments[w]
            if meta.get("cleanImg") != expected_clean or meta.get("imgKind") != expected_kind:
                kind_mismatches += 1
                if kind_mismatches <= 10:
                    report.fail(
                        "images",
                        f"enrichments[{w!r}] has cleanImg={meta.get('cleanImg')}, imgKind={meta.get('imgKind')}; "
                        f"expected cleanImg={expected_clean}, imgKind={expected_kind} ({iw}x{ih})",
                    )
    if kind_mismatches > 10:
        report.fail("images", f"... and {kind_mismatches - 10} more imgKind/cleanImg mismatches")

    # Optional themed image overrides under images/themes/<theme>/<word>.webp
    if THEMES_IMAGES_DIR.is_dir():
        word_set = set(words)
        discovered_themes: dict[str, dict[str, bool]] = {}
        for theme_dir in sorted(THEMES_IMAGES_DIR.iterdir(), key=lambda p: p.name):
            if not theme_dir.is_dir() or theme_dir.name.startswith("."):
                continue
            theme_id = theme_dir.name
            for p in sorted(theme_dir.iterdir(), key=lambda x: x.name):
                if not p.is_file():
                    continue
                if p.suffix.lower() != ".webp":
                    report.fail("images", f"Theme override {p.relative_to(ROOT)} is not .webp")
                    continue
                if not unicodedata.is_normalized("NFC", p.name):
                    report.fail("images", f"Theme override filename not NFC: {p.relative_to(ROOT)}")
                if p.stem not in word_set:
                    report.fail("images", f"Theme override {p.relative_to(ROOT)} has unknown headword {p.stem!r}")
                    continue
                if p.stat().st_size == 0:
                    report.fail("images", f"Theme override {p.relative_to(ROOT)} is 0 bytes")
                    continue
                try:
                    with Image.open(p) as img:
                        img.verify()
                    with Image.open(p) as img:
                        fmt = img.format
                        iw, ih = img.size
                        mode = img.mode
                        has_exif = bool(img.info.get("exif")) or len(img.getexif()) > 0
                except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
                    report.fail("images", f"Theme override {p.relative_to(ROOT)} unreadable via Pillow: {exc}")
                    continue
                if fmt != "WEBP" or (iw, ih) != CLEAN_SIZE or mode != "RGB":
                    report.fail(
                        "images",
                        f"Theme override {p.relative_to(ROOT)} is {fmt} {iw}x{ih} mode={mode}, "
                        f"expected WEBP {CLEAN_SIZE[0]}x{CLEAN_SIZE[1]} RGB",
                    )
                    continue
                if has_exif:
                    report.fail(
                        "images",
                        f"Theme override {p.relative_to(ROOT)} contains EXIF metadata (expected 0 EXIF)",
                    )
                discovered_themes.setdefault(p.stem, {})[theme_id] = True

        if enrichments:
            for w in words:
                expected_t = discovered_themes.get(w)
                actual_t = enrichments.get(w, {}).get("themeImgs")
                if expected_t and actual_t != {k: True for k in sorted(expected_t)}:
                    report.fail(
                        "images",
                        f"enrichments[{w!r}].themeImgs={actual_t!r}, expected {expected_t!r}",
                    )
                elif not expected_t and actual_t:
                    report.fail(
                        "images",
                        f"enrichments[{w!r}].themeImgs={actual_t!r} present without matching files in images/themes/",
                    )


def check_themes(report: Report) -> None:
    if not THEMES_FILE.exists():
        report.fail("themes", "Missing data/themes.json")
        return
    raw_bytes = THEMES_FILE.read_bytes()
    if raw_bytes.startswith(b"\xef\xbb\xbf"):
        report.fail("themes", "data/themes.json has UTF-8 BOM (must be no BOM)")
    if b"\r\n" in raw_bytes:
        report.fail("themes", "data/themes.json has CRLF line endings (must be LF)")
    try:
        raw = json.loads(raw_bytes.decode("utf-8"))
    except json.JSONDecodeError as exc:
        report.fail("themes", f"data/themes.json invalid JSON: {exc}")
        return
    if not isinstance(raw, dict):
        report.fail("themes", f"data/themes.json must be a JSON object, got {type(raw).__name__}")
        return

    themes_map = raw.get("themes") if isinstance(raw.get("themes"), dict) else raw
    if not isinstance(themes_map, dict):
        report.fail("themes", "data/themes.json missing 'themes' object")
        return

    for tid in REQUIRED_THEMES:
        cfg = themes_map.get(tid)
        if not isinstance(cfg, dict):
            report.fail("themes", f"data/themes.json missing required theme object {tid!r}")
            continue
        if not isinstance(cfg.get("name"), str) or not cfg["name"].strip():
            report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty 'name'")
        status = cfg.get("status")
        if status not in VALID_THEME_STATUSES:
            report.fail("themes", f"data/themes.json theme {tid!r} has invalid status {status!r}")
        elif tid in ("vi", "global") and status != "active":
            report.fail("themes", f"data/themes.json theme {tid!r} must have status 'active' (got {status!r})")
        if not isinstance(cfg.get("imageDir"), str) or not cfg["imageDir"].strip():
            report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty 'imageDir'")
        if tid in ("vi", "hi", "zh"):
            if not isinstance(cfg.get("nativeName"), str) or not cfg["nativeName"].strip():
                report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty 'nativeName'")
            if not isinstance(cfg.get("bridgeLabel"), str) or not cfg["bridgeLabel"].strip():
                report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty 'bridgeLabel'")
            if not isinstance(cfg.get("exampleLabel"), str) or not cfg["exampleLabel"].strip():
                report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty 'exampleLabel'")
            if not isinstance(cfg.get("meaningLabel"), str) or not cfg["meaningLabel"].strip():
                report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty 'meaningLabel'")
            if not isinstance(cfg.get("langAttr"), str) or not cfg["langAttr"].strip():
                report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty 'langAttr'")
            pack_size = cfg.get("packSize")
            if not isinstance(pack_size, int) or isinstance(pack_size, bool) or pack_size <= 0:
                report.fail("themes", f"data/themes.json theme {tid!r} missing positive integer 'packSize'")
        art = cfg.get("artDirection")
        if not isinstance(art, dict):
            report.fail("themes", f"data/themes.json theme {tid!r} missing 'artDirection' object")
        else:
            if not isinstance(art.get("promptPrefix"), str) or not art["promptPrefix"].strip():
                report.fail("themes", f"data/themes.json theme {tid!r} missing artDirection.promptPrefix")
            rules = art.get("antiClicheRules")
            if not isinstance(rules, list) or not rules:
                report.fail("themes", f"data/themes.json theme {tid!r} missing non-empty artDirection.antiClicheRules")


def check_theme_packs(
    words: list[str],
    lexicon: list[dict[str, Any]],
    report: Report,
) -> None:
    """Validate data/packs/{hi,zh}.json, theme_packs.js, and images/themes/{hi,zh}/*.webp.

    Skips gracefully before any data/packs/{hi,zh}.json exists so early CI runs stay green;
    enforces all content, image, script, blanker, and bundle parity invariants once packs exist.
    """
    present_packs = [lang for lang in THEME_PACK_LANGS if (PACKS_DIR / f"{lang}.json").exists()]
    if not present_packs:
        if THEME_PACKS_JS.exists():
            js_packs = parse_strict_js_var(THEME_PACKS_JS, "THEME_PACKS", report, "theme-packs")
            if js_packs is not None and not isinstance(js_packs, dict):
                report.fail("theme-packs", f"theme_packs.js THEME_PACKS must be an object, got {type(js_packs).__name__}")
        return

    js_packs = parse_strict_js_var(THEME_PACKS_JS, "THEME_PACKS", report, "theme-packs")
    if js_packs is not None and not isinstance(js_packs, dict):
        report.fail("theme-packs", f"theme_packs.js THEME_PACKS must be an object, got {type(js_packs).__name__}")
        js_packs = None

    word_set = set(words)
    lex_by_word: dict[str, dict[str, Any]] = {}
    for entry in lexicon:
        if isinstance(entry, dict) and isinstance(entry.get("word"), str):
            lex_by_word[entry["word"]] = entry

    node_cases: list[dict[str, Any]] = []

    for lang in THEME_PACK_LANGS:
        pack_path = PACKS_DIR / f"{lang}.json"
        if not pack_path.exists():
            report.warn("theme-packs", f"{pack_path.relative_to(ROOT)} not present yet")
            continue

        raw_bytes = pack_path.read_bytes()
        if raw_bytes.startswith(b"\xef\xbb\xbf"):
            report.fail("theme-packs", f"{pack_path.relative_to(ROOT)} has UTF-8 BOM (must be no BOM)")
        if b"\r\n" in raw_bytes:
            report.fail("theme-packs", f"{pack_path.relative_to(ROOT)} has CRLF line endings (must be LF)")
        try:
            raw = json.loads(raw_bytes.decode("utf-8"))
        except json.JSONDecodeError as exc:
            report.fail("theme-packs", f"{pack_path.relative_to(ROOT)} invalid JSON: {exc}")
            continue

        entries: list[dict[str, Any]] = []
        if isinstance(raw, list):
            for idx, item in enumerate(raw):
                if not isinstance(item, dict):
                    report.fail("theme-packs", f"{pack_path.name}[{idx}] must be an object")
                else:
                    entries.append(item)
        elif isinstance(raw, dict):
            for k, v in raw.items():
                if not isinstance(k, str) or not isinstance(v, dict):
                    report.fail("theme-packs", f"{pack_path.name}[{k!r}] must map word string to object")
                else:
                    entries.append({"word": k, **v})
        else:
            report.fail("theme-packs", f"{pack_path.name} must be a JSON array or object")
            continue

        if not entries:
            report.fail("theme-packs", f"{pack_path.name} is empty")
            continue

        seen_words: set[str] = set()
        pack_words: list[str] = []
        js_lang_map = js_packs.get(lang) if isinstance(js_packs, dict) else None
        if isinstance(js_packs, dict) and not isinstance(js_lang_map, dict):
            report.fail("theme-packs", f"theme_packs.js missing object entry for {lang!r}")

        hard_cliches = HI_HARD_CLICHES if lang == "hi" else ZH_HARD_CLICHES
        warn_cliches = HI_WARN_CLICHES if lang == "hi" else ZH_WARN_CLICHES

        for idx, item in enumerate(entries):
            w = item.get("word")
            if not isinstance(w, str) or not w:
                report.fail("theme-packs", f"{pack_path.name}[{idx}] missing valid 'word'")
                continue
            if not unicodedata.is_normalized("NFC", w):
                report.fail("theme-packs", f"{pack_path.name}[{idx}] word not NFC: {w!r}")
            if w not in word_set:
                report.fail("theme-packs", f"{pack_path.name}: unknown word not in words.txt: {w!r}")
                continue
            if w in seen_words:
                report.fail("theme-packs", f"{pack_path.name}: duplicate word {w!r}")
                continue
            seen_words.add(w)
            pack_words.append(w)

            # Gloss script & NFC check
            gloss = item.get("gloss")
            if not isinstance(gloss, str) or not gloss.strip():
                report.fail("theme-packs", f"{lang}/{w}: missing or empty gloss")
                gloss = ""
            else:
                if not unicodedata.is_normalized("NFC", gloss):
                    report.fail("theme-packs", f"{lang}/{w}: gloss not NFC normalized")
                if lang == "hi" and not DEVANAGARI_RE.search(gloss):
                    report.fail("theme-packs", f"{lang}/{w}: Hindi gloss missing Devanagari script ({gloss!r})")
                elif lang == "zh" and not CJK_RE.search(gloss):
                    report.fail("theme-packs", f"{lang}/{w}: Chinese gloss missing CJK characters ({gloss!r})")

            # Tip check
            tip = item.get("tip", "")
            if not isinstance(tip, str):
                report.fail("theme-packs", f"{lang}/{w}: tip must be string")
                tip = ""
            elif tip and not unicodedata.is_normalized("NFC", tip):
                report.fail("theme-packs", f"{lang}/{w}: tip not NFC normalized")

            # Sentence checks: 10-32 words, NFC, target word via Unicode /giu blanker, zero meta-defs, zero cliches
            sent = item.get("sentence")
            lex_entry = lex_by_word.get(w, {"word": w})
            match_forms_raw = lex_entry.get("matchForms") or []
            defn = str(lex_entry.get("def") or "")
            lemma: str | None = None
            pm = LEADING_PREFIX_RE.match(defn)
            if pm:
                lm = LEMMA_FROM_PREFIX_RE.search(pm.group(1))
                if lm:
                    lemma = lm.group(1).strip()

            if not isinstance(sent, str) or not sent.strip():
                report.fail("theme-packs", f"{lang}/{w}: missing or empty sentence")
                sent = ""
            else:
                wc = count_words(sent)
                if wc < 10 or wc > 32:
                    report.fail("theme-packs", f"{lang}/{w}: sentence word count {wc} outside 10-32")
                if not unicodedata.is_normalized("NFC", sent):
                    report.fail("theme-packs", f"{lang}/{w}: sentence not NFC normalized")
                for hit in check_meta_def(w, sent, match_forms_raw, lemma, is_def=False):
                    report.fail("theme-packs", f"{lang}/{w}: meta-def pattern {hit} in sentence")
                forms = build_match_forms(w, lex_entry)
                if not unicode_find_all(sent, forms):
                    report.fail("theme-packs", f"{lang}/{w}: target word/matchForms not found in sentence")
                node_cases.append({
                    "label": f"{lang}/{w}",
                    "word": w,
                    "forms": forms,
                    "matchForms": match_forms_raw,
                    "sentence": sent,
                })
                for cliche in hard_cliches:
                    if unicode_find_all(sent, [cliche]):
                        report.fail("theme-packs", f"{lang}/{w}: banned cultural cliche {cliche!r} in sentence")
                for wc_term in warn_cliches:
                    if unicode_find_all(sent, [wc_term]):
                        report.warn("theme-packs", f"{lang}/{w}: review potential trope {wc_term!r} in sentence")

            # Optional sceneCaption checks
            cap = item.get("sceneCaption", "")
            if cap is None:
                cap = ""
            if not isinstance(cap, str):
                report.fail("theme-packs", f"{lang}/{w}: sceneCaption must be string")
                cap = ""
            elif cap.strip():
                if not unicodedata.is_normalized("NFC", cap):
                    report.fail("theme-packs", f"{lang}/{w}: sceneCaption not NFC normalized")
                if count_words(cap) > 12:
                    report.warn("theme-packs", f"{lang}/{w}: sceneCaption exceeds 12 words ({count_words(cap)})")
                if unicode_find_all(cap, [w]):
                    report.warn("theme-packs", f"{lang}/{w}: sceneCaption leaks headword {w!r}")

            # Themed image check: images/themes/<lang>/<word>.webp must be valid 800x450 RGB WebP with 0 EXIF
            img_path = THEMES_IMAGES_DIR / lang / f"{w}.webp"
            img_ok = False
            if not img_path.exists():
                report.fail("theme-packs", f"{lang}/{w}: missing themed image {img_path.relative_to(ROOT)}")
            elif img_path.stat().st_size == 0:
                report.fail("theme-packs", f"{lang}/{w}: themed image {img_path.relative_to(ROOT)} is 0 bytes")
            else:
                try:
                    with Image.open(img_path) as img:
                        img.verify()
                    with Image.open(img_path) as img:
                        fmt = img.format
                        iw, ih = img.size
                        mode = img.mode
                        has_exif = bool(img.info.get("exif")) or len(img.getexif()) > 0
                    if fmt != "WEBP" or (iw, ih) != CLEAN_SIZE or mode != "RGB":
                        report.fail(
                            "theme-packs",
                            f"{lang}/{w}: {img_path.relative_to(ROOT)} is {fmt} {iw}x{ih} mode={mode}, "
                            f"expected WEBP {CLEAN_SIZE[0]}x{CLEAN_SIZE[1]} RGB",
                        )
                    elif has_exif:
                        report.fail(
                            "theme-packs",
                            f"{lang}/{w}: {img_path.relative_to(ROOT)} contains EXIF metadata (expected 0 EXIF)",
                        )
                    else:
                        img_ok = True
                except (UnidentifiedImageError, OSError, SyntaxError, ValueError) as exc:
                    report.fail("theme-packs", f"{lang}/{w}: {img_path.relative_to(ROOT)} unreadable via Pillow: {exc}")

            # Parity check against theme_packs.js
            if isinstance(js_lang_map, dict):
                js_entry = js_lang_map.get(w)
                if not isinstance(js_entry, dict):
                    report.fail("theme-packs", f"theme_packs.js[{lang!r}] missing object for {w!r}")
                else:
                    if js_entry.get("gloss") != gloss.strip():
                        report.fail("theme-packs", f"theme_packs.js[{lang!r}][{w!r}].gloss drift vs {pack_path.name}")
                    if js_entry.get("tip") != tip.strip():
                        report.fail("theme-packs", f"theme_packs.js[{lang!r}][{w!r}].tip drift vs {pack_path.name}")
                    if js_entry.get("sentence") != sent.strip():
                        report.fail("theme-packs", f"theme_packs.js[{lang!r}][{w!r}].sentence drift vs {pack_path.name}")
                    if js_entry.get("sceneCaption", "") != cap.strip():
                        report.fail("theme-packs", f"theme_packs.js[{lang!r}][{w!r}].sceneCaption drift vs {pack_path.name}")
                    if img_ok and js_entry.get("cleanImg") is not True:
                        report.fail("theme-packs", f"theme_packs.js[{lang!r}][{w!r}].cleanImg is {js_entry.get('cleanImg')!r}, expected True")

        if isinstance(js_lang_map, dict) and list(js_lang_map.keys()) != pack_words:
            report.fail("theme-packs", f"theme_packs.js[{lang!r}] keys/order do not match {pack_path.name}")

    # Node 22 Unicode /giu blanker check for all theme pack sentences
    if node_cases and shutil.which("node"):
        node_script = r"""
const fs = require('fs');
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const fails = [];
for (const c of cases) {
  const uniq = [...new Set(c.forms.filter(Boolean))].sort((a, b) => b.length - a.length);
  const pat = `(?<![\\p{L}\\p{N}_-])(?:${uniq.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_-])`;
  const re = new RegExp(pat, 'giu');
  const rawTargets = [...new Set([c.word, ...c.matchForms].filter(Boolean))];
  const leakRe = new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${rawTargets.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_-])`, 'giu');
  const foldTargets = [...new Set(rawTargets.map(fold))];
  const foldRe = new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${foldTargets.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_-])`, 'giu');
  const out = c.sentence.replace(re, '________');
  if (out === c.sentence) {
    fails.push(`${c.label}: no match for Unicode /giu blanker`);
  } else if (leakRe.test(out) || foldRe.test(fold(out))) {
    fails.push(`${c.label}: residual leak after blanking`);
  }
}
if (fails.length) {
  console.log(JSON.stringify(fails));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, packSentencesChecked: cases.length }));
"""
        res = subprocess.run(
            ["node", "-e", node_script],
            input=json.dumps(node_cases, ensure_ascii=False),
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            try:
                fails = json.loads(res.stdout)
                for msg in fails[:20]:
                    report.fail("theme-packs-blanker", msg)
                if len(fails) > 20:
                    report.fail("theme-packs-blanker", f"... and {len(fails) - 20} more blanker failures")
            except json.JSONDecodeError:
                report.fail("theme-packs-blanker", f"Node theme-pack blanker crashed: {res.stderr.strip()}")


def check_wordlists(words: list[str], report: Report) -> None:
    """Validate data/wordlists.json and wordlists.js schema, URLs, membership, parity, and copy policy.

    Skips gracefully before data/wordlists.json exists so early CI runs stay green;
    enforces all schema, membership, parity, and copy-policy invariants once present.
    """
    if not WORDLISTS_FILE.exists():
        if WORDLISTS_JS.exists():
            js_wl = parse_strict_js_var(WORDLISTS_JS, "WORDLISTS", report, "wordlists")
            if js_wl is not None and not isinstance(js_wl, list):
                report.fail("wordlists", f"wordlists.js WORDLISTS must be an array, got {type(js_wl).__name__}")
            js_text = WORDLISTS_JS.read_text(encoding="utf-8")
            for m in CIA_BANNED_RE.finditer(js_text):
                line_no = js_text.count("\n", 0, m.start()) + 1
                report.fail("wordlists", f"wordlists.js:{line_no} contains banned '\\bCIA\\b' reference ({m.group(0)!r})")
            report.warn("wordlists", "wordlists.js exists without data/wordlists.json")
        return

    raw_bytes = WORDLISTS_FILE.read_bytes()
    if raw_bytes.startswith(b"\xef\xbb\xbf"):
        report.fail("wordlists", "data/wordlists.json has UTF-8 BOM (must be no BOM)")
    if b"\r\n" in raw_bytes:
        report.fail("wordlists", "data/wordlists.json has CRLF line endings (must be LF)")

    try:
        raw_text = raw_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        report.fail("wordlists", f"data/wordlists.json invalid UTF-8: {exc}")
        return

    for m in CIA_BANNED_RE.finditer(raw_text):
        line_no = raw_text.count("\n", 0, m.start()) + 1
        report.fail("wordlists", f"data/wordlists.json:{line_no} contains banned '\\bCIA\\b' reference ({m.group(0)!r})")

    try:
        raw = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        report.fail("wordlists", f"data/wordlists.json invalid JSON: {exc}")
        return

    if not isinstance(raw, list) or not raw:
        report.fail("wordlists", f"data/wordlists.json must be a non-empty JSON array, got {type(raw).__name__}")
        return

    required_set = set(WORDLIST_REQUIRED_KEYS)
    word_set = set(words)
    word_pos = {w: idx for idx, w in enumerate(words)}
    seen_ids: set[str] = set()
    canonical_entries: list[dict[str, Any]] = []
    schema_ok = True

    for idx, item in enumerate(raw):
        if not isinstance(item, dict):
            report.fail("wordlists", f"data/wordlists.json[{idx}] must be an object, got {type(item).__name__}")
            schema_ok = False
            continue

        item_ok = True
        missing = [k for k in WORDLIST_REQUIRED_KEYS if k not in item]
        extra = sorted(set(item.keys()) - required_set)
        if missing:
            report.fail("wordlists", f"data/wordlists.json[{idx}] missing required key(s): {missing}")
            item_ok = False
        if extra:
            report.fail("wordlists", f"data/wordlists.json[{idx}] has unexpected key(s): {extra}")
            item_ok = False

        wl_id = item.get("id")
        label = f"idx:{idx}"
        if not isinstance(wl_id, str) or not wl_id.strip():
            report.fail("wordlists", f"data/wordlists.json[{idx}] missing non-empty string 'id'")
            item_ok = False
            wl_id_clean = ""
        else:
            wl_id_clean = wl_id.strip()
            label = wl_id_clean
            if not unicodedata.is_normalized("NFC", wl_id_clean):
                report.fail("wordlists", f"wordlist {label!r}: id not NFC normalized")
                item_ok = False
            if not WORDLIST_ID_RE.match(wl_id_clean):
                report.fail("wordlists", f"wordlist {label!r}: invalid id slug format")
                item_ok = False
            if wl_id_clean in seen_ids:
                report.fail("wordlists", f"data/wordlists.json contains duplicate wordlist id {wl_id_clean!r}")
                item_ok = False
            seen_ids.add(wl_id_clean)

        exam = item.get("exam")
        if not isinstance(exam, str) or exam not in VALID_WORDLIST_EXAMS:
            report.fail("wordlists", f"wordlist {label!r}: exam must be one of {sorted(VALID_WORDLIST_EXAMS)}, got {exam!r}")
            item_ok = False

        str_fields: dict[str, str] = {}
        for key in ("name", "shortLabel", "description", "sourceTitle", "sourceAuthor", "methodologyNote"):
            val = item.get(key)
            if not isinstance(val, str) or not val.strip():
                report.fail("wordlists", f"wordlist {label!r}: {key!r} must be a non-empty string")
                item_ok = False
                str_fields[key] = ""
            else:
                cleaned_val = val.strip()
                if not unicodedata.is_normalized("NFC", cleaned_val):
                    report.fail("wordlists", f"wordlist {label!r}: {key!r} not NFC normalized")
                    item_ok = False
                str_fields[key] = cleaned_val

        source_url = item.get("sourceUrl")
        if not isinstance(source_url, str) or not source_url.strip():
            report.fail("wordlists", f"wordlist {label!r}: missing non-empty 'sourceUrl'")
            item_ok = False
            source_url_clean = ""
        else:
            source_url_clean = source_url.strip()
            if not HTTPS_URL_RE.match(source_url_clean):
                report.fail("wordlists", f"wordlist {label!r}: sourceUrl must be a valid https:// URL (got {source_url_clean!r})")
                item_ok = False

        total_in_source = item.get("totalInSource")
        if total_in_source is not None:
            if not isinstance(total_in_source, int) or isinstance(total_in_source, bool) or total_in_source <= 0:
                report.fail(
                    "wordlists",
                    f"wordlist {label!r}: totalInSource must be a positive integer or null (got {total_in_source!r})",
                )
                item_ok = False

        raw_words = item.get("words")
        wl_words: list[str] = []
        if not isinstance(raw_words, list) or not raw_words:
            report.fail("wordlists", f"wordlist {label!r}: words must be a non-empty array")
            item_ok = False
        else:
            seen_words: set[str] = set()
            unknown_words: list[str] = []
            dup_words: list[str] = []
            out_of_order = False
            prev_pos = -1
            for w_idx, w in enumerate(raw_words):
                if not isinstance(w, str) or not w:
                    report.fail("wordlists", f"wordlist {label!r}: words[{w_idx}] must be a non-empty string")
                    item_ok = False
                    continue
                if not unicodedata.is_normalized("NFC", w):
                    report.fail("wordlists", f"wordlist {label!r}: words[{w_idx}] not NFC normalized ({w!r})")
                    item_ok = False
                if w not in word_set:
                    unknown_words.append(w)
                    item_ok = False
                    continue
                if w in seen_words:
                    dup_words.append(w)
                    item_ok = False
                    continue
                seen_words.add(w)
                wl_words.append(w)
                cur_pos = word_pos[w]
                if cur_pos < prev_pos:
                    out_of_order = True
                prev_pos = cur_pos
            if unknown_words:
                report.fail(
                    "wordlists",
                    f"wordlist {label!r}: {len(unknown_words)} word(s) not in words.txt: {unknown_words[:10]}",
                )
            if dup_words:
                report.fail(
                    "wordlists",
                    f"wordlist {label!r}: {len(dup_words)} duplicate word(s): {dup_words[:10]}",
                )
            if out_of_order:
                report.warn("wordlists", f"wordlist {label!r}: words[] is not in canonical words.txt order")

        if item_ok:
            canonical_entries.append(
                {
                    "id": wl_id_clean,
                    "name": str_fields["name"],
                    "shortLabel": str_fields["shortLabel"],
                    "exam": exam,
                    "description": str_fields["description"],
                    "sourceTitle": str_fields["sourceTitle"],
                    "sourceAuthor": str_fields["sourceAuthor"],
                    "sourceUrl": source_url_clean,
                    "totalInSource": total_in_source,
                    "methodologyNote": str_fields["methodologyNote"],
                    "words": wl_words,
                }
            )
        else:
            schema_ok = False

    if not WORDLISTS_JS.exists():
        report.fail("wordlists", "Missing wordlists.js (run python3 scripts/build_dataset.py)")
        return

    js_wordlists = parse_strict_js_var(WORDLISTS_JS, "WORDLISTS", report, "wordlists")
    if js_wordlists is not None and not isinstance(js_wordlists, list):
        report.fail("wordlists", f"wordlists.js WORDLISTS must be an array, got {type(js_wordlists).__name__}")

    js_text = WORDLISTS_JS.read_text(encoding="utf-8")
    for m in CIA_BANNED_RE.finditer(js_text):
        line_no = js_text.count("\n", 0, m.start()) + 1
        report.fail("wordlists", f"wordlists.js:{line_no} contains banned '\\bCIA\\b' reference ({m.group(0)!r})")

    if schema_ok:
        expected_bytes = (
            f"const WORDLISTS = {json.dumps(canonical_entries, separators=(',', ':'), ensure_ascii=False)};\n"
        ).encode("utf-8")
        actual_bytes = WORDLISTS_JS.read_bytes()
        if actual_bytes != expected_bytes:
            report.fail(
                "wordlists",
                f"wordlists.js byte-for-byte drift vs data/wordlists.json "
                f"(disk={len(actual_bytes)} B, expected={len(expected_bytes)} B); "
                "run python3 scripts/build_dataset.py",
            )


def check_node_blanker(lexicon: list[dict[str, Any]], report: Report) -> None:
    if not shutil.which("node"):
        report.warn("node", "node binary not found; skipped Node.js blanker parity check")
        return

    if APP_JS.exists():
        res = subprocess.run(["node", "--check", str(APP_JS)], capture_output=True, text=True)
        if res.returncode != 0:
            report.fail("node", f"node --check app.js failed: {res.stderr.strip()}")

    # Execute the exact PRD §6.2 /giu blanker regex in Node 22 against all 2,526 sentences.
    cases = []
    for entry in lexicon:
        forms = build_match_forms(entry["word"], entry)
        cases.append({
            "word": entry["word"],
            "forms": forms,
            "matchForms": entry.get("matchForms") or [],
            "s0": entry["s_global"],
            "s1": entry["s_viet"],
        })

    node_script = r"""
const fs = require('fs');
const cases = JSON.parse(fs.readFileSync(0, 'utf8'));
const escapeRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
const fails = [];
for (const c of cases) {
  const uniq = [...new Set(c.forms.filter(Boolean))].sort((a, b) => b.length - a.length);
  const pat = `(?<![\\p{L}\\p{N}_-])(?:${uniq.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_-])`;
  const re = new RegExp(pat, 'giu');
  const rawTargets = [...new Set([c.word, ...c.matchForms].filter(Boolean))];
  const leakPat = `(?<![\\p{L}\\p{N}_-])(?:${rawTargets.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_-])`;
  const leakRe = new RegExp(leakPat, 'giu');
  const foldTargets = [...new Set(rawTargets.map(fold))];
  const foldRe = new RegExp(`(?<![\\p{L}\\p{N}_-])(?:${foldTargets.map(escapeRe).join('|')})(?![\\p{L}\\p{N}_-])`, 'giu');
  for (const [idx, s] of [[0, c.s0], [1, c.s1]]) {
    const out = s.replace(re, '________');
    if (out === s) {
      fails.push(`${c.word} s${idx}: no match for Unicode /giu blanker`);
    } else if (leakRe.test(out) || foldRe.test(fold(out))) {
      fails.push(`${c.word} s${idx}: residual leak after blanking`);
    }
    leakRe.lastIndex = 0;
    foldRe.lastIndex = 0;
  }
}
if (fails.length) {
  console.log(JSON.stringify(fails));
  process.exit(1);
}
console.log(JSON.stringify({ ok: true, sentencesChecked: cases.length * 2 }));
"""
    res = subprocess.run(
        ["node", "-e", node_script],
        input=json.dumps(cases, ensure_ascii=False),
        capture_output=True,
        text=True,
    )
    if res.returncode != 0:
        try:
            fails = json.loads(res.stdout)
            for msg in fails[:20]:
                report.fail("node-blanker", msg)
            if len(fails) > 20:
                report.fail("node-blanker", f"... and {len(fails) - 20} more blanker failures")
        except json.JSONDecodeError:
            report.fail("node-blanker", f"Node blanker check crashed: {res.stderr.strip()}")


def check_pwa(report: Report) -> None:
    """Validate manifest.webmanifest, opaque PNG icons (iOS/PWA), sw.js syntax, and index.html PWA tags."""
    if not MANIFEST_FILE.exists():
        report.fail("pwa", "Missing manifest.webmanifest")
    else:
        raw_bytes = MANIFEST_FILE.read_bytes()
        if raw_bytes.startswith(b"\xef\xbb\xbf"):
            report.fail("pwa", "manifest.webmanifest has UTF-8 BOM")
        if b"\r\n" in raw_bytes:
            report.fail("pwa", "manifest.webmanifest has CRLF line endings")
        try:
            manifest = json.loads(raw_bytes.decode("utf-8"))
        except json.JSONDecodeError as exc:
            report.fail("pwa", f"manifest.webmanifest invalid JSON: {exc}")
            manifest = None
        if isinstance(manifest, dict):
            for field in ("name", "short_name", "start_url", "scope", "display"):
                if not isinstance(manifest.get(field), str) or not manifest[field].strip():
                    report.fail("pwa", f"manifest.webmanifest missing non-empty {field!r}")
            for path_field in ("start_url", "scope"):
                val = manifest.get(path_field, "")
                if isinstance(val, str) and val.startswith("/"):
                    report.fail("pwa", f"manifest.webmanifest {path_field!r} must be relative for subpath hosting (got {val!r})")
            raw_lower = raw_bytes.decode("utf-8", errors="ignore").lower()
            for hx in LEGACY_PURPLE_HEXES:
                if hx in raw_lower:
                    report.fail("palette", f"manifest.webmanifest contains legacy purple hex {hx}")
            icons = manifest.get("icons")
            if not isinstance(icons, list) or not icons:
                report.fail("pwa", "manifest.webmanifest missing non-empty 'icons' array")
            else:
                for ic in icons:
                    src = ic.get("src") if isinstance(ic, dict) else None
                    sizes = ic.get("sizes") if isinstance(ic, dict) else None
                    if not isinstance(src, str) or not src.strip():
                        report.fail("pwa", "manifest.webmanifest icon missing 'src'")
                        continue
                    icon_path = ROOT / src
                    if not icon_path.exists():
                        report.fail("pwa", f"manifest.webmanifest icon missing on disk: {src}")
                        continue
                    try:
                        with Image.open(icon_path) as im:
                            if im.format != "PNG":
                                report.fail("pwa", f"{src}: expected PNG, got {im.format}")
                            if im.mode != "RGB":
                                report.fail("pwa", f"{src}: expected opaque RGB mode for iOS compatibility, got {im.mode}")
                            if isinstance(sizes, str) and "x" in sizes:
                                w_s, h_s = sizes.split("x", 1)
                                if im.size != (int(w_s), int(h_s)):
                                    report.fail("pwa", f"{src}: size {im.size} != declared {sizes}")
                    except (UnidentifiedImageError, OSError, ValueError) as exc:
                        report.fail("pwa", f"{src}: unreadable icon ({exc})")

    apple_icon = ICONS_DIR / "apple-touch-icon-180.png"
    if not apple_icon.exists():
        report.fail("pwa", "Missing icons/apple-touch-icon-180.png")
    else:
        try:
            with Image.open(apple_icon) as im:
                if im.format != "PNG" or im.mode != "RGB" or im.size != (180, 180):
                    report.fail("pwa", f"icons/apple-touch-icon-180.png must be 180x180 opaque RGB PNG (got {im.format} {im.mode} {im.size})")
        except (UnidentifiedImageError, OSError) as exc:
            report.fail("pwa", f"icons/apple-touch-icon-180.png unreadable ({exc})")

    if not SW_JS.exists():
        report.fail("pwa", "Missing sw.js service worker")
    else:
        sw_text = SW_JS.read_text(encoding="utf-8")
        if CIA_BANNED_RE.search(sw_text):
            report.fail("copy-policy", "sw.js contains banned 'CIA' reference")
        if shutil.which("node"):
            res = subprocess.run(["node", "--check", str(SW_JS)], capture_output=True, text=True)
            if res.returncode != 0:
                report.fail("pwa", f"node --check sw.js failed: {res.stderr.strip()}")

    if INDEX_HTML.exists():
        html_raw = INDEX_HTML.read_text(encoding="utf-8")
        if 'rel="manifest"' not in html_raw:
            report.fail("pwa", 'index.html missing <link rel="manifest">')
        if 'rel="apple-touch-icon"' not in html_raw:
            report.fail("pwa", 'index.html missing <link rel="apple-touch-icon">')
        if 'apple-mobile-web-app-capable' not in html_raw:
            report.fail("pwa", "index.html missing apple-mobile-web-app-capable meta tag")


def _validate_mp3_dir(
    directory: Path,
    expected_words: list[str],
    label: str,
    report: Report,
) -> None:
    if not directory.exists():
        report.fail("audio", f"Missing {label} directory ({directory.relative_to(ROOT)})")
        return

    expected = {f"{unicodedata.normalize('NFC', w)}.mp3" for w in expected_words}
    actual_files = {p.name: p for p in directory.iterdir() if p.is_file()}

    missing = sorted(expected - set(actual_files.keys()))
    extra = sorted(set(actual_files.keys()) - expected)
    if missing:
        report.fail("audio", f"{label}: missing {len(missing)} MP3 file(s), e.g. {missing[:5]}")
    if extra:
        report.fail("audio", f"{label}: found {len(extra)} stray file(s), e.g. {extra[:5]}")

    bad_clips: list[str] = []
    for name in sorted(expected & set(actual_files.keys())):
        if not unicodedata.is_normalized("NFC", name):
            bad_clips.append(f"{name} (not NFC)")
            continue
        p = actual_files[name]
        size = p.stat().st_size
        if size < 1200:
            bad_clips.append(f"{name} (too small: {size} B)")
            continue
        with p.open("rb") as fh:
            hdr = fh.read(4)
        valid_mp3 = hdr.startswith(b"ID3") or (len(hdr) >= 2 and hdr[0] == 0xFF and (hdr[1] & 0xE0) == 0xE0)
        if not valid_mp3:
            bad_clips.append(f"{name} (invalid MP3 header {hdr!r})")
    if bad_clips:
        report.fail("audio", f"{label}: {len(bad_clips)} invalid MP3 clip(s): {bad_clips[:5]}")


def check_audio(words: list[str], lexicon: list[dict[str, Any]], report: Report) -> None:
    """Validate pre-recorded headword, collocation, and sentence MP3 clips plus timings.json."""
    _validate_mp3_dir(AUDIO_WORDS_DIR, words, "audio/words", report)
    _validate_mp3_dir(ROOT / "audio" / "collocations", words, "audio/collocations", report)

    sents_dir = ROOT / "audio" / "sentences"
    _validate_mp3_dir(sents_dir / "global", words, "audio/sentences/global", report)
    _validate_mp3_dir(sents_dir / "vi", words, "audio/sentences/vi", report)

    expected_sentences: dict[str, dict[str, str]] = {
        "global": {unicodedata.normalize("NFC", e["word"]): e.get("s_global", "") for e in lexicon if isinstance(e, dict)},
        "vi": {unicodedata.normalize("NFC", e["word"]): e.get("s_viet", "") for e in lexicon if isinstance(e, dict)},
    }
    for lang in THEME_PACK_LANGS:
        pack_path = PACKS_DIR / f"{lang}.json"
        if pack_path.exists():
            raw_pack = json.loads(pack_path.read_text(encoding="utf-8"))
            pack_words = [unicodedata.normalize("NFC", e["word"]) for e in raw_pack]
            _validate_mp3_dir(sents_dir / lang, pack_words, f"audio/sentences/{lang}", report)
            expected_sentences[lang] = {
                unicodedata.normalize("NFC", e["word"]): e.get("sentence", "") for e in raw_pack
            }

    timings_path = sents_dir / "timings.json"
    if not timings_path.exists():
        report.fail("audio", "Missing audio/sentences/timings.json")
        return
    raw_bytes = timings_path.read_bytes()
    if raw_bytes.startswith(b"\xef\xbb\xbf"):
        report.fail("audio", "audio/sentences/timings.json has UTF-8 BOM")
    if b"\r\n" in raw_bytes:
        report.fail("audio", "audio/sentences/timings.json has CRLF line endings")
    try:
        timings = json.loads(raw_bytes.decode("utf-8"))
    except json.JSONDecodeError as exc:
        report.fail("audio", f"audio/sentences/timings.json invalid JSON: {exc}")
        return
    if not isinstance(timings, dict) or timings.get("v") != 1 or timings.get("unit") != "cs":
        report.fail("audio", "audio/sentences/timings.json must have v=1 and unit='cs'")
        return

    for track, sent_map in expected_sentences.items():
        tmap = timings.get(track)
        if not isinstance(tmap, dict):
            report.fail("audio", f"timings.json missing track object {track!r}")
            continue
        missing_keys = sorted(set(sent_map.keys()) - set(tmap.keys()))
        extra_keys = sorted(set(tmap.keys()) - set(sent_map.keys()))
        if missing_keys:
            report.fail("audio", f"timings.json[{track}]: missing {len(missing_keys)} key(s), e.g. {missing_keys[:5]}")
        if extra_keys:
            report.fail("audio", f"timings.json[{track}]: unexpected {len(extra_keys)} key(s), e.g. {extra_keys[:5]}")
        bad_spans = 0
        for w, sent in sent_map.items():
            arr = tmap.get(w)
            if arr is None:
                continue
            expected_len = 2 * len(sent.strip().split())
            if not isinstance(arr, list) or len(arr) != expected_len:
                bad_spans += 1
                if bad_spans <= 5:
                    got_len = len(arr) if isinstance(arr, list) else type(arr).__name__
                    report.fail("audio", f"timings.json[{track}][{w!r}]: length {got_len} != {expected_len}")
                continue
            for idx_n, val in enumerate(arr):
                if not isinstance(val, int) or isinstance(val, bool) or val < 0:
                    bad_spans += 1
                    if bad_spans <= 5:
                        report.fail("audio", f"timings.json[{track}][{w!r}][{idx_n}]: invalid centisecond {val!r}")
                    break
        if bad_spans > 5:
            report.fail("audio", f"timings.json[{track}]: ... and {bad_spans - 5} more span errors")


def check_static_safety(report: Report) -> None:
    dom_sink_re = re.compile(
        r"\b(?:innerHTML|outerHTML|insertAdjacentHTML|document\.write)\b|\bonclick\s*=",
        re.IGNORECASE,
    )

    if INDEX_HTML.exists():
        html_raw = INDEX_HTML.read_text(encoding="utf-8")
        html_clean = strip_html_comments(html_raw)
        for m in dom_sink_re.finditer(html_clean):
            report.fail("safety", f"index.html contains banned sink/handler: {m.group(0)!r}")
        for hx in LEGACY_PURPLE_HEXES:
            if hx in html_clean.lower():
                report.fail("palette", f"index.html contains legacy purple hex {hx}")
        if PURPLE_KEYWORD_RE.search(html_clean):
            report.fail("palette", f"index.html contains banned purple/violet/magenta keyword")

    if APP_JS.exists():
        js_raw = APP_JS.read_text(encoding="utf-8")
        js_clean = strip_js_comments(js_raw)
        for m in dom_sink_re.finditer(js_clean):
            line_no = js_clean.count("\n", 0, m.start()) + 1
            report.fail("safety", f"app.js:{line_no} contains banned sink/handler: {m.group(0)!r}")

        if "toISOString().slice(0, 10)" in js_clean or "toISOString().slice(0,10)" in js_clean:
            report.fail("safety", "app.js uses UTC toISOString().slice(0, 10) instead of localDateKey()")

        # Flag bare \b regex usage applied to headwords.
        for m in re.finditer(r"/(?:[^/\n\\]|\\.)*\\b(?:[^/\n\\]|\\.)*/|new\s+RegExp\([^)]*\\\\b", js_clean):
            line_no = js_clean.count("\n", 0, m.start()) + 1
            report.fail("safety", f"app.js:{line_no} contains ASCII \\b boundary regex: {m.group(0)[:60]!r}")

        # Flag direct localStorage. outside storage wrapper functions (readStorage/writeStorage/removeStorage).
        lines = js_clean.splitlines()
        in_wrapper = False
        saw_open_brace = False
        brace_depth = 0
        wrapper_re = re.compile(r"\b(?:function\s+(?:read|write|remove)Storage|(?:const|let)\s+(?:read|write|remove)Storage\s*=)")
        for idx, line in enumerate(lines, 1):
            if wrapper_re.search(line):
                in_wrapper = True
                saw_open_brace = False
                brace_depth = 0
            if in_wrapper:
                if "{" in line:
                    saw_open_brace = True
                brace_depth += line.count("{") - line.count("}")
                if saw_open_brace and brace_depth <= 0:
                    in_wrapper = False
                elif not saw_open_brace and ";" in line:
                    in_wrapper = False
                continue
            if "localStorage." in line:
                report.fail("safety", f"app.js:{idx} accesses localStorage directly outside wrapper")

    if STYLES_CSS.exists():
        css_clean = strip_css_comments(STYLES_CSS.read_text(encoding="utf-8"))
        for hx in LEGACY_PURPLE_HEXES:
            if hx in css_clean.lower():
                report.fail("palette", f"styles.css contains legacy purple hex {hx}")
        pm = PURPLE_KEYWORD_RE.search(css_clean)
        if pm:
            report.fail("palette", f"styles.css contains banned color keyword {pm.group(0)!r}")

    for target_path in (INDEX_HTML, APP_JS, STYLES_CSS, README_MD):
        if target_path.exists():
            raw_text = target_path.read_text(encoding="utf-8")
            for m in CIA_BANNED_RE.finditer(raw_text):
                line_no = raw_text.count("\n", 0, m.start()) + 1
                report.fail(
                    "copy-policy",
                    f"{target_path.name}:{line_no} contains banned '\\bCIA\\b' reference ({m.group(0)!r})",
                )


def check_full_pipeline(report: Report) -> None:
    res = subprocess.run([sys.executable, str(BUILD_SCRIPT), "--check"], capture_output=True, text=True)
    if res.returncode != 0:
        report.fail("build-check", f"build_dataset.py --check failed: {(res.stderr or res.stdout).strip()}")

    with tempfile.TemporaryDirectory() as tmpdir:
        out_csv = Path(tmpdir) / "vocab.csv"
        res_csv = subprocess.run(
            [sys.executable, str(EXPORT_SCRIPT), "--output", str(out_csv)],
            capture_output=True,
            text=True,
        )
        if res_csv.returncode != 0:
            report.fail("export-csv", f"export_csv.py failed: {(res_csv.stderr or res_csv.stdout).strip()}")
            return
        raw = out_csv.read_bytes()
        if not raw.startswith(b"\xef\xbb\xbf"):
            report.fail("export-csv", "export_csv.py output missing UTF-8-SIG BOM")
        with out_csv.open("r", encoding="utf-8-sig", newline="") as f:
            rows = list(csv.reader(f))
        if not rows or rows[0] != EXPECTED_CSV_COLUMNS:
            report.fail("export-csv", f"Unexpected CSV header: {rows[0] if rows else None}")
        if len(rows) != EXPECTED_WORD_COUNT + 1:
            report.fail("export-csv", f"Expected {EXPECTED_WORD_COUNT + 1} CSV rows, got {len(rows)}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Validate vocabcards v2.2 dataset, images, and app safety.")
    parser.add_argument("--full", action="store_true", help="Also run build_dataset.py --check and export_csv.py smoke test.")
    args = parser.parse_args()

    report = Report()

    # 1. words.txt
    if not WORDS_FILE.exists():
        report.fail("keys", "Missing words.txt")
        return 1
    words = [line.strip() for line in WORDS_FILE.read_text(encoding="utf-8").splitlines() if line.strip()]
    if len(words) != EXPECTED_WORD_COUNT:
        report.fail("keys", f"words.txt has {len(words)} entries, expected {EXPECTED_WORD_COUNT}")
    if len(set(words)) != len(words):
        report.fail("keys", "words.txt contains duplicate entries")
    for w in words:
        if not unicodedata.is_normalized("NFC", w):
            report.fail("keys", f"words.txt entry not NFC: {w!r}")

    # 2. Strict JS bundles & bundle budget
    js_words = parse_strict_js_var(DEFS_JS, "WORDS", report, "js-strict")
    js_defs = parse_strict_js_var(DEFS_JS, "DEFINITIONS", report, "js-strict")
    js_sents = parse_strict_js_var(SENTS_JS, "SENTENCES", report, "js-strict")
    js_enrich = parse_strict_js_var(ENRICH_JS, "ENRICHMENTS", report, "js-strict")

    total_raw = 0
    total_gz = 0
    for p in (DEFS_JS, SENTS_JS, ENRICH_JS):
        if p.exists():
            b = p.read_bytes()
            total_raw += len(b)
            total_gz += len(gzip.compress(b, compresslevel=9))
    if total_raw > RAW_BUDGET_BYTES or total_gz > GZ_BUDGET_BYTES:
        report.warn(
            "budget",
            f"Bundle exceeds target budget: raw={total_raw / 1024:.1f} KB (limit {RAW_BUDGET_BYTES // 1000} KB), "
            f"gz={total_gz / 1024:.1f} KB (limit {GZ_BUDGET_BYTES // 1000} KB)",
        )

    # 3. data/lexicon.json array shape & parity
    lexicon: list[dict[str, Any]] = []
    if not LEXICON_FILE.exists():
        report.fail("lexicon", "Missing data/lexicon.json")
    else:
        try:
            raw_lex = json.loads(LEXICON_FILE.read_text(encoding="utf-8"))
            if not isinstance(raw_lex, list):
                report.fail("lexicon", f"data/lexicon.json must be a JSON array, got {type(raw_lex).__name__}")
            else:
                lexicon = raw_lex
                lex_words = [e.get("word") if isinstance(e, dict) else None for e in lexicon]
                if lex_words != words:
                    report.fail("keys", "data/lexicon.json word order/set does not match words.txt exactly")
        except json.JSONDecodeError as exc:
            report.fail("lexicon", f"data/lexicon.json invalid JSON: {exc}")

    if isinstance(js_words, list) and js_words != words:
        report.fail("keys", "definitions.js WORDS does not match words.txt order/set")
    if isinstance(js_defs, dict) and list(js_defs.keys()) != words:
        report.fail("keys", "definitions.js DEFINITIONS keys do not match words.txt order/set")
    if isinstance(js_sents, dict) and list(js_sents.keys()) != words:
        report.fail("keys", "sentences.js SENTENCES keys do not match words.txt order/set")
    if isinstance(js_enrich, dict) and list(js_enrich.keys()) != words:
        report.fail("keys", "enrichments.js ENRICHMENTS keys do not match words.txt order/set")

    # Build lookup for in-deck synonym POS warning check.
    pos_by_word: dict[str, str] = {}
    for entry in lexicon:
        if isinstance(entry, dict) and isinstance(entry.get("word"), str) and isinstance(entry.get("pos"), str):
            pos_by_word[entry["word"].lower()] = entry["pos"]

    # 4. Entry-level checks (defs, schema, IPA, synonyms, VI, Han-Viet, sentences, blanker)
    for idx, entry in enumerate(lexicon):
        if not isinstance(entry, dict):
            report.fail("schema", f"lexicon[{idx}] is not an object")
            continue
        word = entry.get("word", f"<idx:{idx}>")
        if not isinstance(word, str) or not word:
            report.fail("schema", f"lexicon[{idx}] missing valid 'word'")
            continue

        for bad_k in BUILD_DERIVED_KEYS:
            if bad_k in entry:
                report.fail("lexicon", f"{word}: must not bake build-derived key {bad_k!r} into lexicon.json")

        pos = entry.get("pos")
        if pos not in VALID_POS:
            report.fail("schema", f"{word}: invalid pos {pos!r}")

        tone = entry.get("tone")
        if tone not in VALID_TONE:
            report.fail("schema", f"{word}: invalid tone {tone!r}")

        # Definition checks
        defn = entry.get("def")
        if not isinstance(defn, str) or not defn.strip():
            report.fail("def", f"{word}: missing or empty def")
            defn = ""
        else:
            if len(defn) > 180:
                report.fail("def", f"{word}: def exceeds 180 chars ({len(defn)})")
            if len(defn) >= 295:
                report.fail("def", f"{word}: def looks truncated ({len(defn)} chars)")
            if not defn.endswith("."):
                report.fail("def", f"{word}: def must end with '.' ({defn!r})")
            if re.search(r";\s*;", defn):
                report.fail("def", f"{word}: def contains '; ;' artifact")
            if re.search(r"\[(?:ant|syn):", defn, re.IGNORECASE):
                report.fail("def", f"{word}: def contains [ant:/[syn: artifact")
            if GCIDE_RE.search(defn):
                report.fail("def", f"{word}: def contains GCIDE artifact")
            if not brackets_balanced(defn):
                report.fail("def", f"{word}: def has unbalanced () or []")
            if AUTHOR_TAIL_RE.search(defn):
                report.fail("def", f"{word}: def has trailing author attribution")
            if not unicodedata.is_normalized("NFC", defn):
                report.fail("def", f"{word}: def not NFC normalized")

        # Extract prefix + base lemma if present
        prefix_text = ""
        lemma: str | None = None
        def_body = defn
        pm = LEADING_PREFIX_RE.match(defn)
        if pm:
            prefix_text = pm.group(1)
            def_body = defn[pm.end():]
            lm = LEMMA_FROM_PREFIX_RE.search(prefix_text)
            if lm:
                lemma = lm.group(1).strip()

        # Self-stem leakage in def body
        match_forms_raw = entry.get("matchForms") or []
        if not isinstance(match_forms_raw, list):
            report.fail("schema", f"{word}: matchForms must be a list")
            match_forms_raw = []
        leak_terms = [word] + [mf for mf in match_forms_raw if isinstance(mf, str)]
        if lemma:
            leak_terms.append(lemma)
        if def_body and unicode_contains(def_body, leak_terms):
            report.fail("def", f"{word}: def leaks headword/form in body: {def_body!r}")

        # Check meta-def in def body
        for hit in check_meta_def(word, def_body, match_forms_raw, lemma, is_def=True):
            report.fail("def", f"{word}: meta-def pattern {hit} in def")

        # Collocation
        colloc = entry.get("collocation")
        if not isinstance(colloc, str) or not colloc.strip():
            report.fail("schema", f"{word}: missing collocation")
        else:
            cw = count_words(colloc)
            if cw < 2 or cw > 6:
                report.warn("collocation", f"{word}: collocation has {cw} words ({colloc!r})")

        # IPA & phonology checks
        ipa = entry.get("ipa")
        if not isinstance(ipa, str) or not re.match(r"^/.+/$", ipa):
            report.fail("ipa", f"{word}: ipa must be wrapped in /.../ (got {ipa!r})")
        else:
            inner = ipa[1:-1].strip()
            max_nuclei = max((len(VOWEL_NUCLEUS_RE.findall(tok)) for tok in inner.split()), default=0)
            is_polysyllabic = ("." in inner) or (max_nuclei >= 2)
            if is_polysyllabic and "ˈ" not in inner:
                report.fail("ipa", f"{word}: polysyllabic GA IPA missing primary stress ˈ ({ipa})")

            # Coda suffix checks anchored to explicit def prefix
            p_low = prefix_text.lower()
            ipa_tail = re.sub(r"[ˈˌ.\s]+", "", inner)
            if re.match(r"^(?:past|pp\.|past/pp\.|past tense|past part\.)", p_low):
                if not re.search(r"(?:[td]|ɪd|əd)$", ipa_tail):
                    report.fail("ipa", f"{word}: past/pp. headword IPA missing final /t|d|ɪd/ coda ({ipa})")
            elif re.match(r"^(?:3rd|pl\.|plural)", p_low):
                if not re.search(r"(?:[sz]|ɪz|əz)$", ipa_tail):
                    report.fail("ipa", f"{word}: -s/plural headword IPA missing final /s|z|ɪz/ coda ({ipa})")
            elif re.match(r"^(?:pres\.\s*p|present part)", p_low):
                if not ipa_tail.endswith("ɪŋ"):
                    report.fail("ipa", f"{word}: -ing headword IPA missing final /ɪŋ/ coda ({ipa})")

        # Synonyms: check rules and POS (NOT inflectional shape — per #16 & #18!)
        syns = entry.get("synonyms")
        tts_low = (entry.get("ttsText") or "").lower()
        if not isinstance(syns, list) or not (2 <= len(syns) <= 3):
            report.fail("synonyms", f"{word}: synonyms must be list of 2-3 strings (got {syns!r})")
        else:
            seen_syns: set[str] = set()
            for syn in syns:
                if not isinstance(syn, str) or not syn.strip():
                    report.fail("synonyms", f"{word}: empty/non-string synonym {syn!r}")
                    continue
                if syn != syn.lower():
                    report.fail("synonyms", f"{word}: synonym must be lowercase ({syn!r})")
                if len(syn.split()) > 2:
                    report.fail("synonyms", f"{word}: synonym exceeds 2 words ({syn!r})")
                if syn.lower() == word.lower() or (tts_low and syn.lower() == tts_low):
                    report.fail("synonyms", f"{word}: synonym duplicates headword ({syn!r})")
                if syn.lower() in seen_syns:
                    report.fail("synonyms", f"{word}: duplicate synonym ({syn!r})")
                seen_syns.add(syn.lower())
                if isinstance(pos, str) and syn.lower() in pos_by_word and pos_by_word[syn.lower()] != pos:
                    report.warn(
                        "synonyms",
                        f"{word} ({pos}): in-deck synonym {syn!r} has primary pos {pos_by_word[syn.lower()]}",
                    )

        # Vietnamese & Han-Viet guardrails
        vi = entry.get("vi")
        vi_tip = entry.get("vi_tip")
        if not isinstance(vi, str) or not vi.strip():
            report.fail("vi", f"{word}: empty or missing vi")
            vi = ""
        else:
            if not unicodedata.is_normalized("NFC", vi):
                report.fail("vi", f"{word}: vi not NFC normalized")
            if not VI_DIACRITIC_RE.search(vi):
                report.fail("vi", f"{word}: vi lacks Vietnamese diacritics ({vi!r})")
        if not isinstance(vi_tip, str):
            report.fail("vi", f"{word}: vi_tip must be string (empty allowed)")
            vi_tip = ""
        elif vi_tip and not unicodedata.is_normalized("NFC", vi_tip):
            report.fail("vi", f"{word}: vi_tip not NFC normalized")

        vi_combo = f"{vi} {vi_tip}"
        if CJK_RE.search(vi_combo):
            report.fail("han-viet", f"{word}: contains CJK/Chu Han characters in vi/vi_tip")
        if "Hán-Việt:" in vi_tip:
            if word in NO_HAN_VIET_WORDS:
                report.fail("han-viet", f"{word}: native/colloquial word must not include 'Hán-Việt:'")
            if not re.search(r"Hán-Việt:\s*[^—\n]+\s*—\s*.+", vi_tip):
                report.fail("han-viet", f"{word}: 'Hán-Việt:' tip must follow 'Hán-Việt: <term> — <note>.'")
        warning_framing_re = re.compile(
            r"tránh nhầm|tránh dùng|không dịch|không dùng|đừng nhầm",
            re.IGNORECASE,
        )
        has_warning_framing = bool(warning_framing_re.search(vi_tip))
        if word == "magnanimous":
            if "đại lượng" in vi.lower() or ("đại lượng" in vi_tip.lower() and not has_warning_framing):
                report.fail("han-viet", "magnanimous must not be glossed as 'đại lượng'")
        if word == "ubiquitous":
            if "vô sở bất tại" in vi.lower() or ("vô sở bất tại" in vi_tip.lower() and not has_warning_framing):
                report.fail("han-viet", "ubiquitous must not use archaic 'vô sở bất tại'")
        for ff in FALSE_FRIENDS:
            if ff in vi.lower() or (ff in vi_tip.lower() and not has_warning_framing):
                report.fail(
                    "han-viet",
                    f"{word}: false friend {ff!r} used without warning framing ('Tránh nhầm với' / 'Tránh dùng')",
                )
        if word == "pragmatic" and "thực dụng" in vi_combo.lower():
            if not re.search(r"sắc thái|tích cực|tiêu cực|trung lập|khác|không hàm ý|nghĩa rộng", vi_tip, re.IGNORECASE):
                report.fail("han-viet", "pragmatic + 'thực dụng' requires valence-shift caveat in vi_tip")
        if word == "ephemeral" and "phù du" in vi_combo.lower():
            if not re.search(r"sắc thái|tích cực|tiêu cực|trung lập|khác|không hàm ý|nghĩa bóng|thơ mộng", vi_tip, re.IGNORECASE):
                report.fail("han-viet", "ephemeral + 'phù du' requires valence-shift caveat in vi_tip")

        # Dual sentences
        s0 = entry.get("s_global")
        s1 = entry.get("s_viet")
        if not isinstance(s0, str) or not isinstance(s1, str):
            report.fail("sentences", f"{word}: s_global and s_viet must be strings")
            continue
        if s0 == s1:
            report.fail("sentences", f"{word}: s_global and s_viet are identical")

        forms = build_match_forms(word, entry)
        for label, sent in (("s_global", s0), ("s_viet", s1)):
            wc = count_words(sent)
            if wc < 10 or wc > 32:
                report.fail("sentences", f"{word} {label}: word count {wc} outside 10-32")
            if not unicodedata.is_normalized("NFC", sent):
                report.fail("sentences", f"{word} {label}: not NFC normalized")
            for hit in check_meta_def(word, sent, match_forms_raw, lemma, is_def=False):
                report.fail("meta-def", f"{word} {label}: meta-def pattern {hit}")
            if not unicode_find_all(sent, forms):
                report.fail("target-missing", f"{word} {label}: target word/matchForms not found")

        # Soft pedagogical warning: flag entries that negate the target word in BOTH s_global and s_viet
        near_neg_re = re.compile(
            r"\b(?:refus(?:e|es|ed|ing)|never|not|avoid(?:s|ed|ing)?|decline(?:s|d)?|instead of|rather than|without|cannot|can't|won't|wouldn't|would never|did not|didn't)\b"
            r"(?:\s+[A-Za-zÀ-ÿ'-]+){0,4}\s*$",
            re.IGNORECASE,
        )
        def _has_near_negation(sent_text: str) -> bool:
            for s_start, _s_end, _tok in unicode_find_all(sent_text, forms):
                prefix = sent_text[max(0, s_start - 56):s_start]
                if near_neg_re.search(prefix):
                    return True
            return False
        if _has_near_negation(s0) and _has_near_negation(s1):
            report.warn(
                "pedagogy",
                f"{word}: both s_global and s_viet appear to negate the target word (prefer at least one affirmative instance)",
            )

        # Vietnamese tourist cliche bans on s_viet
        for cliche in HARD_CLICHES:
            if unicode_find_all(s1, [cliche]):
                report.fail("cliche", f"{word} s_viet: banned tourist cliche {cliche!r}")
        for wc_term in WARN_CLICHES:
            if unicode_find_all(s1, [wc_term]):
                report.warn("cliche", f"{word} s_viet: review potential trope {wc_term!r}")

    # 5. Images, imgKind parity, cultural theme registry, live theme packs (hi/zh), exam wordlists, and PWA assets
    check_images(words, js_enrich if isinstance(js_enrich, dict) else None, report)
    check_themes(report)
    check_theme_packs(words, lexicon, report)
    check_wordlists(words, report)
    check_pwa(report)
    check_audio(words, lexicon, report)

    # 6. Node 22 blanker parity + app.js syntax
    if lexicon:
        check_node_blanker(lexicon, report)

    # 7. Static XSS / storage / timezone / zero-purple / copy-policy safety
    check_static_safety(report)

    # 8. Optional --full checks
    if args.full:
        check_full_pipeline(report)

    # Summary output
    for w in report.warnings:
        print(f"WARN  {w}")
    for e in report.errors:
        print(f"FAIL  {e}")

    print(
        f"\nValidation summary: {len(words)} words | "
        f"bundle={total_raw / 1024:.1f} KB raw / {total_gz / 1024:.1f} KB gz | "
        f"{len(report.warnings)} warning(s) | {len(report.errors)} error(s)"
    )
    if report.errors:
        return 1
    print("PASS: All invariants satisfied.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
