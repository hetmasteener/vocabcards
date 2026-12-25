# Internal Code Review — `vocabcards` v2.0 (`feat/viet-sla-flashcards-v2` vs `main`)

**Reviewer:** `code-reviewer` (Senior Staff Internal Code Reviewer)  
**Date:** 2026-12-25  
**Scope:** Full diff vs `main` (`git status`, `git diff --stat main`, line-by-line review of HTML/CSS/JS/Python tooling, `.gitignore`, security scan, and Node 22 + Python runtime verification against the live 1,263-word dataset).

---

## Summary

Overall code quality is very high: the v2.0 rewrite delivers genuine 21-parameter FSRS-6 scheduling (`nextD` before `sRecall`, `lapses = 0` on `new`, modality-gated `recalledUnprompted`, Cloze `Easy` disabled, `<= 1d` post-lapse same-day cap), zero-DOM-sink safe rendering (`0` `innerHTML`/`outerHTML`/`insertAdjacentHTML`/`document.write`, `0` inline HTML handlers, `0` legacy purple hexes/keywords), `encodeURIComponent(NFC)` image URLs, prototype-pollution guards (`isSafeKey` + `hasOwn`), resilient storage wrappers, clean Python atomic writes (`0644` permissions before `os.replace`), and a green `tests/validate_vocab.py --full` run (`0` errors, `1,263` words, `940.5 KB` raw / `307.2 KB` gz).

Testing the **live `app.js` exports** directly against all 1,263 curated entries and auditing edge cases uncovered **4 blocking correctness/UX/data-safety issues in `app.js`** (`CR-B1`–`CR-B4`), plus non-blocking hardening/cleanup suggestions (`CR-N1`–`CR-N13`).

- **Blocking Issues:** **0 open** (`CR-B1`–`CR-B4` resolved and re-verified in Round 2!)
- **Python Tooling Blocking Issues:** **0**
- **Security Findings:** **0** critical/high vulnerabilities (see Checks Executed)

---

## Files Reviewed

