#!/usr/bin/env python3
"""Generate vocabcards v2.0 PowerPoint deck from definitions.js, sentences.js, and enrichments.js.

Design:
  - Field-Manual & Lacquer Editorial dark slate/obsidian palette.
  - Includes POS, GA IPA, connotation badge, collocation, clean definition, dual
    sentences (Global + Vietnamese context), and optional Vietnamese/Han-Viet gloss.
  - Shares `load_js_var` from export_csv.py to safely handle JS trailing commas.

Font note:
  Vietnamese diacritics render best with a full-coverage font such as
  "Plus Jakarta Sans", "Noto Sans", or "DejaVu Sans" (default). Pass --font to override.
"""
from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

from export_csv import load_js_var

ROOT = Path(__file__).resolve().parent

# Field-Manual & Lacquer Editorial (Warm Obsidian Dark).
BG_OBSIDIAN = (20, 22, 25)     # #141619
SURFACE = (30, 34, 41)         # #1E2229
BORDER = (50, 57, 70)          # #323946
INK = (243, 239, 230)          # #F3EFE6
INK_MUTED = (168, 162, 158)    # #A8A29E
ACCENT = (224, 122, 95)        # #E07A5F terracotta
TONE_POS = (52, 211, 153)      # #34D399 jade
TONE_WARN = (251, 191, 36)     # #FBBF24 amber
TONE_NEG = (248, 113, 113)     # #F87171 coral-red
TONE_NEU = (148, 163, 184)     # #94A3B8 slate


def tone_color(tone: str) -> tuple[int, int, int]:
    return {
        "positive": TONE_POS,
        "negative": TONE_NEG,
        "neutral": TONE_NEU,
    }.get(tone, TONE_NEU)


def tone_label(tone: str) -> str:
    return {
        "positive": "+ Positive",
        "negative": "- Negative",
        "neutral": "+/- Neutral",
    }.get(tone, "Neutral")


