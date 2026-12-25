# Round 1 Design Review — `language-tl` (Language Curriculum Tech Lead)

| Field | Value |
| :--- | :--- |
| **Document Reviewed** | [`docs/PRD.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/PRD.md) (v1.0 → **v1.1**, Dec 25, 2026) |
| **Reviewer** | `language-tl` — Language Curriculum Tech Lead (Advanced English GRE/IELTS 7.5+ for Vietnamese L1 Learners) |
| **Cross-Checked Against** | [`03_vietnamese_learner_insights.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/research/03_vietnamese_learner_insights.md), [`words.txt`](file:///home/antigravity/hetmasteener/vocabcards/words.txt), [`definitions.js`](file:///home/antigravity/hetmasteener/vocabcards/definitions.js), [`sentences.js`](file:///home/antigravity/hetmasteener/vocabcards/sentences.js) |
| **Verdict** | **`VERDICT: LGTM`** *(Round 2 verified against `docs/PRD.md` v1.1)* |

---

## Round 2 Verification (`docs/PRD.md` v1.1)

Re-read `docs/PRD.md` v1.1 in full and verified `naivete`, `fracas`, `gravitas`, `apropos`, all 18 listed loanwords, and all 10 `tone` anchor words exist in `words.txt` (and confirmed `sensitive` is not in `words.txt`, so omitting it from `§8.2 #7` is accurate). **All 8 Round 1 blocking items are resolved:**

| ID | Status | Verification in `docs/PRD.md` v1.1 |
| :--- | :---: | :--- |
| **`LTL-B1`** | **Resolved** | `§3.2` canonical `ameliorated` example now uses inflected GA IPA `/əˈmiː.li.ə.reɪ.tɪd/` and `"ameliorated living conditions"`. `§2.2` fixes plural/3sg `-s` count to **11** (incl. `stigmas`) + `fracas`/`gravitas` (**13** total), separates `kindred`/`watershed` from inflected `-ed`, and tags `readily` as the sole `-ly` adverb. `§5.5 #2` supplies the full Inflected Headword & Special Spelling Rule Matrix (`meteorological`, `soupçon`, `risqué`, `naïveté`, `blasé`, `ttsText`/`matchForms`). |
| **`LTL-B2`** | **Resolved** | `§3.2` locks single primary `pos` enum (`n. \| v. \| adj. \| adv. \| prep. \| phr. \| interj.`, incl. `apropos = "prep."`, no slash combos) and explicitly locks `coin`, `row`, `base`, `exact`, `grandstand`, `arch`. `§5.5 #1` enforces "One Primary C1/C2/GRE Sense per Card" (no heteronym mixing like `intimate`); `sanction` removed. |
| **`LTL-B3`** | **Resolved** | `§5.1 #4–5` requires exact headword & primary `pos` match (no `flippancy`/`eminence` swaps) and bans `To <word> is to`, `<stem> (literally) means`, `originally meant`, `is defined as`, `refers to`, `describes`, and `A/An/The <word> is` tautologies. `§8.2 #5–6` enforces `10–32` words, expanded ban regex, and Unicode blanker parity across all 2,526 sentences. |
| **`LTL-B4`** | **Resolved** | `§3.2` & `§5.3` lock one exact syntax (`"Hán-Việt: <Quốc ngữ term> — <concise register/usage note>."`, matching the canonical example), ban all unverified *Chữ Hán* in v2.0 (enforced in `§8.2 #7`), cover all 7 false friends + valence shifts (`pragmatic`/`ephemeral`) + 13-word native/colloquial ban-list, and encourage `vi_tip: ""` on ~25–45% of cards. |
| **`LTL-B5`** | **Resolved** | `§5.2 #2` & `§8.2 #5` expand hard cliché ban (`cà phê sữa đá`, `ca phe sua da`, `iced coffee`, `motorbike`, `conical hat`, `rickshaw`) + warning-only list (`bamboo`, `lantern`, `pagoda`, `lotus`, `incense`). `§5.2 #1` defines per-shard % targets across all 6 pillars (diaspora 10–15%, `Tết` ≤10%, anti-spam). `§5.2 #5` standardizes Vietnamese proper-noun orthography and bans untranslated non-proper-noun Vietnamese prose. |
| **`LTL-B6`** | **Resolved** | `§6.3 #1` keeps `words.txt` A→Z order intact while adding dispersed **Smart Order** default plus full-sprint Due+Learning+New anti-interference (`synonyms[]` overlap/membership, 4-char prefix, `Levenshtein <= 2` synform guard, and `≤ 2` words per 2-letter prefix). |
| **`LTL-B7`** | **Resolved** | `§5.5` defines the Cross-Shard Authoring Style Card (`def` sentence case / `.` / `≤180` chars / anti-circularity / zero `- Author`, NFC Unicode + new-style tone placement *hòa, hóa, thủy, quý, tùy*, neutral-academic register, GA IPA standard + 18 loanwords, and 80-card / 10-per-shard editorial gate), backed by automated checks in `§8.2 #3–5`. |
| **`LTL-B8`** | **Resolved** | `§3.2` mandates `2–3` single lowercase same-`pos` synonyms (preferring in-deck words for Cloze exclusion). `§5.5 #6` adds the 10-word `tone` Calibration Anchor Table (`adulation`, `parsimonious`, `equivocal`, `fastidious`, `audacious`, `pragmatic`, `abstemious`, `iconoclast`, `ephemeral`, `non sequitur`). |

### Non-Blocking Implementation Reminders (for `tests/validate_vocab.py` & `lex-1`..`lex-8`)
* **`synonyms` wording note (`§8.2 #4`):** `§8.2 #4` says `"same-shape"` for `synonyms`, whereas `§3.2`'s own canonical `ameliorated` example uses base verbs `["improve", "alleviate", "mitigate"]`. During implementation, keep `synonyms` as **same-POS lemma/base forms** (do NOT reject `improve` on `-ed` headword `ameliorated` in `validate_vocab.py`).
* **Meta-def regex coverage (`§8.2 #5`):** Include `matchForms` (e.g., `soupçon`, `meteorological`) in the `^(?:A|An|The)\s+<word>\s+is\b` check so diacritic-corrected loanwords are covered identically to plain keys.

**`VERDICT: LGTM`** — Approved to proceed to dataset authoring (`lex-1`..`lex-8`), Phase 1 visual overhaul, and v2.0 implementation.

---

## Round 1 Archive (Historical Record)

### Summary

`docs/PRD.md` v1.0 is an unusually strong, research-grounded specification: preserving all 1,263 exact `words.txt` keys while adding `VI: On / Tap / Off` (default `Tap`), a Dual-Sentence architecture (`s_global` + `s_viet`), anti-stereotype guardrails, and an explicit *Từ Hán-Việt* false-friend policy puts the pedagogy on solid footing.

However, reading the PRD through a **curriculum & lexical-authoring lens**—specifically before **8 parallel shard authors (`lex-1`..`lex-8`)** generate 1,263 curated entries—exposes **8 concrete blocking issues**. Most stem from either **self-contradictions in the PRD's own schema/examples** (e.g., base-form IPA on an inflected headword, `Hán-Việt:` syntax mismatch), **missing sense-selection / orthography / Vietnamese-tone rules**, or **loopholes in the automated validation rubric** that would let meta-definitions, forced *Hán-Việt* tips, inconsistent US/UK IPA, and A→Z interference clusters slip straight into production.

---

## Blocking Issues Required Before LGTM

### `LTL-B1` — Contradictory Headword–Lemma–IPA Contract & Broken Canonical Example (`§2.2`, `§3.2`, `L161–L184`)
* **Evidence:**
  1. `§3.2`'s own canonical JSON example (`L161–L163`) sets `"word": "ameliorated"` with `"ipa": "/əˈmiː.li.ə.reɪt/"` — that is the **base lemma** `ameliorate`, **not** the inflected headword `ameliorated` (`/əˈmiː.li.ə.reɪ.tɪd/`). This directly contradicts `L181` (*"For inflected headwords, reflect the headword's spoken form"*). Eight parallel authors will copy the example verbatim.
  2. `§2.2` (`L75`) filters `-s` endings excluding `-as`, which **misses `stigmas`** (plural of `stigma`, currently broken GCIDE `Stigma \Stig"ma\, n.; pl.`). True inflected/plural `-s` count is at least **11**, not 10. Likewise, `L73`'s 87 `-ed` words lump together inflected past/participles (`admonished`, `sashayed`, `vituperated`), lexicalized adjectives (`abashed`, `estranged`, `incensed`), hyphenated `self-styled`, and **non-verb words** (`kindred`, `watershed`).
  3. `§3.2` gives no orthographic rule for **`meterological`** inside `s_global` / `s_viet` (live `sentences.js` literally embeds the typo `"Meterological prediction..."`!) or for **unaccented French loanwords** (`soupcon`, `risque`).
* **Required Resolution:**
  * Fix the canonical `ameliorated` example IPA to `/əˈmiː.li.ə.reɪ.tɪd/` (and clarify `collocation` lemma convention: base verb vs. inflected headword).
  * Add an **Inflected Headword Rule Matrix** specifying exact `def` prefixes for every class: `(past/pp. of <lemma>)`, `(3rd-sg. pres. of <lemma>)`, `(pres. part. of <lemma>)`, `(pl. of <lemma>)`, and `(standard spelling: meteorological)` — keeping lexicalized adjectives (`abashed`, `estranged`, `incensed`, `wanting`) and non-verbs (`kindred`, `watershed`, `anomaly`, `gadfly`) unprefixed.
  * Update `§2.2` to include `stigmas` and note `kindred`/`watershed` + `readily` (the sole `-ly` adverb).
  * Explicitly require **correct standard spelling `meteorological`** (never `"meterological"`) in `s_global`/`s_viet` with a validator exception entry for key `"meterological"`, and explicitly decide display spelling for `soupcon`/`risque` (`soupçon`/`risqué` vs. ASCII key match) and NFC `blasé`.

### `LTL-B2` — Incomplete `pos` Enum & Missing "One Primary Sense" Policy for Polysemous / Heteronymic Words (`§2.1`, `§3.2`, `L180`)
* **Evidence:**
  * `§3.2`'s `pos` enum (`n., v., adj., adv., n./v., v./n., adj./n., n./adj., phr., interj.`) omits **`adj./v.`** (`intimate`, `exact`, `articulate`), **`v./adj.`** (`resigned`, `adorned`), **`n./v./adj.`** (`base`, `arch`), and **`prep.`** (`apropos` — e.g., *apropos of*).
  * Live `definitions.js` and `sentences.js` routinely **disagree on POS, sense, valence, and even pronunciation**:
    * **`coin`**: `def` defines the *noun* (metal money), both sentences test the *verb* (*"coined a phrase"*).
    * **`base`**: `S0` tests the negative moral *adjective* (`"The accusation was base"`), `S1` tests the neutral *noun* (`"a sound base"`).
    * **`intimate`**: `S0` is *adj.* `/ˈɪn.tɪ.mət/`, `S1` is *v.* `/ˈɪn.tɪ.meɪt/` — a **heteronym** with two different pronunciations and stresses!
    * **`row`**: `S0` is *n.* `/raʊ/` (*"noisy dispute"*, UK-leaning), NOT `/roʊ/` (*"line of seats"*).
    * **`battery`**: `def` truncates at guns/electricity; `S0` is *"battery of tests"* (neutral), `S1` is *"legal battery"* (negative!).
    * **`exact` vs. `exacting`**: `words.txt` contains both! `S0`/`S1` for `exact` test the *verb* (*"demand/inflict"*), while `def` gives the *adjective* (*"precise"*).
    * **`grandstand`**: `def` is *n.* (stadium seats); `S0`/`S1` are *v.* (play to the crowd, negative).
    * **`arch`**: *adj.* (*"mischievously condescending"*), NOT architectural *n.*.
    * **`non sequitur`**: wrong-sense WordNet (`"negation of a word"`).
    * *(Side audit note: `sanction` is **not** in `words.txt` — confirm polysemy examples in docs only cite live deck words.)*
* **Required Resolution:**
  * Add a binding **"One Primary C1/C2/GRE Sense per Card" Rule**: `pos`, `ipa`, `tone`, `def`, `collocation`, `synonyms`, `vi`, `s_global`, and `s_viet` must all **lock onto the same single high-value GRE/C1 sense** (e.g., `coin` = `v.` *"invent a phrase/word"*, `row` = `n.` `/raʊ/` *"noisy dispute"*, `base` = `adj.` *"morally low"*, `exact` = `v.` *"demand/inflict"*, `grandstand` = `v.`, `arch` = `adj.`, `intimate` = pick `adj.` OR `v.` and keep IPA+both sentences locked to it!). Never mix heteronyms across `s_global` and `s_viet`.
  * Either extend the `pos` enum to cover `adj./v.`, `v./adj.`, `prep.` OR explicitly mandate **single primary `pos` tag** matching both sentences (cleaner for Cloze distractor buckets!).

### `LTL-B3` — Meta-Definition & Target-Word Validation Leaves Major Loopholes (`§5.1`, `§8.2 #5`, `L599`)
* **Evidence:**
  * `§8.2 #5` (`L599`) only checks `^<word>\s+means\b`. A live regex audit of `sentences.js` shows that misses:
    * **63** sentences starting with **`To <word> is to ...`** (`entreat`, `sashayed`, `secretes`, `upbraided`, `vituperated`, etc.)
    * **`Recapitulate means ...`** (base lemma ≠ inflected headword `recapitulated` — 255 total `^[A-Z][a-z-]+ means`, 254 exact + 1 lemma!)
    * **23** sentences with `originally meant` / `literally means` / `means to` (`peons`, `miscreant`, `nonplussed`, `provincial`, `ragamuffin`)
    * **10** sentences with `refers to` / `describes someone` / `describes a` / `is defined as` (`paragon`, `plaintive`, `plutocracy`, `recidivist`, `simulacrum`, `vernacular`)
    * Nominalized tautologies (`Nonchalance is not...`, `Petulance is...`, `Purism is...`, `Proliferation is...`, `A soupçon is a very small amount...`)
  * `§5.1` (`L320`) allows `"exact word or an unmistakable regular inflection"`, without banning **part-of-speech substitutions** that break Cloze blanking (live `sentences.js` substitutes noun `flippancy` for adj. `flippant`, `eminence` for `eminent`, `incoherence` for `incoherent`, or base verb `circumvent` for `circumvents`).
* **Required Resolution:**
  * Expand `§8.2 #5`'s automated ban regex to catch `^<stem/lemma>\s+(?:literally\s+)?means\b`, `^To\s+[a-z-]+\s+is\s+to\b`, `\b(?:originally meant|is defined as|refers to|describes (?:a|an|someone))\b`, and `^(?:A|An|The)\s+<word>\s+is\s+(?:a|an|the)\b` (reviewing any rare false-positive literary sentence manually).
  * Require **exact POS match** in both `s_global` and `s_viet` (no swapping `flippancy` for `flippant`!) so Cloze blanks stay 100% grammatical. For inflected headwords (`admonished`, `circumvents`, `condones`, `sashayed`, `secretes`), explicitly state whether the *exact inflected form* must appear in both sentences (recommended for zero-mismatch Cloze) or at least `s_global` + `s_viet` fallback rules.
  * Add an explicit **diagnosticity check** (`10–32` words, Webb 3–4 clue, **zero** secondary obscure GRE word in surrounding context per `Hu & Nation 2000`) to `§8.2 #5`.

### `LTL-B4` — *Từ Hán-Việt* Syntax Mismatch, Unverified *Chữ Hán* Risk & Incomplete Guardrail Linter (`§3.2`, `§5.3`, `§8.2 #6`)
* **Evidence:**
  1. `§3.2` (`L187`) and `§5.3` (`L343`) specify `"(Hán-Việt: ...)"` in parentheses, yet `§3.2`'s own canonical example (`L169`) writes `"Hán-Việt: cải thiện (改善) — ..."` without parentheses.
  2. Report 03 (`§2.2`, `L93`) expressly warned to include *Chữ Hán* **only where verified in lexical references** to avoid unverified glyphs. Having 8 parallel LLM shards emit inline Hanzi risks hallucinated characters and mixing Simplified vs. Traditional Chinese (`改善`/`宽容` vs. `寬容`/`祕密`).
  3. `§8.2 #6` (`L600`) enforces only `đại lượng` (`magnanimous`), `vô sở bất tại` (`ubiquitous`), and 4 Anglo-Saxon words — omitting all **7 semantic-drift false friends** cited in `§5.3 #2` (*bác sĩ, khốn nạn, thủ thuật, biểu tình, tự ái, cứu cánh, phong lưu*), **valence-shift checks** (*thực dụng* on `pragmatic`, *phù du* on `ephemeral`, *nhạy cảm* on `sensitive`), and dozens of non-Sinitic/Germanic/slang words in `words.txt` (`finagled`, `flummoxed`, `humbuggery`, `sashayed`, `slatternly`, `skulduggery`, `trifling`, `wily`, `quibble`, `nitpick`/`gumption`-type items).
  4. No guidance prevents authors from force-stuffing `Hán-Việt:` onto every card just to look thorough.
* **Required Resolution:**
  * Lock **one exact `vi_tip` syntax** (recommend: `"Hán-Việt: <term> — <concise register/usage note>."` OR `"(Hán-Việt: <term>)"` — match the example to the rule!) and **forbid unverified *Chữ Hán* in v2.0** (omit Hanzi characters unless strictly verified from an explicit allowlist, keeping clean modern *Quốc ngữ* only!).
  * Expand `§8.2 #6` to flag: (a) all 7 false-friend terms (`bác sĩ`, `khốn nạn`, `thủ thuật`, `biểu tình`, `tự ái`, `cứu cánh`, `phong lưu`) unless explicitly used as a *"Tránh nhầm với..."* warning, (b) missing valence-shift caveats when `vi_tip` pairs `pragmatic` with *thực dụng* or `ephemeral` with *phù du*, and (c) an expanded Anglo-Saxon/colloquial ban-list where `Hán-Việt:` must be omitted.
  * Explicitly tell shard authors that **omitting `Hán-Việt:` (and even setting `vi_tip: ""`) is preferred** whenever no high-frequency, register-matched Sino-Vietnamese compound genuinely helps.

### `LTL-B5` — `s_viet` Anti-Stereotype Rubric Needs Expanded Ban List, Pillar Balance & Orthography Standard (`§5.2`, `§8.2 #5`)
* **Evidence:**
  1. `§8.2 #5`'s regex (`L599`) omits **`cà phê sữa đá` / `ca phe sua da` / `iced coffee`** even though `§5.2 #2` (`L336`) explicitly bans it! It also omits `motorbike` (explicitly flagged in Report 03 `§3.4`), `conical hat`, `bamboo`, `lantern`, `pagoda`, `rickshaw`, `lotus`, and `incense` when used as tourist filler.
  2. With **8 parallel shard authors (`lex-1`..`lex-8`)** lacking pillar quotas, LLMs default heavily to *"HCMC fintech startup"*, *"Mekong Delta salinity"*, and *"Tết"*, turning 1,263 cards repetitive.
  3. Proper-noun Vietnamese orthography is inconsistent inside the PRD itself (`Da Nang`, `Hue`, `Tet`, `Bac Ninh/Binh Duong`, `District 2` without diacritics vs. `VIỆT NAM` and `Chữ Nôm` with diacritics).
* **Required Resolution:**
  * Add `cà phê sữa đá|ca phe sua da|iced coffee|motorbike|conical hat|rickshaw` to `§8.2 #5` (hard-fail for core tropes; warning/manual allowlist only if strictly required by a literal headword like `bucolic`/`exotic`).
  * Give `lex-1`..`lex-8` **target pillar distribution guidance** across the 6 modern pillars (~12–20% per pillar within each shard; diaspora contexts 10–15%; `Tết`/holiday references ≤10%), plus a **no-cliché-proper-noun-spam** rule (vary districts/cities/fields beyond `District 2`, `Mekong Delta`, `Fulbright`, `e-KYC`!).
  * Pick **one consistent English-prose orthography** for Vietnamese place/cultural names (`Ho Chi Minh City`/`HCMC`, `Hanoi`, `Đà Nẵng` or `Da Nang`, `Huế` or `Hue`, `Tết` or `Tet`, `Chữ Nôm`) and ban untranslated Vietnamese phrases inside `s_viet` (other than established proper nouns like `Tết` or `Chữ Nôm`).

### `LTL-B6` — A→Z Default Clustering & Incomplete Anti-Interference Filter in Crash Sprint (`§6.3`, `L415–L416`, `§7.2`)
* **Evidence:**
  * `words.txt[0..40]` packs extreme look-alike and near-synonym clusters back-to-back: **`abase`, `abashed`, `abate`**, **`acerbic`, `acidulous`, `acrimonious`**, **`adept`, `adroit`**, **`abridge`, `abrogate`**. Elsewhere in `words.txt`: **`discreet` (301) vs. `discrete` (303)**, **`ingenious` (593) vs. `ingenuous` (594)**, **`exact` vs. `exacting`**, **`adorned` vs. `unadorned`**, **`alleviate` (52) vs. `ameliorated` (58)**, **`eminent` (353) vs. `imminent` (545)**.
  * `§6.3`'s anti-interference filter (`L416`) checks only `synonyms[]` overlap — it **misses orthographic/phonological look-alikes** (`abase`/`abashed`/`abate`, `discrete`/`discreet`, `ingenious`/`ingenuous`), **morphological pairs** (`exact`/`exacting`, `adorned`/`unadorned`), and **10-word `ab-` prefix monotony** in Sprint 1!
  * Starting new learners at `words.txt[0]` (`abase`, `abnegate`, `abscission`, `abstemious`) gives no motivational ramp into high-utility IELTS 7.5 / GRE words.
* **Required Resolution:**
  * Preserving `words.txt` / `WORDS` A→Z order (backward-compat invariant!), extend `§6.3`'s anti-interference filter to reject new-word candidates sharing: **(a)** any `synonyms[]` overlap, **(b)** same `first 4 characters` (stem/prefix guard), OR **(c)** `Levenshtein distance <= 2` (catches `discrete`/`discreet`, `ingenious`/`ingenuous`, `eminent`/`imminent`, `abase`/`abate`!).
  * Specify **deterministic interleaved/seeded selection** (or rotating starting letters across alphabet buckets) when pulling `New` words into a `10-Word Crash Sprint` so Sprint 1 never serves 10 `ab-` words consecutively. Keep `All` card browsing A→Z with one-click `Shuffle`.

### `LTL-B7` — Missing Cross-Shard Authoring Style Guide & Automated Quality Checks for `lex-1`..`lex-8` (`§3.2`, `§5`, `§8.2`)
* **Evidence:** Eight independent shard authors cannot stay consistent without explicit formatting, register, phonology, and Vietnamese-orthography rules. Current gaps in `docs/PRD.md`:
  1. **`def` voice & circularity:** PRD `L165`/`L198` capitalize and end with a period, while live `definitions.js` is lowercase without a period. No **anti-circularity rule** prevents defining `ephemeral` using `"ephemerally"` or `abnegate` using `"abnegation"`.
  2. **Vietnamese tone-placement & register standard:** No rule mandates **NFC Unicode normalization** or picks **new-style** (*hòa, hóa, thủy, quý, tùy*) vs. **old-style** (*hoà, hoá, thuỷ, quỳ, tuỳ*) tone placement — splitting shards breaks visual polish and consistency! Nor is informal slang (*xịn, bá đạo, đỉnh của chóp*) banned from `vi`.
  3. **IPA transcription standard:** `§8.2 #4` only validates `/^\/.+\/$/` — allowing mixed US/UK vowels (`/ɑː/` vs `/ɒ/`), missing primary stress `ˈ` on polysyllabic words, inconsistent rhotic notation (`/ɜːr/` vs `/ɝ/`), and unstandardized foreign loanword pronunciations (`blasé`, `non sequitur`, `soupcon`, `risque`, `schadenfreude`, `sangfroid`, `ennui`, `gauche`, `patois`, `revanche`).
  4. **Missing mechanical checks in `§8.2`:** No automated checks for `def` length (`≤180` chars) / no-self-stem, `s_global`/`s_viet` word count (`10–32` words), non-ASCII Vietnamese diacritics in `vi` (catching ASCII-stripped text like `"cai thien"`), `vi_tip` syntax, or `ˈ` stress mark on polysyllabic `ipa`.
* **Required Resolution:**
  * Add a compact **Shard Authoring Style Card (`§5.5` or Appendix A)** binding all 8 shards (`lex-1`..`lex-8`) to:
    * `def`: Sentence case, single sentence/clause ending in `.`, `≤ 180` chars, B1–B2 defining vocabulary, zero self-stem leakage (except explicit `lemma`/spelling prefix), zero trailing ` - Author` quotes.
    * `s_global`/`s_viet`: US English conventions, `10–32` words, Oxford comma, consistent em-dash style, distinct topics, no untranslated Vietnamese prose.
    * `vi` & `vi_tip`: **NFC Unicode**, **one Vietnamese tone-placement standard** (recommend **new-style** *hòa, hóa, thủy, tùy* matching modern Hoàng Phê / MoET textbooks — state clearly!), neutral-academic modern register (zero internet slang), exact `vi_tip` prefix rule.
    * `ipa`: **Strict General American (GA)** convention with syllable dots (`.`), rhotic `/ɜːr/`, `/ɑː/`, `/ɔː/`, `/ər/`, mandatory `ˈ` on polysyllabic entries (and `ˌ` where applicable), and **conventional anglicized GA IPA** for loanwords (`blasé`, `non sequitur`, `soupcon`, `risque`, `schadenfreude`, `sangfroid`, `ennui`, `gauche`, `patois`, `revanche`).
  * Add the corresponding automated checks to `tests/validate_vocab.py` (`§8.2`) **plus** a **10-card-per-shard cross-shard editorial spot-check gate** before finalizing `data/lexicon.json`.

### `LTL-B8` — Underspecified `synonyms[]` Format & `tone` Calibration Matrix (`§3.2`, `L182`, `L185`, `§6.2`)
* **Evidence:**
  * `synonyms[]` directly drives **Cloze double-key exclusion** (`§6.2`), yet `§3.2` (`L185`) doesn't mandate **same POS**, **single-word entries** (vs. multi-word glosses like `"make better"`), or **preferring in-deck words** when truly synonymous so double-key filtering actually fires!
  * `tone` (`"positive" | "negative" | "neutral"`) drives **both** connotation badges and Cloze distractors (`§6.2`), yet ironic/ambivalent/formal GRE words (`adulation`, `fastidious`, `parsimonious`, `audacious`, `pragmatic`, `abstemious`, `iconoclast`, `equivocal`, `non sequitur`, `zealous`, `sanctimonious`, `meretricious`) will be tagged inconsistently across 8 shards without anchor examples.
* **Required Resolution:**
  * Require `synonyms[]` to match the card's primary **`pos`**, use **single lowercase words** (base/lemma form matching the card's inflection policy; 2-word phrasal verb only if no single word fits), exclude antonyms/hypernyms, and include genuine synonyms inside `words.txt` where applicable (e.g., `ameliorated` → `["improve", "alleviate", "mitigate"]`, `acerbic` → `["caustic", "biting", "scathing"]`).
  * Add a **10-word `tone` Calibration Table** in `§3.2` / `§5.5` covering ambivalent/ironic anchors (e.g., `adulation` = `negative`, `parsimonious` = `negative`, `equivocal` = `negative`, `fastidious` = `neutral` or `negative` [pick one rule!], `audacious` = `neutral`, `pragmatic` = `positive`, `abstemious` = `neutral`, `iconoclast` = `neutral`, `ephemeral` = `neutral`, `non sequitur` = `negative`), clarifying that ironic/mixed nuance goes in `vi_tip`.

