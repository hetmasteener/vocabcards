# UX, UXR, Copy & WCAG 2.1 AA Review — vocabcards v2.1

- **Reviewer:** `ux-review-v2` (Principal UX, UXR & WCAG 2.1 AA Reviewer)
- **Scope:** `index.html`, `styles.css`, `app.js`, `data/themes.json`, `README.md` + Live Browser QA (`1280×800` Desktop & `375×812` Mobile, Light & Dark)
- **Automated Validation:** `python3 tests/validate_vocab.py --full` — **PASS** (`1,263 words`, `46 clean images`, `0 errors`, `17` pre-existing cross-POS synonym warnings); `node --check app.js` — **PASS**; Live browser QA — **0 JS console errors, 0 `/favicon.ico` 404s, 0 document-level horizontal overflow**.
- **Status:** **`VERDICT: LGTM`** (All 5 blocking issues `UX2-B1`..`UX2-B5` and all 5 non-blocking polishes `UX2-N1`..`UX2-N5` verified resolved across Round 2 re-check).

---

## 1. Summary

`vocabcards` v2.1 delivers a calm, self-explanatory, WCAG 2.1 AA-compliant study experience across desktop and mobile:

- **2-bar calm shell & visual hierarchy:** Desktop (`1280×800`) consolidates branding, 4 mode tabs (`Cards`, `Context Quiz`, `10-Word Sprint`, `About`), and compact utility icons into a single calm bar. On mobile (`375×812`), branding and compact `44×44` icon buttons stay cleanly on Row 1 while all 4 tabs fit unclipped on Row 2 (`~306px` inside `351px`). Confusing header clutter (`VI: Tap`, `0-day · 2 rest left`) is completely removed; the streak pill (`🔥 Nd`) appears only once `streak > 0` and deep-links to `About#aboutProgress`.
- **Collapsed `Deck options ▾` tray:** Secondary deck controls (`Word order`, `Shuffle`, `New Art 46`) stay tucked away by default while surfacing an active pill (`Deck options · New Art`) whenever `New Art` is filtered.
- **Plain-English copy & zero banned jargon:** Verified statically and live across all 4 tabs, Settings, toasts, and `README.md` prose — zero occurrences of `CIA`, `FSI/CIA`, `Briefing`, `Field Manual`, `synforms`, `dispersed`, `R: 100%`, `non-graduating`, `escape hatch`, or `Cloze MCQ`, plus plain-English cleanup of rare migration/backup/reset notices (`UX2-N2`).
- **Card-back hierarchy & audio trim:** Card backs flow naturally (`Visual → Headword & Definition → Global & Everyday Vietnam Examples → Vietnamese Meaning → Common phrase & Synonyms`), audio controls are trimmed from 6 to 4 (`Listen` + `Slow` on headword, 1 `Listen` per sentence with `Shift+click` slow), and the duplicate Card Front footer button is gone (`Show Front` appears only on Card Back).
- **Clear Vietnamese meaning controls & multi-language cultural theme architecture:** `Show Vietnamese meaning · [V]` / `Hide Vietnamese meaning · [V]` + `Always show` / `On tap` toggles work with immediate visual feedback across Cards, Context Quiz feedback, and Sprint Word Preview. Settings → `Cultural Theme` cleanly switches between `Vietnamese (Active)` and `English only (Global)` (disabling the VI dropdown with clear guidance and updating search labels), while `Hindi (Coming soon)` and `Chinese (Coming soon)` planned options align with `data/themes.json` without confusion.
- **WCAG 2.1 AA & engineering integrity:** 48/48 text contrast pairs (`>= 4.5:1`), `.img-tag` worst-case overlay (`6.98:1`), and 22/22 non-text UI component pairs (`>= 3.0:1`) pass across both Warm Paper Light and Warm Obsidian Dark themes with zero purple/violet hues, zero `innerHTML`/inline handlers, full ARIA disclosure & tablist semantics (`ArrowLeft`/`ArrowRight`/`Home`/`End`), IME `isComposing` protection, `>=44px` mobile touch targets, `1rem` inputs, and `prefers-reduced-motion` compliance.

---

## 2. UX / UXR Checklist

