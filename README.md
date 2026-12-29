# vocabcards

A zero-build, offline-friendly static web application for active recall and spaced repetition of **1,263 advanced English (C1/C2, GRE, IELTS 7.5+)** vocabulary words — built as a calm *Warm Paper & Lacquer Editorial* study companion with live multi-language cultural theme packs for **Vietnamese** (full 1,263-card deck), **Hindi** (50-card preview), **Chinese** (50-card preview), and **Global English**.

## Highlights (v2.2)

- **1,263 curated entries** with single primary `pos`, General American stress-marked `ipa`, connotation `tone`, idiomatic `collocation`, same-POS `synonyms`, cleaned B1–B2 definitions, dual diagnostic sentences (`s_global` + `s_viet`), and optional Vietnamese / *Từ Hán-Việt* scaffolding.
- **Live Multi-Language Cultural Theme Packs** (`data/themes.json`, `data/packs/hi.json`, `data/packs/zh.json`, `theme_packs.js`, and `images/themes/{hi,zh}/`):
  - **Vietnamese (`vi`, Active · 1,263 cards)** — full deck with *Từ Hán-Việt* register bridges and `Everyday Vietnam Example` sentences.
  - **Hindi (`hi`, Preview · 50 cards)** — live 50-card starter pack with Devanagari (*हिन्दी*) glosses, *Tatsama* / Sanskrit-origin register tips, `Everyday India Example` sentences, and India-themed `800×450` editorial illustrations.
  - **Chinese (`zh`, Preview · 50 cards)** — live 50-card starter pack with Simplified Chinese (*中文*) glosses, *Chengyu* / formal compound register tips, `Everyday China Example` sentences, and China-themed `800×450` editorial illustrations.
  - **Global English (`global`, Active · 1,263 cards)** — English-only immersion with `Global Example` sentences and zero L1 scaffolding.
