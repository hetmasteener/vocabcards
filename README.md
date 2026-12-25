# vocabcards

A zero-build, offline-friendly static web application for active recall and spaced repetition of **1,263 advanced English (C1/C2, GRE, IELTS 7.5+)** vocabulary words — built as a *Field-Manual & Lacquer Editorial* study companion tailored for Vietnamese and global learners.

## Highlights (v2.0)

- **1,263 curated entries** with single primary `pos`, General American stress-marked `ipa`, connotation `tone`, idiomatic `collocation`, same-POS `synonyms`, cleaned B1–B2 definitions, dual diagnostic sentences (`s_global` + `s_viet`), and optional Vietnamese / *Từ Hán-Việt* scaffolding.
- **Zero-build static architecture** (`index.html`, `styles.css`, `app.js` + generated `definitions.js`, `sentences.js`, `enrichments.js`). Runs cleanly from GitHub Pages, `python3 -m http.server`, or `file://`.
- **Published FSRS-6 default 21-parameter DSR scheduler** (`r = 0.90` target retention) persisted in `localStorage` with non-destructive v1 → v2 migration, `vocab_known` backward sync, cross-tab sync, and JSON export/import.
- **Three active study modes** replacing passive flip-and-drop cards.
- **Clean text-free 16:9 editorial illustrations**: Phase 1 replaces all 3 broken/missing images (`lurid`, `macabre`, `risque`) and upgrades the first 41 A-section cards (`abase`..`adversary`) = **44 verified text-free `800×450` WebP images**, while build-time `imgKind` suppresses legacy square/portrait cards and masks burned-in banners on un-audited legacy widescreens.

---

## SLA & Cognitive Science Research

The v2.0 redesign is documented across three research reports, a consolidated Product Requirements Document, and multi-round design reviews:

- **Cognitive Science & SLA:** [`docs/research/01_cognitive_sla_scholar.md`](docs/research/01_cognitive_sla_scholar.md) — retrieval practice (`g = 0.50–0.74`), spacing vs. massing (Kornell 2009), published FSRS-6 benchmark (`log loss 0.3661`, `AUC 0.6956` vs. SM-2 `0.616` / `0.6133`), Involvement Load Hypothesis *Evaluation* gains (Yanagisawa & Webb 2021/2022), Mayer's Redundancy/Coherence Principles, and Webb (2008) diagnostic context clues.
- **Intensive Language Programs & Edtech:** [`docs/research/02_fsi_dli_cia_rosetta_duolingo.md`](docs/research/02_fsi_dli_cia_rosetta_duolingo.md) — FSI/DLI/CIA pacing realities, collocation chunks, shadowing (`1.0×` + `0.75×` slow TTS), anti-interference interleaving (Tinkham 1993/1997; Laufer 1988 *synforms*), and Duolingo HLR / non-punitive streak design.
- **Vietnamese–English Contrastive Linguistics:** [`docs/research/03_vietnamese_learner_insights.md`](docs/research/03_vietnamese_learner_insights.md) — L1 glossing crossover (Yanagisawa et al. 2020; Hung & Hoang 2023), Sino-Vietnamese (*Từ Hán-Việt*) register alignment and false-friend hazards, analytic L1 inflection challenges, word stress, and English coda-cluster omission (`-ed`, `-s`, `CCC`).
- **Specification & Design Reviews:** [`docs/PRD.md`](docs/PRD.md) (v1.1) and Round 1–2 reviews in [`docs/reviews/review_language_tl.md`](docs/reviews/review_language_tl.md), [`docs/reviews/review_polyglot_phd.md`](docs/reviews/review_polyglot_phd.md), and [`docs/reviews/review_duolingo_staff_eng.md`](docs/reviews/review_duolingo_staff_eng.md).

---

## Vietnamese / *Từ Hán-Việt* Dual-Sentence Pedagogy

Every entry pairs **two distinct diagnostic sentences** rather than replacing global context with localized examples:

1. **`GLOBAL` (`s_global`)** — authentic academic, legal, scientific, or journalistic prose preserving international high-MI collocations.
2. **`VIỆT NAM` (`s_viet`)** — dignified modern Vietnamese and diaspora contexts spanning 6 pillars (tech/startups, university/research, family/intergenerational, monsoon/coastal climate adaptation, urban commerce/supply chains, contemporary arts/heritage), with **zero tourist clichés** (*phở*, *bánh mì*, *nón lá*, *cyclo*, *iced coffee*, *motorbike*, etc.).

### 3-State Vietnamese Toggle (`VI: On` / `VI: Tap` / `VI: Off`)

