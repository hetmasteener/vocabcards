# vocabcards

A zero-build, offline-friendly static web application for active recall and spaced repetition of **1,263 advanced English (C1/C2, GRE, IELTS 7.5+)** vocabulary words — built as a calm *Warm Paper & Lacquer Editorial* study companion tailored for Vietnamese and global learners, with a multi-language cultural theme architecture ready for Hindi and Chinese expansion.

## Highlights (v2.1)

- **1,263 curated entries** with single primary `pos`, General American stress-marked `ipa`, connotation `tone`, idiomatic `collocation`, same-POS `synonyms`, cleaned B1–B2 definitions, dual diagnostic sentences (`s_global` + `s_viet`), and optional Vietnamese / *Từ Hán-Việt* scaffolding.
- **Calmer v2.1 editorial interface**: slim 2-bar layout featuring **`Cards`**, **`Context Quiz`**, **`10-Word Sprint`**, and a dedicated **`About`** guide page, plus a collapsible **Deck options** tray (`Word order`, `Shuffle`, `New Art (46)` filter) so the study card sits right at eye level.
- **Zero-build static architecture** (`index.html`, `styles.css`, `app.js` + generated `definitions.js`, `sentences.js`, `enrichments.js`). Runs cleanly from GitHub Pages, `python3 -m http.server`, or `file://`.
- **Published FSRS-6 default 21-parameter DSR scheduler** (`r = 0.90` target retention) persisted in `localStorage` with non-destructive v1 → v2 migration, `vocab_known` backward sync, cross-tab sync, and JSON export/import.
- **46 upgraded text-free `800×450` editorial illustrations** — including **12 Vietnamese-themed editorial illustrations** (`adroit`, `abstemious`, `acerbic`, `macabre`, `abomination`, `grandstand`, `wanting`, `lurid`, `accumulate`, `abnegate`, `absolve`, `accede`) and replacements for legacy broken/portrait outliers (`lurid`, `macabre`, `risque`, `grandstand`, `wanting`). Build-time `imgKind` inspection suppresses un-upgraded legacy squares/portraits and safely masks burned-in labels on un-audited legacy widescreens.
- **Multi-Language Cultural Theme Architecture** (`data/themes.json`, `images/themes/<theme>/`, and `--theme vi|hi|zh|global` in `generate_images.py`) — Vietnamese (`vi`) and Global English (`global`) active today, with Hindi (`hi`) and Chinese (`zh`) cultural packs ready to drop in cleanly.

---

## SLA & Cognitive Science Research

The redesign is grounded in peer-reviewed cognitive science, FSI/DLI intensive language pedagogy, and adaptive spaced repetition, documented across three research reports, a consolidated Product Requirements Document, and multi-round design reviews:

- **Cognitive Science & SLA:** [`docs/research/01_cognitive_sla_scholar.md`](docs/research/01_cognitive_sla_scholar.md) — retrieval practice (`g = 0.50–0.74`), spacing vs. massing (Kornell 2009), published FSRS-6 adaptive spacing benchmark (`log loss 0.3661`, `AUC 0.6956` vs. SM-2 `0.616` / `0.6133`), Involvement Load Hypothesis *Evaluation* gains (Yanagisawa & Webb 2021/2022), Mayer's Redundancy/Coherence Principles, and Webb (2008) diagnostic context clues.
- **FSI/DLI Intensive Pedagogy & Edtech:** [FSI/DLI Intensive Pedagogy & Edtech Research](docs/research/02_fsi_dli_cia_rosetta_duolingo.md) — FSI and DLI intensive pacing realities, high-frequency collocation chunks, shadowing (`1.0×` + `0.75×` slow TTS), anti-interference interleaving (Tinkham 1993/1997; Laufer 1988 look-alike interference), and non-punitive streak design.
- **Vietnamese–English Contrastive Linguistics:** [`docs/research/03_vietnamese_learner_insights.md`](docs/research/03_vietnamese_learner_insights.md) — L1 glossing crossover (Yanagisawa et al. 2020; Hung & Hoang 2023), Sino-Vietnamese (*Từ Hán-Việt*) register alignment and false-friend hazards, analytic L1 inflection challenges, word stress, and English coda-cluster omission (`-ed`, `-s`, `CCC`).
- **Specification & Design Reviews:** [`docs/PRD.md`](docs/PRD.md) (v1.1) and Round 1–2 reviews in [`docs/reviews/review_language_tl.md`](docs/reviews/review_language_tl.md), [`docs/reviews/review_polyglot_phd.md`](docs/reviews/review_polyglot_phd.md), and [`docs/reviews/review_duolingo_staff_eng.md`](docs/reviews/review_duolingo_staff_eng.md).

