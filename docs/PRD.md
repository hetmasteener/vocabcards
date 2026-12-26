# Product Requirements Document: `vocabcards` v2.0

| Field | Value |
| :--- | :--- |
| **Product** | `vocabcards` — Static Zero-Build Advanced English Flashcard & Active Recall App (1,263 C1/C2/GRE Words) |
| **Document Status** | **Version 1.1 — Revised Post–Round 1 Design Review (Ready for Round 2 Verification)** |
| **Date** | December 25, 2026 |
| **Author** | `prd-author` |
| **Primary Audience** | Engineering, Curriculum/Linguistics (`lex-1`..`lex-8`), Visual QA, Design Review Panel (`language-tl`, `polyglot-phd`, `duolingo-staff-eng`) |
| **Repository** | `/home/antigravity/hetmasteener/vocabcards` |
| **Research Inputs** | [`01_cognitive_sla_scholar.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/research/01_cognitive_sla_scholar.md), [`02_fsi_dli_cia_rosetta_duolingo.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/research/02_fsi_dli_cia_rosetta_duolingo.md), [`03_vietnamese_learner_insights.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/research/03_vietnamese_learner_insights.md) |
| **Round 1 Reviews** | [`review_language_tl.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/reviews/review_language_tl.md), [`review_polyglot_phd.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/reviews/review_polyglot_phd.md), [`review_duolingo_staff_eng.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/reviews/review_duolingo_staff_eng.md) |

---

## 1. Executive Summary & Evidence Synthesis

### 1.1 Vision & Problem Statement

`vocabcards` is a zero-build, offline-friendly static web application hosting **1,263 advanced English (C1/C2, GRE, IELTS 7.5+)** vocabulary entries with illustrations and example sentences. A forensic audit confirms the repository is **stale and pedagogically underperforming**: passive flip cards with binary buttons that permanently drop words, dirty/empty raw WordNet & Webster 1913 definitions (including 37 stray `- Author` attribution tails), 255 meta-definition example sentences (plus 63 `To <word> is to...` definitions), 3 missing/corrupt images, 214 legacy `800×800` square illustrations plagued by top-edge/mid-frame hallucinated text, burned-in `UPPERCASE` word banners across all 1,260 existing `.webp` images, a queue-skipping bug in `markKnown()`, default-rate-only speech synthesis, a trailing-comma crash in `export_csv.py`, and a generic purple-on-dark UI palette.

**v2.0 Goal:** Transform `vocabcards` into a rigorous, dignified, zero-build **Active Recall & Spaced-Repetition Field Manual** grounded in cognitive science, intensive government language pedagogy (FSI/DLI/CIA), adaptive edtech engineering (Duolingo HLR / Anki FSRS-6), and Vietnamese–English contrastive linguistics — while maintaining **100% backward compatibility** with all 1,263 exact string keys in `words.txt`, `images/<word>.webp`, `WORDS`, `DEFINITIONS`, `SENTENCES`, and existing `localStorage` progress.

### 1.2 Core Evidence Synthesis

| Pillar | Key Empirical Finding | Research Source | v2.0 Product Decision |
| :--- | :--- | :--- | :--- |
| **Retrieval Practice & Spacing** | Active testing beats restudy by `g = 0.50` (Rowland 2014; `g = 0.73` with feedback) to `M = 0.74` (Adesope et al. 2017); recognition MCQ (`g = 0.36`) lags cued/free recall (`g = 0.72–0.81`). Spacing beats massing for **90%** of GRE-pair learners even though **72%** *feel* cramming works better (Kornell 2009). Dropping "known" cards prematurely impairs retention (Kornell & Bjork 2008). | Report 01 (§1.1–1.2) | Replace passive-only flip + permanent card dropping with **3 active study modes**, **4-button graded recall (`Again/Hard/Good/Easy`)**, modality-gated `Mastered` promotion, and **published FSRS-6 default 21-parameter DSR scheduling** (`0.90` target retention). |
| **Adaptive Scheduling Efficiency** | On ~350M reviews (`open-spaced-repetition/srs-benchmark`, Aug 2025), **FSRS-6 published defaults** (zero cold-start training — what a static client-side app ships!) achieve **log loss `0.3661` / AUC `0.6956`** vs. Anki SM-2 **`0.616` / `0.6133`** and original SM-2 **`0.722` / `0.6026`** (fitted 21-param FSRS-6 reaches `0.3456` / `0.7051` when server-trained). Duolingo HLR (Settles & Meeder 2016) cut MAE ≥45% vs. Leitner and lifted daily returns +12% (A/B of two HLR variants, 3.3M users). | Report 01 (§1.3); Report 02 (§3.1) | Ship genuine **published FSRS-6 default 21-weight transitions** (~40 LOC vanilla JS, zero dependencies, persisted in `vocab_srs_v2`) with separate non-graduating intra-sprint retry semantics, non-destructive v1 migration, and JSON export/import. |
| **ILH / ILH Plus *Evaluation*** | Across **42 studies (`N = 4,628`)**, *Evaluation* (comparing meanings, contextual cloze selection) drives the largest share of learning gains, followed by *Need*, while *Search* alone has no reliable effect (Yanagisawa & Webb 2021, 2022). Under time limits, **3 fast cloze selections beat 1 slow essay** (Folse 2006). | Report 01 (§2.1–2.3) | Ship **Mode 2: Active Cloze Quiz** with same-`pos`, same-`tone`, inflection-aligned distractors, zero pre-response L1/`tone` leakage, hint-capped grading (`Hard` max), and elaborated contrastive feedback (Butler et al. 2008). |
| **Dual Coding & Anti-Redundancy** | Burned-in `UPPERCASE` labels leak answers and violate Mayer's Redundancy & Coherence Principles (`d = 0.86`). Seductive/irrelevant illustrations hurt retention (`d = 0.95`) and transfer (`d = 0.83`; Rey 2012). Abstract C1/C2 words need **concrete situational cause-and-effect micro-stories**, not surreal art or keyword puns (Wang & Thomas 1995; van Hell & Mahn 1997). | Report 01 (§3.1–3.4); Report 02 (§2.3) | Regenerate **44 text-free 16:9 `800×450` WebP images** via built-in `generate_image` (+ optional `<figcaption>` `sceneCaption`). Build-time `imgKind` suppresses legacy squares/portraits on **both** pre-reveal and card back; Cloze images default to **`imgKind === "clean"` only**. |
| **Intensive Program Discipline** | Declassified CIA 1974 memo (`CIA-RDP78-06217A000200020008-5`) & FSI timelines (552–2,200 hrs) refute "11-day fluency" myths. Real levers: collocations (ILR 2→3; Long et al. 2012), valence/register calibration, attempt-before-model shadowing (`1.0×` + `0.75×` slow TTS), bounded micro-sprints, and **Anti-Interference** (Tinkham 1993/1997; Waring 1997; Laufer 1988 *synforms*; Pérez-Serrano et al. 2022: 42.6% vs. 56.4% recall). | Report 02 (§1.1–1.7, §3.4) | Ship **Mode 3: 10-Word Crash Sprint** with dispersed **Smart Order** default, synform/prefix/synonym anti-interference across Due+New co-selection, non-graduating intra-sprint retry, `1.0×`/`0.75×` TTS, and effort-based streaks with **2 automatic rolling rest days** (no hearts/timers). |
| **Diagnostic Context & Noticing** | Informative contexts yield **10× meaning recall** (`1.31` vs. `0.13`) and +55% recognition (`η² = .29`; Webb 2008). Typographical enhancement helps Vietnamese learners retain collocations (Vu & Peters 2022, `N = 100`). Post-inference definitions beat pre-previewing (Elgort et al. 2020). | Report 01 (§4.1–4.4) | Require **Webb 3–4 diagnostic clues** in both sentences, eliminate all meta-definition patterns, match exact POS, highlight target word/inflection safely post-reveal via `<mark class="hl">`, and surface a collocation chunk. |
| **L1 Glossing & *Từ Hán-Việt*** | Glossing nearly doubles retention vs. unglossed text (45.3% vs. 26.6% imm.; Yanagisawa et al. 2020, 42 studies). L1 beats L2 overall (delayed `b = 0.052`, `p = .048`; Kim et al. 2024: `g = 0.33`), **but** advanced Vietnamese learners excel with L2 definitions (Hung & Hoang 2023, `N = 180`). Formal Vietnamese is ~60–70% Sino-Vietnamese (vs. ~35–40% core), paralleling Greco-Latin GRE register. | Report 03 (§1–2) | Ship a **3-State Vietnamese Toggle (`VI: On` / `VI: Tap` [default] / `VI: Off`)** + curated `vi` and `vi_tip` (*Hán-Việt* in *Quốc ngữ* only when natural, with strict anti-false-friend linter). |
| **Vietnamese Phonology & Transfer** | Analytic/isolating L1 lacks inflection (confusing `admonished`/`circumvents`/`condones`/`stigmas`), lacks culminative word stress (Nguyen & Ingram 2005/2008), and suffers severe coda-cluster omission (`C` 40–53% > `CC` 2–11% > `CCC` **0%**, Hansen 2004; **50.7%** post-consonantal `{-s}` omission, Disney & Le 2024). | Report 03 (§4.1–4.2) | Preserve exact keys while surfacing base lemma/standard spelling in `def`, **headword-accurate GA IPA** (with mandatory `ˈ` stress marks and coda suffixes!), `ttsText` overrides for typos/loanwords, and **`1.0×` + `0.75×` TTS** + shadowing cue. |

### 1.3 Direct Answer: *"Are Vietnamese-Tailored Examples Better?"*

**Verdict: YES — strictly as a Dual-Sentence Architecture (`s_global` + `s_viet`) paired with a Toggleable Vietnamese Bridge (`VI: Tap` default), NEVER as an all-localized replacement.**

* **Why NOT all-global only?** Unfamiliar Western cultural idioms consume working memory on decoding the *setting*, starving attention from the target GRE word (Schema Theory: Carrell & Eisterhold 1983; Alptekin 2006; Erten & Razı 2009 — Report 03 §3.1).
* **Why NOT all-Vietnamese only?** After 7 years of formal EFL, Vietnamese English majors recognize only **45%** of basic 1k–3k collocations (Nguyen & Webb 2017). Localizing every sentence drops high-frequency international academic/legal/scientific collocations tested on GRE/IELTS/TOEFL — and invites tourist stereotypes (*phở*, *nón lá*, *cyclo*).
* **Why Dual-Sentence (`s_global` + `s_viet`) wins:** Pairing **one global/academic diagnostic sentence** (`s_global`) with **one dignified, modern Vietnamese/diaspora sentence** (`s_viet`, across 6 contemporary pillars with zero clichés) lowers extraneous load, creates vivid episodic hooks, preserves 100% international collocation fidelity, and builds balanced intercultural competence (Cortazzi & Jin 1999; 2026 SSLA contextual-diversity benefit, `N = 124`).

### 1.4 Image Generation Tooling Decision

Per explicit user instruction (*"we dont need to use gemini 1.1. btw I assume you have better image generation capabilites yourself now -- a lot of the repo is stale"*), the Phase 1 visual overhaul uses the agent environment's **built-in `generate_image` tool** to produce clean, text-free 16:9 editorial illustrations — **no legacy Gemini 1.1 or `gemini-3.1-flash-image-preview` paid API script is invoked during our overhaul**. `generate_images.py` is still modernized cleanly as an optional future CLI tool.

---

## 2. Baseline Repo Audit (Exact Live Defects)

All figures below were verified directly against `/home/antigravity/hetmasteener/vocabcards` on December 25, 2026.

### 2.1 Dataset & Definition Defects (`words.txt`, `definitions.js`, `sentences.js`)