| # | Area | Verdict | Verification Evidence |
| :--- | :--- | :--- | :--- |
| 1 | **Above-the-fold Calmness & Visual Hierarchy** | **PASS** | Single-row desktop header (`index.html:22-82`), single-row mobile brand+icons (`styles.css:2084-2097, 2130-2141`), all 4 tabs fit unclipped on `375px` (`styles.css:2105-2113, 2143-2147`), header `🔍` hidden while inline search is visible (`app.js:3618-3623`), collapsed `Deck options ▾` (`index.html:108-127`), `VI: Tap` & `0-day · 2 rest left` removed, card-back audio trimmed 6 → 4 (`app.js:2297-2298, 2352-2358`), duplicate Card Front footer `Show Answer` removed (`app.js:2161-2168`). |
| 2 | **Self-Explanatory Copy & Zero Jargon** | **PASS** | 0 banned terms across `index.html`, `styles.css`, `app.js`, live browser DOM, and `README.md` prose (`app.js:927` has only an internal comment; `README.md:21` preserves the existing research file link). SRS badges read `New`, `Learning`, `Due today`, `Next in Nd`, `Mastered`; Context Quiz uses `Context Quiz · X / Y` and `Vietnamese hint · [Shift+V]` (`Caps at Hard`); Sprint uses `Word Preview`, `New Word`, and `Quick retry X/2 (practice round)`. Rare backup/migration notices also converted to plain English (`UX2-N2`). |
| 3 | **Vietnamese Meaning Controls & Cultural Themes** | **PASS** | `VI: Tap` header pill removed. `Show Vietnamese meaning · [V]` / `Hide Vietnamese meaning · [V]` + `Always show` / `On tap` toggles work with immediate collapse across Cards, Context Quiz, and Sprint (`app.js:1968-1975, 2000-2006`). Switching Settings → Cultural Theme to `English only (Global)` suppresses Vietnamese UI/hints/search tags, updates `#searchInputLabel`, disables the VI dropdown with a clear explanation (`app.js:3746-3756`), and prefers Global examples first (`app.js:2438-2440`). `Hindi (Coming soon)` / `Chinese (Coming soon)` disabled options (`index.html:184-185`) and `data/themes.json` planned packs are tasteful and non-confusing. |
| 4 | **Dedicated `About` Page (`#tabAbout` / `#panelAbout`)** | **PASS** | Calm 680px editorial layout (`app.js:3260-3453`) clearly explains `Cards`, `Context Quiz`, and `10-Word Sprint` with working 1-click launch buttons, distinguishes `Everyday Vietnam Examples` vs `Tiếng Việt & Từ Hán-Việt` vs upcoming Hindi/Chinese packs (live active pill + `Open Theme Settings` CTA), displays live streak/rest-day/mastered counters, dynamic artwork status (`46 of 1,263`), and the full `<dl>` Keyboard Shortcuts table (removed from Settings). Keyboard `ArrowLeft`/`ArrowRight`/`Home`/`End` navigates all 4 tabs cleanly without colliding with Card arrow navigation (`e.defaultPrevented` guard). Streak pill & Sprint `How streaks work` deep-link to `About#aboutProgress` with `prefers-reduced-motion` awareness (`app.js:3448-3450`). |
| 5 | **WCAG 2.1 AA & Engineering Integrity** | **PASS** | 48/48 text & 22/22 non-text contrast pairs PASS in Light & Dark; 0 purple/violet hexes; `tablist`/`tab`/`tabpanel` valid; `aria-expanded` & `aria-controls` verified on `#deckOptionsBtn`, `#searchToggleBtn`, `#searchInput`, and `.vi-reveal-btn`; `lang="vi"` on Vietnamese labels/gloss/tips; `1rem` inputs; `>=44px` mobile touch targets; `:focus-visible` & `prefers-reduced-motion` intact; 0 `innerHTML`/inline handlers; IME `e.isComposing`/`keyCode === 229` guarded; `validate_vocab.py --full` PASS (0 errors); live QA 0 console errors & 0 document overflow. |

---

## 3. WCAG 2.1 AA Contrast & Accessibility Audit

Computed programmatically from `:root`, `:root[data-theme="dark"]`, and `@media (prefers-color-scheme: dark)` in `styles.css` (explicit dark and media-query dark palettes verified 100% identical).

### 3.1 Text Contrast (WCAG 1.4.3 AA — Required `>= 4.5:1`)