---

## Vietnamese / *Từ Hán-Việt* Dual-Sentence Pedagogy

Every entry pairs **two distinct diagnostic English sentences** rather than replacing international context with localized examples:

1. **`Global Example` (`s_global`)** — authentic academic, legal, scientific, or journalistic prose preserving international collocations.
2. **`Everyday Vietnam Example` (`s_viet`)** — dignified modern Vietnamese and diaspora contexts spanning 6 pillars (tech/startups, university/research, family/intergenerational, monsoon/coastal climate adaptation, urban commerce/supply chains, contemporary arts/heritage), with **zero tourist clichés** (*phở*, *bánh mì*, *nón lá*, *cyclo*, *iced coffee*, *motorbike*, etc.).

### Vietnamese Meaning Disclosure (Settings + Card Back)

- **Show on tap *(default)*** — hides L1 pre-response and places a clear **`Show Vietnamese meaning · [V]`** button directly on the revealed card back and post-answer Context Quiz feedback so learners attempt English comprehension first.
- **Always show** — reveals the concise Vietnamese gloss (`vi`) and optional learner tip (`vi_tip`) immediately after flipping or answering.
- **Hide** — pure English immersion mode (also available via the **English only (Global)** theme in Settings).

When a natural Sino-Vietnamese parallel helps, `vi_tip` uses *Quốc ngữ* only in the format `"Hán-Việt: <term> — <concise usage/valence note>."` (no unverified *Chữ Hán*, no forced compounds on native Anglo-Saxon words, and explicit warnings for false friends and polarity shifts).

---

## Multi-Language Cultural Theme Architecture

`vocabcards` separates cultural context, L1 meaning bridges, and themed illustrations into a declarative registry at [`data/themes.json`](data/themes.json) so new language packs can be added without modifying pipeline or UI code:

| Theme ID | Language | Status | Meaning Bridge | Image Directory (Fallback) |
| :--- | :--- | :--- | :--- | :--- |
| `vi` | Vietnamese (*Tiếng Việt*) | **Active** | Hán-Việt | `images/themes/vi/` → `images/` |
| `global` | Global English | **Active** | — | `images/` |
| `hi` | Hindi (*हिन्दी*) | Planned | Tatsama / Sanskrit-origin | `images/themes/hi/` → `images/` |
| `zh` | Chinese (*中文*) | Planned | Chengyu / Formal Compound | `images/themes/zh/` → `images/` |

- **Image Resolution & Zero-Bloat Overrides:** `scripts/build_dataset.py` scans `images/themes/<theme>/<word>.webp` and emits an optional `themeImgs` map in `enrichments.js` only for headwords that have theme-specific overrides. The web app checks `meta.themeImgs?.[activeTheme]` and falls back cleanly to `images/<word>.webp`.
- **Themed Image Generation CLI:** `generate_images.py` reads cultural art-direction presets and anti-cliché rules directly from `data/themes.json` (with built-in fallbacks) via `--theme {vi,hi,zh,global}` and writes either to `images/` or to `images/themes/<theme>/` with `--themed-dir` (or any custom `--out-dir`).
- **Art Direction Guardrails:** Every theme specifies dignified modern and heritage editorial scenes (e.g., Hanoi/Saigon studios and Bat Trang workshops for `vi`; Bengaluru labs, Delhi/Mumbai studios, and monsoon architecture for `hi`; Suzhou courtyards, Shanghai/Shenzhen studios, and Jingdezhen kilns for `zh`) with strict anti-cliché and zero-text rules.

