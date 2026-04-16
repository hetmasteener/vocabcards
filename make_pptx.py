#!/usr/bin/env python3
"""Generate vocab flashcard PowerPoint from definitions.js and sentences.js."""
import json, re, colorsys, ctypes
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN

ROOT = Path(__file__).parent

SLIDE_W = Inches(13.33)
SLIDE_H = Inches(7.5)

# ── Data loading ──────────────────────────────────────────────────────────────

def load_js_var(path, varname):
    text = path.read_text()
    m = re.search(rf'const {varname}\s*=\s*(\[.*?\]|\{{.*?\}})\s*;', text, re.DOTALL)
    if not m:
        raise ValueError(f'{varname} not found in {path}')
    # Strip trailing commas (valid JS, not valid JSON)
    content = re.sub(r',(\s*[}\]])', r'\1', m.group(1))
    return json.loads(content)

words       = load_js_var(ROOT / 'definitions.js', 'WORDS')
definitions = load_js_var(ROOT / 'definitions.js', 'DEFINITIONS')
sentences   = load_js_var(ROOT / 'sentences.js',   'SENTENCES')

# ── Color logic (mirrors webapp wordHash / wordGradient) ──────────────────────

def word_hash(word):
    h = 0
    for c in word:
        # Simulate Math.imul(h*31 + charCode, 1) → 32-bit signed truncation
        h = ctypes.c_int32(h * 31 + ord(c)).value
    return abs(h)

def hsl_to_rgb(h_deg, s_pct, l_pct):
    r, g, b = colorsys.hls_to_rgb(h_deg / 360, l_pct / 100, s_pct / 100)
    return int(r * 255), int(g * 255), int(b * 255)

def word_colors(word):
    h  = word_hash(word)
    h1 = h % 360
    h2 = (h1 + 55) % 360
    return hsl_to_rgb(h1, 72, 52), hsl_to_rgb(h2, 80, 42)

# ── Helpers ───────────────────────────────────────────────────────────────────

def add_textbox(slide, text, left, top, width, height,
                font_size, bold=False, italic=False,
                color=(255, 255, 255), align=PP_ALIGN.CENTER):
    txb = slide.shapes.add_textbox(left, top, width, height)
    tf  = txb.text_frame
    tf.word_wrap = True
    p   = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size  = Pt(font_size)
    run.font.bold   = bold
    run.font.italic = italic
    run.font.color.rgb = RGBColor(*color)
    return txb

def add_filled_rect(slide, left, top, width, height, rgb):
    from pptx.enum.shapes import MSO_SHAPE_TYPE
    shape = slide.shapes.add_shape(1, left, top, width, height)
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(*rgb)
    shape.line.fill.background()  # no border
    return shape

def add_gradient_rect(slide, left, top, width, height, c1, c2, angle=135):
    shape = slide.shapes.add_shape(1, left, top, width, height)
    shape.fill.gradient()
    shape.fill.gradient_angle = angle
    stops = shape.fill.gradient_stops
    stops[0].position = 0.0
    stops[0].color.rgb = RGBColor(*c1)
    stops[1].position = 1.0
    stops[1].color.rgb = RGBColor(*c2)
    shape.line.fill.background()
    return shape

# ── Build presentation ────────────────────────────────────────────────────────

prs = Presentation()
prs.slide_width  = SLIDE_W
prs.slide_height = SLIDE_H
blank = prs.slide_layouts[6]  # blank layout

DARK_BG    = (15,  15,  26)   # #0f0f1a
WORD_LABEL = (160, 140, 220)  # muted purple
DEFN_COLOR = (230, 225, 245)  # near-white
SENT_COLOR = (157, 147, 184)  # dim lavender

print(f'Building {len(words)} × 2 = {len(words)*2} slides …')

for i, word in enumerate(words):
    defn  = definitions.get(word) or ''
    sents = sentences.get(word) or []
    c1, c2 = word_colors(word)

    # ── Front: gradient background + word ────────────────────────────────
    sf = prs.slides.add_slide(blank)
    add_gradient_rect(sf, 0, 0, SLIDE_W, SLIDE_H, c1, c2)
    add_textbox(sf, word.upper(),
                Inches(1), Inches(2.75), Inches(11.33), Inches(2),
                font_size=80, bold=True, color=(255, 255, 255))

    # ── Back: dark background + definition + sentences ────────────────────
    sb = prs.slides.add_slide(blank)
    add_filled_rect(sb, 0, 0, SLIDE_W, SLIDE_H, DARK_BG)

    # Accent bar at top (same gradient, thin)
    add_gradient_rect(sb, 0, 0, SLIDE_W, Inches(0.12), c1, c2)

    # Word label (small, muted)
    add_textbox(sb, word,
                Inches(1), Inches(0.25), Inches(11.33), Inches(0.55),
                font_size=20, color=WORD_LABEL)

    # Definition
    add_textbox(sb, defn,
                Inches(1), Inches(1.05), Inches(11.33), Inches(2.2),
                font_size=30, bold=False, color=DEFN_COLOR)

    # Sentences
    if sents:
        sent_text = '\n\n'.join(f'\u201c{s}\u201d' for s in sents[:2])
        add_textbox(sb, sent_text,
                    Inches(1), Inches(3.5), Inches(11.33), Inches(3.5),
                    font_size=19, italic=True, color=SENT_COLOR)

    if (i + 1) % 200 == 0:
        print(f'  {i+1}/{len(words)} …')

out = ROOT / 'vocab_flashcards.pptx'
prs.save(out)
print(f'Done — {len(words)*2} slides → {out}')
