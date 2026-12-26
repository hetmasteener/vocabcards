# UX & WCAG 2.1 AA Accessibility Review — `vocabcards`

**Reviewer:** `ux-a11y-reviewer` (Principal UX & WCAG 2.1 AA Accessibility Reviewer)  
**Scope:** `index.html`, `styles.css`, `app.js` (plus read-only metadata spot-check of `enrichments.js`, Google Fonts CSS2 subsets, and live browser QA report at `http://localhost:8123` for `1280×800` & `375×812` Light/Dark)  
**Method:** Programmatic WCAG 2.1 relative-luminance contrast & HSV hue audit (Python), static semantic/ARIA/keyboard/IME/mobile audit, pedagogical anti-leak audit, live browser pass integration, and post-fix re-verification.

## VERDICT: LGTM

All **12 blocking UX/WCAG 2.1 AA defects (`UXA-B1..B12`)** and both live browser UI items (`favicon.ico` SVG data URI, search dropdown right-edge badge padding) have been fixed by `@ui-author` and independently re-verified. **10 of 13 non-blocking polish items (`UXA-N1, N3–N9, N11, N13`)** were also landed; `UXA-N2`, `UXA-N10`, and `UXA-N12` remain documented as optional future polish.

---

## 1. Summary

| Category | Final Status | Verification Notes |
| --- | :---: | --- |
| Palette & Hue Discipline | **PASS** | **Zero purple/violet hues** across `styles.css`, `index.html` (incl. inline SVG favicon), and `app.js`. Dark `@media (prefers-color-scheme: dark)` and `:root[data-theme="dark"]` variables have **100% parity (`{}` diff)**. `--border-strong: #6B788E` is neutral slate (`H ≈ 218°`, `S = 24.6%`). |
| Text Contrast (WCAG 1.4.3 AA) | **PASS** | All core tokens, badges, pills, `<mark>`, buttons, `.grade-key` (`opacity: 1`, `>= 6.27:1` Light / `>= 8.12:1` Dark), `.grade-sub` (`>= 5.07:1` Light / `>= 6.88:1` Dark), and `.pill-count` (`opacity: 0.95`, `>= 6.55:1` Light / `>= 5.87:1` Dark) pass `>= 4.5:1` in both themes. |
| Non-Text Contrast (WCAG 1.4.11 AA) | **PASS** | `--border-strong` raised to Light `#8A7F6E` (`3.58:1` canvas, `3.87:1` surface, `3.28:1` inset) and Dark `#6B788E` (`4.06:1` canvas, `3.57:1` surface, `3.18:1` inset) and applied across `.pill-btn`, `.icon-btn`, `.filter-pill`, `.search-input`, `.search-kbd`, `.subtle-btn`, `.audio-btn`, `.choice-btn`, and `.setting-select`. Focus ring `--accent` `>= 4.32:1` Light / `>= 4.82:1` Dark. |
| Semantic HTML & ARIA | **PASS** | Single `<h1>`, clean landmarks, valid tablist/tab/tabpanel pattern, disclosure `<ul>` search results with polite count `announce()`, unique IDs namespaced across all tabpanels (`idSuffix`), contextual `aria-label` on all audio buttons, `lang="vi"` on Vietnamese text/labels, `aria-label` + non-color cues on sprint pips, `announce()` parity in Sprint. |
| Keyboard, Focus & Vietnamese IME | **PASS** | `isComposing`/`keyCode === 229` guarded at top of `handleGlobalKeydown()`, `meta`/`ctrl`/`alt` + `Space`/`Enter`-on-`<button>` guards intact, `.file-btn:focus-within` visible outline added, `.mode-tab:focus-visible` uses `outline-offset: -3px` (unclipped), modal `inert` background + `modalOpener.isConnected` fallback, `prefers-reduced-motion: reduce` honored. |
| Mobile & Responsive UX | **PASS** | Live browser QA (`375×812` & `1280×800`, Light/Dark) verified **0 JS console errors, 0 horizontal overflow, 0 clipped buttons, 0 undersized touch targets**. `.search-input` & `.setting-select` raised to `1rem` (16px, no iOS auto-zoom), `.search-kbd` hidden on focus/input, mobile `.setting-toggle` `44px`, `viewport-fit=cover` + `env(safe-area-inset-*)`, `.nav-row` wraps cleanly. Google Fonts CSS2 serves `/* vietnamese */` subsets for `Fraunces`, `JetBrains Mono`, and `Plus Jakarta Sans`. |
| Pedagogical Anti-Leak Flow | **PASS** | `.legacy-crop` (`height: 124%`, `19.35%` bottom crop) always active pre-reveal on `wide`; `square`/`portrait` hidden pre-reveal & collapsed behind disclosure on `back`; `cleanImg`-only default in Cloze; `tone` hidden pre-response; `VI: Tap` default; `H` hint caps grade at `Hard`; `alt=""` pre-reveal, `meta.sceneCaption || word` post-reveal (`44/44` `cleanImg` entries have non-empty `sceneCaption`). |