---

## Study Modes & About Page

1. **`Cards` (Dual-Code Flashcards)** — headword, `POS`, stress-marked GA `IPA`, `Listen` (`1.0×`) and `Slow` (`0.75×`) speech synthesis (`S` / `Shift+S`), optional hint (`H`, caps post-flip grade at `Hard`), clean illustration policy on card back, definition, collocation, synonyms, `Global Example` and `Everyday Vietnam Example` with `<mark class="hl">` highlighting and a single `Listen` button per sentence, inline Vietnamese meaning toggle, and 4-button FSRS-6 grading (`1 Again`, `2 Hard`, `3 Good`, `4 Easy`) with plain-English status badges (`New`, `Learning`, `Due today`, `Next in 3d`, `Mastered`). Collapsible **Deck options** hold word ordering, shuffle, and the `New Art (46)` filter.
2. **`Context Quiz`** — alternates `Global Example` and `Everyday Vietnam Example` using a Unicode `/giu` lookbehind/lookahead blanker (`matchForms[]` + `a(n)` masking + leak assertion). Hides `tone` and `vi` pre-response; defaults to verified `clean` artwork only; picks 3 same-`pos`, same-`tone`, shape-aligned distractors deterministically (`FNV-1a → Mulberry32 → Fisher-Yates`). Hinting caps grading at `Hard`; `Easy` is disabled in recognition quiz questions.
3. **`10-Word Sprint`** — FSI/DLI-inspired 10-word active session combining due reviews with spaced new words under anti-interference filtering (no synonym overlap, 4-char prefix collisions, or `Levenshtein <= 2` look-alikes). Missed, `Hard`, or hinted items return for quick in-session practice without inflating long-term FSRS stability.
4. **`About`** — calm editorial guide explaining the three study modes (with one-click launch buttons), Vietnamese support and planned Hindi/Chinese cultural themes, adaptive memory scheduling and rest-day streaks, artwork masking rules, and the full keyboard shortcut reference.

**Effort-Based Streaks:** Completing `1` 10-word Sprint or `15` spaced reviews logs the local calendar day (timezone-safe for UTC+7 `Asia/Ho_Chi_Minh`) with **2 automatic rolling rest days per 7-day window** — zero hearts, countdown timers, or fail-locks.

---

## Keyboard Shortcuts

All shortcuts ignore typing inside inputs/textareas/selects, active IME composition (`e.isComposing` / `keyCode === 229` for Vietnamese Telex/VNI), OS modifier combos (`Cmd`/`Ctrl`/`Alt`), and double-triggers on focused buttons.

| Key | Action |
| :--- | :--- |
| `Space` | Flip card / advance after quiz feedback |
| `←` / `→` | Previous / next card (`Cards` mode) |
| `1` – `4` | Grade card (`Again`/`Hard`/`Good`/`Easy`) on back, or choose Context Quiz option |
| `H` | Toggle progressive hint (caps grade at `Hard`) |
| `V` | Show/hide Vietnamese meaning on revealed card back or post-answer feedback |
| `Shift+V` | Pre-answer Vietnamese hint in Context Quiz (caps grade at `Hard`) |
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

`data/lexicon.json` (ordered JSON array of 1,263 entries), `data/clean_images.json`, and `data/themes.json` are the canonical sources of truth. Generated JS bundles (`definitions.js`, `sentences.js`, `enrichments.js`) are derived deterministically with Pillow image inspection.