- **`VI: Tap` *(default)*** — hides L1 pre-response and shows a collapsed disclosure pill (`Hiện Tiếng Việt · [V]`) on the card back / quiz feedback so learners attempt L2 comprehension first.
- **`VI: On`** — reveals the concise Vietnamese gloss (`vi`) and optional learner tip (`vi_tip`) immediately after flipping or answering.
- **`VI: Off`** — pure English immersion mode.

When a natural Sino-Vietnamese parallel helps, `vi_tip` uses *Quốc ngữ* only in the format `"Hán-Việt: <term> — <concise usage/valence note>."` (no unverified *Chữ Hán*, no forced compounds on native Anglo-Saxon words, and explicit warnings for false friends and polarity shifts).

---

## Study Modes

1. **Flashcard (Dual-Code)** — headword, `POS`, stress-marked GA `IPA`, `1.0×` / `0.75×` speech synthesis (`S` / `Shift+S`), optional hint (`H`, caps post-flip grade at `Hard`), clean illustration policy on card back, definition, collocation, synonyms, dual sentences with `<mark class="hl">` highlighting, `VI` bridge, and 4-button FSRS-6 grading (`1 Again`, `2 Hard`, `3 Good`, `4 Easy`) with zero-skip queue advancement.
2. **Active Cloze Quiz** — alternates `s_global` and `s_viet` using a Unicode `/giu` lookbehind/lookahead blanker (`matchForms[]` + `a(n)` masking + leak assertion). Hides `tone` and `vi` pre-response; defaults to `imgKind === "clean"` images only; picks 3 same-`pos`, same-`tone`, shape-aligned distractors deterministically (`FNV-1a → Mulberry32 → Fisher-Yates`). Hinting caps grading at `Hard`; `Easy` is disabled in recognition MCQ.
3. **10-Word Crash Sprint** — FSI/CIA-style bounded session combining overdue/due reviews with dispersed **Smart Order** new cards under anti-interference filtering (no synonym overlap, 4-char prefix collisions, or `Levenshtein <= 2` synforms). Missed, `Hard`, or hinted items re-queue inside the sprint for working-memory repair without inflating long-term FSRS stability.

**Effort-Based Streaks:** Completing `1` 10-word Sprint or `15` spaced reviews logs the local calendar day (timezone-safe for UTC+7 `Asia/Ho_Chi_Minh`) with **2 automatic rolling rest days per 7-day window** — zero hearts, countdown timers, or fail-locks.

---

## Keyboard Shortcuts

All shortcuts ignore typing inside inputs/textareas/selects, active IME composition (`e.isComposing` / `keyCode === 229` for Vietnamese Telex/VNI), OS modifier combos (`Cmd`/`Ctrl`/`Alt`), and double-triggers on focused buttons.

| Key | Action |
| :--- | :--- |
| `Space` | Flip card / advance after quiz feedback |
| `←` / `→` | Previous / next card (Flashcard mode) |
| `1` – `4` | Grade card (`Again`/`Hard`/`Good`/`Easy`) on back, or choose Cloze option |
| `H` | Toggle progressive hint (caps grade at `Hard`) |
| `V` | Reveal/toggle Vietnamese box on revealed back or post-answer feedback |
| `Shift+V` | Explicit pre-answer Vietnamese peek in Cloze (caps grade at `Hard`) |
| `S` / `Shift+S` | Play headword TTS at `1.0×` / slow rate (`0.75×` default) |
| `A` / `Shift+A` | Play sentence TTS at `1.0×` / slow rate |
| `/` | Focus diacritic-insensitive search (`phu du` matches `phù du`) |
| `Esc` | Close modal → clear/blur search → collapse open hint |

---

## Running Locally

No build step or package manager is required to use the app:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser. Opening `index.html` directly via `file://` also works for core studying.

---

## Data Pipeline & Tooling

`data/lexicon.json` (ordered JSON array of 1,263 entries) and `data/clean_images.json` are the canonical sources of truth. Generated JS bundles (`definitions.js`, `sentences.js`, `enrichments.js`) are derived deterministically with Pillow image inspection.