| Token Pair | Usage | Light Ratio | Dark Ratio | Result |
| :--- | :--- | :---: | :---: | :---: |
| `--ink` / `--bg-canvas` | Body text on canvas | `16.12:1` | `15.80:1` | PASS |
| `--ink` / `--bg-surface` | Card text on surface | `17.43:1` | `13.91:1` | PASS |
| `--ink` / `--bg-inset` | Inset text / sentences | `14.78:1` | `12.39:1` | PASS |
| `--ink` / `--bg-elevated` | Search popover text | `17.43:1` | `12.89:1` | PASS |
| `--ink-muted` / `--bg-canvas` | Muted text on canvas | `6.94:1` | `7.19:1` | PASS |
| `--ink-muted` / `--bg-surface` | Muted text on surface | `7.50:1` | `6.33:1` | PASS |
| `--ink-muted` / `--bg-inset` | Muted text on inset | `6.36:1` | `5.64:1` | PASS |
| `--ink-muted` / `--bg-elevated` | Popover snippets | `7.50:1` | `5.87:1` | PASS |
| `--bg-surface` / `--ink` | Active pill / Toast / Skip link | `17.43:1` | `13.91:1` | PASS |
| `--accent-ink` / `--bg-canvas` | Active mode tab | `6.65:1` | `9.12:1` | PASS |
| `--accent-ink` / `--bg-surface` | Accent text on surface | `7.19:1` | `8.02:1` | PASS |
| `--accent-ink` / `--accent-soft` | Collocation / Match tag / Active theme pill | `6.36:1` | `7.60:1` | PASS |
| `--accent-on-solid` / `--accent` | Primary CTA button text | `5.09:1` | `6.14:1` | PASS |
| `--tone-pos-ink` / `--tone-pos-soft` | Positive badge / Good grade / Correct option | `6.27:1` | `9.23:1` | PASS |
| `--tone-pos-ink` / `--bg-surface` | Feedback ok / Backup status | `7.01:1` | `10.47:1` | PASS |
| `--tone-pos-on-solid` / `--tone-pos` | Correct option key badge | `4.93:1` | `9.43:1` | PASS |
| `--tone-warn-ink` / `--tone-warn-soft` | Due badge / Hard grade / Warning banner | `6.28:1` | `9.82:1` | PASS |
| `--tone-neg-ink` / `--tone-neg-soft` | Negative badge / Again grade / Wrong option | `7.06:1` | `8.12:1` | PASS |
| `--tone-neg-ink` / `--bg-surface` | Danger outline button / Error text | `8.17:1` | `8.41:1` | PASS |
| `--tone-neg-on-solid` / `--tone-neg` | Wrong option key badge | `6.36:1` | `6.55:1` | PASS |
| `--tone-neu-ink` / `--tone-neu-soft` | Neutral badge / Easy grade | `8.95:1` | `9.60:1` | PASS |
| `--hl-ink` / `--hl-bg` | Highlighted target word (`<mark class="hl">`) | `14.50:1` | `10.08:1` | PASS |
| `--ink` / `--tone-neg-soft` | Compare-wrong box text | `15.06:1` | `13.42:1` | PASS |
| `--ink` / `--tone-pos-soft` | Compare-right box text | `15.57:1` | `12.26:1` | PASS |
| `#FFFDF8` / `rgba(24,24,27,0.72)` | `.img-tag` overlay (worst-case over `#FFFFFF`) | `6.98:1` | `6.98:1` | PASS |

### 3.2 Non-Text UI Components & Focus Indicators (WCAG 1.4.11 — Required `>= 3.0:1`)

| Token Pair | Usage | Light Ratio | Dark Ratio | Result |
| :--- | :--- | :---: | :---: | :---: |
| `--border-strong` / `--bg-canvas` | Input / icon / pill borders on canvas | `3.58:1` | `4.06:1` | PASS |
| `--border-strong` / `--bg-surface` | Control borders on surface | `3.87:1` | `3.57:1` | PASS |
| `--border-strong` / `--bg-inset` | Select / `<kbd>` borders on inset | `3.28:1` | `3.18:1` | PASS |
| `--accent` / `--bg-canvas` | Focus ring & active tab indicator on canvas | `4.71:1` | `6.14:1` | PASS |
| `--accent` / `--bg-surface` | Focus ring & active border on surface | `5.09:1` | `5.41:1` | PASS |
| `--accent` / `--bg-inset` | Progress rail fill on inset | `4.32:1` | `4.82:1` | PASS |
| `--tone-pos` / `--bg-surface` | Good grade border / cleared sprint pip | `4.93:1` | `8.30:1` | PASS |
| `--tone-warn` / `--bg-surface` | Hard grade border / queued sprint pip | `4.94:1` | `9.56:1` | PASS |
| `--tone-neg` / `--bg-surface` | Again grade / danger outline border | `6.36:1` | `5.77:1` | PASS |
| `--tone-neu` / `--bg-surface` | Easy grade border | `7.45:1` | `6.22:1` | PASS |

### 3.3 Palette & Static Engineering Checks