| Artifact | Verified Live Count / Finding | Concrete Example(s) from Repo | Severity |
| :--- | :--- | :--- | :---: |
| **Headword count & parity** | **1,263** unique entries (`words.txt` == `WORDS` == `DEFINITIONS` keys == `SENTENCES` keys; `2` sentences per word = **2,526** sentences) | 1 non-ASCII (`blasé`), 2 multiword/hyphenated (`non sequitur`, `self-styled`), 41 short words (`len < 5`), 0 duplicates, 0 uppercase | Info |
| **`null` / empty definitions** | **20** entries (`definitions.js`) | `blasé`, `burgeoning`, `circumvents`, `complicit`, `condones`, `eurytopic`, `finagled`, `flummoxed`, `goosebumps`, `humbuggery`, `meterological`, `pangs`, `peons`, `progenitors`, `recapitulated`, `revanche`, `sashayed`, `secretes`, `solipsistic`, `vituperated` | **P0** |
| **WordNet `; ;` artifacts** | **477** entries | `macabre`: `'shockingly repellent; inspiring horror; ; ; ; ; ; '` · `risque`: `'suggestive of sexual impropriety; ; ; ; ; ; ; ; '` | **P0** |
| **Empty / dangling `[ant:` tags** | **168** entries (`0` `[syn:` remaining) | `secular`: `'o clergy not bound by monastic vows; [an'` (also truncated) | **P0** |
| **Raw GCIDE / Webster 1913 headers** | **35** entries (all **35** also have unclosed `[`) | `admonished`: `'Admonish \Ad*mon"ish\, v. t. [imp. & p. p. ; p. pr.'` · `ameliorated`: `'Ameliorate \A*mel"io*rate\, v. t. [imp. & p. p. '` · `stigmas`: `'Stigma \Stig"ma\, n.; pl.'` | **P0** |
| **300-char mid-word/mid-sentence truncations** | **10** entries (`len == 300`, `fetch_definitions.py:66`) | `accretion`, `battery`, `concord`, `intimate`, `mandate`, `objective`, `paradigm`, `perturb`, `realization`, `secular` | **P0** |
| **Unclosed parentheses** | **10** entries | `accretion`, `bloviated`, `conferred`, `exacerbated`, `lionized`, `rankled`, `realization`, `resigned`, `upbraided`, `vanquished` | **P1** |
| **Stray `- Author` quote attributions & `&`** | **37** defs end with ` - Author`; **36** defs contain `&` | `adamant` (`- W.Churchill`), `abstemious` (`- John Galsworthy`), `intimate` (`- V.L. Parrington`) | **P1** |
| **Wrong-sense / split-POS / heteronym defects** | Spot-checked across live `definitions.js` & `sentences.js` | `non sequitur` (`"negation of a word"`); `coin` (def=*n.*, sents=*v.*); `base` (S0=*adj.*, S1=*n.*); `intimate` (S0=*adj.* `/ˈɪn.tɪ.mət/`, S1=*v.* `/ˈɪn.tɪ.meɪt/`); `row` (S0=*n.* `/raʊ/` dispute); `battery` (S0=test series, S1=legal assault); `exact` (def=*adj.*, sents=*v.*); `grandstand` (def=*n.*, sents=*v.*); `arch` (primary GRE *adj.*) | **P0** |
| **Meta-definition sentences** | **255** `^[A-Z][a-z-]+ means` (`254` exact + `Recapitulate means`); **63** `To <word> is to...`; **23** `originally meant`/`literally means`/`means to`; **10** `refers to`/`describes`/`is defined as` | `ubiquitous` S2, `noisome` S2, `nonpareil` S2, `recapitulated` S2, `sashayed` S2, `paragon` S2, `soupcon` S2 (*"A soupçon is a very small amount..."*) | **P1** |
| **Missing exact / inflected target stems** | **303** words have ≥1 sentence not matching verbatim `\b<word>\b`; **21** omit even stem | `ephemeral` S0 (sand mandala omits *ephemeral*); `automaton` S1; POS-swap derivations (`flippancy` for `flippant`, `eminence` for `eminent`, `incoherence` for `incoherent`, `nonchalance` for `nonchalant`, `petulance` for `petulant`, `purism` for `purist`); `soupcon` S1 uses `soupçon`; `meterological` embeds typo | **P1** |

### 2.2 Inflected, Misspelled & Loanword Headwords (`words.txt`)

| Category | Exact Verified Count | Examples (all verified in `words.txt`) |
| :--- | :---: | :--- |
| **`-ed` endings** (`len > 4`) | **87** | Mix of inflected past/pp. verbs (`admonished`, `ameliorated`, `sashayed`, `vituperated`), lexicalized adjectives (`abashed`, `estranged`, `incensed`), hyphenated `self-styled`, and **non-verbs** (`kindred`, `watershed`) |
| **`-ing` endings** (`len > 5`) | **27** | `baying`, `displacing`, `encroaching`, `enervating`, `extenuating`, `glancing`, `wanting` |
| **`-s` endings** (excl. `-ss/-us/-is/-os`) | **13** (**11** plural/3sg + `fracas`, `gravitas`) | Inflected/plural **11**: `circumvents`, `condones`, `goosebumps`, `mores`, `pangs`, `peons`, `perquisites`, `plaudits`, `progenitors`, `secretes`, **`stigmas`**. Singular `-as` **2**: `fracas`, `gravitas` |
| **`-ly` endings** (all) | **13** (`12` `len > 4` + `wily`) | **1** adverb (`readily`); **10** adjectives (`ghastly`, `grisly`, `miserly`, `slatternly`, `slovenly`, `surly`, `treacly`, `unruly`, `wily`, `worldly`); **2** nouns (`anomaly`, `gadfly`) |
| **Misspelled headword** | **1** confirmed | `meterological` (standard spelling: `meteorological`; definition currently `null`) |
| **Diacritic / foreign loanwords** | Verified sample | `blasé` (NFC accented key), `non sequitur`, `soupcon` (`soupçon`), `risque` (`risqué`), `naivete` (`naïveté`), `schadenfreude`, `sangfroid`, `revanche`, `ennui`, `ersatz`, `verboten`, `dilettante`, `pastiche`, `piquant`, `raconteur`, `milieu`, `repertoire`, `gaffe` |
| **A→Z clustering / synforms** | **20/20** `ab-` in `[0..19]`; **65** adjacent 5-char-prefix pairs | `abase`/`abashed`/`abate` (`0–2`), `discreet`/`discrete` (`301`/`303`), `discomfit`/`disconcert`, `disparage`/`disparate`, `callous`/`callow`, `asperity`/`aspersion`, `ingenious`/`ingenuous`, `eminent`/`imminent`, `exact`/`exacting`, `acerbic`/`acidulous`/`acrimonious` |

> **HARD BACKWARD-COMPATIBILITY INVARIANT:** All **1,263 exact string keys** in `words.txt` and all corresponding `images/<word>.webp` filenames **MUST be preserved verbatim** so external URLs, image paths, forks, and existing `localStorage` keys (`vocab_known`, `vocab_queue`) never break. Base lemmas, standard spellings, and `ttsText` overrides are surfaced cleanly inside `def` and `enrichments.js` (see §3.2 & §5.5).

### 2.3 Visual Asset Defects (`images/`)

Total on disk: **1,262 files (`128.72 MB`)** — **1,260 `.webp`** + **2 corrupt 0-byte `.png`** files.

| Defect | Exact Count | Exact Verified Details |
| :--- | :---: | :--- |
| **Corrupt 0-byte `.png` files** | **2** | `images/lurid.png` (`0 B`), `images/macabre.png` (`0 B`) |
| **Missing image file** | **1** | `images/risque.webp` missing (`3` total broken/missing cards) |
| **Legacy `800×800` square A–Co images** | **214** | `A` = **120**, `B` = **38**, `C` = **56**; range **`abase`..`compunction`**. First **41** (`abase`..`adversary`) exactly match `words.txt[0..40]`; remaining **173** span `advocate`..`compunction`. Directly inspected: `abase.webp` has mid-frame **`"a.base pase"`** + alien/purple blobs; `abeyance.webp` has **`"Abeyance"` near the *top* edge** (defeating `object-position: center top`!); `compunction.webp` has ghost `"Compunction"` above the bottom banner. |
| **Non-16:9 aspect-ratio outliers** (outside squares) | **4** | `festoon.webp` (`800×395`), `hodgepodge.webp` (`720×352`), `grandstand.webp` (`800×1192`, portrait depicting F1 stadium bleachers — noun sense vs. verb sentences!), `wanting.webp` (`416×624`, portrait!) |
| **Widescreen legacy `.webp` images** | **1,042** | `704×384` (**595**), `800×436` (**412**), `800×446` (**19**), `688×384` (**16**). Reconciled sum: `1,042 + 214 + 4 = 1,260` `.webp` + `3` broken/missing = **1,263**. **Not yet OCR-audited** for mid/top-frame hallucinated text. |
| **Burned-in `UPPERCASE` text banners** | **1,260** (100% of existing `.webp`s) | Verified on `images/abase.webp` & `images/zephyr.webp`: `generate_images.py:overlay_word()` draws a dark `0.18×H` bottom gradient band with `word.upper()` in `DejaVuSans-Bold` (`0.10×H`). |

### 2.4 Web App & Pipeline Code Defects