---

## Non-Blocking Suggestions

* **`LTL-N1` — Difficulty / Exam-Utility Tiering (v2.1 Backlog):** Adding a lightweight `tier: 1|2|3` (IELTS 7.0–7.5 high-utility vs. core GRE vs. rare/literary C2 like `anile`, `eurytopic`, `fuliginous`, `sequacious`) in v2.1 will let Vietnamese learners build confidence on high-ROI words before tackling obscure literary terms.
* **`LTL-N2` — Explicit Register/Domain Tags in `vi_tip` (v2.0) / Structured Field (v2.1):** For words whose register or jurisdiction matters deeply (e.g., `row` = UK-leaning; `battery` = legal sense; `anile` = literary/archaic; `soupcon` = slightly affected/French; `ensorcelled` = literary), note it concisely in `vi_tip` in v2.0.
* **`LTL-N3` — US vs. UK Variant Spelling Notes:** Briefly flag deck entries where IELTS (UK-leaning) and GRE/TOEFL (US-leaning) diverge (`analogue`/`analog`, `largess`/`largesse`, `ensorcelled`/`ensorceled`, `aegis`, `aesthetic`, `coeval`) inside `def` or `vi_tip` so learners don't lose writing points.
* **`LTL-N4` — Avoid Mandatory Filler in `vi_tip`:** Reassure `lex-1`..`lex-8` that leaving `vi_tip: ""` (roughly 25–45% of cards) is **better** than generic filler like *"Từ học thuật, thường dùng trong văn viết."* Reserve `vi_tip` for real value: verified *Hán-Việt* bridges, false-friend warnings, valence shifts, register nuances, or pronunciation/coda traps (`/-nts/`, `/-ʃt/`).
* **`LTL-N5` — Catch Stray Author-Quote Artifacts in `§8.2 #3`:** Live forensic check found **33 definitions** ending with ` - Author` attribution strings (e.g., `adamant`: `"- W.Churchill"`, `abstemious`: `"- John Galsworthy"`, `intimate`: `"- V.L. Parrington"`), plus encyclopedic/mythological lead senses (`panacea`: *"goddess of healing"*, `concord`: *"capital of New Hampshire"*). Add a trailing ` - [A-Z][a-zA-Z. ]+$` check to `tests/validate_vocab.py` (`§8.2 #3`).
* **`LTL-N6` — Optional `s_global` / `s_viet` Self-Check for `collocation`:** Note in `§5.1` that when the headword is an inflected verb (`ameliorated`, `admonished`), an inflected match of `collocation` (e.g., `ameliorated living conditions`) satisfies the collocation-anchoring rule — avoiding robotic base-form insertion.

---

**Round 1 Verdict: `CHANGES REQUESTED`** *(superseded by Round 2 **`VERDICT: LGTM`** at top of this file)*