### Hue Audit Detail
- Checked all unique hex colors and `rgb/rgba` calls in `styles.css`, `index.html` (including inline SVG favicon: `#F7F4EC`, `#18181B`, `#FFFDF8`, `#C2410C`, `#15803D`), and `app.js` (zero hardcoded colors).
- Only entry in `240°–330°` with `S >= 8%` is `#18181B` (`H = 240.0°, S = 11.1%, V = 10.6%` — Zinc-900 neutral charcoal, visually achromatic). Zero purple/violet hues anywhere.

---

## 2. WCAG 2.1 Contrast Matrix (Final — Light & Dark)

Formula: WCAG 2.1 relative luminance (`sRGB` linearization cutoff `0.04045`, `L = 0.2126R + 0.7152G + 0.0722B`, `(L1 + 0.05) / (L2 + 0.05)`). Alpha-blended values are composited onto their effective background.

| Pair / Component | Req | Light (Warm Paper) | Status | Dark (Obsidian) | Status |
| --- | :---: | --- | :---: | --- | :---: |
| Body `--ink` / `--bg-canvas` | 4.5 | `16.12:1` (`#18181B` / `#F7F4EC`) | PASS | `15.80:1` (`#F3EFE6` / `#141619`) | PASS |
| Body `--ink` / `--bg-surface` | 4.5 | `17.43:1` (`#18181B` / `#FFFDF8`) | PASS | `13.91:1` (`#F3EFE6` / `#1E2229`) | PASS |
| Body `--ink` / `--bg-inset` | 4.5 | `14.78:1` (`#18181B` / `#EFEAE0`) | PASS | `12.39:1` (`#F3EFE6` / `#262B34`) | PASS |
| Body `--ink` / `--bg-elevated` | 4.5 | `17.43:1` (`#18181B` / `#FFFDF8`) | PASS | `12.89:1` (`#F3EFE6` / `#232831`) | PASS |
| Muted `--ink-muted` / `--bg-canvas` | 4.5 | `6.94:1` (`#57534E` / `#F7F4EC`) | PASS | `7.19:1` (`#A8A29E` / `#141619`) | PASS |
| Muted `--ink-muted` / `--bg-surface` | 4.5 | `7.50:1` (`#57534E` / `#FFFDF8`) | PASS | `6.33:1` (`#A8A29E` / `#1E2229`) | PASS |
| Muted `--ink-muted` / `--bg-inset` (`sceneCaption`, `srs-badge`, placeholders) | 4.5 | `6.36:1` (`#57534E` / `#EFEAE0`) | PASS | `5.64:1` (`#A8A29E` / `#262B34`) | PASS |
| Muted `--ink-muted` / `--bg-elevated` (search snippet) | 4.5 | `7.50:1` (`#57534E` / `#FFFDF8`) | PASS | `5.87:1` (`#A8A29E` / `#232831`) | PASS |
| Active filter pill / skip-link / toast (`--bg-surface` / `--ink`) | 4.5 | `17.43:1` (`#FFFDF8` / `#18181B`) | PASS | `13.91:1` (`#1E2229` / `#F3EFE6`) | PASS |
| Active filter `.pill-count` (`opacity: 0.95`) | 4.5 | `15.81:1` | PASS | `12.20:1` | PASS |
| Inactive filter `.pill-count` (`opacity: 0.95`) | 4.5 | `6.55:1` | PASS | `5.87:1` | PASS |
| Primary btn (`--accent-on-solid` / `--accent`) | 4.5 | `5.09:1` (`#FFFDF8` / `#C2410C`) | PASS | `6.14:1` (`#141619` / `#E07A5F`) | PASS |
| Primary btn hover (`filter: brightness(0.95)`) | 4.5 | `4.94:1` (`#F2F0EC` / `#B83E0B`) | PASS | — | PASS |
| Active tab (`--accent-ink` / `--bg-canvas`) | 4.5 | `6.65:1` (`#9A3412` / `#F7F4EC`) | PASS | `9.12:1` (`#F2A590` / `#141619`) | PASS |
| `--accent-ink` / `--bg-surface` | 4.5 | `7.19:1` (`#9A3412` / `#FFFDF8`) | PASS | `8.02:1` (`#F2A590` / `#1E2229`) | PASS |
| `--accent-ink` / `--accent-soft` (`VI: On`, `colloc-chip`, `cloze-blank`, `science-tip`) | 4.5 | `6.36:1` (`#9A3412` / `#FDECE3`) | PASS | `7.60:1` (`#F2A590` / `#33221F`) | PASS |
| Focus ring `--accent` / canvas / surface / inset | 3.0 | `4.71` / `5.09` / `4.32:1` | PASS | `6.14` / `5.41` / `4.82:1` | PASS |
| Jade `--tone-pos-ink` / `--tone-pos-soft` (Mastered, Good, Correct) | 4.5 | `6.27:1` (`#166534` / `#E5F4EA`) | PASS | `9.23:1` (`#6EE7B7` / `#17302A`) | PASS |
| Jade `--tone-pos-on-solid` / `--tone-pos` (correct key) | 4.5 | `4.93:1` (`#FFFDF8` / `#15803D`) | PASS | `9.43:1` (`#141619` / `#34D399`) | PASS |
| Amber `--tone-warn-ink` / `--tone-warn-soft` (Due, Hard, notice, hint cap) | 4.5 | `6.28:1` (`#92400E` / `#FBF0DC`) | PASS | `9.82:1` (`#FCD34D` / `#332A16`) | PASS |
| Crimson `--tone-neg-ink` / `--tone-neg-soft` (Again, Negative, Wrong) | 4.5 | `7.06:1` (`#991B1B` / `#FCE8E8`) | PASS | `8.12:1` (`#FCA5A5` / `#361E20`) | PASS |
| Crimson `--tone-neg-on-solid` / `--tone-neg` (wrong key) | 4.5 | `6.36:1` (`#FFFDF8` / `#B91C1C`) | PASS | `6.55:1` (`#141619` / `#F87171`) | PASS |
| Slate `--tone-neu-ink` / `--tone-neu-soft` (Neutral, Easy) | 4.5 | `8.95:1` (`#334155` / `#EAEFF4`) | PASS | `9.60:1` (`#CBD5E1` / `#242B36`) | PASS |
| Highlight `<mark>` `--hl-ink` / `--hl-bg` | 4.5 | `14.50:1` (`#18181B` / `#FDE6B8`) | PASS | `10.08:1` (`#FEF3C7` / `#4A3818`) | PASS |
| Vietnamese box `--ink` / `--bg-surface` & `--ink-muted` / `--bg-surface` | 4.5 | `17.43:1` / `7.50:1` | PASS | `13.91:1` / `6.33:1` | PASS |
| Legacy image tag (`#FFFDF8` / `rgba(24,24,27,0.72)` on `#FFFFFF`) | 4.5 | `6.87:1` | PASS | `6.87:1` | PASS |
| `.grade-sub` (`opacity: 0.90`): Again / Hard / Good / Easy | 4.5 | `5.90` / `5.10` / `5.07` / `6.86:1` | PASS | `6.88` / `8.25` / `7.80` / `8.07:1` | PASS |
| `.grade-key` (`opacity: 1`): Again / Hard / Good / Easy *(fixed `UXA-B3`)* | 4.5 | `7.06` / `6.28` / `6.27` / `8.95:1` | PASS | `8.12` / `9.82` / `9.23` / `9.60:1` | PASS |
| `--border-strong` / canvas / surface / inset *(fixed `UXA-B4`)* | 3.0 | `3.58` / `3.87` / `3.28:1` | PASS | `4.06` / `3.57` / `3.18:1` | PASS |
| `.choice-btn.is-dim` text (`opacity: 0.72`, disabled post-answer) *(improved `UXA-N6`)* | 4.5 | `6.97:1` | PASS | `7.86:1` | PASS |
| Sprint pips cleared / queued / current border vs `--bg-surface` | 3.0 | `4.93` / `4.94` / `5.09:1` | PASS | `8.30` / `9.56` / `5.41:1` | PASS |