| File & Line(s) | Verified Defect | Impact |
| :--- | :--- | :--- |
| [`index.html:480–491`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L480-L491) | **`markKnown()` `splice` + `navigate(1)` skip bug:** `queue.splice(idx, 1)` shifts next card to `idx`, then `navigate(1)` increments `idx` again — **silently skipping one card per click.** Empty queue hits `clamp(0, 0, -1) === -1`. | Core correctness bug in `learning` mode. |
| [`index.html:331–334, 480–499`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L331-L334) | Binary `Know it` / `Still learning` permanently drops cards from `learning` queue. | Kornell & Bjork (2008) premature-drop penalty. |
| [`index.html:19–237`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L19-L237); [`make_pptx.py:94–97`](file:///home/antigravity/hetmasteener/vocabcards/make_pptx.py#L94-L97) | Purple-on-dark palette (`#0f0f1a`, `#1a1a2e`, `#a78bfa`, `#ec4899`, `#e0d7ff`, `#c0b8d8`, `#9d93b8`). | Cliché aesthetic; no warm light mode. |
| [`index.html:430, 453–458`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L430-L458) | Unencoded `` `images/${word}.webp` ``, stale global `queue[idx]` read inside `imgError(img)`, `object-fit: cover` clipping in fixed `380×200` (`1.9:1`), and `--card-w: 380px` overflowing `375px` mobile. | Scrub races, NFC/space fragility, mobile overflow. |
| [`index.html:472–478`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L472-L478) | Default-rate-only single-word `SpeechSynthesisUtterance(queue[idx])`, no feature check. | Zero slow/sentence audio; throws if unsupported. |
| [`index.html:410, 418`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L410-L418) | Raw `innerHTML` interpolation (36 live defs contain `&`). | XSS / markup corruption risk. |
| [`index.html:531`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L531) | Only checks `tagName === 'INPUT'` (no `TEXTAREA`, `SELECT`, `isContentEditable`, `e.isComposing`, `meta/ctrl/alt`, or button `Space`/`Enter` guard). | Breaks Vietnamese Telex/VNI IME & OS shortcuts. |
| [`index.html:362–373`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L362-L373) | `loadQueue()` ignores empty/stale/dupes; `parseInt` can return `NaN`; uses `DEFINITIONS.hasOwnProperty(w)`. | Corrupt storage crash / prototype issue. |
| [`export_csv.py:8–13`](file:///home/antigravity/hetmasteener/vocabcards/export_csv.py#L8-L13) | Calls `json.loads()` without stripping trailing commas — crashes on [`sentences.js:5054`](file:///home/antigravity/hetmasteener/vocabcards/sentences.js#L5052-L5055) with `JSONDecodeError`; uses non-greedy regex. | Broken CSV export. |
| [`convert_to_webp.py:38–61`](file:///home/antigravity/hetmasteener/vocabcards/convert_to_webp.py#L38-L61) | Backs up 0-byte `.png`s before Pillow validation; preserves square/portrait ratios. | Strands broken `.png`s; preserves distortion. |
| [`generate_images.py:27, 48–88`](file:///home/antigravity/hetmasteener/vocabcards/generate_images.py#L27-L88) | Stale `gemini-3.1-flash-image-preview` endpoint, `$0.067/image` docstring, raw `defn[:80]`, `overlay_word()`. | Garbled art + cue-leaking banners. |
| [`README.md`](file:///home/antigravity/hetmasteener/vocabcards/README.md) | 40-byte stub. | Zero documentation. |

---

## 3. Target Architecture & Data Schema

### 3.1 Zero-Build Static File Architecture

100% static, zero-build, zero-bundler, zero-backend (runs via GitHub Pages, `python3 -m http.server`, or `file://`):

```text
vocabcards/
├── index.html                  # Semantic HTML shell + 4 deferred <script> tags (zero inline onclick=)
├── styles.css                  # Field-Manual & Lacquer Editorial design tokens + responsive layout
├── app.js                      # Pure ES6 vanilla JS (FSRS-6 defaults, 3 modes, TTS, search, migration)
├── data/
│   ├── lexicon.json            # Single source of truth: ORDERED JSON ARRAY of 1,263 entries
│   └── clean_images.json       # Explicit manifest of verified text-free 16:9 WebP keys (+ optional sceneCaption)
├── definitions.js              # GENERATED: const WORDS = [...]; const DEFINITIONS = {...};
├── sentences.js                # GENERATED: const SENTENCES = {...}; ([s_global, s_viet], ZERO trailing commas)
├── enrichments.js              # GENERATED: const ENRICHMENTS = {...}; (compact JSON, metadata + imgKind + cleanImg)
├── images/                     # 1,263 × <word>.webp (NFC filenames; 44 clean 800×450 16:9 in Phase 1; 0 .png files)
├── scripts/
│   └── build_dataset.py        # Atomic build: data/lexicon.json + clean_images.json + Pillow → 3 JS files (--check)
├── tests/
│   └── validate_vocab.py       # Automated pass/fail validator (exit 0/1)
├── generate_images.py          # Modernized optional CLI (no overlay_word, reads lexicon.json, 16:9 WebP)
├── convert_to_webp.py          # Hardened converter (verify-before-backup, strip EXIF, 16:9 helper, main())
├── fetch_definitions.py        # Legacy seed tool (refuses to overwrite curated data without --force-legacy)
├── export_csv.py               # raw_decode / lexicon-safe UTF-8-SIG CSV exporter (+ optional formula guard)
├── make_pptx.py                # Field-Manual palette + Vietnamese-safe font + shared loader + enriched data
├── docs/
│   ├── PRD.md                  # This document (v1.1)
│   ├── research/               # 3 peer-reviewed research reports
│   └── reviews/                # Round 1 & 2 Design Review files
└── README.md                   # Complete user, developer, authoring, and validation guide
```

**Script load order in `index.html` (`defer` on all 4 scripts guarantees non-blocking parse + strict document-order execution):**
```html
<script src="definitions.js" defer></script>
<script src="sentences.js" defer></script>
<script src="enrichments.js" defer></script>
<script src="app.js" defer></script>
```

**Graceful absent/partial `enrichments.js` fallback:** Inside `app.js`, every lookup uses:
```js
const DEFAULT_META = Object.freeze({
  pos: '', ipa: '', tone: 'neutral', collocation: '',
  synonyms: [], vi: '', vi_tip: '', cleanImg: false, imgKind: 'wide',
  ttsText: null, matchForms: null, sceneCaption: ''
});
const hasOwn = (obj, k) => obj != null && Object.prototype.hasOwnProperty.call(obj, k);
const getMeta = w => (typeof ENRICHMENTS === 'object' && hasOwn(ENRICHMENTS, w))
  ? { ...DEFAULT_META, ...ENRICHMENTS[w], synonyms: Array.isArray(ENRICHMENTS[w].synonyms) ? ENRICHMENTS[w].synonyms : [] }
  : DEFAULT_META;
```
If `meta.vi` is empty, hide the Vietnamese box cleanly (even in `VI: On`). If `meta.pos` is empty, Cloze falls cleanly through to Tier 5 distractors. Default `cleanImg: false` keeps `.legacy-crop` active safely whenever metadata is missing.

### 3.2 Canonical Entry Schema (`data/lexicon.json`) — Ordered JSON Array

`data/lexicon.json` is strictly an **ordered JSON array of 1,263 objects** (never an object map), where `lexicon[i].word === words_txt[i]` for every `0 <= i < 1263`.

```json
{
  "word": "ameliorated",
  "pos": "v.",
  "ipa": "/əˈmiː.li.ə.reɪ.tɪd/",
  "tone": "positive",
  "def": "(past/pp. of ameliorate) To make a bad, painful, or unsatisfactory situation noticeably better.",
  "collocation": "ameliorated living conditions",
  "synonyms": ["improve", "alleviate", "mitigate"],
  "vi": "cải thiện, làm dịu bớt (tình huống xấu)",
  "vi_tip": "Hán-Việt: cải thiện — dùng trong ngữ cảnh chính sách, xã hội hoặc y tế.",
  "s_global": "Emergency housing vouchers ameliorated the worst effects of the downtown rent spike, though supply shortages persisted.",
  "s_viet": "Elevated sea walls and mangrove restoration ameliorated dry-season salinity in the Mekong Delta, though engineers warned the relief would be temporary."
}
```

#### Field Contract (`v2.0 Core` — Required on All 1,263 Entries)

| Field | Type | Constraints / Validation Rules | Emitted To |
| :--- | :--- | :--- | :--- |
| `word` | `string` | **Exact NFC key match** to `words.txt` (`1,263/1,263`), verbatim including `blasé`, `non sequitur`, `self-styled`, `meterological`, and inflections. | `WORDS`, keys of all 3 `.js` files |
| `pos` | `string` | **Single primary POS tag** matching the card's primary GRE/C1 sense AND both sentences — enum strictly: **`"n." \| "v." \| "adj." \| "adv." \| "prep." \| "phr." \| "interj."`** (e.g., `apropos` = `"prep."`, `coin` = `"v."`, `row` = `"n."`, `base` = `"adj."`, `exact` = `"v."`, `grandstand` = `"v."`, `arch` = `"adj."`). No slash combos (`adj./v.`). | `ENRICHMENTS[w].pos` |
| `ipa` | `string` | Strict **General American (GA)** IPA wrapped in `/.../` reflecting the **exact headword's spoken form** (NOT base lemma! e.g., `ameliorated` → `/əˈmiː.li.ə.reɪ.tɪd/`, `circumvents` → `/ˌsɜːr.kəmˈvɛnts/`), syllable dots `.`, rhotic `/ɜːr/`/`/ər/`, mandatory `ˈ` on polysyllabic entries (and `ˌ` where applicable). | `ENRICHMENTS[w].ipa` |
| `tone` | `string` | Enum strictly **`"positive" \| "negative" \| "neutral"`** matching the locked primary sense (calibrated via §5.5 anchor table). Drives connotation badge + Cloze distractor matching. | `ENRICHMENTS[w].tone` |
| `def` | `string` | Sentence case, single sentence/clause ending in `.`, **`≤ 180` chars**, plain B1–B2 defining vocabulary, zero self-stem leakage, zero `; ;`, `[ant:]`, GCIDE `\...`, trailing ` - Author`, or unbalanced `()`/`[]`. Prefix per **Inflected Headword Rule Matrix** (§5.5) when inflected/misspelled/diacritic-stripped. | `DEFINITIONS[w]` |
| `collocation` | `string` | 1 high-frequency idiomatic chunk (2–5 words). Use the **headword's grammatical form** for inflected entries (e.g., `"ameliorated living conditions"`, `"circumvents oversight"`) or base form with inflected occurrence allowed in sentences. | `ENRICHMENTS[w].collocation` |
| `synonyms` | `string[]` | **2–3** single lowercase words (2-word phrasal verb only if no single word fits) matching the card's **single primary `pos`**, no duplicates, `≠ word`, no antonyms/hypernyms. Prefer **in-deck `words.txt` entries** where genuinely synonymous so Cloze double-key exclusion fires! | `ENRICHMENTS[w].synonyms` |
| `vi` | `string` | Natural, concise modern Vietnamese gloss (3–12 words), **NFC Unicode**, new-style tone placement (§5.5), neutral-academic register (zero internet slang), contains real Vietnamese diacritics or approved loanwords. Never empty. | `ENRICHMENTS[w].vi` |
| `vi_tip` | `string` | Optional 1-line Vietnamese learner tip (**`""` encouraged** on ~25–45% of cards rather than filler!). Exact syntax when including a Sino-Vietnamese bridge: **`"Hán-Việt: <Quốc ngữ term> — <concise register/usage note>."`** (NO unverified *Chữ Hán* in v2.0!). Also used for valence shifts, false-friend warnings, US/UK spelling variants, register tags, or coda-cluster alerts. | `ENRICHMENTS[w].vi_tip` |
| `s_global` | `string` | Authentic global/academic sentence (**`10–32` words**), Webb 3–4 diagnostic clue, exact `pos` match + headword/form present, zero meta-definitions (§5.1). | `SENTENCES[w][0]` |
| `s_viet` | `string` | Dignified modern Vietnamese/diaspora sentence (**`10–32` words**), 6 pillars, zero tourist clichés, passes "remove proper noun" test, distinct domain from `s_global`, exact `pos` match + headword/form present (§5.2). | `SENTENCES[w][1]` |
| `ttsText` *(optional)* | `string` | Emitted in `lexicon.json` / `enrichments.js` **only** when raw `word` key would break Web Speech API pronunciation: `meterological` → `"meteorological"`, `soupcon` → `"soupçon"`, `risque` → `"risqué"`, `naivete` → `"naïveté"`. Omitted when null. | `ENRICHMENTS[w].ttsText` |
| `matchForms` *(optional)* | `string[]` | Emitted **only** on entries whose sentences require non-regular matching/blanking (e.g., `meterological`: `["meteorological"]`, `soupcon`: `["soupçon"]`, `risque`: `["risqué"]`, `naivete`: `["naïveté"]`, irregular plurals/verbs). Omitted when empty. | `ENRICHMENTS[w].matchForms` |
| `cleanImg` *(build-derived)* | `boolean` | **Derived by `build_dataset.py`** from `data/clean_images.json` (never hand-edited in `lexicon.json`). `true` iff verified text-free 16:9 `800×450` WebP (`44` in Phase 1). | `ENRICHMENTS[w].cleanImg` |
| `imgKind` *(build-derived)* | `string` | **Derived by `build_dataset.py` via Pillow** on `images/<word>.webp`: **`"clean"`** (in `clean_images.json` & verified `800×450`), **`"wide"`** (`w / h >= 1.25`), **`"square"`** (`0.85 <= w / h < 1.25`), or **`"portrait"`** (`w / h < 0.85`). Eliminates progressive-load flashes! | `ENRICHMENTS[w].imgKind` |
| `sceneCaption` *(optional, build-derived)* | `string` | Optional ≤10-word `<figcaption>` pulled from `data/clean_images.json` for Phase 1's 44 clean 16:9 images (Spatial Contiguity anchor, Mayer `d = 0.82–1.10`). | `ENRICHMENTS[w].sceneCaption` |

### 3.3 Emitted JS Outputs & Bundle Budget

* `definitions.js` and `sentences.js`: pretty-printed strict JSON (`indent=2`, **zero trailing commas**, UTF-8 no BOM, `\n` line endings, atomic temp-write + `os.replace()`).
* `enrichments.js`: **compact JSON** (`separators=(',', ':')`, trims ~70–90 KB whitespace) — still strict valid JSON, zero trailing commas!
* **Verified Bundle Weight Budget:** Measured live baseline *before* adding `enrichments.js` is `definitions.js` = `138.9 KB` raw (`50.0 KB` gz) + `sentences.js` = `377.7 KB` raw (`128.6 KB` gz) = **`178.6 KB` gz**. With curated v2.0 dual sentences + compact `enrichments.js`, expected total payload is **`~860–1,000 KB` raw / `~280–320 KB` gzipped** (~15–40 ms mobile parse). **CI warning threshold:** `> 1.2 MB` raw or `> 360 KB` gz.

### 3.4 Scope Boundary: v2.0 Core vs. v2.1 Backlog

| Deferred Field / Feature | Purpose | Why Deferred to v2.1 |
| :--- | :--- | :--- |
| `lemma` / `forms[]` | Separate structured base lemma & word-family array with stress shifts | v2.0 puts lemma/spelling prefixes directly inside `def` with zero bloat while keeping exact keys. |
| `coda_alert` | Auto-computed Vietnamese coda-cluster badge (`CCC /-nts/`, `CC /-ʃt/`) | Easy deterministic derivation from `ipa` in v2.1 once all 1,263 GA IPAs land. |
| `register` / `domain` / `tier` | Structured `legal`/`literary`/`academic`, topic sprint filter, exam-ROI `tier: 1\|2\|3` | v2.0 puts essential register/US-UK notes concisely in `vi_tip`; `tone` handles core Cloze logic. |
| `han_viet_fit` | Explicit enum (`strong\|partial\|none`) split out from `vi_tip` | Worth adding only if building a dedicated *Hán-Việt* drill/filter. |
| `cluster_id` / `compare_with[]` | Stage 3 Near-Synonym Contrast Lab | v2.1 feature unlocked after initial v2.0 passes; v2.0 prevents clustering via §6.3 synform/synonym guard. |
| `hard_distractors[3]` | Offline LLM-audited substitution-checked distractors | v2.0 deterministic 5-tier runtime engine ships immediately without curating 3,789 links. |
| `ipa_uk` / `stress_cue` | UK IPA toggle + `e·PHEM·er·al` dotted orthographic stress line | Optional polish in v2.1 alongside audio enhancements. |
| Leech micro-output box | Skippable 1-sentence local composition scratchpad for `lapses >= 3` | Zero-schema v2.1 add-on leveraging clean v2.0 `lapses` tracking. |
| `tone: "mixed"` | Fourth valence class | Keeping 3 clean poles keeps badges scannable and Tier 1 distractor pools large. |

---

## 4. Visual Asset Upgrade Specification

### 4.1 Phase 1 Image Scope: **44 Clean Text-Free 16:9 `800×450` WebP Images**

Generated via the environment's built-in **`generate_image`** tool (`AspectRatio: "16:9"`), resized/encoded cleanly to **`800×450` WebP** (`quality=82–85`, stripped EXIF metadata, target ~35–75 KB each), saved directly to `images/<word>.webp` (NFC filename), and listed in `data/clean_images.json` (optionally with a ≤10-word `sceneCaption`):

1. **All 3 broken/missing images (100% repair — delete 0-byte `.png`s!):**
   * `images/lurid.png` (0B) → deleted; generate **`images/lurid.webp`** (*dramatic rain-slicked neon theater marquee glowing harsh crimson and acidic yellow at night across empty wet cobblestones — sensational mood, PG, zero gore, zero readable text/letters*).
   * `images/macabre.png` (0B) → deleted; generate **`images/macabre.webp`** (*empty velvet-cloaked chair inside a candlelit stone Victorian conservatory draped in ivy and dusty stage lanterns under blue moonlight — eerie theatrical atmosphere, PG, zero violence/corpses, zero text*).
   * Missing **`images/risque.webp`** → generate **`images/risque.webp`** (*playful mid-century Parisian cabaret backstage curtain slightly parted revealing a spotlighted top hat, silk evening gloves, and champagne flute against warm amber stage lights — witty theatrical sophistication, strictly non-explicit, zero text*).
2. **First 41 legacy `800×800` A-section cards (`words.txt[0..40]`):**
   `abase`, `abashed`, `abate`, `aberration`, `abeyance`, `abhor`, `abject`, `abnegate`, `abomination`, `aboriginal`, `abort`, `abound`, `abrasive`, `abridge`, `abrogate`, `abscission`, `absolute`, `absolve`, `abstemious`, `abstruse`, `abysmal`, `accede`, `accolade`, `accretion`, `accumulate`, `acerbic`, `acidulous`, `acme`, `acquisitive`, `acrimonious`, `acumen`, `adamant`, `adept`, `adequate`, `adhere`, `admonished`, `adorned`, `adroit`, `adulation`, `adulterate`, `adversary`.

### 4.2 Visual Style, Sense-Alignment & Prompt Contract

* **Art Direction:** Warm modern editorial gouache / clean graphic-novel illustration matching the *Field-Manual & Lacquer* palette (terracotta, deep slate, muted jade, warm ochre, natural lighting — NO neon purple/magenta clouds, NO floating orbs, NO white rounded borders).
* **3-Beat Cause-and-Effect Composition:** `Concrete Actor/Setting` → `Observable Action/Conflict` → `Visible Consequence`.
  * *`abase`:* Proud general kneeling slightly lower on a rainy stone courtyard to hand over his brass sword to a stern seated envoy under a dark canopy.
  * *`abeyance`:* Half-built highway overpass paused behind weathered barricades, idle cranes under overcast sky, blueprint rolls resting inside a locked booth — zero lettering/dates.
* **Sense-Alignment QA Rule (Mandatory!):** Every illustration **must visually match the card's locked primary `pos` and `def`** (preventing noun/verb mismatches like legacy `grandstand.webp`'s F1 stadium bleachers paired with verb sentences!).
* **Strict Zero-Text Rule:** Explicitly ban signage, book titles, newspaper text, dates, watermarks, UI chrome, or pseudo-letters. **Every single generated image must be visually inspected before adding to `data/clean_images.json`.** Regenerate any image showing hallucinated glyphs.

### 4.3 Legacy Image Policy, `.legacy-crop` CSS Contract & Zero-Flash Loading

Because `abeyance.webp` leaks `"Abeyance"` near the *top* edge, `abase.webp` leaks `"a.base pase"` mid-frame, `compunction.webp` leaks ghost text, and `1,042` widescreens have NOT been OCR-audited yet:

| `imgKind` (build-time Pillow) | Pre-Reveal: **Mode 1 Front Hint** | Pre-Reveal: **Mode 2 Cloze Quiz** | Post-Reveal: **Card Back / Quiz Feedback** |
| :--- | :--- | :--- | :--- |
| **`"clean"`** (`44` words in Phase 1) | Full uncropped `16:9` `800×450` (+ `sceneCaption` **hidden** pre-reveal if it leaks) | **Full uncropped `16:9` `800×450`** | Full uncropped `16:9` `800×450` + `<figcaption>` `sceneCaption` |
| **`"wide"`** (`1,042` widescreens + `2` wide outliers `festoon`, `hodgepodge`) | `.legacy-crop` **opt-in** (default hidden behind `H` hint button) | **Hidden by default** (typography + diagnostic sentence only — zero un-audited leak claim! Optional Settings toggle *"Show legacy widescreen hints (cropped, may contain AI text)"*) | Default **`cropBackLegacy: true`** applies `.legacy-crop` (removes 18% burned-in banner; user-toggleable in Settings). |
| **`"square"`** (`173` remaining `advocate`..`compunction`) | **Suppressed** — **never sets `img.src`** (zero progressive-load flash!) | **Suppressed** — **never sets `img.src`** | **Suppressed by default** (clean typography-only back, avoiding Mayer Coherence / Rey seductive-detail penalty!) with collapsed `"View legacy illustration"` toggle (`object-fit: contain` if expanded). |
| **`"portrait"`** (`2`: `grandstand`, `wanting`) | **Suppressed** — **never sets `img.src`** | **Suppressed** — **never sets `img.src`** | **Suppressed by default**; if user expands `"View legacy illustration"`, render with **`object-fit: contain`** (no 62% guillotine crop!). |

**Exact `.legacy-crop` CSS contract & measured side-crop trade-off:**
```css
.card-image-wrap {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--bg-inset);
}
.card-image-wrap.legacy-crop img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 124%;            /* (124-100)/124 = 19.35% bottom crop clears 18% overlay_word() band */
  object-fit: cover;
  object-position: center top;
}
.card-image-wrap.contain img {
  object-fit: contain;
  object-position: center;
}
```
* **Measured horizontal crop disclosure:** `aspect-ratio: 16 / 9` + `height: 124%` creates an effective `1.434:1` cover box, cropping **`19.4%` bottom** AND **`20.0%–21.9%` horizontally** on standard widescreens (`688×384`, `704×384`, `800×436`, `800×446`) and **`29.2%–29.9%` horizontally** on ultra-wide outliers (`festoon.webp` `800×395`, `hodgepodge.webp` `720×352`). Acceptable temporarily until Phase 2B regenerates them as native `800×450`.
* **Image Loading, Encoding & Race Safety:**
  * Always set ``img.src = `images/${encodeURIComponent(word.normalize('NFC'))}.webp` `` (`non%20sequitur.webp`, `blas%C3%A9.webp`).
  * When hiding/suppressing an image, call **`img.removeAttribute('src')`** (never `img.src = ''`, which refetches the HTML document!).
  * Pre-reveal `alt` is **`""`** (or generic `"Illustration hint"`) — never the headword! Post-reveal `alt` may safely describe the scene or `word`.
  * Store monotonic `renderSeq` + `img.dataset.word = word` and verify both inside `onload` and `onerror` so rapid `→` scrubbing never stamps a stale image/fallback onto the current card.

### 4.4 Phased Visual Upgrade Roadmap

| Batch | Scope | Count | Priority | Effort |
| :--- | :--- | :---: | :---: | :--- |
| **Phase 1 (This PR)** | `lurid`, `macabre`, `risque` + `abase`..`adversary` | **44** | **P0** | Built-in `generate_image` + manual visual QA |
| **Phase 2A** | Remaining `173` legacy squares (`advocate`..`compunction`) + `4` outliers (`festoon`, `grandstand`, `hodgepodge`, `wanting`) | **177** | **P1** | 4–5 batches of ~40; eliminates all square/portrait/garbled assets |
| **Phase 2B** | Remaining `1,042` widescreen banners (high-ROI GRE/IELTS words first; or OCR-audit pass first to unlock safe Cloze hints) | **1,042** | **P2** | Rolling batches via `generate_image` or updated `generate_images.py` |

*(Target final weight: `1,263 × ~55 KB` ≈ **70 MB**, down ~45% from `128.72 MB`.)*

---

## 5. Pedagogy, Dual Sentences, Vietnamese Rules & Cross-Shard Style Card

### 5.1 Rubric for `s_global` (`SENTENCES[w][0]`)

1. **Authentic Global / Academic Register:** Reads like *The Economist*, *Financial Times*, *Nature*, *New Yorker*, or seminar prose.
2. **Diagnostic Context (Webb 2008 Level 3–4):** Cause–effect, contrast, apposition, or consequence clue narrowing the exact meaning (`10–32` words).
3. **High-MI Collocation Anchoring:** Naturally embeds `collocation` (inflected form allowed when grammatically required).
4. **Exact Headword & POS Match:** Uses `word` (exact inflected form for inflected headwords, or `meteorological`/`soupçon`/`risqué`/`naïveté` standard spelling!) in the card's **exact primary `pos`** — **zero POS-swap derivations** like `flippancy` for `flippant` or `eminence` for `eminent`!
5. **Zero Meta-Definitions:** Strictly bans `<word/lemma> (literally) means`, `To <word> is to`, `originally meant`, `is defined as`, `refers to`, `describes a/an/someone`, and `A/An/The <word> is a/an/the ...` tautologies.
6. **95–98% Accessible Context (Hu & Nation 2000):** Surrounding words stay in B1–B2/core academic English — never explain one obscure GRE word using another!

### 5.2 Rubric for `s_viet` (`SENTENCES[w][1]`)

Passes **all 6 checks of `s_global`**, PLUS:

1. **6 Approved Modern Vietnamese & Diaspora Pillars (with per-shard balance targets for `lex-1`..`lex-8`):**
   * *HCMC / Hanoi Tech, Fintech & Startups* (~15–20%)
   * *University, Research & Scholarship Prep* (~15–20%)
   * *Family & Intergenerational Dynamics* (~15–20%)
   * *Monsoon, Coastal & Climate Adaptation* (~12–18%)
   * *Urban Commerce, Supply Chains & Manufacturing* (~15–20%)
   * *Contemporary Arts, Architecture & Cultural Heritage* (~12–18%)
   * *Targets:* Diaspora settings (San Jose, Westminster, Melbourne, Berlin, Tokyo) **10–15%**; `Tết`/holiday references **≤10%**; vary districts/cities/orgs (avoid repeating `District 2`, `Mekong Delta`, `Fulbright`, `e-KYC` on every other card!).
2. **ZERO Tourist Clichés (Hard Ban List):** Reject `phở`, `pho`, `bánh mì`, `banh mi`, `nón lá`, `non la`, `áo dài`, `ao dai`, `xích lô`, `cyclo`, `street food`, `street-food`, `egg coffee`, `cà phê sữa đá`, `ca phe sua da`, `iced coffee`, `motorbike`, `conical hat`, `rickshaw` (and flag `bamboo`, `lantern`, `pagoda`, `lotus`, `incense` as warnings for manual check unless literally required).
3. **"Remove Proper Noun" Test:** Swapping Vietnamese proper nouns for `Seoul`/`Rotterdam` leaves an equally vivid, idiomatic C1 English sentence.
4. **Domain Diversity vs. `s_global`:** Must sit in a **different topic/domain** than `s_global`.
5. **Consistent Proper-Noun Orthography:** In English `s_viet` prose, use `Ho Chi Minh City` / `HCMC`, `Hanoi`, `Đà Nẵng`, `Huế`, `Tết`, `Chữ Nôm`, `VND`/`dong` consistently — **zero untranslated non-proper-noun Vietnamese phrases**. Zero Vietglish calques.

### 5.3 *Từ Hán-Việt* Accuracy Rubric (5 Hard Guardrails)

Include `"Hán-Việt: <term> — <note>."` inside `vi_tip` **only** when natural and helpful (**omitting `Hán-Việt:` and setting `vi_tip: ""` on ~25–45% of cards is encouraged!**):

1. **No STEM / Homonym Collisions:** NEVER gloss `magnanimous` as *đại lượng* (use *khoan dung / độ lượng*).
2. **No Semantic Drift / False Friends:** Never auto-convert `English → Chinese → Hán-Việt`. Avoid drifted traps unless explicitly framed as *"Tránh nhầm với..."*: *bác sĩ*, *khốn nạn*, *thủ thuật*, *biểu tình*, *tự ái*, *cứu cánh*, *phong lưu*.
3. **No Archaic / Obscure Compounds:** Never trade one unknown word for a dead 4-character *thành ngữ* (prefer *phổ biến / có mặt khắp nơi* over *vô sở bất tại* for `ubiquitous`).
4. **No Fabricated Compounds on Native / Colloquial English:** Omit `Hán-Việt:` completely on Anglo-Saxon/Germanic/slang entries (`goosebumps`, `gumption`, `bloviated`, `slovenly`, `finagled`, `flummoxed`, `humbuggery`, `sashayed`, `slatternly`, `skulduggery`, `trifling`, `wily`, `quibble`).
5. **Mandatory Valence / Prosody Shift Caveat:** Whenever pairing `pragmatic` with *thực dụng*, `ephemeral` with *phù du*, or `sensitive` with *nhạy cảm*, `vi_tip` **must** state the English vs. Vietnamese polarity difference. **NO unverified *Chữ Hán* characters anywhere in v2.0** (*Quốc ngữ* only!).

### 5.4 3-State Vietnamese Scaffold Toggle (`VI: On` / `VI: Tap` / `VI: Off`)

Persisted in `localStorage` under `vocab_prefs_v2.viMode`:

| State | Card Front (Mode 1) & Pre-Answer (Mode 2) | Card Back (Mode 1) & Post-Answer Feedback (Mode 2) | Pedagogical Basis |
| :--- | :--- | :--- | :--- |
| **`VI: On`** | **Hidden** (never leaks L1 before recall!) | `vi` + `vi_tip` box visible immediately beneath L2 content | L1+L2 dual glossing (Yanagisawa et al. 2020; adaptive nudge toward `VI: Tap` when `s >= 14 && reps >= 3`). |
| **`VI: Tap` *(Default)*** | **Hidden** | Collapsed disclosure pill **`Hiện Tiếng Việt · [V]`** (`aria-expanded`, `aria-controls`); tap or press `V` to reveal `vi` + `vi_tip` | Interactive glossing (Webb & Nation 2017): enforces L2 attempt before L1 consultation. |
| **`VI: Off`** | **Hidden** | Vietnamese box omitted (pure English immersion) | Advanced Vietnamese L2 crossover (Hung & Hoang 2023). |

*Shortcut disambiguation:* Pressing **`V`** toggles/reveals the VI box **only on revealed Card Back or post-answer Cloze Feedback** (never silently reveals L1 pre-response!). Cycling global `VI: On / Tap / Off` uses the header pill (or `Alt`-free dedicated Settings control). Pre-answer L1 lookup in Cloze requires clicking the explicit `"Reveal Vietnamese (caps at Hard)"` button (`Shift+V`), immediately setting `hintUsed = true`.

### 5.5 Cross-Shard Authoring Style Card (`lex-1`..`lex-8` Contract)

Mandatory reference for all 8 parallel lexical shards prior to final `data/lexicon.json` merge:

1. **One Primary C1/C2/GRE Sense per Card:** `pos`, `ipa`, `tone`, `def`, `collocation`, `synonyms`, `vi`, `s_global`, and `s_viet` **all lock onto the exact same single primary sense** (never mix heteronyms like `intimate` adj./v. or noun/verb senses like `coin`, `base`, `exact`, `grandstand`, `battery`, `row`, `arch`).
2. **Inflected Headword & Special Spelling Rule Matrix:**

| Class | Exact `def` Prefix | `ipa` Form | `s_global` / `s_viet` Surface Form | `ttsText` / `matchForms` |
| :--- | :--- | :--- | :--- | :--- |
| Inflected verb past/pp. (`admonished`, `ameliorated`, `sashayed`) | `(past/pp. of <lemma>) ` | Inflected (`/...ɪd/`, `/...t/`, `/...d/`) | Exact inflected form (`admonished`, `ameliorated`) | omit (regular) |
| Inflected 3sg verb (`circumvents`, `condones`, `secretes`) | `(3rd-sg. pres. of <lemma>) ` | Inflected (`/...ts/`, `/...z/`) | Exact inflected form (`circumvents`) | omit |
| Inflected `-ing` verb (`baying`, `displacing`, `glancing`) | `(pres. part. of <lemma>) ` | Inflected (`/...ɪŋ/`) | Exact inflected form | omit |
| Plural noun (`stigmas`, `pangs`, `peons`, `progenitors`, `mores`, `plaudits`, `perquisites`, `goosebumps`) | `(pl. of <lemma>) ` | Plural (`/...z/`, `/...s/`) | Exact plural form | omit |
| Lexicalized adj./noun (`abashed`, `estranged`, `incensed`, `wanting`, `kindred`, `watershed`, `anomaly`, `gadfly`, `readily`) | *No prefix* | Headword form | Headword form | omit |
| Misspelled key (`meterological`) | `(standard spelling: meteorological) ` | `/ˌmiː.ti.ər.əˈlɑː.dʒɪ.kəl/` | **`meteorological`** (correct!) | `ttsText: "meteorological"`, `matchForms: ["meteorological"]` |
| Diacritic-stripped loanword (`soupcon`, `risque`, `naivete`) | `(standard spelling: soupçon) ` etc. | Anglicized GA IPA | Standard accented (`soupçon`, `risqué`, `naïveté`) | `ttsText` + `matchForms` set to accented form |
| Accented key (`blasé`) | *No prefix* | `/blɑːˈzeɪ/` | `blasé` (NFC) | omit (NFC matches key) |

3. **`def` Formatting:** Sentence case, single sentence/clause ending in `.`, `≤ 180` chars, B1–B2 defining vocabulary, zero self-stem leakage (beyond required prefix), zero trailing ` - Author`. Optional brief US/UK spelling note (e.g., `UK: analogue`) belongs at the end of `def` or inside `vi_tip`.
4. **Vietnamese Orthography & Register:** Strictly **NFC Unicode**, **new-style tone placement** (*hòa, hóa, thủy, quý, tùy* — matching modern Hoàng Phê / MoET textbooks), neutral-academic modern tone (zero internet slang like *xịn, bá đạo*).
5. **General American (GA) IPA Standard:** Syllable dots `.`, rhotic `/ɜːr/` + `/ər/`, `/ɑː/`, `/ɔː/`, mandatory `ˈ` on every polysyllabic entry (plus `ˌ` where secondary stress occurs), **conventional anglicized GA IPA** for all loanwords (`blasé`, `non sequitur`, `soupcon`, `risque`, `naivete`, `schadenfreude`, `sangfroid`, `revanche`, `ennui`, `ersatz`, `verboten`, `dilettante`, `pastiche`, `piquant`, `raconteur`, `milieu`, `repertoire`, `gaffe`).
6. **`tone` Calibration Anchor Table** (reference standard for ambivalent/ironic terms; ironic nuance goes in `vi_tip`):

| Word | Locked `tone` | Rationale | Word | Locked `tone` | Rationale |
| :--- | :---: | :--- | :--- | :---: | :--- |
| `adulation` | `negative` | Excessive, flattering praise | `pragmatic` | `positive` | Sensible, results-oriented |
| `parsimonious` | `negative` | Stingy, unwilling to spend | `abstemious` | `neutral` | Self-restrained (context-dependent) |
| `equivocal` | `negative` | Evasively ambiguous | `iconoclast` | `neutral` | Questions norms (can be admired/feared) |
| `fastidious` | `negative` | Overly fussy / hard to please | `ephemeral` | `neutral` | Short-lived (poetic or neutral tech) |
| `audacious` | `neutral` | Bold (daring or brazen) | `non sequitur` | `negative` | Logical fallacy / irrelevant jump |

7. **Cross-Shard Editorial Gate:** After `lex-1`..`lex-8` complete and `validate_vocab.py` exits `0`, conduct a **10-entry-per-shard editorial spot-check (80 cards)** auditing sense-lock, Vietnamese tone placement, *Hán-Việt* restraint, loanword IPA, and `s_viet` naturalness before locking `data/lexicon.json`.

---

## 6. Three Study Modes & FSRS-6 Scheduler Spec

### 6.1 Mode 1: Flashcard (Dual-Code)

* **Front Face:**
  * Headword (`Fraunces` editorial serif; exact key) + `POS` pill + stress-marked `IPA`
  * **Dual-speed Audio Controls:** Normal **`1.0×`** (`S`) + Slow **`0.75×`** (`Shift+S`, selectable `0.72× / 0.75× / 0.78×` in Settings — all above Web Speech API's `0.65×` distortion floor!), plus subtle micro-cue: *"Say aloud first, then listen."* (Kang et al. 2013)
  * Compact **SRS State Badge** (`New`, `Learning`, `Relearning`, `Due`, `Mastered · 24d`, `R: 88%`)
  * **`H` Hint button** (collapsed by default): toggles a blanked `s_global` snippet OR safe pre-reveal image (`clean` uncropped; `wide` `.legacy-crop`; `square`/`portrait` suppressed without setting `img.src`). **Opening any hint sets `hintUsed = true`, capping post-flip grading at `Hard` (never `Good`/`Easy`)!**
* **Back Face (Flip / `Space` / Click):**
  * **16:9 Illustration Slot** governed strictly by §4.3 (`clean` full + `<figcaption>` `sceneCaption`; `wide` `.legacy-crop` per `cropBackLegacy: true`; `square`/`portrait` suppressed by default with collapsed `"View legacy illustration"` toggle using `object-fit: contain`).
  * **Headword + `POS` + `IPA` + `Tone` Badge** (`+ Positive` jade, `− Negative` terracotta, `± Neutral` slate)
  * **Clean Definition (`def`)** + **Collocation Chip** + **Synonyms Row** — all via `TextNode` / safe DOM builders!
  * **Dual Sentences (`GLOBAL` & `VIỆT NAM`)** — each with Play Sentence Audio (`1.0×`/`0.75×` respects rate) and **`renderHighlightedText()`** `<mark class="hl">` highlighting sharing the exact Unicode matcher from §6.2!
  * **Vietnamese / *Hán-Việt* Box** — governed by `VI: On` / `VI: Tap` (default) / `VI: Off` (§5.4). Optional dismissible nudge on `VI: On` cards hitting `s >= 14 && reps >= 3` suggesting `VI: Tap`.
* **4-Button FSRS-6 Grading Bar** (shown once flipped; hotkeys `1–4`; **`3 Good` & `4 Easy` disabled with tooltip if `hintUsed === true`**):
  * **`1` Again** (*Forgot* — terracotta) · **`2` Hard** (*Slow / Partial* — amber) · **`3` Good** (*Recalled* — jade) · **`4` Easy** (*Instant* — emerald/slate) — each showing live computed next-interval preview. Sets `recalledUnprompted = true` when passed unhinted (`g >= 2`, `!hintUsed`). Calls **`advanceAfterGrade(word, nextState)`** (never `splice` + `navigate(1)`!).

### 6.2 Mode 2: Active Cloze Quiz (ILH Plus Evaluation Mode)

1. **Prompt Surface (Zero Leakage):**
   * **Image:** Shown **only when `imgKind === "clean"`** by default (zero un-audited legacy leak!). Legacy widescreens/squares/portraits omit the image on Cloze unless user explicitly enables the cropped legacy widescreen toggle in Settings.
   * **Blanked Sentence:** Alternates `s_global` and `s_viet` deterministically via `lastSentIdx: 0 | 1` (picking `1 - lastSentIdx` each encounter).
   * **Exact Unicode Blanker & Shared Highlight Matcher (`DSE-B1`):**
     * Candidate surface forms = `[word, ...(meta.matchForms || []), asciiFold(word), regularInflections(stem)]` (deduped, longest-first; regular rules cover `-s/-es/-ies/-d/-ed/-ied/-ing`, consonant doubling `-rred/-pping/-lling`, silent `-e` drop, base-lemma strip for `-ed/-ing/-s` headwords; short stems `len < 4` match exact/inflected list only so `wan` never eats `wanting`!).
     * Regex (NEVER ASCII `\b` — verified `/\bblasé\b/iu === false` in Node 22!):
       ```js
       const pattern = `(?<![\\p{L}\\p{N}_-])(?:${forms.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}_-])`;
       const re = new RegExp(pattern, 'giu');
       ```
     * Replaces **all occurrences** with fixed-width **`________`**, preserving surrounding punctuation & capitalization. When candidate options differ in vowel/consonant onset, masks preceding `"a "`/`"an "` → **`"a(n) "`**.
     * **Post-blank leak assertion:** Run the Unicode matcher (and NFD-folded check on `word` / `matchForms`) against the blanked output; if **any** leak remains (e.g., repeated cognate), fall back to the alternate sentence; if both fail, render a clean **Definition-Prompt Cloze** (*"Which word means: <def>?"*) instead of leaking!
     * **Exact same `[start, end]` match ranges** power Mode 1 & feedback `<mark class="hl">` highlighting!
   * **Clues (NO pre-response `tone` or casual `vi` leak!):**
     * Show **`POS` badge ONLY** pre-response (**`tone` badge is strictly HIDDEN pre-response** and revealed post-answer!).
     * Progressive low-leak hints (opening any hint sets `hintUsed = true`, **capping grade at `Hard`**): `H` Step 1 = collocate partner or first letter; Step 2 = explicit **`"Reveal Vietnamese (caps at Hard)"`** button (`Shift+V`).
2. **Deterministic 5-Tier Distractor Algorithm (`FNV-1a → Mulberry32 → Fisher-Yates`):**
   * **Seed:** `fnv1a32(`${word}:${card.reps || 0}`)` → `mulberry32(seed)` → Fisher-Yates shuffle.
   * **Hard exclusions** (never relaxed): `c === word`, `A.synonyms ∋ c`, `c.synonyms ∋ A`, `c === meta.ttsText`.
   * **Soft exclusions** (relaxed only if Tiers 1–5 yield `< 3`): (a) **shared synonym overlap** (`A.syn ∩ B.syn !== ∅`), (b) **short-word/prefix synform guard** (`len < 5` shorter: reject `c.startsWith(w) || w.startsWith(c)` when shorter `len >= 3`; `len >= 5`: reject matching first 5 chars or `Levenshtein <= 2`).
   * **Shape/inflection class helper:** classifies headwords into `ed` | `ing` | `s` | `multi` (space) | `hyphen` | `base` so `admonished` competes against `-ed` verbs rather than bare verbs!
   * **5-Tier Cascade (guaranteed termination at 3 distractors):**
     1. **Tier 1:** exact `pos` + exact `tone` + matching `shape` class
     2. **Tier 2:** exact `pos` + exact `tone` (any `shape`)
     3. **Tier 3:** exact `pos` (any `tone`, matching `shape` preferred)
     4. **Tier 4:** any `WORDS` entry with matching `shape` class
     5. **Tier 5:** any remaining hard-excluded-safe entry in `WORDS` *(if still `< 3`, relax soft exclusions in reverse order)*.
   * Normalize displayed option casing (lowercase except proper-noun capitals). Hotkeys `1–4` select option; `Enter`/`Space` advances post-feedback.
3. **Instant Elaborated Corrective Feedback & Modality Gating:**
   * Auto-plays winning completed sentence TTS (`1.0×`, if `quizAutoTts && speechSynthesis` available) **after** selection.
   * Highlights restored target word via `<mark class="hl">`, reveals **`tone` badge**, `collocation`, and `vi`/`vi_tip` (respecting `VI` mode).
   * On wrong choice: side-by-side comparison (`You chose: <d> (<pos> · <tone>) — <def>` vs. `Correct: <w> (<pos> · <tone>) — <def>`).
   * **Strict Grading Guardrails:**
     * Wrong choice → **auto-grades `Again`**, disables `Hard`/`Good`/`Easy`.
     * Correct + `hintUsed === true` → **caps at `Hard`** (`Good`/`Easy` disabled).
     * Correct + unhinted → allows `2 Hard` / `3 Good` (**`4 Easy` disabled in Cloze MCQ** because 4-option recognition carries a 25% guess floor — Rowland 2014 `g = 0.36` vs. `0.72–0.81`!). Pressing `Enter` confirms `Good` (or `Hard` if hinted).

### 6.3 Mode 3: 10-Word Crash Sprint (FSI/CIA Briefing Mode)

1. **Dispersed "Smart Order" Selection (10 words, Anti-Interference):**
   * Priority: **(a) Overdue/Due reviews** (lowest `R` first, up to 6 slots) → **(b) Learning/Relearning** → **(c) New words** drawn in **deterministic Smart Order** (letter-bucket stride seeded per sprint index, never serving `words.txt[0..9]` all `ab-` words!).
   * **Full-Sprint Anti-Interference Filter** (applied across **ALL** slots, Due+Learning+New co-selection): reject any candidate that (i) shares any `synonyms[]` overlap or direct membership (`w1 ∈ w2.synonyms`), (ii) shares the same **4-char prefix** or **`Levenshtein <= 2`** (*synform* guard: blocks `abase`/`abashed`/`abate`, `discrete`/`discreet`, `discomfit`/`disconcert`, `disparage`/`disparate`, `callous`/`callow`, `asperity`/`aspersion`, `ingenious`/`ingenuous`, `eminent`/`imminent`), or (iii) would put **`> 2` words sharing the same 2-letter prefix** inside one 10-word sprint! (Relaxes gracefully only if filtered pool `< 10`.)
2. **Mode Interleaving Inside Sprint:**
   * `state === "new"` → quick **Briefing Preview → Active Cloze**
   * `learning` / `relearning` / early `review` (`s < 7d`) → **Active Cloze**
   * Consolidating / mature `review` (`s >= 7d`) → alternates **unprompted Mode 1 Flashcard recall** and **Active Cloze** (ensuring cards regularly earn `recalledUnprompted = true`!).
3. **Mastery-Before-Exit Retry Rule (Non-Graduating Intra-Sprint!):**
   * Any missed, `Again`, `Hard`, **or `hintUsed`** item re-queues **2–3 slots later inside the same sprint** (max **2** intra-sprint retries per card).
   * **CRITICAL FSRS-6 Fix (`PHD-B4`):** An intra-sprint retry updates the sprint pip to **cleared** (confirming working-memory repair) **WITHOUT mutating `s` / `due` out to 6–7 days!** Cards that lapsed via `Again` during the sprint remain in `state: "relearning"` with `due = now + 10m` (capped at `<= 1 day` next-session check) until recalled on a **delayed** session.
   * 10 discrete progress pips: slate (pending) → amber (retry queued) → jade (cleared).
4. **Sprint Debrief Screen:**
   * First-try accuracy %, cards cleared, count returning `< 24h`, clickable missed-words recap (`1.0×`/`0.75×` TTS), honest metacognitive tip (*"Spaced recall builds 2× stronger 1-week retention than cramming."*), and CTAs: `Start Next 10-Word Sprint` · `Review Due Deck` · `Return to Cards`.

### 6.4 Exact Scheduler Spec: Published **FSRS-6 Default 21-Parameter DSR**

Replaces the v1.0 heuristic with genuine **published FSRS-6 default weights** (`open-spaced-repetition/ts-fsrs` / Anki 25.07, **~40 LOC pure vanilla JS, zero dependencies**, published default benchmark: **`log loss = 0.3661`, `AUC = 0.6956`** vs. SM-2 `0.616` / `0.6133` — Report 01 §1.3):

```js
// Published FSRS-6 default 21 parameters (desiredRetention r = 0.90)
const W = [
  0.212, 1.2931, 2.3065, 8.2956,   // w0..w3: initial stability S0(G)
  6.4133, 0.8334, 3.0194, 0.001,   // w4..w7: D0, D' update, mean reversion
  1.8722, 0.1666, 0.796,           // w8..w10: S_inc (recall)
  1.4835, 0.0614, 0.2629, 1.6483,  // w11..w14: S_fail (lapse)
  0.6014, 1.8729,                  // w15 (hard penalty), w16 (easy bonus)
  0.5425, 0.0912, 0.0658,          // w17..w19: short-term (same-day) stability
  0.1542                           // w20: decay
];
const DECAY = -W[20];
const FACTOR = Math.pow(0.9, 1 / DECAY) - 1; // ≈ 0.980346
const MIN_S = 0.15, MAX_S = 365;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));

const retrievability = (tDays, s) => Math.pow(1 + FACTOR * Math.max(0, tDays) / Math.max(MIN_S, s), DECAY);
const nextInterval = (s, r = 0.90) => (s / FACTOR) * (Math.pow(r, 1 / DECAY) - 1);
const initD = g => clamp(W[4] - Math.exp(W[5] * (g - 1)) + 1, 1, 10); // [6.41, 5.11, 2.12, 1.00]
const nextD = (d, g) => {
  const dp = d + (-W[6] * (g - 3)) * ((10 - d) / 9);
  return clamp(W[7] * initD(4) + (1 - W[7]) * dp, 1, 10);
};
const sSameDay = (s, g) => {
  let inc = Math.exp(W[17] * (g - 3 + W[18])) * Math.pow(s, -W[19]);
  if (g >= 3) inc = Math.max(1, inc);
  return clamp(s * inc, MIN_S, MAX_S);
};
const sRecall = (d, s, r, g) => {
  const hard = g === 2 ? W[15] : 1, easy = g === 4 ? W[16] : 1;
  return clamp(s * (1 + Math.exp(W[8]) * (11 - d) * Math.pow(s, -W[9]) * (Math.exp((1 - r) * W[10]) - 1) * hard * easy), MIN_S, MAX_S);
};
const sFail = (d, s, r) => clamp(Math.min(s, W[11] * Math.pow(d, -W[12]) * (Math.pow(s + 1, W[13]) - 1) * Math.exp((1 - r) * W[14])), MIN_S, MAX_S);
```

* **Per-Card Record (`vocab_srs_v2.cards[word]`):**
  `{ s, d, due, lastReview, reps, lapses, state, recalledUnprompted, lastSentIdx }` (`state ∈ "new"|"learning"|"review"|"relearning"`).
* **Exact State & Lapse Transitions (Verified via Python simulation):**
  * **`new` card (`g ∈ 1..4`):** `s = W[g-1]` (`0.21 / 1.29 / 2.31 / 8.30`), `d = initD(g)`, `reps = 1`, **`lapses = 0`** *(failing an unseen word is NOT a lapse!)*. `g === 1` → `state = "learning"`, `due = now + 10m`; `g === 2` → `state = "learning"`, `due = now + 1d`; `g === 3|4` → `state = "review"`, `due = now + max(1, round(nextInterval(s, r)))d`. *(Note: `Easy` on `new` yields `s = 8.30 >= 7`, immediately syncing `vocab_known`; `Good` yields `s = 2.31`, waiting until subsequent review!)*
  * **Existing card (`elapsedDays = Math.max(0, (now - lastReview) / 86400000)`):**
    * **`g === 1` (Again):** `lapses += (state === "review" ? 1 : 0)`; `state = "relearning"`; `d = nextD(d, 1)`; `s = (elapsedDays < 1) ? sSameDay(s, 1) : sFail(d, s, retrievability(elapsedDays, s))`; `due = now + 10m`.
    * **`g === 2|3|4` (Pass):** `d = nextD(d, g)`;
      * **No cliff:** if `elapsedDays < 0.5` (same-day review/relearn), use **`sSameDay(s, g)`** (smoothly approaches `sRecall` — verified `S=30,D=5`: `t=0.49d → 30.0d`, `t=0.51d → 31.35d`, zero cliff!). Also if `state === "relearning"` (just lapsed today), **cap `due = now + 1d`** (never jumps `6–7d` after a fresh lapse!).
      * Otherwise (`elapsedDays >= 0.5`): `s = sRecall(d, s, retrievability(elapsedDays, s), g)` (verified `Hard` scales with `R`: `t=120d → 105.6d` vs. on-time `t=30d → 63.1d`; `Good` `85.0d`; `Easy` `133.1d`!), `state = "review"`, `due = now + max(1, round(nextInterval(s, r)))d`.
    * `reps += 1`; `lastReview = now`; if `!hintUsed && mode === 'flashcard'` set `recalledUnprompted = true`.
* **Corrupt-Card Sanitizer:** Before reading any card record, guard `Number.isFinite(c.s) && c.s > 0`, `Number.isFinite(c.d)`, `Number.isFinite(c.due)` — repair invalid entries safely to `new` without throwing `NaN`.
* **Derived Deck Buckets (Filter Pills):**
  * **`New`**: absent or `state === "new"`
  * **`Due & Learning`**: `state === "learning" || state === "relearning" || (state === "review" && due <= now)`
  * **`Mastered`**: `state === "review" && s >= 21 && reps >= 3 && recalledUnprompted === true` *(always returns for scheduled reviews!)*
  * **`Illustrated (44)`**: `ENRICHMENTS[w].cleanImg === true` *(lets learners explore all 44 clean Phase 1 editorial cards immediately while keeping Sprint default dispersed!)*
* **`advanceAfterGrade(word, nextState)` (Kills `splice`+`navigate` Bug):** After grading card at `queue[idx]`, recompute filter membership; if `word` no longer belongs in the active filter queue, remove it and **keep `idx = clamp(idx, 0, queue.length - 1)` WITHOUT incrementing**! If it stays in the queue, advance `idx = idx + 1` (or show clean deck-complete summary when at the end / empty). Never sets `idx = -1`.

### 6.5 `localStorage` Schema, Safety Wrappers & Non-Destructive v1 → v2 Migration

| Key | Format | Purpose |
| :--- | :--- | :--- |
| `vocab_srs_v2` | JSON object | `{ schemaVersion: 2, migratedFromV1: true, desiredRetention: 0.90, cards: { [word]: { s, d, due, lastReview, reps, lapses, state, recalledUnprompted, lastSentIdx } } }` |
| `vocab_prefs_v2` | JSON object | `{ schemaVersion: 2, viMode: "tap", theme: "auto", studyMode: "flashcard", orderMode: "smart", quizAutoTts: true, slowRate: 0.75, voiceLang: "en-US", activeFilter: "all", cropBackLegacy: true, showLegacyClozeCrop: false }` |
| `vocab_streak_v2` | JSON object | `{ schemaVersion: 2, activeDates: ["2026-12-25", ...], dailyLog: { "2026-12-25": { reviews: 12, sprints: 1 } } }` *(single source of truth — NO redundant `restDatesUsed` array!)* |
| `vocab_known` *(legacy)* | JSON `string[]` | **Kept synced** on every grade: contains words with `state === "review" && s >= 7` (removed on `Again`). |
| `vocab_index` / `vocab_queue` *(legacy)* | int / JSON `string[]` | Read once on migration (deduped, prototype-safe validated, `NaN`/negative clamped to `0`); never wiped. |

* **Storage Resilience (`SecurityError` / `QuotaExceededError`):** All reads/writes go exclusively through `readStorage(key)` / `writeStorage(key)` wrapped in `try/catch`, falling back to an in-memory `Map` with one non-blocking toast (*"Browser storage unavailable — use Export JSON to save progress."*).
* **Cross-Tab Sync:** Listen to `window.addEventListener('storage', ...)` to reload/merge `vocab_srs_v2` and `vocab_streak_v2` across tabs without stale overwrites.
* **Schema Version & Import Validation:** If stored `schemaVersion > 2`, enter **read-only protection mode** (never overwrite!) with Export/Reset banner. Import JSON strictly verifies envelope (`schemaVersion === 2`, plain object, rejects `__proto__`/`constructor`/`prototype` keys via `hasOwn`, validates numeric bounds: `s ∈ [0.15, 365]`, `d ∈ [1, 10]`, `reps`/`lapses` int `>= 0`, finite epoch `due`/`lastReview`, `state` enum), ignoring unknown words cleanly with summary count.
* **Idempotent v1 → v2 Migration:** Runs once if `!readStorage('vocab_srs_v2')`. Validates `vocab_known` against `WORD_SET = new Set(WORDS)`. Seeds each known word with `{ s: 14.0, d: 4.0, due: now + (1 + (fnv1a32(w) % 14)) * 86400000, lastReview: now, reps: 2, lapses: 0, state: "review", recalledUnprompted: false, lastSentIdx: 0 }` (staggered over 14 days to prevent Day-1 review avalanches!).

### 6.6 Timezone-Safe Effort-Based Streak & Rolling Rest-Day Safeguard

* **Local Calendar Date (Fixes UTC+7 Bug!):** NEVER call `toISOString().slice(0, 10)` (which breaks streaks for `Asia/Ho_Chi_Minh` users studying 00:00–06:59 ICT!). Always compute:
  ```js
  const localDateKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const dayIndex = key => { const [y, m, d] = key.split('-').map(Number); return Math.floor(Date.UTC(y, m - 1, d) / 86400000); };
  ```
* **Qualifying Day Rule:** `1` completed 10-word Sprint **OR** `15` spaced reviews logs `localDateKey()` in `activeDates`. Opening the app never increments the streak.
* **Exact Backward-Walk Rolling 7-Day Algorithm (derived solely from `activeDates`):**
  1. Start cursor `c = activeSet.has(todayIdx) ? todayIdx : todayIdx - 1` (**today never counts as missed before studying!**).
  2. Walk backwards day by day (`c, c - 1, c - 2, ...`): maintain a sliding list of active-day offsets. Permit at most **2 inactive calendar days inside any 7-day window** `[k - 6, k]`; stop at the first day violating that window.
  3. **`streak`** = count of **active days** in the unbroken qualifying span (never inflates count with unstudied rest days!); **`restDaysLeft`** = `2 - (inactive days in [todayIdx - 6, todayIdx])` (clamped `>= 0`). Display e.g. `4-day streak · 2 rest days left`.
* **Anti-Dark-Pattern Bans:** **Zero** hearts/energy caps, **zero** fail-locks, **zero** countdown timers, **zero** coins/XP shops, **zero** speed leaderboards.

---

## 7. Design System & Accessibility Spec (`index.html`, `styles.css`, `app.js`)

### 7.1 Visual Direction: **Field-Manual & Lacquer Editorial**

**Hard Rule: ZERO purple, violet, indigo-violet, or magenta anywhere in CSS/HTML/PPTX** (`#0f0f1a`, `#1a1a2e`, `#a78bfa`, `#ec4899`, `#e0d7ff`, `#c0b8d8`, `#9d93b8` purged!).

| Role | CSS Token | Warm Paper Light (Default) | Warm Obsidian / Slate Dark | Contrast |
| :--- | :--- | :---: | :---: | :---: |
| App Canvas | `--bg-canvas` | `#F7F4EC` | `#141619` | — |
| Card Surface | `--bg-surface` | `#FFFDF8` | `#1E2229` | — |
| Subtle Inset / Pill | `--bg-inset` | `#EFEAE0` | `#262B34` | — |
| Hairline Border | `--border` | `#DDD5C7` | `#323946` | — |
| Primary Ink | `--ink` | `#18181B` | `#F3EFE6` | `> 14:1` |
| Secondary Ink | `--ink-muted` | `#57534E` | `#A8A29E` | `≥ 5.8:1` |
| Accent (Terracotta / Lacquer) | `--accent` | `#C2410C` | `#E07A5F` | `≥ 4.8:1` |
| Positive / Jade / Good | `--tone-pos` | `#15803D` | `#34D399` | `≥ 4.9:1` |
| Warning / Amber / Hard | `--tone-warn` | `#B45309` | `#FBBF24` | `≥ 4.7:1` |
| Danger / Negative / Again | `--tone-neg` | `#B91C1C` | `#F87171` | `≥ 5.2:1` |
| Neutral Slate | `--tone-neu` | `#475569` | `#94A3B8` | `≥ 5.3:1` |

* **Theme:** Auto (`prefers-color-scheme: dark`) + manual toggle (`Auto / Light / Dark`) in Settings/header.
* **Typography:** Google Fonts CSS2 serves Vietnamese diacritics automatically via `unicode-range` (with `&display=swap` and clean offline system fallbacks):
  ```html
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,700&family=JetBrains+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  ```

### 7.2 Navigation, Filters & High-Performance Diacritic-Insensitive Search

* **Header:** Editorial wordmark (`vocabcards`), Mode tabs (`Cards` · `Cloze Quiz` · `10-Word Sprint`), **3-State VI Toggle** (`VI: On` / `VI: Tap` / `VI: Off`), Streak pill, Settings/Backup modal trigger (`Theme`, `Order: Smart / A→Z`, `Slow TTS: 0.72×/0.75×/0.78×`, `Retention: 0.85/0.90/0.93/0.95`, `Crop legacy back`, `Legacy Cloze crop`, Export/Import JSON, Reset).
* **Filter Pills (live counts):** `All (1263)` · `Due & Learning (N)` · `New (N)` · `Mastered (N)` · `Illustrated (44)` + `Smart Order / A→Z` + `Shuffle`.
* **Search (`/` shortcut calls `e.preventDefault()`, debounced `~100ms`):** Precompute a **`foldedIndex`** map **once at boot** across all 1,263 entries using `foldVi(s) = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase()`. Searches `word`, `def`, `synonyms[]`, `collocation`, `vi`, and `vi_tip` (*Hán-Việt*). **Never slice NFC Vietnamese display text using NFD offsets!** (Highlight matching rows cleanly or use `match` tag badges.)

### 7.3 Safe DOM, Responsive Layout, Accessibility, Speech & IME Guards

* **XSS / Safe-DOM Ban:** **ZERO** `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, or inline `onclick=` attributes anywhere in `app.js` or `index.html`! Use **`renderHighlightedText(el, text, ranges)`** built strictly from `document.createTextNode()` + `<mark class="hl">` + `el.replaceChildren(...)`.
* **Responsive Viewports:** `375×812` mobile (`width: min(100%, 600px)`, 0 horizontal overflow, tap targets `≥ 44×44px`, card height expands naturally — clean face swap on narrow mobile instead of clipped 3D fixed height!) and `1280×800` desktop (`max-width: 680px` stage, `820px` header). `@media (prefers-reduced-motion: reduce)` disables 3D flip **and** progress-bar transitions.
* **ARIA Precision:** Mode switcher uses `role="tablist"` / `role="tab"` / `aria-selected`; Cloze choices use `<fieldset>` / `role="group"`; `VI: Tap` & Hint disclosures use `aria-expanded` + `aria-controls`; Settings modal implements **focus trap + focus restore on `Esc`**; `aria-live="polite"` announces feedback, streak updates, and SRS ratings; `:focus-visible` uses `2px solid var(--accent); outline-offset: 2px`.
* **`speechSynthesis` Resilience:** Guard `if (!('speechSynthesis' in window))` (disable audio buttons gracefully with label `"Audio unavailable"`), listen to `voiceschanged` asynchronously, cancel queued speech on every navigation/mode change, and pass `meta.ttsText || word` to `SpeechSynthesisUtterance`.
* **IME & Shortcut Guard (`isTypingTarget(e)`):**
  ```js
  function isIgnoredShortcut(e) {
    if (e.metaKey || e.ctrlKey || e.altKey) return true;
    if (e.isComposing || e.keyCode === 229) return true;
    if (e.defaultPrevented) return true;
    const t = e.target;
    if (!t) return false;
    const tag = t.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || t.isContentEditable) return true;
    if ((e.key === ' ' || e.key === 'Enter') && t.closest && t.closest('button, a, summary')) return true;
    return false;
  }
  ```
  * **`Esc` Precedence Order:** `(1) close open modal/drawer → (2) clear/blur search input → (3) collapse open hint`.
  * **Keybindings:** `Space` = flip/advance · `← / →` = prev/next (Cards) · `1–4` = grade (Cards back) / pick option (Cloze) · `H` = hint (marks `hintUsed`) · `V` = reveal/toggle VI on **revealed** back/feedback · `Shift+V` = Cloze escape-hatch VI reveal (caps at `Hard`) · `S`/`Shift+S` = word TTS `1.0×`/`0.75×` · `A`/`Shift+A` = sentence TTS `1.0×`/`0.75×` · `/` = focus search (`e.preventDefault()`).

---

## 8. Pipeline Modernization, Automated Validation & Rollout Plan

### 8.1 Build & Tooling Specification

| Script / File | Action | Exact Engineering Requirements |
| :--- | :--- | :--- |
| `scripts/build_dataset.py` | **NEW** | Reads `words.txt`, `data/lexicon.json` (ordered array), `data/clean_images.json`, and live Pillow image dimensions. Emits `definitions.js`, `sentences.js`, and compact `enrichments.js` (incl. `cleanImg`, `imgKind`, optional `sceneCaption`, `ttsText`, `matchForms`) atomically (`tmp` → `os.replace()`), UTF-8 no BOM, `\n`, zero trailing commas. Supports **`--check`** flag asserting byte-identical outputs in CI! |
| `tests/validate_vocab.py` | **NEW** | Automated pass/fail suite exiting `0`/`1` (exact invariants in §8.2). |
| `generate_images.py` | **UPDATE** | Remove `overlay_word()`, `DejaVuSans-Bold`, stale `$0.067/image` & `gemini-3.1-flash-image-preview` docstrings; read prompts from `data/lexicon.json`; write 16:9 `800×450` WebP directly; check resumability against `images/<w>.webp`. Header notes it is optional (Phase 1 uses built-in `generate_image`). |
| `convert_to_webp.py` | **UPDATE** | Call `Image.open(png).verify()` **before** backing up to `images_orig/` (re-open to decode), strip EXIF metadata, support `--aspect 16:9 --width 800`, atomic temp write before deleting source `.png`, wrap in `main()` + `if __name__ == '__main__':`. |
| `fetch_definitions.py` | **UPDATE** | Legacy banner + safety guard refusing to overwrite curated `definitions.js` unless `--force-legacy` passed. |
| `export_csv.py` | **UPDATE** | Replace greedy regex with `json.JSONDecoder().raw_decode()` (or load `data/lexicon.json` directly via shared helper with `enrichments.js` fallback), strip trailing commas, UTF-8-SIG BOM output, optional `--sanitize-formulas` prefixing `=,+,-,@` cells with `'`, columns: `Word,POS,IPA,Tone,Definition,Collocation,Synonyms,VI,VI_Tip,S_Global,S_Viet,Img_Kind,Clean_Img`. |
| `make_pptx.py` | **UPDATE** | Field-Manual palette (zero purple!), Vietnamese-safe font (`Plus Jakarta Sans` / `DejaVu Sans`), remove unused `MSO_SHAPE_TYPE`, guard missing `python-pptx`, share dataset loader with `export_csv.py`, include `POS`/`IPA`/`tone`/`collocation`/`vi` (`--no-vi` flag). |
| `README.md` | **UPDATE** | Replace 40-byte stub with complete onboarding, study modes, shortcuts, `VI: On/Tap/Off`, build/validation commands, visual roadmap, and research citations. |

### 8.2 Automated Validation Invariants (`tests/validate_vocab.py`)

Every commit modifying data, images, app code, or styles must exit **`0`**:

1. **Key Parity & Ordering:** `words.txt` == `lexicon.json` array order == `WORDS` == `DEFINITIONS` == `SENTENCES` == `ENRICHMENTS` (`1,263` unique keys, NFC-normalized).
2. **Strict JS/JSON & Determinism:** All 3 `.js` files parse via strict `json.loads()` with **zero trailing commas**; `scripts/build_dataset.py --check` exits `0` byte-identical; bundle-size check warns `> 1.2 MB` raw / `> 360 KB` gz.
3. **Zero Dirty Definitions:** Across all 1,263 entries: `0` null/empty, `0` `; ;`, `0` `[ant:`/`[syn:`, `0` GCIDE `\`/`v. t.`/`[imp.`, `0` 300-char mid-word truncations, `0` unbalanced `()`/`[]`, `0` trailing ` - [A-Z][a-zA-Z. ]+$` author attributions, `len(def) <= 180`, ends in `.`, zero self-stem leakage (except explicit `def` prefix).
4. **Schema, IPA & Phonology Parity:** Valid single primary `pos` enum; valid `tone`; `ipa` matches `/^\/.+\/$/` with **`ˈ` on polysyllabic words** + **coda-suffix sanity check** (flags `-ed`, `-s`, `-ing` headwords whose IPA omits matching final syllable/coda); `synonyms` length `2–3` lowercase same-shape `≠ word`; `vi` non-empty NFC Unicode containing Vietnamese diacritics (catches ASCII-stripped text).
5. **Dual-Sentence Quality & Anti-Cliché Regex:** `len === 2`; `10–32` words each; `s_global !== s_viet`; **0** matches to expanded meta-definition ban regex (`^<stem/lemma>\s+(?:literally\s+)?means\b`, `^To\s+[a-z-]+\s+is\s+to\b`, `\b(?:originally meant|is defined as|refers to|describes (?:a|an|someone))\b`, `^(?:A|An|The)\s+<word>\s+is\s+(?:a|an|the)\b`); **0** `s_viet` matches to hard tourist-cliché ban regex (`\b(phở|pho|bánh mì|banh mi|nón lá|non la|áo dài|ao dai|xích lô|cyclo|street[- ]food|egg coffee|cà phê sữa đá|ca phe sua da|iced coffee|motorbike|conical hat|rickshaw)\b`, warning-only for `bamboo|lantern|pagoda|lotus|incense`).
6. **Unicode Blanker / Highlight Parity Check:** Verify every one of the **2,526** sentences blanks cleanly using the **exact Unicode lookbehind/lookahead matcher** (invoking a tiny Node 22 check or exact parity check covering `blasé`, `soupcon`↔`soupçon`, `meterological`↔`meteorological`, `risque`↔`risqué`, `naivete`↔`naïveté`, `non sequitur`, `self-styled`, and inflections) with **zero residual stem leaks**.
7. ***Từ Hán-Việt* Guardrail Linter:** Rejects `đại lượng` on `magnanimous`, `vô sở bất tại` on `ubiquitous`, any Hanzi/Chữ Hán characters in `vi`/`vi_tip`, all **7 false friends** (`bác sĩ`, `khốn nạn`, `thủ thuật`, `biểu tình`, `tự ái`, `cứu cánh`, `phong lưu`) unless framed with *"Tránh nhầm với"*, missing valence-shift caveats when pairing `pragmatic`+*thực dụng* or `ephemeral`+*phù du*, and `Hán-Việt:` on expanded native/colloquial ban-list (`goosebumps`, `gumption`, `bloviated`, `slovenly`, `finagled`, `flummoxed`, `humbuggery`, `sashayed`, `slatternly`, `skulduggery`, `trifling`, `wily`, `quibble`).
8. **Image Integrity, NFC Filenames & `imgKind` Parity:** Exactly **1,263** NFC-named `.webp` files in `images/` (`0` missing, `0` extra, `0` `.png`, `0` 0-byte, all valid Pillow images). `cleanImg` matches `data/clean_images.json` (Phase 1 `>= 44`, each `800×450`); `imgKind` matches live Pillow dimensions on **100%** of 1,263 files!
9. **Static Code Safety & Zero-Purple Guard:** On `app.js`, assert **0** `innerHTML|outerHTML|insertAdjacentHTML|document\.write`, **0** direct `localStorage.` outside wrapper, **0** `toISOString().slice(0, 10)`, **0** bare `/\b` applied to headwords. On `styles.css`, `index.html`, `make_pptx.py`, assert **0** legacy purple hexes (`#0f0f1a`, `#1a1a2e`, `#a78bfa`, `#ec4899`, `#e0d7ff`, `#c0b8d8`, `#9d93b8`) and zero `purple|violet|fuchsia|magenta` keywords.
10. **Export Smoke Test:** Runs `python3 export_csv.py` (checks exit `0`, UTF-8-SIG BOM, `1,264` rows incl. header).

### 8.3 Success Metrics & Verification Plan

| Category | Metric | Target (Phase 1 / Pilot) |
| :--- | :--- | :--- |
| **Data Hygiene** | `tests/validate_vocab.py` + `build_dataset.py --check` + 80-card cross-shard spot-check | **100%** pass (exit `0`) |
| **Image Repair** | Broken/missing fixed + Phase 1 clean 16:9 visually verified | **3/3** fixed + **41** A-section = **44/44** clean zero-text `800×450` |
| **Cue-Leak Protection** | Clean Cloze images (`cleanImg: true`), hidden pre-answer `tone`/VI, no progressive flash on legacy squares/portraits | **0%** cue leak on Phase 1 Cloze default (un-audited legacy widescreens excluded by default!) |
| **Browser Verification** | Headless smoke test (`375×812` & `1280×800`): 0 console errors, 0 overflow, v1→v2 migration, `advanceAfterGrade` zero-skip, `blasé` blanking, `phu du` search, `VI: Tap` default, IME guard, UTC+7 local streak check | **100%** pass |
| **Export Pipeline** | `export_csv.py` & `make_pptx.py` smoke run | Exit `0`, valid UTF-8-SIG CSV (`1,264` rows) |
| **Learner Outcomes** *(post-launch)* | 7-day delayed recall at `r = 0.90`; Sprint finish rate; `viPeekCount` decay | ≥85% delayed recall; ≥70% finish; declining VI peek rate |

### 8.4 Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
| :--- | :---: | :---: | :--- |
| **Hallucinated glyphs in generated images** | Medium | High | Zero-text prompt + mandatory visual inspection of all 44 images before adding to `clean_images.json`. |
| **Safety-filter rejection on `lurid`/`macabre`/`risque`** | High | Medium | Pre-defined PG theatrical editorial prompts (§4.1). |
| **Un-audited widescreens hiding mid/top text** | Medium | Medium | Cloze images default to **`imgKind === "clean"` only** until Phase 2B regenerates/OCR-clears widescreens. |
| **Cross-shard drift across `lex-1`..`lex-8`** | Medium | High | Mandatory §5.5 Style Card + `validate_vocab.py` mechanical gates + 10-card/shard spot-check. |
| **Web Speech API voice/loanword mangling** | High | Low | `ttsText` overrides for typos/loanwords, `0.75×` slow default, graceful unsupported fallback, stress-marked GA IPA. |
| **Browser storage denial / corrupt JSON** | Low | High | `readStorage`/`writeStorage` in-memory fallback, schema bounds validation, `vocab_known` sync, Export/Import JSON. |

### 8.5 Rollout: Phase 1 (This PR) vs. Phase 2 Backlog

* **Phase 1 (In Scope — Shipped Together):** Curated `data/lexicon.json` (1,263 entries, `lex-1`..`lex-8`) → generated `definitions.js`/`sentences.js`/`enrichments.js`; **44** clean `800×450` WebP images (+ delete 0B `.png`s); v2.0 app (`index.html`, `styles.css`, `app.js`) with 3 modes, FSRS-6 default 21-param DSR, modality/hint caps, Smart Order anti-interference, `imgKind` zero-flash policy, `VI: On/Tap/Off`, Field-Manual Light/Dark theme, precomputed diacritic-insensitive search, IME-safe shortcuts, UTC-safe streak + 2 rolling rest days; modernized scripts & `README.md`.
* **Phase 2 (Post-Launch Backlog):** Phase 2A (`173` squares + `4` outliers); Phase 2B (`1,042` widescreens / OCR pass); v2.1 extensions (§3.4: structured `lemma`/`forms[]`, `coda_alert`, `register`/`domain`/`tier`, Stage 3 Near-Synonym Contrast Lab, Leech micro-output box, UK IPA toggle, dotted `stress_cue`, PWA offline service worker).

---

## 9. Design Review Status & Changelog

| Round | Reviewer Persona | Status | Key Critiques / Requested Changes | Resolution / PRD Version |
| :---: | :--- | :---: | :--- | :--- |
| 1 | `language-tl` | `CHANGES REQUESTED` | `LTL-B1`–`LTL-B8` (ameliorated IPA, headword matrix, `stigmas`, single primary `pos`/polysemy lock, expanded meta-def regex, *Hán-Việt* syntax/no *Chữ Hán*/7 false friends, expanded cliché ban + pillar quotas + orthography, A→Z synform guard, cross-shard Style Card, `synonyms[]` + `tone` anchors) + `LTL-N1`–`N6` ([`review_language_tl.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/reviews/review_language_tl.md)) | All resolved in **v1.1** (§2.1–2.2, §3.2, §5.1–5.5, §6.3, §8.2) |
| 1 | `polyglot-phd` | `CHANGES REQUESTED` | `PHD-B1`–`PHD-B6` (hint caps `Hard` in Mode 1+2, hide Cloze `tone`/casual VI, inflection-slot/`a(n)` alignment, suppress legacy squares/portraits on card back too + Cloze `cleanImg` only + sense-alignment QA, `Smart Order` + synform guard, real FSRS-6 defaults/no `0.5d` cliff/no new `lapses`/cite `0.3661`, modality gating `recalledUnprompted`, `ameliorated` IPA + `ttsText` + `0.75×` slow TTS) + `PHD-N1`–`N5` ([`review_polyglot_phd.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/reviews/review_polyglot_phd.md)) | All resolved in **v1.1** (§1.2, §3.2, §4.2–4.3, §5.4–5.5, §6.1–6.4, §8.2–8.3) |
| 1 | `duolingo-staff-eng` | `CHANGES REQUESTED` | `DSE-B1`–`DSE-B6` (Unicode boundary `/giu` blanker + `matchForms[]` + leak assertion, 5-tier distractor + short-word guard + FNV-1a/Mulberry32, storage wrapper + local UTC+7 streak + backward-walk rest days + `schemaVersion: 2` + prototype safety + `advanceAfterGrade`, build-time `imgKind` zero-flash + side-crop math + `encodeURIComponent(NFC)` + race guard, XSS/safe DOM + `foldedIndex` + `meta/ctrl/alt` + button guard + ARIA + CI invariants, array-only `lexicon.json` + partial fallback + `280–320 KB` gz budget) + `DSE-N1`–`N10` ([`review_duolingo_staff_eng.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/reviews/review_duolingo_staff_eng.md)) | All resolved in **v1.1** (§3.1–3.3, §4.3, §6.1–6.6, §7.1–7.3, §8.1–8.2) |
| 2 | `language-tl` | *Pending* | — | — |
| 2 | `polyglot-phd` | *Pending* | — | — |
| 2 | `duolingo-staff-eng` | *Pending* | — | — |

### Version History

| Version | Date | Author | Summary |
| :--- | :--- | :--- | :--- |
| **1.0** | 2026-12-25 | `prd-author` | Initial PRD synthesizing all 3 research reports and live 1,263-word repository audit. |
| **1.1** | 2026-12-25 | `prd-author` | Consolidated revision resolving all **20 Round 1 blocking items** (`LTL-B1..B8`, `PHD-B1..B6`, `DSE-B1..B6`) and adopted non-blocking upgrades (`LTL-N1..N6`, `PHD-N1..N5`, `DSE-N1..N10`), including genuine FSRS-6 default 21-param transitions, build-time `imgKind` zero-flash masking, Cloze `cleanImg`-only default, Unicode `/giu` blanker + `matchForms[]`, 5-tier distractor + synform/Smart Order anti-interference, Cross-Shard Style Card, UTC+7 local streak math, and expanded CI invariants. |