| File | Status | Lines | Review Notes |
| :--- | :--- | ---: | :--- |
| [`.gitignore`](file:///home/antigravity/hetmasteener/vocabcards/.gitignore) | Modified | 31 | Clean; covers `*.pptx`, `vocab.csv`, `data/inputs/`, `data/shards/`, `data/clean_images.tmp*`, `*.tmp`, `images_orig/`, Python/env/OS noise. |
| [`index.html`](file:///home/antigravity/hetmasteener/vocabcards/index.html) | Modified | 265 | Semantic landmarks, 4 `defer` scripts, zero inline event handlers, zero unsafe sinks, clean Google Fonts CSS2 link. |
| [`styles.css`](file:///home/antigravity/hetmasteener/vocabcards/styles.css) | Modified | 1,910 | Clean Field-Manual Light/Dark tokens (`--*-ink`), exact `.legacy-crop` (`height: 124%`), `prefers-reduced-motion`, mobile `<= 600px` ≥44px targets, zero purple/violet. |
| [`app.js`](file:///home/antigravity/hetmasteener/vocabcards/app.js) | Added | 3,807 | Full line-by-line review + Node 22 verification against real `definitions.js`/`sentences.js`/`enrichments.js`. **4 blocking bugs (`CR-B1`–`CR-B4`).** |
| [`scripts/build_dataset.py`](file:///home/antigravity/hetmasteener/vocabcards/scripts/build_dataset.py) | Added | 458 | Atomic UTF-8 (no BOM) LF writes with `fsync` + `0644` + `os.replace`; strict JSON; ordered `words.txt` parity; `--check` byte-identical idempotency. |
| [`tests/validate_vocab.py`](file:///home/antigravity/hetmasteener/vocabcards/tests/validate_vocab.py) | Added | 1,027 | Solid CI suite; non-blocking parity/scan suggestions in `CR-N10`. |
| [`generate_images.py`](file:///home/antigravity/hetmasteener/vocabcards/generate_images.py) | Modified | 283 | `overlay_word()` removed, API key passed via header (`x-goog-api-key`), atomic WebP write (`0644`); minor notes in `CR-N11`. |
| [`convert_to_webp.py`](file:///home/antigravity/hetmasteener/vocabcards/convert_to_webp.py) | Modified | 183 | Verify-before-backup, EXIF strip, atomic WebP write (`0644`), `--aspect` center-crop; minor notes in `CR-N11`. |
| [`fetch_definitions.py`](file:///home/antigravity/hetmasteener/vocabcards/fetch_definitions.py) | Modified | 233 | `--force-legacy` guard, GCIDE/WordNet cleaner, atomic write (`0644`); missing `mkdir` noted in `CR-N11`. |
| [`export_csv.py`](file:///home/antigravity/hetmasteener/vocabcards/export_csv.py) | Modified | 185 | String-aware trailing-comma stripper + `raw_decode`, UTF-8-SIG BOM, `--sanitize-formulas`, atomic write (`0644`), 11 columns matching validator. |
| [`make_pptx.py`](file:///home/antigravity/hetmasteener/vocabcards/make_pptx.py) | Modified | 316 | Obsidian Field-Manual palette (zero purple), non-overlapping `y_cursor` layout, shared `load_js_var`, missing `python-pptx` guard; non-atomic save noted in `CR-N11`. |
| `definitions.js` / `sentences.js` / `enrichments.js` / `images/` | Rebuilt | 1,263 entries | Verified via `build_dataset.py --check`, `validate_vocab.py --full`, `ls -1 images/ \| wc -l` (`1,263`), and real `app.js` blanker/distractor run. |

*(Diff summary vs `main`: `53` tracked files changed, `+7,606 / -5,776` lines, plus untracked `app.js`, `styles.css`, `enrichments.js`, `data/`, `docs/`, `scripts/`, `tests/`, `images/{lurid,macabre,risque}.webp`; `images/{lurid,macabre}.png` deleted.)*

---

## Blocking Issues

### `CR-B1` — Live Cloze Collocate Hint Answer Leak (`vex` → `"vexing problem"`)
- **File / Lines:** [`app.js:676`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L676), [`app.js:2408-2411`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L2408-L2411)
- **Owner:** `@ui-author`
- **Bug:** In `buildClozeNode()`:
  ```js
  const partner = meta.collocation
    ? `Collocate hint: ${meta.collocation.replace(buildUnicodeMatcher(getCandidateForms(word, meta)) || /$^/, '_____')}`
    : `Starts with "${word.slice(0, 1).toUpperCase()}" (${word.length} letters)`;
  ```
  `getCandidateForms()` intentionally skips `generateRegularInflections()` when `word.length < 4` (so `wan` never matches `wanting`). For **`vex`** (length 3), `getCandidateForms('vex', meta)` returns only `['vex']`, which does not match its live collocation **`"vexing problem"`** in `enrichments.js`. Pressing **Hint (`H`)** in Cloze Quiz (or Sprint Cloze) prints **`Collocate hint: vexing problem`** verbatim, leaking the target word.
- **Required Fix:** In `buildClozeNode()`, compute the replaced collocation string first:
  ```js
  const re = buildUnicodeMatcher(getCandidateForms(word, meta));
  const maskedColloc = (meta.collocation && re) ? meta.collocation.replace(re, '_____') : '';
  const safeColloc = maskedColloc && maskedColloc !== meta.collocation && !hasResidualLeak(maskedColloc, word, meta);
  const partner = safeColloc
    ? `Collocate hint: ${maskedColloc}`
    : `Starts with "${word.slice(0, 1).toUpperCase()}" (${word.length} letters)`;
  ```
  *(This protects `vex` immediately and guards against any future unblanked/irregular collocation in `enrichments.js` without needing a dataset rebuild.)*

### `CR-B2` — Cloze Mode Infinite Loop on Final Card (`deckComplete` Ignored) + Stale `prefOrder` Word
- **File / Lines:** [`app.js:1724-1732`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L1724-L1732), [`app.js:2295-2314`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L2295-L2314), [`app.js:2571-2573`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L2571-L2573), [`app.js:3691-3698`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L3691-L3698)
- **Owner:** `@ui-author`
- **Bug:**
  1. When `advanceAfterGrade(word)` runs on the last card of a queue and `stays === true` (always true in `all` filter, or in `due` filter if rated `Again` → `relearning`), it sets `appState.deckComplete = true` and leaves `appState.idx = queue.length - 1`. While `renderFlashcard()` renders a completion card ([`app.js:1921`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L1921)), `renderCloze()` never checks `appState.deckComplete`, and `confirmClozeGrade()` unconditionally calls `prepareClozeQuestion(pickNextClozeWord(), true)` — re-serving and re-grading the **exact same final word indefinitely** with no completion state.
  2. In the `#prefOrder` change handler (`app.js:3691-3698`), `rebuildQueue(true)` resets `appState.idx = 0` without resetting `appState.clozeWord`. When in Cloze mode, `renderCloze()` keeps showing the previous word while displaying `Cloze · 1 / 1263`, and grading removes/advances index `0` instead of the displayed card.
- **Required Fix:**
  1. In `renderCloze()`, handle `if (appState.deckComplete)` with a "Session pass complete" card matching `renderFlashcard()` (`Start 10-Word Sprint`, `Review Due Deck`, `Restart Filter` resetting `deckComplete = false`, `idx = 0`, and calling `prepareClozeQuestion(pickNextClozeWord())`).
  2. In `confirmClozeGrade()`, call `prepareClozeQuestion(pickNextClozeWord(), true)` only when `!appState.deckComplete`; otherwise clear `appState.clozeWord = null`.
  3. In `#prefOrder` change handler (`app.js:3691-3698`), call `if (appState.prefs.studyMode === 'cloze') prepareClozeQuestion(pickNextClozeWord());` (matching `setFilter` and `#shuffleBtn`).

### `CR-B3` — `Escape` Handler Bypasses IME Composition Guard
- **File / Lines:** [`app.js:3384-3416`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L3384-L3416)
- **Owner:** `@ui-author`
- **Bug:** In `handleGlobalKeydown()`, the `if (e.key === 'Escape')` block runs **before** `if (isIgnoredShortcut(e)) return;`. For Vietnamese Telex/VNI (or any CJK/dead-key) IME users composing inside `#searchInput`, pressing `Escape` to dismiss the IME composition clears `input.value`, blurs `#searchInput`, and hides search results instead of letting the IME cancel composition.
- **Required Fix:** Add `if (e.isComposing || e.keyCode === 229) return;` at the very top of `handleGlobalKeydown()` (before `handleModalFocusTrap` and the `Escape` branch). Leave `Escape` functional whenever not composing.

### `CR-B4` — Corrupted `vocab_srs_v2` JSON Is Silently Overwritten on Boot
- **File / Lines:** [`app.js:1256-1285`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L1256-L1285)
- **Owner:** `@ui-author`
- **Bug:** If `STORAGE_KEYS.srs` (`vocab_srs_v2`) exists in `localStorage` (`rawSrsText !== null`) but fails `JSON.parse` (e.g., truncated write / manual edit) or fails the v2 envelope check, execution falls into the `else` branch at lines 1281–1285, runs `migrateV1ToV2()`, and immediately calls `saveSrs()`. That **silently destroys the unparseable `vocab_srs_v2` payload** (including any non-`vocab_known` cards with `s < 7`, `d`, `lapses`, and review timestamps) with zero warning to the user. It also drops `appState.prefs.desiredRetention` back to `0.90`.
- **Required Fix:** Before overwriting `STORAGE_KEYS.srs` in that recovery `else` branch:
  1. Preserve the raw corrupted string safely via `writeStorage(`${STORAGE_KEYS.srs}_corrupt_backup`, rawSrsText)` (only if not already overwritten, or timestamped),
  2. Set `appState.srs.desiredRetention = appState.prefs.desiredRetention;`, and
  3. Surface a visible warning toast (and/or notice banner) explaining that corrupted SRS data was backed up and restored from legacy `vocab_known` (`"Stored SRS data was unreadable — backup saved locally and restored from known words."`).

---

## Non-Blocking Suggestions

- **`CR-N1` (`app.js:194-205` — stale read while `storageDegraded`):** Once `writeStorage()` fails (e.g., `QuotaExceededError`) while an older string still exists in `localStorage`, `readStorage()` still checks `store.getItem(key)` before `memoryFallback.get(key)`. Prefer `memoryFallback` once `storageDegraded` is `true` for keys present in `memoryFallback`.
- **`CR-N2` (`app.js:3739-3749` — cross-tab `storage` sync):** Calls `loadAllState()` and `renderActiveMode()` without calling `rebuildQueue(false, curWord)` or `syncSettingsControls()` (if modal is open) or checking `appState.clozeWord`.
- **`CR-N3` (`app.js:579-585` — `startsWithVowelSound` IPA fallback):** Regex `/^(eu|uni|use|usu|one|once)/i` misclassifies **`ubiquitous`** (`/juːˈbɪk.wə.təs/`), **`utilitarian`** (`/ˌjuː.tɪl.əˈtɛr.i.ən/`), and **`utopian`** (`/juːˈtoʊ.pi.ən/`) as vowel-initial. Consulting `meta.ipa` (`/^[\/ˈˌ]?[jw]/` → consonant, `/^[\/ˈˌ]?[aeiouæɑɔəɛɜɪʊʌ]/` → vowel) before the spelling heuristic fixes all 3 cleanly.
- **`CR-N4` (`app.js:2277-2281`, `app.js:2649-2665` — `lastSentIdx` timing):** Cloze persists `lastSentIdx` into `appState.srs.cards[word]` merely on tab view (creating `state: 'new'` entries pre-review); conversely, Sprint Cloze (`prepareCurrentSprintStep`) never updates `lastSentIdx`, so repeated Sprints on the same card always pick `s_viet`.
- **`CR-N5` (`app.js:3407` — `Escape` in Sprint flashcard phase):** Only collapses `appState.hintOpen` when `studyMode === 'flashcard'`, not `sp.currentHintOpen` in Sprint `flashcard` phase.
- **`CR-N6` (`app.js:1091, 1123, 3318, 3351` — Import/Reset retention & timestamp bounds):** `validateSrsEnvelope` accepts negative `due`/`lastReview` (which `sanitizeCard` silently coerces to `0` for `lastReview`) and stringified numbers like `"0.95"` for `desiredRetention` (same in `validatePrefs`). `handleImportFile` can let `prefs.desiredRetention` and `srs.desiredRetention` diverge when both exist; `handleResetProgress` hardcodes `desiredRetention: 0.90` without syncing `appState.prefs.desiredRetention`.
- **`CR-N7` (`app.js:363-368` — `restDaysLeft` pre-study on Day 2):** Matches PRD §6.6 (`[todayIdx - 6, todayIdx]`), though note that on Day 2 morning before studying, `restDaysLeft` reads `1` instead of `2` (whereas `streak` excludes today before studying).
- **`CR-N8` (`app.js:1530` — `renderSeq` scope):** `appState.renderSeq` increments only inside `createSafeImageFigure()`, not at the top of `renderFlashcard()`/`renderCloze()`/`renderSprint()`. Benign today (at most 1 fresh `<img>` per view), but incrementing on view entry is cleaner future-proofing.
- **`CR-N9` (`app.js:187-191`, `app.js:1251` — boot toast clobber):** If storage fails during boot while v1 migration also reports migrated words, the migration toast immediately replaces the storage-degraded toast.
- **`CR-N10` (`tests/validate_vocab.py:540-683, 811-814, 945` — validator parity & scan coverage):**
  - `check_node_blanker()` re-implements the blanker in Python (`build_match_forms`) + inline Node regex instead of calling `app.js`'s exported `blankSentence()` directly, and doesn't verify `collocation` masking (which is why `vex` `"vexing problem"` slipped through!).
  - `check_static_safety()` checks only `onclick=` (not generic `\bon[a-z]+\s*=`), skips `app.js` in the purple-palette scan, and leaves `len(defn) >= 295` redundant right after `len(defn) > 180` (`validate_vocab.py:811-814`).
  - `has_warning_framing` (`validate_vocab.py:945`) applies across the whole `vi_tip`, so a warning about one phrase could mask an unframed false friend elsewhere in the same `vi_tip`.
- **`CR-N11` (Python tooling minor hardening):**
  - `fetch_definitions.py:162-179`: `atomic_write_text` lacks `path.parent.mkdir(parents=True, exist_ok=True)` (crashes if `--output` points into a new directory).
  - `make_pptx.py:295`: `prs.save(out_path)` is non-atomic (unlike the other writers).
  - `generate_images.py`: `is_valid_webp` (`L155-162`) omits `verify()`/`load()` and `800×450` check; safety-filtered responses lacking `inlineData` (`L184`) retry 5× (`225s` wasted on `StopIteration`); `--words` (`L198`) doesn't guard against path separators; `--quality` (`L236`) isn't bounds-checked `1..100`; `save_webp_atomic` (`L144`) lacks `fsync` (also `convert_to_webp.py:83`).
  - `convert_to_webp.py`: `parse_aspect` (`L30`) doesn't catch `ValueError` → `ArgumentTypeError`; `glob("*.png")` (`L109`) misses uppercase `.PNG`; skip check (`L121`) ignores `--aspect` changes if a WebP already exists.
  - `export_csv.py:36, 94-97`: `--sanitize-formulas` skips leading `\n` and leading whitespace before `=+-@` (note: live dataset has **0** formula-prefix hits). Also confirms 11 columns intentionally align with the validator and task spec (vs. 13 originally drafted in PRD §8.1).
  - `scripts/build_dataset.py:251, 441-452`: `inspect_image` doesn't call `img.verify()` (handled by `validate_vocab.py`); `--cleanup-shards` checks `missing == 0` but not downgraded `clean_images.json` entries.
- **`CR-N12` (Repo hygiene):** `.gitignore` is complete and no stray `.tmp`/`.csv`/`.pptx`/temp scripts exist in the repo tree (only ignored `__pycache__/`).
- **`CR-N13` (`app.js:1043, 1050, 1424` — minor dead fields & defense-in-depth):** `appState.clozeSentIdx` and `appState.clozeGradeApplied` are write-only (never read) and can be removed. In `el()` (`app.js:1424`), explicitly skip non-function `k.startsWith('on')` attributes so a future caller can never accidentally emit an inline HTML handler attribute.

---

## Checks Executed

| Check | Command / Method | Result |
| :--- | :--- | :--- |
| Full dataset & pipeline validator | `python3 tests/validate_vocab.py --full` | **PASS** (exit `0`; `1,263` words; `940.5 KB` raw / `307.2 KB` gz; `17` dual-POS synonym warnings; `0` errors) |
| Deterministic build idempotency | `python3 scripts/build_dataset.py --check` | **PASS** (`clean: 44, wide: 1044, square: 173, portrait: 2, missing: 0`; byte-identical) |
| Python bytecode compile (all 7 `.py`) | `python3 -m py_compile ...` | **PASS** (exit `0`, zero syntax issues) |
| Python unused imports (AST) | Custom AST import/Name check on all 7 `.py` | **PASS** (`0` unused imports) |
| Real `app.js` blanker across all 2,526 sentences | Node 22 `require('./app.js')` + live JS bundles | **PASS** (`0` blanker fails, `0` multi-match, `320` `a(n)` masked; edge cases `blasé`, `non sequitur—`, `soupcon`↔`soupçon`, `meterological`↔`meteorological`, `wan`/`wanting`, `self-styled`, `row` all passed) |
| Real `app.js` Cloze collocation hint check | Node 22 `findTargetRanges(meta.collocation, w, m)` on all 1,263 words | **FAIL (`CR-B1`)** — `1` leak: `vex` (`"vexing problem"`) |
| `startsWithVowelSound` vs live GA IPA | Node 22 check across all 1,263 words | **3 mismatches** (`ubiquitous`, `utilitarian`, `utopian`) — `CR-N3` |
| Live `def` prefix parity (`extractLemmaFromDef`) | Node 22 scan of all unique leading `(...)` prefixes | **PASS** (all 68 prefixes covered) |
| 5-tier distractor invariants & termination | Node 22 across `1,263 × 2` reps + 1/2-word decks + folded dup deck | **PASS** (`0` errors, `0` fold dupes, `0` syn leaks, always terminates) |
| Absent/partial `ENRICHMENTS` fallback | Node 22 (`enrichments: null`) | **PASS** |
| FSRS-6 21-param math & edge cases | Node 22 (`W`, `DECAY`, `FACTOR`, `R(S,S)=0.9`, `nextD` before `sRecall`, `new` `lapses=0`, `recalledUnprompted`, Cloze `Easy`→`Good`, Hint→`Hard`, post-lapse same-day `1d` cap, 16h elapsed behavior) | **PASS** (note: `elapsedDays < 1` on `g=1` vs `< 0.5` on `g>=2` matches PRD §6.4 verbatim; `rePass` 16h later returns `2d` since `>= 0.5d`) |
| Import JSON validation & prototype pollution | Node 22 (`__proto__`, array `cards`, `s=9999`, negative timestamps, stringified retention) | **PASS** on security (`__proto__` rejected); minor bounds notes in `CR-N6` |
| Local calendar streak math | Node 22 (empty, Day 1, Day 2 pre-study, Day 4 missed) | **PASS** (`restDaysLeft` `[0,2]` clamped; Day 2 pre-study note `CR-N7`) |
| Security / inline handlers / secrets / purple scan | Regex scan across `index.html`, `styles.css`, `app.js`, all 7 `.py` + CSV formula scan on `data/lexicon.json` | **PASS** (`0` sinks, `0` inline handlers, `0` secrets, `0` purple, `0` formula-prefix hits in live dataset) |
| `images/` count & `localStorage` isolation | `ls -1 images/ \| wc -l` & `rg -n localStorage app.js` | **PASS** (`1,263` images; `localStorage` referenced `1×` at `app.js:178`) |

---

## Round 2 Re-Review Verification

Re-inspected updated `app.js` and `index.html` and re-ran Node 22 + Python checks after `@ui-author` fixes (#50) and `@tooling-author` data rebuild (#47):

| Item | Status | Verification |
| :--- | :--- | :--- |
| `CR-B1` (`vex` collocation leak) | **Resolved** | [`app.js:2470-2475`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L2470-L2475) masks via `re` and falls back to first-letter hint unless `maskedColloc !== meta.collocation && !hasResidualLeak(...)`. Verified live `vex` (`"vexing problem"`) no longer leaks. |
| `CR-B2` (Cloze `deckComplete` + `#prefOrder`) | **Resolved** | [`app.js:2335-2369`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L2335-L2369) renders completion card + `Restart Filter`; [`app.js:2640-2645`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L2640-L2645) clears `clozeWord`/`clozePromptObj` on completion; [`app.js:3815-3823`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L3815-L3823) refreshes Cloze question on `#prefOrder` change. |
| `CR-B3` (`Escape` IME guard) | **Resolved** | [`app.js:3496`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L3496) returns early on `e.isComposing \|\| e.keyCode === 229` before `handleModalFocusTrap` and `Escape`. |
| `CR-B4` (corrupt `vocab_srs_v2` backup) | **Resolved** | [`app.js:1289-1299`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L1289-L1299) and [`app.js:3216-3229`](file:///home/antigravity/hetmasteener/vocabcards/app.js#L3216-L3229) preserve raw payload under `vocab_srs_v2_corrupt_backup`, keep `prefs.desiredRetention`, toast, and render a dismissible notice banner. |
| Bonus `CR-N*` adopted | **Verified** | `CR-N1` (`memoryFallback` preferred when `storageDegraded`, `app.js:195`), `CR-N2` (cross-tab queue/Cloze/modal sync, `app.js:3864-3880`), `CR-N3` (IPA onset fixes `ubiquitous`/`utilitarian`/`utopian` verified in Node), `CR-N5` (`Escape` collapses Sprint hint, `app.js:3525`), `CR-N6` (negative `due`/`lastReview` rejected, stringified `desiredRetention` rejected in Node), `CR-N8` (`renderSeq` bumped on mode render), `CR-N13` (`clozeSentIdx`/`clozeGradeApplied` removed, `el()` skips non-function `on*`, `app.js:1439`). |
| Final regression checks | **PASS** | `node --check app.js` exit `0`; `app.js` blanker `0` fails across `2,526` sentences; `0` sinks / `0` inline handlers / `0` purple / `1` `localStorage` ref; `python3 tests/validate_vocab.py --full` exit `0` (`1,263` words, `940.5 KB` raw / `307.2 KB` gz, `0` errors, `17` dual-POS warnings); `build_dataset.py --check` PASS byte-for-byte (`clean: 44, wide: 1044, square: 173, portrait: 2, missing: 0`). |

*(Remaining minor notes `CR-N4`, `CR-N7`, `CR-N9`–`CR-N11` remain non-blocking follow-ups for v2.1.)*

---

## Verdict

**`VERDICT: LGTM`**