- **Zero purple/violet hues:** Confirmed `0` hex codes with HSL hue in `[245°, 325°]` and saturation `> 0.15` across `styles.css`, `index.html`, and `app.js`.
- **DOM/XSS safety:** Zero `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `document.write`, or inline `on*=` attributes.
- **IME composition safety:** `e.isComposing || e.keyCode === 229` guarded in `isIgnoredShortcut()` and `handleGlobalKeydown()`.
- **Mobile ergonomics (`@media (max-width: 600px)`):** `1rem` font-size on `.search-input` and `.setting-select`; `>=44px` `min-height` enforced across interactive controls.
- **Focus & Motion:** Global `:focus-visible` (`2px solid var(--accent)`), `@media (prefers-reduced-motion: reduce)`, JS reduced-motion check on `openAboutProgress()`, and Settings modal `inert` + Tab focus-trap + focus restoration verified.

---

## 4. Blocking Issues Resolution Log (All Fixed & Verified)

| ID | Issue | Status | Verification |
| :--- | :--- | :---: | :--- |
| **`UX2-B1`** | Duplicate `Show Answer` button in Card Front footer `navRow` | **FIXED** | `app.js:2161-2168` renders `Show Front` only when `appState.flipped === true`; Card Front footer now has only `← Previous` and `Next →`. |
| **`UX2-B2`** | Header `#searchToggleBtn` lacked `aria-controls`/`aria-expanded` & toggle-to-close | **FIXED** | `index.html:62` adds `aria-controls="deckToolbar" aria-expanded="false"`; `openQuickSearch()`/`closeQuickSearch()` sync `aria-expanded`; `toggleQuickSearch()` (`app.js:3530-3542`) cleanly closes & clears on second click. |
| **`UX2-B3`** | `On tap` inside Vietnamese box did not collapse box in Context Quiz / Sprint | **FIXED** | Both `On tap` (`app.js:1968-1975`) and `.vi-nudge` `Switch to On tap` (`app.js:2000-2006`) reset `viRevealed`, `clozeViShown`, and `sprint.currentViOpen`. |
| **`UX2-B4`** | Live Mobile `375×812`: 4th tab (`About`) clipped as `"Al"` | **FIXED** | `styles.css:2105-2113, 2143-2147` set `.mode-tabs { width: 100%; justify-content: space-between; gap: 0 }` and `.mode-tab { padding: 8px 6px 10px; font-size: 0.81rem; min-height: 44px }` so all 4 tabs fit cleanly within `351px`. |
| **`UX2-B5`** | Live Mobile `375×812`: Header icons wrapped to extra row & redundant `🔍` on Cards/Quiz | **FIXED** | `index.html:62` & `app.js:3618-3623` hide `#searchToggleBtn` whenever `#deckToolbar` is visible (`flashcard`/`cloze`), and `styles.css:2084-2097, 2130-2141` keep `.brand-group` + `.header-controls` on a single top row with `.mode-nav` on row 2. |

---

## 5. Non-Blocking Polishes Resolution Log (All Adopted & Verified)

| ID | Polish | Status | Verification |
| :--- | :--- | :---: | :--- |
| **`UX2-N1`** | Tablet (`601px–700px`) `.search-results` right-edge clipping | **FIXED** | `styles.css:560-582, 2163-2167` right-anchor `.search-results` above `600px` and full-width anchor on mobile / `.is-search-only`. |
| **`UX2-N2`** | Rare migration/backup/reset notices still said `FSRS-6`/`SRS`/`schema v` | **FIXED** | Verified 0 `SRS`/`FSRS-6`/`schema v` matches across user-facing strings in `app.js`. |
| **`UX2-N3`** | Sprint `Word Preview` keyboard advance (`Enter`/`Space`) | **FIXED** | `app.js:4202-4207` advances Sprint `Word Preview` to `cloze` on `Enter`/`Space`. |
| **`UX2-N4`** | WAI-ARIA `Home`/`End` on tabs & reduced-motion scroll | **FIXED** | `app.js:4245` handles `Home`/`End`; `app.js:3448-3450` checks `prefers-reduced-motion`. |
| **`UX2-N5`** | Sync `#searchInputLabel` sr-only text with `culturalTheme` | **FIXED** | `index.html:98` & `app.js:3577-3582` dynamically omit `"or Vietnamese"` in `English only (Global)` theme. |

---

## 6. Final Sign-Off

- **Blocking Issues Remaining:** `0`
- **Automated Checks:** `node --check app.js` PASS; `python3 tests/validate_vocab.py --full` PASS (`1,263 words`, `46 clean images`, `0 errors`).
- **Final Verdict:** **`VERDICT: LGTM`**
