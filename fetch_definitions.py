#!/usr/bin/env python3
"""Fetch definitions for all words using the dict binary → definitions.js"""
import subprocess
import json
import re
import sys
from pathlib import Path

WORDS_FILE = Path(__file__).parent / 'words.txt'
OUTPUT_FILE = Path(__file__).parent / 'definitions.js'


def get_raw(word):
    for db in ['-d wn', '']:
        cmd = f"dict {db} {word}".split()
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
        if r.stdout.strip() and 'No definitions found' not in r.stdout:
            return r.stdout
    return ''


def parse(output, word):
    # Prefer WordNet section
    wn = re.search(r'WordNet[^\n]*\n(.*?)(?=\nFrom |\Z)', output, re.DOTALL)
    section = wn.group(1) if wn else output

    defs = []
    cur = []
    in_def = False

    for line in section.splitlines():
        m = re.match(r'\s+(adj|adv?|n|v)\s+\d+:\s*(.*)', line)
        if m:
            if cur:
                defs.append(' '.join(cur))
            cur = [m.group(2).strip()]
            in_def = True
        elif in_def:
            stripped = line.strip()
            if stripped and not stripped.startswith('[syn:') and not stripped.startswith('From '):
                cur.append(stripped)
            elif not stripped:
                pass
            else:
                in_def = False

    if cur:
        defs.append(' '.join(cur))

    if not defs:
        # fallback: first long-ish line that isn't a header
        for line in output.splitlines():
            line = line.strip()
            if len(line) > 30 and not line.startswith('From ') and word.lower() not in line.lower()[:len(word) + 3]:
                return clean(line)
        return None

    return clean(defs[0])


def clean(text):
    text = re.sub(r'\[syn:.*?\]', '', text)
    text = re.sub(r'"[^"]*"', '', text)
    text = re.sub(r'\{[^}]*\}', '', text)
    text = re.sub(r'\s+', ' ', text).strip().rstrip(';,')
    return text[:300] or None


def main():
    words = [w.strip() for w in WORDS_FILE.read_text().splitlines() if w.strip()]
    definitions = {}

    for i, word in enumerate(words, 1):
        print(f'[{i:4}/{len(words)}] {word:<20}', end='', flush=True)
        try:
            raw = get_raw(word)
            defn = parse(raw, word) if raw else None
        except Exception as e:
            defn = None
            print(f'  error: {e}', file=sys.stderr)
        definitions[word] = defn
        print('OK' if defn else 'no definition')

    js = (
        f'const WORDS = {json.dumps(words, ensure_ascii=False)};\n'
        f'const DEFINITIONS = {json.dumps(definitions, indent=2, ensure_ascii=False)};\n'
    )
    OUTPUT_FILE.write_text(js)

    found = sum(1 for v in definitions.values() if v)
    print(f'\n{found}/{len(words)} definitions found → {OUTPUT_FILE}')


if __name__ == '__main__':
    main()
