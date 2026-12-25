#!/usr/bin/env python3
"""Export vocabcards definitions, metadata, and dual sentences to CSV.

Reads definitions.js, sentences.js, and enrichments.js using a string-aware
trailing-comma stripper plus json.JSONDecoder().raw_decode() so legacy JS
trailing commas never crash export. Output is UTF-8-SIG (Excel / Google Sheets
Vietnamese-safe).
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import re
import tempfile
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent

CSV_COLUMNS = [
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

FORMULA_PREFIXES = ("=", "+", "-", "@", "\t", "\r")


def strip_trailing_commas(text: str) -> str:
    """Remove JS trailing commas before } or ] without touching string literals."""
    out: list[str] = []
    i = 0
    n = len(text)
    in_str = False
    escaped = False

    while i < n:
        ch = text[i]
        if in_str:
            out.append(ch)
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == '"':
                in_str = False
            i += 1
            continue

        if ch == '"':
            in_str = True
            out.append(ch)
            i += 1
            continue

        if ch == ",":
            j = i + 1
            while j < n and text[j] in " \t\r\n":
                j += 1
            if j < n and text[j] in "}]":
                i += 1
                continue

        out.append(ch)
        i += 1

    return "".join(out)


def load_js_var(path: Path, varname: str, *, allow_trailing_commas: bool = True) -> Any:
    """Parse `const <varname> = <JSON>;` using raw_decode (no greedy regex)."""
    text = path.read_text(encoding="utf-8")
    m = re.search(rf"\b(?:const|let|var)\s+{re.escape(varname)}\s*=\s*", text)
    if not m:
        raise ValueError(f"{varname} not found in {path}")
    payload = text[m.end():]
    if allow_trailing_commas:
        payload = strip_trailing_commas(payload)
    decoder = json.JSONDecoder()
    value, _ = decoder.raw_decode(payload)
    return value


def sanitize_cell(value: str, enabled: bool) -> str:
    if enabled and value and value.startswith(FORMULA_PREFIXES):
        return "'" + value
    return value


def atomic_write_csv(out_path: Path, rows: list[list[str]]) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(
        dir=str(out_path.parent),
        prefix=f".{out_path.name}.",
        suffix=".tmp",
    )
    tmp_path = Path(tmp_name)
    try:
        with os.fdopen(fd, "w", newline="", encoding="utf-8-sig") as f:
            writer = csv.writer(f, lineterminator="\n")
            writer.writerows(rows)
            f.flush()
            os.fsync(f.fileno())
        os.chmod(str(tmp_path), 0o644)
        os.replace(str(tmp_path), str(out_path))
    except Exception:
        if tmp_path.exists():
            tmp_path.unlink(missing_ok=True)
        raise


def export_csv(out_path: Path, sanitize_formulas: bool = False) -> int:
    defs_path = ROOT / "definitions.js"
    sents_path = ROOT / "sentences.js"
    enrich_path = ROOT / "enrichments.js"

    words = load_js_var(defs_path, "WORDS")
    definitions = load_js_var(defs_path, "DEFINITIONS")
    sentences = load_js_var(sents_path, "SENTENCES")
    enrichments: dict[str, dict[str, Any]] = {}
    if enrich_path.exists():
        enrichments = load_js_var(enrich_path, "ENRICHMENTS")

    rows: list[list[str]] = [CSV_COLUMNS]
    for word in words:
        defn = definitions.get(word) or ""
        sents = sentences.get(word) or []
        s_global = sents[0] if len(sents) > 0 else ""
        s_viet = sents[1] if len(sents) > 1 else ""
        meta = enrichments.get(word) or {}
        syns = meta.get("synonyms") or []
        syn_str = "; ".join(syns) if isinstance(syns, list) else str(syns)

        raw_row = [
            word,
            str(meta.get("pos") or ""),
            str(meta.get("ipa") or ""),
            str(meta.get("tone") or ""),
            str(defn),
            str(meta.get("collocation") or ""),
            syn_str,
            str(meta.get("vi") or ""),
            str(meta.get("vi_tip") or ""),
            str(s_global),
            str(s_viet),
        ]
        rows.append([sanitize_cell(cell, sanitize_formulas) for cell in raw_row])

    atomic_write_csv(out_path, rows)
    return len(words)


def main() -> int:
    parser = argparse.ArgumentParser(description="Export vocabcards dataset to UTF-8-SIG CSV.")
    parser.add_argument(
        "--output",
        type=Path,
        default=ROOT / "vocab.csv",
        help="Output CSV path (default: vocab.csv).",
    )
    parser.add_argument(
        "--sanitize-formulas",
        action="store_true",
        help="Prefix cells starting with =, +, -, @, tab, or CR with a single quote.",
    )
    args = parser.parse_args()

    count = export_csv(args.output, sanitize_formulas=args.sanitize_formulas)
    print(f"Wrote {count} entries (+ header = {count + 1} rows) -> {args.output}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
