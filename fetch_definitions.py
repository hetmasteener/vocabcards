#!/usr/bin/env python3
"""LEGACY seed utility: fetch raw dictionary definitions via the `dict` CLI.

NOTE: vocabcards v2.0 uses `data/lexicon.json` + `scripts/build_dataset.py` as
the canonical source of truth. This script refuses to overwrite an existing
curated `definitions.js` unless `--force-legacy` is explicitly passed.

Cleanup improvements over v1:
  - Strips WordNet `; ;` gaps, `[syn: ...]`, `[ant: ...]`, and dangling `[ant` / `[syn` fragments.
  - Strips GCIDE / Webster 1913 headers (`Word \\...\\`, `v. t.`, `[imp. & p. p. ...]`, `p. pr.`).
  - Strips trailing ` - Author` quote attributions.
  - Repairs/trims unbalanced `()` / `[]` and avoids mid-word 300-char truncations.
  - Writes UTF-8 (no BOM, LF) atomically with strict valid JSON (zero trailing commas).
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WORDS_FILE = ROOT / "words.txt"
OUTPUT_FILE = ROOT / "definitions.js"


def get_raw(word: str) -> str:
    for db in (["-d", "wn"], []):
        cmd = ["dict", *db, word]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
        if r.stdout.strip() and "No definitions found" not in r.stdout:
            return r.stdout
    return ""


def _trim_unbalanced_brackets(text: str) -> str:
    """Drop trailing unclosed `(` or `[` clauses and stray unmatched closers."""
    out: list[str] = []
    stack: list[tuple[str, int]] = []
    pairs = {")": "(", "]": "["}
    for ch in text:
        if ch in "([":
            stack.append((ch, len(out)))
            out.append(ch)
        elif ch in ")]":
            expected = pairs[ch]
            if stack and stack[-1][0] == expected:
                stack.pop()
                out.append(ch)
            # else drop stray closing delimiter
        else:
            out.append(ch)
    if stack:
        cut_at = min(pos for _, pos in stack)
        out = out[:cut_at]
    return "".join(out).strip()


def _truncate_clean(text: str, max_len: int = 180) -> str:
    if len(text) <= max_len:
        return text
    # Prefer cutting at sentence boundary or semicolon/comma inside budget.
    window = text[: max_len - 1]
    for sep in (". ", "; ", ", "):
        idx = window.rfind(sep)
        if idx >= 40:
            return window[:idx].rstrip(";, ")
    space_idx = window.rfind(" ")
    if space_idx >= 20:
        return window[:space_idx].rstrip(";, ")
    return window.rstrip(";, ")


def clean(text: str | None) -> str | None:
    if not text:
        return None
    # Strip GCIDE / Webster 1913 headword + etymology/inflection prefixes.
    text = re.sub(r"^[A-Z][A-Za-z'-]*\s*\\[^\\]+\\,?\s*", "", text)
    text = re.sub(r"\\[^\\]+\\", "", text)
    text = re.sub(r"\b(?:v\.\s*[ti]\.|n\.;\s*pl\.|adj\.|adv\.|p\.\s*pr\.|p\.\s*p\.)\s*", "", text)
    text = re.sub(r"\[imp\..*?\]", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\[imp\..*$", "", text, flags=re.IGNORECASE)

    # Strip WordNet cross-references, examples, and etymology braces.
    text = re.sub(r"\[(?:syn|ant):[^\]]*\]", "", text, flags=re.IGNORECASE)
    text = re.sub(r"\[(?:syn|ant):?.*$", "", text, flags=re.IGNORECASE)
    text = re.sub(r'"[^"]*"', "", text)
    text = re.sub(r"\{[^}]*\}", "", text)

    # Strip repeated empty WordNet semicolon slots (`; ; ;`).
    text = re.sub(r"(?:;\s*){2,}", "; ", text)
    text = re.sub(r"\s+", " ", text).strip()

    # Strip trailing ` - Author Name` quote attributions.
    text = re.sub(r"\s+[-–—]\s+[A-Z][A-Za-z.' ]{1,40}$", "", text)

    # Balance brackets and remove stray punctuation before normalizing end.
    text = _trim_unbalanced_brackets(text)
    text = re.sub(r"\s*;\s*$", "", text)
    text = re.sub(r"^[,;:\s]+", "", text)
    text = text.strip(" ,;:-")
    if not text:
        return None

    text = _truncate_clean(text, max_len=180)
    text = text.rstrip(" ,;:-")
    if not text:
        return None
    if not text.endswith("."):
        text += "."
    return text[0].upper() + text[1:]


def parse(output: str, word: str) -> str | None:
    wn = re.search(r"WordNet[^\n]*\n(.*?)(?=\nFrom |\Z)", output, re.DOTALL)
    section = wn.group(1) if wn else output

    defs: list[str] = []
    cur: list[str] = []
    in_def = False

    for line in section.splitlines():
        m = re.match(r"\s+(adj|adv?|n|v)\s+\d+:\s*(.*)", line)
        if m:
            if cur:
                defs.append(" ".join(cur))
            cur = [m.group(2).strip()]
            in_def = True
        elif in_def:
            stripped = line.strip()
            if (
                stripped
                and not stripped.startswith(("[syn:", "[ant:", "From "))
            ):
                cur.append(stripped)
            elif not stripped:
                pass
            else:
                in_def = False

    if cur:
        defs.append(" ".join(cur))

    if not defs:
        for line in output.splitlines():
            stripped = line.strip()
            if (
                len(stripped) > 30
                and not stripped.startswith(("From ", "["))
                and word.lower() not in stripped.lower()[: len(word) + 3]
            ):
                return clean(stripped)
        return None

    return clean(defs[0])


def atomic_write_text(path: Path, content: str) -> None:
    fd, tmp_name = tempfile.mkstemp(
        dir=str(path.parent),
        prefix=f".{path.name}.",
        suffix=".tmp",
    )
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(content.encode("utf-8"))
            f.flush()
            os.fsync(f.fileno())
        os.chmod(str(tmp_path), 0o644)
        os.replace(str(tmp_path), str(path))
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def main() -> int:
    parser = argparse.ArgumentParser(description="LEGACY: fetch raw WordNet/GCIDE definitions via dict CLI.")
    parser.add_argument(
        "--force-legacy",
        action="store_true",
        help="Confirm overwriting existing definitions.js with raw dict CLI output.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=OUTPUT_FILE,
        help="Output JS file (default: definitions.js).",
    )
    args = parser.parse_args()

    if args.output.exists() and not args.force_legacy:
        print(
            f"Refusing to overwrite existing curated {args.output}.\n"
            "vocabcards v2.0 uses data/lexicon.json + `python3 scripts/build_dataset.py`.\n"
            "Re-run with --force-legacy only if you intentionally want raw dict output.",
            file=sys.stderr,
        )
        return 1

    words = [w.strip() for w in WORDS_FILE.read_text(encoding="utf-8").splitlines() if w.strip()]
    definitions: dict[str, str | None] = {}

    for i, word in enumerate(words, 1):
        print(f"[{i:4}/{len(words)}] {word:<20}", end="", flush=True)
        try:
            raw = get_raw(word)
            defn = parse(raw, word) if raw else None
        except Exception as exc:
            defn = None
            print(f"  error: {exc}", file=sys.stderr)
        definitions[word] = defn
        print("OK" if defn else "no definition")

    js = (
        f"const WORDS = {json.dumps(words, indent=2, ensure_ascii=False)};\n"
        f"const DEFINITIONS = {json.dumps(definitions, indent=2, ensure_ascii=False)};\n"
    )
    atomic_write_text(args.output, js)

    found = sum(1 for v in definitions.values() if v)
    print(f"\n{found}/{len(words)} definitions found -> {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
