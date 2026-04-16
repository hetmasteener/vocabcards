#!/usr/bin/env python3
"""Export words, definitions, and sentences to vocab.csv for Google Sheets import."""
import json, re, csv
from pathlib import Path

ROOT = Path(__file__).parent

def load_js_var(path, varname):
    text = path.read_text()
    m = re.search(rf'const {varname}\s*=\s*(\[.*?\]|\{{.*?\}})\s*;', text, re.DOTALL)
    if not m:
        raise ValueError(f'{varname} not found in {path}')
    return json.loads(m.group(1))

words       = load_js_var(ROOT / 'definitions.js', 'WORDS')
definitions = load_js_var(ROOT / 'definitions.js', 'DEFINITIONS')
sentences   = load_js_var(ROOT / 'sentences.js',   'SENTENCES')

out = ROOT / 'vocab.csv'
with out.open('w', newline='', encoding='utf-8') as f:
    w = csv.writer(f)
    w.writerow(['Word', 'Definition', 'Sentence 1', 'Sentence 2'])
    for word in words:
        defn  = definitions.get(word) or ''
        sents = sentences.get(word) or []
        s1    = sents[0] if len(sents) > 0 else ''
        s2    = sents[1] if len(sents) > 1 else ''
        w.writerow([word, defn, s1, s2])

print(f'Wrote {len(words)} rows → {out}')