def build_pptx(
    out_path: Path,
    font_name: str = "DejaVu Sans",
    include_vi: bool = True,
    limit: int = 0,
) -> int:
    try:
        from pptx import Presentation
        from pptx.dml.color import RGBColor
        from pptx.enum.text import PP_ALIGN
        from pptx.util import Inches, Pt
    except ImportError:
        print(
            "Error: python-pptx is not installed. Install with: pip install python-pptx",
            file=sys.stderr,
        )
        return 1

    words = load_js_var(ROOT / "definitions.js", "WORDS")
    definitions = load_js_var(ROOT / "definitions.js", "DEFINITIONS")
    sentences = load_js_var(ROOT / "sentences.js", "SENTENCES")
    enrich_path = ROOT / "enrichments.js"
    enrichments: dict[str, dict[str, Any]] = (
        load_js_var(enrich_path, "ENRICHMENTS") if enrich_path.exists() else {}
    )

    if limit > 0:
        words = words[:limit]

    slide_w = Inches(13.333)
    slide_h = Inches(7.5)
    prs = Presentation()
    prs.slide_width = slide_w
    prs.slide_height = slide_h
    blank = prs.slide_layouts[6]

    def add_rect(slide: Any, left: Any, top: Any, width: Any, height: Any, rgb: tuple[int, int, int]) -> Any:
        shape = slide.shapes.add_shape(1, left, top, width, height)
        shape.fill.solid()
        shape.fill.fore_color.rgb = RGBColor(*rgb)
        shape.line.fill.background()
        return shape

    def add_textbox(
        slide: Any,
        text: str,
        left: Any,
        top: Any,
        width: Any,
        height: Any,
        font_size: int,
        bold: bool = False,
        italic: bool = False,
        color: tuple[int, int, int] = INK,
        align: Any = PP_ALIGN.LEFT,
    ) -> Any:
        txb = slide.shapes.add_textbox(left, top, width, height)
        tf = txb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        p.alignment = align
        run = p.add_run()
        run.text = text
        run.font.name = font_name
        run.font.size = Pt(font_size)
        run.font.bold = bold
        run.font.italic = italic
        run.font.color.rgb = RGBColor(*color)
        return txb

    print(f"Building {len(words)} x 2 = {len(words) * 2} slides (font: {font_name}, vi={include_vi}) ...")

    for i, word in enumerate(words):
        defn = str(definitions.get(word) or "")
        sents = sentences.get(word) or []
        meta = enrichments.get(word) or {}
        pos = str(meta.get("pos") or "")
        ipa = str(meta.get("ipa") or "")
        tone = str(meta.get("tone") or "neutral")
        colloc = str(meta.get("collocation") or "")
        vi = str(meta.get("vi") or "")
        vi_tip = str(meta.get("vi_tip") or "")
        t_rgb = tone_color(tone)

        # Front slide: headword + POS + IPA + recall cue
        sf = prs.slides.add_slide(blank)
        add_rect(sf, 0, 0, slide_w, slide_h, BG_OBSIDIAN)
        add_rect(sf, 0, 0, slide_w, Inches(0.14), ACCENT)
        add_rect(sf, Inches(0.9), Inches(1.4), Inches(11.533), Inches(4.7), SURFACE)
        add_textbox(
            sf,
            word,
            Inches(1.2),
            Inches(2.5),
            Inches(10.933),
            Inches(1.5),
            font_size=68,
            bold=True,
            color=INK,
            align=PP_ALIGN.CENTER,
        )
        sub_parts = [p for p in (pos, ipa) if p]
        if sub_parts:
            add_textbox(
                sf,
                "   ".join(sub_parts),
                Inches(1.2),
                Inches(4.1),
                Inches(10.933),
                Inches(0.6),
                font_size=22,
                color=ACCENT,
                align=PP_ALIGN.CENTER,
            )
        add_textbox(
            sf,
            "Say it aloud and recall the meaning before advancing.",
            Inches(1.2),
            Inches(5.15),
            Inches(10.933),
            Inches(0.45),
            font_size=14,
            italic=True,
            color=INK_MUTED,
            align=PP_ALIGN.CENTER,
        )

        # Back slide: full structured entry
        sb = prs.slides.add_slide(blank)
        add_rect(sb, 0, 0, slide_w, slide_h, BG_OBSIDIAN)
        add_rect(sb, 0, 0, slide_w, Inches(0.14), t_rgb)

        header_bits = [word]
        if pos:
            header_bits.append(f"[{pos}]")
        if ipa:
            header_bits.append(ipa)
        add_textbox(
            sb,
            "   ".join(header_bits),
            Inches(0.85),
            Inches(0.4),
            Inches(8.8),
            Inches(0.55),
            font_size=22,
            bold=True,
            color=ACCENT,
        )
        add_textbox(
            sb,
            tone_label(tone),
            Inches(9.9),
            Inches(0.45),
            Inches(2.6),
            Inches(0.45),
            font_size=16,
            bold=True,
            color=t_rgb,
            align=PP_ALIGN.RIGHT,
        )

        add_rect(sb, Inches(0.85), Inches(1.05), Inches(11.633), Inches(0.03), BORDER)

        # Definition
        add_textbox(
            sb,
            defn,
            Inches(0.85),
            Inches(1.25),
            Inches(11.633),
            Inches(1.25),
            font_size=26,
            color=INK,
        )

        # Collocation
        y_cursor = 2.65
        if colloc:
            add_textbox(
                sb,
                f"Collocation:  {colloc}",
                Inches(0.85),
                Inches(y_cursor),
                Inches(11.633),
                Inches(0.45),
                font_size=16,
                bold=True,
                color=TONE_WARN,
            )
            y_cursor += 0.55

        # Dual sentences
        if len(sents) > 0 and sents[0]:
            add_textbox(
                sb,
                f"GLOBAL  —  {sents[0]}",
                Inches(0.85),
                Inches(y_cursor),
                Inches(11.633),
                Inches(1.05),
                font_size=16,
                italic=True,
                color=INK,
            )
            y_cursor += 1.15
        if len(sents) > 1 and sents[1]:
            add_textbox(
                sb,
                f"VIET NAM  —  {sents[1]}",
                Inches(0.85),
                Inches(y_cursor),
                Inches(11.633),
                Inches(1.05),
                font_size=16,
                italic=True,
                color=INK_MUTED,
            )
            y_cursor += 1.15

        # Optional Vietnamese / Han-Viet gloss box
        if include_vi and (vi or vi_tip):
            add_rect(sb, Inches(0.85), Inches(max(y_cursor, 5.55)), Inches(11.633), Inches(1.25), SURFACE)
            vi_lines = []
            if vi:
                vi_lines.append(f"VI: {vi}")
            if vi_tip:
                vi_lines.append(vi_tip)
            add_textbox(
                sb,
                "\n".join(vi_lines),
                Inches(1.1),
                Inches(max(y_cursor, 5.55) + 0.18),
                Inches(11.133),
                Inches(0.95),
                font_size=15,
                color=TONE_POS,
            )

        if (i + 1) % 200 == 0:
            print(f"  {i + 1}/{len(words)} ...")

    prs.save(out_path)
    print(f"Done — {len(words) * 2} slides -> {out_path}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build vocabcards v2.0 PowerPoint deck.")
    parser.add_argument("--output", type=Path, default=ROOT / "vocab_flashcards.pptx", help="Output .pptx path.")
    parser.add_argument(
        "--font",
        default="DejaVu Sans",
        help='Font family (default: "DejaVu Sans"; "Plus Jakarta Sans" / "Noto Sans" also great for Vietnamese).',
    )
    parser.add_argument("--no-vi", action="store_true", help="Omit Vietnamese / Han-Viet gloss box.")
    parser.add_argument("--limit", type=int, default=0, help="Only build first N cards (0 = all).")
    args = parser.parse_args()
    return build_pptx(args.output, font_name=args.font, include_vi=not args.no_vi, limit=args.limit)


if __name__ == "__main__":
    raise SystemExit(main())