---

## 3. Blocking Issues (`UXA-B*`) — All Resolved & Verified

| ID | Summary | Status | Verification Evidence |
| --- | --- | :---: | --- |
| `UXA-B1` | Search ARIA combobox/listbox structure (`index.html:97-99`, `app.js:3250-3275`) | **FIXED** | Switched to valid disclosure `<ul>` of native `<button>` items; removed `aria-autocomplete`, `role="listbox"`, `role="option"`; kept `aria-controls="searchResults"` + `aria-expanded` + polite count `announce()`. |
| `UXA-B2` | Invisible focus on `"Import JSON"` `.file-btn` (`styles.css`) | **FIXED** | `.file-btn:focus-within { outline: 2px solid var(--accent); outline-offset: 2px; }` verified present. |
| `UXA-B3` | `.grade-key` Light AA contrast failure (`styles.css`) | **FIXED** | `opacity: 1` lifts all 4 Light buttons from `3.66–4.60:1` to `6.27–8.95:1` (Dark `8.12–9.82:1`). |
| `UXA-B4` | `--border` / `--border-strong` WCAG 1.4.11 failure (`styles.css`) | **FIXED** | Light `#8A7F6E` (`3.58/3.87/3.28:1`), Dark `#6B788E` (`4.06/3.57/3.18:1`, both `@media` & `[data-theme="dark"]`); applied to `.pill-btn`, `.icon-btn`, `.filter-pill`, `.search-input`, `.search-kbd`, `.subtle-btn`, `.audio-btn`, `.choice-btn`, `.setting-select`. |
| `UXA-B5` | `<input>` / `<select>` `<16px` iOS Safari auto-zoom (`styles.css`) | **FIXED** | `.search-input` and `.setting-select` both set to `font-size: 1rem`. |
| `UXA-B6` | Clipped `:focus-visible` outline inside `.mode-tabs` (`styles.css`) | **FIXED** | `.mode-tab:focus-visible { outline-offset: -3px; }` and `.mode-tabs { padding-inline: 2px; }` verified present. |
| `UXA-B7` | Sprint pips color-only & hover-only `title` (`app.js:2836-2843`, `styles.css`) | **FIXED** | Added `aria-label="Word ${i + 1}: ${status}"` (spoiler-free) plus non-color cues (`height: 12px` + ring on `current`, dashed border + diagonal stripes on `queued`, `height: 12px` + solid border on `cleared`). |
| `UXA-B8` | Duplicate non-contextual audio button labels (`app.js:1646-1658` + all call sites) | **FIXED** | `createAudioBtn(label, onClick, small, ariaLabel)` now populates unique word/sentence/Cloze/Sprint/debrief labels; `node --check app.js` passed. |
| `UXA-B9` | Missing `lang="vi"` on Vietnamese text (`app.js:1813, 1822-1826, 2480, 2953-2955`) | **FIXED** | Added `lang="vi"` on Vietnamese toggle label phrase, `"Tiếng Việt"` header, `.vi-gloss`, `.vi-tip`, and Cloze VI hint `<span>`. |
| `UXA-B10` | Native search `×` clear button overlapping `.search-kbd` `/` (`styles.css`) | **FIXED** | `.search-wrap:focus-within .search-kbd, .search-input:not(:placeholder-shown) + .search-kbd { display: none; }` verified adjacent-sibling match with [index.html](file:///home/antigravity/hetmasteener/vocabcards/index.html#L97-L98). |
| `UXA-B11` | Missing `aria-live` announcements in Sprint (`app.js:2994, 3036-3051, 3645-3659, 3697`) | **FIXED** | Added `announce(...)` on Sprint Cloze pick (click & keyboard), hint, VI reveal, and Sprint flashcard hint. |
| `UXA-B12` | Duplicate DOM IDs across hidden tabpanels (`app.js:1524, 1803, 2036-2037, 2403, 2922, 2977, 3022`) | **FIXED** | Regex confirmed **0** remaining hardcoded `'frontHintPanel'`, `'legacyImgToggle'`, or `'viPanel-cloze'` literals; all IDs namespaced via `idSuffix` (`card`, `cloze`, `sprint-card`, `sprint-cloze`, `sprint-briefing`). |

### Live Browser QA Items (#48) — Resolved & Verified
- **Inline SVG lacquer favicon** ([index.html](file:///home/antigravity/hetmasteener/vocabcards/index.html#L9)): Verified valid SVG data URI using Warm Paper/terracotta/jade palette (0 purple, eliminates `favicon.ico` 404).
- **Search dropdown right-edge badge padding** (`styles.css`): `.search-results` `padding: 6px 8px`, `.search-item` `padding: 8px 12px`, `.search-item-top` `width: 100%; gap: 10px`, `.search-tags` `gap: 5px; padding-right: 2px`, `.match-tag` `padding: 2px 6px`.

---

## 4. Non-Blocking Suggestions (`UXA-N*`)

- **Fixed in this batch:** `UXA-N1` (`.nav-row { flex-wrap: wrap }`), `UXA-N3` (mobile `.setting-toggle` `min-height: 44px; align-items: center`), `UXA-N4` (`viewport-fit=cover` + `env(safe-area-inset-*)`), `UXA-N5` (`.pill-count { opacity: 0.95 }`), `UXA-N6` (`.choice-btn.is-dim { opacity: 0.72 }`), `UXA-N7` (`.search-snippet` `line-height: 1.6; padding-block: 1px`, `.vi-tip` `line-height: 1.55`), `UXA-N8` (`modalOpener.isConnected` fallback + `inert` on `.site-header` and `#mainStage`), `UXA-N9` (removed redundant `role="group"` on `.cloze-grid`), `UXA-N11` (responsive `.stats-row`), `UXA-N13` (removed redundant `aria-live` on freshly inserted `.feedback-panel`).
- **Deferred (optional future polish):**
  - **`UXA-N2`:** Move focus to card heading (`tabindex="-1"`) when `mount.replaceChildren(...)` replaces an active button inside `mount` (prevents focus dropping to `<body>` for Tab+Enter users).
  - **`UXA-N10`:** Surface disabled Cloze `Easy` reason in text/`aria-description` for touch/SR users (currently in `title` tooltip).
  - **`UXA-N12`:** Document that Sprint Briefing auto-shows `.vi-box` on `new` words even in `VI: Tap` mode (intentional FSI/CIA first-exposure briefing).

---

## 5. Checks Executed
1. **Python WCAG 2.1 Contrast & Hue Re-Audit** (`styles.css`, `index.html`, `app.js`): Verified `0` purple/violet hues, `0` dark theme parity diffs, all required text/border pairs passing Light & Dark (`>= 4.5:1` text, `>= 3.0:1` UI boundaries).
2. **Static DOM / ARIA / ID / Mobile Re-Audit** (Python + `node --check app.js`): Verified `UXA-B1..B12`, inline SVG favicon, `viewport-fit=cover`, `safe-area-inset-*`, `0` hardcoded duplicate panel IDs, `NODE_SYNTAX_OK`.
3. **Google Fonts Subset Check** (`curl` CSS2 header grep): Verified `/* vietnamese */` subsets for `Fraunces`, `JetBrains Mono`, and `Plus Jakarta Sans`.
4. **Live Browser QA Report Integration** (`#48`, `http://localhost:8123` Desktop `1280×800` & Mobile `375×812`, Light/Dark): Confirmed `0` JS errors, `0` horizontal overflow, `0` clipped buttons, `0` undersized touch targets; both minor visual items (`favicon.ico` 404, search tag padding) fixed & verified.
5. **Enrichments Read-Only Spot-Check** (`enrichments.js`): `1,263` entries, `44` `cleanImg: true` (`0` missing `sceneCaption`), `1,255` entries with stacked Vietnamese diacritics, `1` non-ASCII headword (`blasé`).