```bash
# Build JS bundles from data/shards/ (if present) or data/lexicon.json + data/clean_images.json
python3 scripts/build_dataset.py

# Verify emitted JS bundles match data/ and images/ byte-for-byte (no writes)
python3 scripts/build_dataset.py --check

# Remove temporary data/inputs/ and data/shards/ after a verified build
python3 scripts/build_dataset.py --cleanup-shards

# Export UTF-8-SIG CSV for Google Sheets / Excel (handles JS trailing commas safely)
python3 export_csv.py
python3 export_csv.py --sanitize-formulas --output vocab.csv

# Build Field-Manual PowerPoint deck (optional; requires python-pptx)
python3 make_pptx.py --font "Plus Jakarta Sans"
python3 make_pptx.py --no-vi --limit 50

# Convert local PNGs to stripped-EXIF WebP (verifies integrity before backing up to images_orig/)
python3 convert_to_webp.py --aspect 16:9 --width 800

# Optional future API image generator (Phase 1 uses built-in AI image generation instead)
python3 generate_images.py --dry-run
# GEMINI_API_KEY=... GEMINI_IMAGE_MODEL=... python3 generate_images.py --limit 10
```

`fetch_definitions.py` is retained only as a cleaned-up legacy seed utility and refuses to overwrite an existing `definitions.js` without `--force-legacy`.

---

## Automated Validation

Run the full CI suite after modifying data, images, styles, or app code:

```bash
# Core dataset, IPA, Han-Viet, anti-cliche, image/imgKind, Node 22 blanker, and code-safety checks
python3 tests/validate_vocab.py

# Full verification (adds build_dataset.py --check and export_csv.py smoke test)
python3 tests/validate_vocab.py --full
```

Key checks include:
- Exact NFC key parity and order across `words.txt`, `data/lexicon.json` (array shape), `definitions.js`, `sentences.js`, and `enrichments.js`.
- Strict `json.loads()` parsing (zero trailing commas), LF line endings, UTF-8 without BOM, and bundle-size budget warning (`> 1.2 MB` raw / `> 360 KB` gz).
- Zero dirty definitions (`; ;`, `[ant:`, GCIDE markers, truncations, unbalanced brackets, trailing author tags, `> 180` chars).
- Strict GA IPA stress & coda checks, `pos`/`tone` enums, same-POS `synonyms` rules, and *Từ Hán-Việt* syntax / false-friend / no-*Chữ Hán* linter.
- Dual-sentence word counts (`10–32`), expanded meta-definition ban regex (incl. `matchForms`), Vietnamese tourist-cliché ban regex, and Node 22 Unicode `/giu` blanker parity across all 2,526 sentences.
- Pillow validation on all 1,263 `.webp` files (`0` `.png`, `0` 0-byte, exact `800×450` for `clean_images.json`, 100% `imgKind` parity).
- Static scan banning `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`onclick=`, direct `localStorage.` outside wrappers, UTC `toISOString().slice(0, 10)`, bare `/\b` headword regexes, and legacy purple palette colors.

---

## Repository Layout

```text
vocabcards/
├── index.html, styles.css, app.js    # Zero-build static web app (Field-Manual editorial UI)
├── definitions.js                    # GENERATED: WORDS + DEFINITIONS
├── sentences.js                      # GENERATED: SENTENCES ([s_global, s_viet])
├── enrichments.js                    # GENERATED: compact ENRICHMENTS (+ imgKind/cleanImg)
├── words.txt                         # Canonical ordered 1,263 headword keys
├── data/
│   ├── lexicon.json                  # Canonical ordered JSON array (1,263 core entries)
│   └── clean_images.json             # Verified text-free 800x450 WebP manifest (+ captions)
├── images/                           # 1,263 x <word>.webp
├── scripts/build_dataset.py          # Atomic bundle builder (--check, --cleanup-shards)
├── tests/validate_vocab.py           # Automated CI validator (--full)
├── export_csv.py                     # Trailing-comma-safe UTF-8-SIG CSV exporter
├── make_pptx.py                      # Field-Manual dark-slate PowerPoint generator
├── convert_to_webp.py                # Verify-before-backup EXIF-stripped WebP converter
├── generate_images.py                # Optional text-free 16:9 WebP CLI generator
├── fetch_definitions.py              # Legacy dict CLI seed tool (--force-legacy guard)
└── docs/                             # Research reports, PRD v1.1, and design reviews
```

## Visual Upgrade Roadmap

- **Phase 1 (Complete in v2.0):** Repair `lurid`, `macabre`, and `risque` (deleting 0-byte `.png`s) + upgrade `abase`..`adversary` = **44** clean text-free `800×450` WebP editorial illustrations.
- **Phase 2A:** Replace remaining **173** legacy squares (`advocate`..`compunction`) + **4** non-16:9 outliers (`festoon`, `grandstand`, `hodgepodge`, `wanting`).
- **Phase 2B:** Replace or OCR-audit remaining **1,042** legacy widescreen images to unlock full uncropped Cloze visual hints across the deck.