- **Curated Exam Wordlist Decks (GRE & TOEFL)** (`data/wordlists.json` → `wordlists.js`) — 5 verified exam subsets (**Barron's 333 GRE**, **Magoosh GRE**, **GregMat Vocab Mountain**, **Coxhead Academic Word List [AWL]**, and **TOEFL iBT Essential**) accessible from **Deck options ▾** and the **About** page to scope **Cards**, **Context Quiz**, and **10-Word Sprint**.
- **Calmer editorial interface**: slim 2-bar layout featuring **`Cards`**, **`Context Quiz`**, **`10-Word Sprint`**, and a dedicated **`About`** guide page, plus a collapsible **Deck options** tray (`Exam / Wordlist Deck`, `Word order`, `Shuffle`, artwork/pack filters) so the study card sits right at eye level.
- **Zero-build static architecture** (`index.html`, `styles.css`, `app.js` + generated `definitions.js`, `sentences.js`, `enrichments.js`, `theme_packs.js`, `wordlists.js`). Runs cleanly from GitHub Pages, `python3 -m http.server`, or `file://`.
- **Published FSRS-6 default 21-parameter DSR scheduler** (`r = 0.90` target retention) persisted in `localStorage` with non-destructive v1 → v2 migration, `vocab_known` backward sync, cross-tab sync, and JSON export/import.
- **Text-free `800×450` editorial illustrations** — built across incremental Vietnamese editorial illustration waves plus dedicated 50-card Hindi (`images/themes/hi/`) and Chinese (`images/themes/zh/`) cultural illustration packs. Build-time Pillow `imgKind` inspection verifies every WebP and safely suppresses or masks any un-upgraded legacy artwork.

---

## SLA & Cognitive Science Research

The redesign is grounded in peer-reviewed cognitive science, FSI/DLI intensive language pedagogy, and adaptive spaced repetition, documented across three research reports, a consolidated Product Requirements Document, and multi-round design reviews:

- **Cognitive Science & SLA:** [`docs/research/01_cognitive_sla_scholar.md`](docs/research/01_cognitive_sla_scholar.md) — retrieval practice (`g = 0.50–0.74`), spacing vs. massing (Kornell 2009), published FSRS-6 adaptive spacing benchmark (`log loss 0.3661`, `AUC 0.6956` vs. SM-2 `0.616` / `0.6133`), Involvement Load Hypothesis *Evaluation* gains (Yanagisawa & Webb 2021/2022), Mayer's Redundancy/Coherence Principles, and Webb (2008) diagnostic context clues.
- **FSI/DLI Intensive Pedagogy & Edtech:** [FSI/DLI Intensive Pedagogy & Edtech Research](docs/research/02_fsi_dli_cia_rosetta_duolingo.md) — FSI and DLI intensive pacing realities, high-frequency collocation chunks, shadowing (`1.0×` + `0.75×` slow TTS), anti-interference interleaving (Tinkham 1993/1997; Laufer 1988 look-alike interference), and non-punitive streak design.
- **Vietnamese–English Contrastive Linguistics:** [`docs/research/03_vietnamese_learner_insights.md`](docs/research/03_vietnamese_learner_insights.md) — L1 glossing crossover (Yanagisawa et al. 2020; Hung & Hoang 2023), Sino-Vietnamese (*Từ Hán-Việt*) register alignment and false-friend hazards, analytic L1 inflection challenges, word stress, and English coda-cluster omission (`-ed`, `-s`, `CCC`).
- **Specification & Design Reviews:** [`docs/PRD.md`](docs/PRD.md) (v1.1) and design reviews in [`docs/reviews/review_language_tl.md`](docs/reviews/review_language_tl.md), [`docs/reviews/review_polyglot_phd.md`](docs/reviews/review_polyglot_phd.md), [`docs/reviews/review_duolingo_staff_eng.md`](docs/reviews/review_duolingo_staff_eng.md), and [`docs/reviews/ux_v2_review.md`](docs/reviews/ux_v2_review.md).

---

## Multi-Language Cultural Theme Packs

`vocabcards` separates cultural context, L1 meaning bridges, and themed illustrations into a declarative registry at [`data/themes.json`](data/themes.json), paired with pack JSON files in `data/packs/` and a compiled static JS bundle at `theme_packs.js`:

| Theme ID | Language | Status | Pack Size | Meaning Bridge | Source & Bundle | Image Directory (Fallback) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `vi` | Vietnamese (*Tiếng Việt*) | **Active** | 1,263 cards | Hán-Việt | `data/lexicon.json` → `enrichments.js` | `images/` |
| `hi` | Hindi (*हिन्दी*) | **Preview** | 50 cards | Tatsama / Sanskrit-origin | `data/packs/hi.json` → `theme_packs.js` | `images/themes/hi/` → `images/` |
| `zh` | Chinese (*中文*) | **Preview** | 50 cards | Chengyu / Formal Compound | `data/packs/zh.json` → `theme_packs.js` | `images/themes/zh/` → `images/` |
| `global` | Global English | **Active** | 1,263 cards | — | `data/lexicon.json` | `images/` |

### Dual-Sentence Pedagogy & Native Meaning Disclosure

Every entry pairs **two distinct diagnostic English sentences** rather than replacing international context with localized examples:

1. **`Global Example` (`s_global`)** — authentic academic, legal, scientific, or journalistic prose preserving international collocations.
2. **Cultural Example (`Everyday Vietnam Example`, `Everyday India Example`, or `Everyday China Example`)** — dignified modern and heritage contexts (tech/engineering studios, universities, publishing, architecture, coastal/monsoon resilience, artisan workshops, family dynamics) with **zero tourist clichés**.

In **Settings → Language & Cultural Theme**, learners switch live between Vietnamese, Hindi (50-card preview), Chinese (50-card preview), and English only (Global). **Native language meaning on card back** controls L1 disclosure across Vietnamese, Hindi, and Chinese:

- **Show on tap *(default)*** — hides L1 pre-response and places a clear inline toggle (`Show Vietnamese / Hindi / Chinese meaning · [V]`) on the revealed card back and post-answer Context Quiz feedback so learners attempt English comprehension first.
- **Always show** — reveals the concise native-script gloss (`Tiếng Việt`, `हिन्दी`, or `中文`) and optional register tip (*Hán-Việt*, *Tatsama*, or *Chengyu*) immediately after flipping or answering.
- **Hide** — pure English immersion mode (also available via the **English only (Global)** theme).

When `hi` or `zh` is selected, the 50 themed starter cards are prioritized at the front of the queue with a dedicated pack filter in **Deck options**, and search indexes Devanagari and Simplified Chinese glosses alongside English and diacritic-insensitive Vietnamese. On words outside a 50-card preview pack, the UI falls back cleanly to English global examples and default illustrations without leaking another language's text.

### Pack Schema & Image Resolution

- **`data/packs/hi.json` & `data/packs/zh.json`:** Ordered JSON arrays of 50 curated entries (`word`, `gloss`, `tip`, `sentence`, and optional spoiler-free `sceneCaption`).
- **`theme_packs.js`:** Compact static bundle (`const THEME_PACKS = { "hi": { "<word>": { "gloss", "tip", "sentence", "sceneCaption", "cleanImg" } }, "zh": { ... } };`) compiled atomically by `scripts/build_dataset.py` after verifying each `images/themes/<lang>/<word>.webp` via Pillow (`800×450` RGB WebP).
- **`meta.themeImgs` in `enrichments.js`:** Populated automatically for every headword with a verified `images/themes/<theme>/<word>.webp` override (`{"hi": true, "zh": true}`), keeping `resolveImageUrl()` zero-bloat with automatic fallback to `images/<word>.webp`.
- **Themed Image Generation CLI:** `generate_images.py` reads cultural art-direction presets (`promptPrefix`, `palette`, `avoidPrompt`) from `data/themes.json` and curated pack sentences from `data/packs/{hi,zh}.json` via `--theme {vi,hi,zh,global}` and writes either to `images/` or to `images/themes/<theme>/` with `--themed-dir`.

---

## Exam Wordlist Decks (GRE & TOEFL)

Alongside the full 1,263-word lexicon, `vocabcards` provides **5 curated, source-attributed GRE and TOEFL exam decks** intersected directly against `words.txt` and compiled from [`data/wordlists.json`](data/wordlists.json) into `wordlists.js`:

| Exam | Deck ID | Deck Name | Authoritative Source | Scope & Methodology |
| :--- | :--- | :--- | :--- | :--- |
| **GRE** | `barrons-gre-333` | **Barron's 333 High-Frequency GRE** | *Barron's GRE* (Sharon Weiner Green & Ira K. Wolf) — Barron's 333 High-Frequency Word List | Highest-yield GRE Verbal core; matched exact headwords and inflected forms in `words.txt`. |
| **GRE** | `magoosh-gre` | **Magoosh GRE High-Frequency Core** | Magoosh GRE Vocabulary Flashcards & GRE Vocabulary Word List eBook | Magoosh Common & Basic high-frequency GRE core intersected against `words.txt`. |
| **GRE** | `gregmat-gre` | **GregMat GRE Vocab Mountain** | GregMat GRE Vocab Mountain (32-group high-frequency GRE curriculum, ~960 words) | Canonical GregMat Vocab Mountain curriculum matched cleanly against `words.txt`. |
| **TOEFL** | `toefl-awl` | **TOEFL Academic Core (Coxhead AWL)** | Averil Coxhead (2000), *A New Academic Word List*, *TESOL Quarterly* 34(2): 213–238 (Victoria University of Wellington) | Exact intersection of the official 570 Academic Word List (AWL) headwords and word families with `words.txt`. |
| **TOEFL** | `toefl-ibt` | **TOEFL iBT Essential Academic** | *Barron's Essential Words for the TOEFL* (Steven J. Matthiesen), Magoosh TOEFL Vocabulary, aligned with ETS TOEFL iBT | High-utility B2–C1 academic reading, listening, and writing vocabulary (combining AWL overlap and verified TOEFL sources while excluding ultra-obscure GRE-only words). |

### Studying with Exam Decks

- **Switch decks cleanly:** Open **Deck options ▾ → Exam / Wordlist Deck** to pick any GRE or TOEFL deck (with exact live word counts), or browse full citations, methodology notes, and one-click **Study this deck →** buttons under **About → Exam Wordlists & Sources**.
- **Consistent scoping across modes:** An active exam deck scopes **Cards** (queue & `All / Due / New / Mastered` counts), **Context Quiz** (question pool scoped to the deck while still drawing distractors from the full 1,263-word lexicon), and **10-Word Sprint**. A subtle removable deck chip (`×`) lets learners return to `All Words (1,263)` in one click.
- **Deterministic static bundle:** `scripts/build_dataset.py` validates `data/wordlists.json` against `words.txt` (exact schema, `https://` source URLs, 0 duplicate IDs or words) and compiles it atomically into compact `wordlists.js` (`const WORDLISTS = [...];`).

---

## Study Modes & About Page

1. **`Cards` (Dual-Code Flashcards)** — headword, `POS`, stress-marked GA `IPA`, studio-recorded `Listen` (`1.0×`) and `Slow` (`0.75×`) audio (`S` / `Shift+S`), optional hint (`H`, caps post-flip grade at `Hard`), verified editorial illustration on card back, definition, playable `Common phrase` collocation chip (`C` / `Shift+C`), synonyms, `Global Example` and active cultural example with `<mark class="hl">` highlighting, pre-recorded sentence audio with synced word highlighting (`A` / `Shift+A`), inline native meaning toggle, and 4-button FSRS-6 grading (`1 Again`, `2 Hard`, `3 Good`, `4 Easy`) with plain-English status badges (`New`, `Learning`, `Due today`, `Next in 3d`, `Mastered`). Collapsible **Deck options** hold word ordering, shuffle, and artwork/theme-pack filters.
2. **`Context Quiz`** — alternates `Global Example` and the active cultural example (`Everyday Vietnam / India / China Example`) using a Unicode `/giu` lookbehind/lookahead blanker (`matchForms[]` + `a(n)` masking + leak assertion). Hides `tone` and L1 gloss pre-response; defaults to verified `clean` artwork only; picks 3 same-`pos`, same-`tone`, shape-aligned distractors deterministically (`FNV-1a → Mulberry32 → Fisher-Yates`). Hinting caps grading at `Hard`; `Easy` is disabled in recognition quiz questions.
3. **`10-Word Sprint`** — FSI/DLI-inspired 10-word active session combining due reviews with spaced new words under anti-interference filtering (no synonym overlap, 4-char prefix collisions, or `Levenshtein <= 2` look-alikes). Missed, `Hard`, or hinted items return for quick in-session practice without inflating long-term FSRS stability.
4. **`About`** — calm editorial guide explaining the three study modes (with one-click launch buttons), live Vietnamese/Hindi/Chinese/Global cultural themes, adaptive memory scheduling and rest-day streaks, dynamic upgraded artwork counts, and the full keyboard shortcut reference.

**Effort-Based Streaks:** Completing `1` 10-word Sprint or `15` spaced reviews logs the local calendar day (timezone-safe for UTC+7 `Asia/Ho_Chi_Minh`) with **2 automatic rolling rest days per 7-day window** — zero hearts, countdown timers, or fail-locks.

---

## Keyboard Shortcuts

All shortcuts ignore typing inside inputs/textareas/selects, active IME composition (`e.isComposing` / `keyCode === 229` for Vietnamese Telex/VNI, Hindi, and Chinese IMEs), OS modifier combos (`Cmd`/`Ctrl`/`Alt`), and double-triggers on focused buttons.

| Key | Action |
| :--- | :--- |
| `Space` | Flip card / advance after quiz feedback |
| `←` / `→` | Previous / next card (`Cards` mode) |
| `1` – `4` | Grade card (`Again`/`Hard`/`Good`/`Easy`) on back, or choose Context Quiz option |
| `H` | Toggle progressive hint (caps grade at `Hard`) |
| `V` | Show/hide native meaning (Vietnamese, Hindi, or Chinese) on revealed card back or post-answer feedback |
| `Shift+V` | Pre-answer native hint in Context Quiz (caps grade at `Hard`) |
| `S` / `Shift+S` | Play headword audio at `1.0×` / slow rate (`0.75×` default) |
| `C` / `Shift+C` | Play common phrase (collocation) audio at `1.0×` / slow rate |
| `A` / `Shift+A` | Play example sentence audio at `1.0×` / slow rate |
| `/` | Focus search (matches English, diacritic-insensitive Vietnamese, Devanagari, and Chinese glosses) |
| `Esc` | Close modal → clear/blur search → collapse open hint |

---

## Running Locally & Installing on iOS (PWA)

No build step or package manager is required to use the app:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000` in your browser. Opening `index.html` directly via `file://` also works for core studying.

### Add to iOS Home Screen & Offline Local Storage
- **`manifest.webmanifest` + `icons/`:** Subpath-safe Web App Manifest (`start_url: "./"`, `scope: "./"`) paired with opaque `180×180` Apple Touch, `192×192`, `512×512`, and maskable PNG icons plus `viewport-fit=cover` safe-area insets.
- **Offline Service Worker (`sw.js`):** Pre-caches the entire core app shell and all 1,263-word bundles for instant offline launches, with bounded lazy caching of viewed `.webp` illustrations.
- **Resilient Local Storage:** Requests `navigator.storage.persist()` where supported and mirrors study progress (`localStorage` + `IndexedDB` backup) so progress survives browser cache pressure, alongside JSON export/import in **Settings** to transfer progress between Safari tabs and the iOS Home Screen app.

---

## Data Pipeline & Tooling

`data/lexicon.json` (ordered JSON array of 1,263 entries), `data/clean_images.json`, `data/themes.json`, `data/packs/{hi,zh}.json`, and `data/wordlists.json` are the canonical sources of truth. Generated JS bundles (`definitions.js`, `sentences.js`, `enrichments.js`, `theme_packs.js`, `wordlists.js`) are derived deterministically with Pillow image inspection and atomic `0644` UTF-8 (no BOM, LF) writes.

```bash
# Build JS bundles + theme_packs.js + wordlists.js:
# - Merges data/shards/clean_imgs_*.json, vn_imgs_*.json, vn_wave*.json -> data/clean_images.json
# - Merges data/shards/hi_imgs_*.json -> data/packs/hi.json & zh_imgs_*.json -> data/packs/zh.json
# - Compiles definitions.js, sentences.js, enrichments.js (+ meta.themeImgs), theme_packs.js, and wordlists.js
python3 scripts/build_dataset.py

# Verify all emitted JS bundles (including theme_packs.js and wordlists.js) match data/ and images/ byte-for-byte
python3 scripts/build_dataset.py --check

# Remove temporary data/inputs/ and data/shards/ after a verified build
python3 scripts/build_dataset.py --cleanup-shards

# Export UTF-8-SIG CSV for Google Sheets / Excel (handles JS trailing commas safely)
python3 export_csv.py
python3 export_csv.py --sanitize-formulas --output vocab.csv

# Convert local PNGs to stripped-EXIF WebP (verifies integrity before backing up to images_orig/)
python3 convert_to_webp.py --aspect 16:9 --width 800

# Optional theme-aware API image generator (reads presets from data/themes.json)
python3 generate_images.py --theme vi --dry-run --limit 3
python3 generate_images.py --theme hi --themed-dir --dry-run --limit 3
python3 generate_images.py --theme zh --themed-dir --dry-run --limit 3
# GEMINI_API_KEY=... python3 generate_images.py --theme hi --themed-dir --limit 10
```

---

## Automated Validation

Run the full CI suite after modifying data, packs, wordlists, images, styles, docs, or app code:

```bash
# Core dataset, IPA, Han-Viet, theme packs (hi/zh), exam wordlists, images, Node 22 blanker, and safety checks
python3 tests/validate_vocab.py

# Full verification (adds build_dataset.py --check incl. theme_packs.js & wordlists.js, plus export_csv.py smoke test)
python3 tests/validate_vocab.py --full
```

Key checks include:
- Exact NFC key parity and order across `words.txt`, `data/lexicon.json` (array shape), `definitions.js`, `sentences.js`, and `enrichments.js`.
- Strict `json.loads()` parsing (zero trailing commas), LF line endings, UTF-8 without BOM, and bundle-size budget warning (`> 1.2 MB` raw / `> 360 KB` gz).
- Zero dirty definitions (`; ;`, `[ant:`, GCIDE markers, truncations, unbalanced brackets, trailing author tags, `> 180` chars).
- Strict GA IPA stress & coda checks, `pos`/`tone` enums, same-POS `synonyms` rules, and *Từ Hán-Việt* syntax / false-friend / no-*Chữ Hán* linter.
- Dual-sentence word counts (`10–32`), expanded meta-definition ban regex (incl. `matchForms`), cultural tourist-cliché ban regexes, and Node 22 Unicode `/giu` blanker parity across all 2,526 core sentences plus all Hindi & Chinese pack sentences.
- Theme pack validation (`data/packs/hi.json`, `data/packs/zh.json`, `theme_packs.js`, `images/themes/{hi,zh}/*.webp`): valid `800×450` RGB WebP with 0 EXIF, canonical `words.txt` keys, Devanagari in `hi` glosses, CJK in `zh` glosses, `10–32` word cultural sentences passing the Unicode `/giu` blanker, zero meta-defs, zero clichés, and exact parity with `theme_packs.js` and `meta.themeImgs`.
- Exam wordlist validation (`data/wordlists.json`, `wordlists.js`): exact schema (`id`, `name`, `shortLabel`, `exam`, `description`, `sourceTitle`, `sourceAuthor`, `sourceUrl`, `totalInSource`, `methodologyNote`, `words[]`), `https://` source URLs, 0 duplicate IDs, 0 duplicate words per list, 100% membership in `words.txt`, non-empty lists, byte-for-byte parity with `wordlists.js`, and copy-policy compliance.
- Pillow validation on all 1,263 base `.webp` files (`0` `.png`, `0` 0-byte, verified `800×450` entries in `data/clean_images.json`, 100% `imgKind` and `themeImgs` parity).
- Validation of `data/themes.json` schema (`status`, `packSize`, `langAttr`, `meaningLabel`, `exampleLabel`, `artDirection`) across all 4 themes (`vi`, `hi`, `zh`, `global`).
- Static scan banning `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`/`onclick=`, direct `localStorage.` outside wrappers, UTC `toISOString().slice(0, 10)`, bare `/\b` headword regexes, legacy purple palette colors, and out-of-scope agency copy across UI and `README.md`.

---

## Repository Layout

```text
vocabcards/
├── index.html, styles.css, app.js    # Zero-build static web app (Warm Paper & Lacquer UI)
├── definitions.js                    # GENERATED: WORDS + DEFINITIONS
├── sentences.js                      # GENERATED: SENTENCES ([s_global, s_viet])
├── enrichments.js                    # GENERATED: compact ENRICHMENTS (+ imgKind/cleanImg/themeImgs)
├── theme_packs.js                    # GENERATED: compact THEME_PACKS (live hi & zh 50-card packs)
├── wordlists.js                      # GENERATED: compact WORDLISTS (5 curated GRE & TOEFL exam decks)
├── words.txt                         # Canonical ordered 1,263 headword keys
├── data/
│   ├── lexicon.json                  # Canonical ordered JSON array (1,263 core entries)
│   ├── clean_images.json             # Verified text-free 800x450 WebP manifest
│   ├── themes.json                   # Multi-language cultural theme registry (vi, hi, zh, global)
│   ├── wordlists.json                # 5 curated GRE & TOEFL exam wordlist decks + authoritative sources
│   └── packs/
│       ├── hi.json                   # 50-card Hindi cultural theme pack (Devanagari + India examples)
│       └── zh.json                   # 50-card Chinese cultural theme pack (Simplified Chinese + China examples)
├── images/                           # 1,263 x <word>.webp
│   └── themes/
│       ├── hi/                       # 50 x India-themed 800x450 RGB WebPs
│       └── zh/                       # 50 x China-themed 800x450 RGB WebPs
├── audio/
│   ├── words/                        # 1,263 x ElevenLabs Bella headword MP3s (44.1 kHz, 64 kbps)
│   ├── collocations/                 # 1,263 x ElevenLabs Bella collocation MP3s (44.1 kHz, 32 kbps)
│   └── sentences/                    # 2,626 x sentence MP3s (global, vi, hi, zh) + timings.json
├── scripts/
│   ├── build_dataset.py              # Atomic bundle + wave shard + theme_packs.js + wordlists.js builder
│   └── generate_elevenlabs_audio.py  # Resumable ElevenLabs audio + timestamp generator
├── tests/validate_vocab.py           # Automated CI validator (--full)
├── export_csv.py                     # Trailing-comma-safe UTF-8-SIG CSV exporter
├── convert_to_webp.py                # Verify-before-backup EXIF-stripped WebP converter
├── generate_images.py                # Theme-aware text-free 16:9 WebP CLI generator
└── docs/                             # Research reports, PRD v1.1, and design reviews
```