```bash
# Build JS bundles (merges any data/shards/clean_imgs_*.json or vn_imgs_*.json into data/clean_images.json)
python3 scripts/build_dataset.py

# Verify emitted JS bundles match data/ and images/ byte-for-byte (no writes)
python3 scripts/build_dataset.py --check

# Remove temporary data/inputs/ and data/shards/ after a verified build
python3 scripts/build_dataset.py --cleanup-shards

# Export UTF-8-SIG CSV for Google Sheets / Excel (handles JS trailing commas safely)
python3 export_csv.py
python3 export_csv.py --sanitize-formulas --output vocab.csv

# Build editorial PowerPoint deck (optional; requires python-pptx)
python3 make_pptx.py --font "Plus Jakarta Sans"
python3 make_pptx.py --no-vi --limit 50

# Convert local PNGs to stripped-EXIF WebP (verifies integrity before backing up to images_orig/)
python3 convert_to_webp.py --aspect 16:9 --width 800

# Optional theme-aware API image generator (reads presets from data/themes.json)
python3 generate_images.py --theme vi --dry-run --limit 3
python3 generate_images.py --theme hi --themed-dir --dry-run --limit 3
python3 generate_images.py --theme zh --themed-dir --dry-run --limit 3
# GEMINI_API_KEY=... python3 generate_images.py --theme hi --themed-dir --limit 10
```

`fetch_definitions.py` is retained only as a cleaned-up legacy seed utility and refuses to overwrite an existing `definitions.js` without `--force-legacy`.

---

## Automated Validation

Run the full CI suite after modifying data, images, styles, docs, or app code:

```bash
# Core dataset, IPA, Han-Viet, anti-cliche, image/imgKind, themes.json, Node 22 blanker, and safety checks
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
- Pillow validation on all 1,263 `.webp` files (`0` `.png`, `0` 0-byte, `>= 44` verified `800×450` entries in `clean_images.json` — currently **46**, 100% `imgKind` and optional `themeImgs` parity).
- Validation of `data/themes.json` schema and required cultural packs (`vi`, `hi`, `zh`, `global`).
- Static scan banning `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`onclick=`, direct `localStorage.` outside wrappers, UTC `toISOString().slice(0, 10)`, bare `/\b` headword regexes, legacy purple palette colors, and out-of-scope agency copy across UI and `README.md`.

---

## Repository Layout

```text
vocabcards/
├── index.html, styles.css, app.js    # Zero-build static web app (Warm Paper & Lacquer UI)
├── definitions.js                    # GENERATED: WORDS + DEFINITIONS
├── sentences.js                      # GENERATED: SENTENCES ([s_global, s_viet])
├── enrichments.js                    # GENERATED: compact ENRICHMENTS (+ imgKind/cleanImg/themeImgs)
├── words.txt                         # Canonical ordered 1,263 headword keys
├── data/
│   ├── lexicon.json                  # Canonical ordered JSON array (1,263 core entries)
│   ├── clean_images.json             # Verified text-free 800x450 WebP manifest (46 entries)
│   └── themes.json                   # Multi-language cultural theme registry (vi, hi, zh, global)
├── images/                           # 1,263 x <word>.webp (+ optional images/themes/<theme>/)
├── scripts/build_dataset.py          # Atomic bundle builder (--check, --cleanup-shards)
├── tests/validate_vocab.py           # Automated CI validator (--full)
├── export_csv.py                     # Trailing-comma-safe UTF-8-SIG CSV exporter
├── make_pptx.py                      # Editorial dark-slate PowerPoint generator
├── convert_to_webp.py                # Verify-before-backup EXIF-stripped WebP converter
├── generate_images.py                # Theme-aware text-free 16:9 WebP CLI generator
├── fetch_definitions.py              # Legacy dict CLI seed tool (--force-legacy guard)
└── docs/                             # Research reports, PRD v1.1, and design reviews
```

## Visual Upgrade Roadmap

- **Phase 1 + v2.1 Vietnamese Editorial Refresh (Complete):** Repaired `lurid`, `macabre`, and `risque`, upgraded `abase`..`adversary`, promoted legacy portraits `grandstand` and `wanting`, and produced **12 Vietnamese-themed editorial illustrations** = **46** verified text-free `800×450` WebP illustrations.
- **Phase 2A:** Replace remaining **173** legacy squares (`advocate`..`compunction`) + **2** remaining non-16:9 outliers (`festoon`, `hodgepodge`).
- **Phase 2B:** Replace or OCR-audit remaining **1,042** legacy widescreen images to unlock full uncropped Context Quiz visual hints across the deck, and generate optional `images/themes/hi/` and `images/themes/zh/` cultural packs via `generate_images.py --theme hi|zh --themed-dir`.
