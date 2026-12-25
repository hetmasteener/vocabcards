# Cognitive Science & SLA Research Report: Acquiring Advanced (C1/C2, GRE-Level) Vocabulary via Flashcards

**Author:** `@scholar-research`  
**Date:** December 25, 2026  
**Target Product:** [`vocabcards`](file:///home/antigravity/hetmasteener/vocabcards/index.html) (1,263-word static web flashcard deck)  
**Scope:** Peer-reviewed cognitive psychology and Second Language Acquisition (SLA) synthesis translated into testable product requirements.

---

## Executive Summary

A direct audit of `vocabcards` reveals a classic **high-fluency-illusion, low-retrieval-yield** baseline: passive flip cards, binary `Know it / Still learning` buttons that *permanently remove* supposedly known cards from the review queue, noisy raw WordNet/Webster 1913 definitions, two unhighlighted italic example sentences, and 1,262 illustrations with burned-in `UPPERCASE` word banners (including 214 legacy square `800×800` assets and 2 corrupt 0-byte `.png` files).

Synthesizing peer-reviewed meta-analyses and foundational experiments across four pillars yields four unambiguous conclusions for C1/C2 and GRE-level vocabulary acquisition:

1. **Retrieval + Optimal Spacing Dominate Passive Flipping:** Testing outperforms restudy after a delay by roughly **0.50–0.74 SD** (Rowland, 2014; Adesope et al., 2017), and spacing outperforms massing for **90%** of flashcard learners—even though **72%** *wrongly feel* massing worked better (Kornell, 2009). Replacing permanent binary dropping with **FSRS-6** scheduling cuts prediction error (`log loss`) by **44%** vs. Anki's SM-2 (`0.3456` vs. `0.616`) and **52%** vs. original SM-2 (`0.722`) on ~350M reviews.
2. ***Evaluation* Beats *Search* and Passive Reading:** Across **42 studies (`N = 4,628`)**, Yanagisawa & Webb (2021, 2022) demonstrated that *Evaluation* (comparing meanings, choosing the right word in context, or generating a sentence) accounts for the largest share of task-induced vocabulary learning, followed by *Need*, whereas *Search* alone has **no statistically reliable effect**. Flashcards must pivot from passive reveal to **contextual cloze selection** and **near-synonym discrimination** (with optional sentence generation).
3. **Burned-In `UPPERCASE` Text & Surreal/Garbled Art Actively Harm Retention:** Under Mayer's Coherence (`d = 0.86`) and Redundancy (`d = 0.86`) principles and seductive-details meta-analyses (Rey, 2012: **seductive illustrations** cause `d = 0.95` retention and `d = 0.83` transfer penalties), baking large `word.upper()` banners into images causes *cue leakage* on recall tasks and *extraneous visual redundancy* on reveal. For abstract C1/C2 vocabulary, **text-free 16:9 situational cause-and-effect vignettes** outperform both surreal metaphors and arbitrary keyword puns (van Hell & Mahn, 1997; Wang & Thomas, 1995).
4. **Diagnostic Contexts, Target Highlighting & Collocation Chunks Multiply Depth:** In Webb (2008), learners encountering words in *more informative* contexts scored **10× higher on meaning recall** (`1.31` vs. `0.13` out of 10) and **55% higher on meaning recognition** (`6.77` vs. `4.38`) than learners meeting equally frequent *uninformative* contexts (`η² = .29`). Pairing **post-inference definitions** (Elgort et al., 2020) with **typographically highlighted collocation frames** (Boers et al., 2017; Vu & Peters, 2022) builds both receptive meaning and productive phrasing.

---

## 0. Verified Baseline Audit of `vocabcards`

All baseline figures below were measured directly against the repository at `/home/antigravity/hetmasteener/vocabcards`.

| Layer | File / Path | Verified Current State | Primary SLA / Cognitive Failure Mode |
| :--- | :--- | :--- | :--- |
| **Word List** | [`words.txt`](file:///home/antigravity/hetmasteener/vocabcards/words.txt) / [`definitions.js`](file:///home/antigravity/hetmasteener/vocabcards/definitions.js) | **1,263** entries (100% key parity with `sentences.js`). Includes non-lemmatized forms: **87** ending in `-ed`, **27** in `-ing`, **13** in `-ly`, **12** probable `-s` plurals/3sg forms (e.g., `admonished`, `ameliorated`, `circumvents`, `progenitors`), plus typo `meterological`. | Fragmented lemma/POS representations; conflates base meaning with inflectional morphology. |
| **Definitions** | [`fetch_definitions.py`](file:///home/antigravity/hetmasteener/vocabcards/fetch_definitions.py) → [`definitions.js`](file:///home/antigravity/hetmasteener/vocabcards/definitions.js) | Raw `dict -d wn` / fallback parses: **20 empty** definitions (e.g., `blasé`, `burgeoning`, `complicit`, `solipsistic`, `vituperated`), **477** with `; ;` artifacts, **168** with empty `[ant: ]` markup, **35** truncated Webster's 1913 entries (e.g., `Admonish \Ad*mon"ish\, v. t. [imp. & p. p.`), **2** unclosed parentheses (e.g., `accretion`). | Extraneous parsing noise violates Coherence Principle; archaic/truncated glosses fail to give accurate sense boundaries, register, or POS. |
| **Interaction & Scheduling** | [`index.html`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L302-L491) | Single-mode passive front→back flip (`Space`). Binary `Know it` / `Still learning` buttons (`localStorage` key `vocab_known`). Clicking `Know it` adds the word to `known` and **splices it out** of the `learning` queue (`L476–L478`). No timestamps, no review log, no forgetting curve, no active quiz. | Zero retrieval grading; permanent card retirement triggers Kornell & Bjork's (2008) premature-drop penalty; zero spacing engine. |
| **Example Sentences** | [`sentences.js`](file:///home/antigravity/hetmasteener/vocabcards/sentences.js) / [`index.html`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L198-L214) | **2 sentences** per word (**1,263 / 1,263** coverage). Rendered inside `innerHTML` as plain italic `#9d93b8` text wrapped in straight quotes (`L418`). Zero bolding/highlighting, zero collocation annotation, zero cloze mode. | Weak typographical salience; passive exposure lacks *Evaluation* load; raw `innerHTML` risks formatting defects. |
| **Images** | [`generate_images.py`](file:///home/antigravity/hetmasteener/vocabcards/generate_images.py#L55-L85) / `images/` | **1,262 files (`128.72 MB`)**: **1,260 `.webp`** + **2 corrupt 0-byte `.png`** (`lurid.png`, `macabre.png`), plus **`risque.webp` missing** (3 words fall back to CSS gradient). Dimensions: **214** square `800×800` legacy images, `595` at `704×384`, `412` at `800×436`, `19` at `800×446`, `16` at `688×384`, `4` outliers (`800×395`, `800×1192`, `720×352`, `416×624`). `overlay_word()` composites a dark `0.18×H` bottom band with `word.upper()` in `DejaVuSans-Bold` at `0.10×H` font size. | Cue leakage + Redundancy violation (`word.upper()` repeats `.back-word`); `object-fit: cover` inside `380×200` (`1.9:1`, `index.html:155`) aggressively crops `800×800` square assets (~30% top/bottom loss); legacy hallucinated text creates destructive seductive details. |
| **Audio** | [`index.html`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L464-L470) | Single-rate Web Speech API (`en-US`) pronouncing the isolated headword only. No sentence audio, no slow playback, no IPA transcription. | Incomplete phonological encoding; misses prosody and collocational stress. |

---

## Pillar 1: Retrieval Practice, Testing Effect & Spaced Repetition

### 1.1 The Testing Effect: Why Passive Flipping Fails After 48 Hours

**Roediger & Karpicke (2006)** (*Psychological Science*, 17(3), 249–255; DOI: `10.1111/j.1467-9280.2006.01693.x`) demonstrated the signature **retention-interval inversion** between passive restudy and active retrieval:

* **Experiment 1 (`N = 120`, prose passages):** Learners either studied twice (`SS`) or studied once and took one free-recall test without feedback (`ST`).
  * At **5 minutes**: Restudy (`SS`) led (**81%** vs. **75%**).
  * At **2 days**: Ranking inverted (**68%** `ST` vs. **54%** `SS`).
  * At **1 week**: Testing widened the lead (**56%** `ST` vs. **42%** `SS`).
* **Experiment 2 (`N = 180`, 4 equal-duration periods):** Learners completed `SSSS` (4 reads, averaging 14.2 complete readings), `SSST` (3 reads + 1 test), or `STTT` (1 read + 3 tests, averaging 3.4 readings).
  * At **5 minutes**: `SSSS` **83%** > `SSST` **78%** > `STTT` **71%**.
  * At **1 week**: `STTT` **61%** > `SSST` **56%** > `SSSS` **40%**.
  * Proportional forgetting over 1 week: `SSSS` lost **52%**, `SSST` lost **28%**, and `STTT` lost only **14%**.

**Karpicke & Roediger (2008)** (*Science*, 319(5865), 966–968; DOI: `10.1126/science.1152408`) isolated **paired-associate vocabulary** (40 Swahili–English pairs) directly mirroring flashcards. Once a pair was recalled once, it was placed in one of four schedules: kept in study+test, kept in test-only, kept in study-only, or dropped completely. At the 1-week final test, **both repeated-testing conditions recalled ~80%** (individual range: 63–95%), whereas **both dropped-from-testing conditions collapsed to 36% and 33%** (range: 10–60%)—even though learners predicted ~50% recall equally across all four conditions. *(Nuance: Soderstrom, Kerr, & Bjork, 2016 replicated the testing advantage while noting restudy contributes modestly once spacing is strictly equalized.)*

Two large meta-analyses confirm generalizability and pin down critical moderators:

| Meta-Analysis | Scope | Overall Effect | Key Product-Relevant Moderators |
| :--- | :--- | :--- | :--- |
| **Rowland (2014)**, *Psychological Bulletin*, 140(6), 1432–1463 (`10.1037/a0037559`) | 61 studies, 159 effect sizes | **`g = 0.50`** (`0.499`) over restudy | **Feedback:** `g = 0.73` with feedback vs. `0.39` without. **Delay:** `g = 0.69` (≥1 day) vs. `0.41` (same day). **Format (high-success/feedback):** free recall `g = 0.81`, cued recall `g = 0.72`, recognition `g = 0.36`. |
| **Adesope, Trevisan, & Sundararajan (2017)**, *Review of Educational Research*, 87(3), 659–701 (`10.3102/0034654316689306`) | 118 articles, 272 independent effect sizes | **`M = 0.74`** (`SD = 0.74`) across non-testing controls | Well-constructed **multiple-choice** practice (`g = 0.70`) can rival or exceed short-answer (`g = 0.48`) when distractors are competitive (consistent with Smith & Karpicke, 2014). |

**Direct takeaway for `vocabcards`:** A learner who flips a card without committing to an answer first is running `SSSS`—not `STTT`. And a learner who fails a hard GRE word **without corrective feedback** gains almost nothing (Rowland, 2014).

### 1.2 The Spacing Effect & Metacognitive Drop-Card Trap

**Cepeda et al. (2006)** (*Psychological Bulletin*, 132(3), 354–380; DOI: `10.1037/0033-2909.132.3.354`) synthesized **839 assessments** across **317 experiments** in **184 articles**. In the direct massed-vs-spaced subset (**271 comparisons**, **14,811 participants**), equal-time **spaced practice achieved 47.3% final recall vs. 36.7% for massed practice** (`t(540) = 6.6, p < .001`); only **12 of 271** comparisons showed zero or negative benefit. Critically, the optimal inter-study interval (ISI) **scales with the target retention interval (RI)**—confirmed experimentally by **Cepeda et al. (2008)** (`N = 1,354`), where optimal ISI shifted from ~**43%** of a 7-day delay to ~**8%** of a 350-day delay, boosting final recall by **64%** vs. no gap.

Subsequent meta-analyses strengthen this for active flashcards:
* **Latimier, Peyre, & Ramus (2021)** (29 studies, 39 effect sizes): Spaced *retrieval* practice outperformed massed retrieval by **`g = 0.74`** (whereas strictly expanding vs. equal intervals showed minimal difference overall, `g = 0.034`).
* **Nakata (2015)** (*Studies in Second Language Acquisition*, 37/38 online Dec 2015; `N = 128` L2 English learners): First L2 vocabulary study to detect a **small but statistically significant edge for expanding over equal spacing**, though introducing spacing itself produced the much larger effect size.
* **Mawson & Kang (2025)** (22 classroom reports, 31 effect sizes, 3,000+ students): Distributed practice beat massed practice in real classrooms (**`d = 0.54`**).

Most crucially for `vocabcards`'s current UI, two Nate Kornell studies explain why self-regulated learners *destroy their own retention*:
* **Kornell (2009)** (*Applied Cognitive Psychology*, 23(9), 1297–1317; DOI: `10.1002/acp.1537`): Three web-based experiments using **GRE-type word pairs**. In Experiment 2 (4 days, 20 pairs), studying one large spaced stack yielded **54%** Day-5 recall vs. **34%** for cramming the day before and **21%** for four small massed stacks of 5. Across all three experiments, **spacing beat massing for 90% of participants—yet after Session 1, 72% believed massing had been more effective.**
* **Kornell & Bjork (2008)** (*Memory*, 16(2), 125–136; DOI: `10.1080/09658210701763899`): Across four flashcard experiments, allowing learners to *drop* cards they thought they knew caused **"small but consistently negative effects on learning."** Learners dropped cards prematurely (often after a single correct recall) due to overconfident Judgments of Learning (JOLs). **This is precisely what `vocabcards`'s `Know it` button currently implements (`index.html:472–479`).**

### 1.3 FSRS-6 vs. SM-2 Scheduling

Modern adaptive scheduling replaces SM-2's heuristic ease-factor ladder (Woźniak, 1987/1990) with a probabilistic **DSR (Difficulty–Stability–Retrievability)** memory model introduced by **Ye, Su, & Cao (2022)** (*Proceedings of ACM SIGKDD '22*, MaiMemo 220M-row dataset; SSP-MMC improved scheduling efficiency by **12.6%**) and extended in **Su, Ye, Nie, Cao, & Chen (2023)** (*IEEE Transactions on Knowledge and Data Engineering*, 35(10), 10085–10097; DOI: `10.1109/TKDE.2023.3251721`; **64% error reduction** in recall prediction and **17% cost reduction** vs. baselines).

**FSRS-6** (integrated into Anki 25.07; 21 parameters, pure TypeScript reference `ts-fsrs`) models forgetting as a power law rather than an exponential:

$$R(t, S) = \left(1 + \text{FACTOR} \cdot \frac{t}{S}\right)^{-w_{20}}, \quad \text{where } \text{FACTOR} = 0.9^{-1/w_{20}} - 1$$

Here `S` is **stability** (days until recall probability `R` falls from 100% to 90%), `D ∈ [1, 10]` is **difficulty**, and `w20` (default `0.1542`) parameterizes the curve shape. Crucially, FSRS-6 directly encodes the spacing effect: **a successful recall at lower `R` yields a larger stability gain** than reviewing too early.

**Open Benchmark Performance** (`open-spaced-repetition/srs-benchmark`, **9,999 Anki collections**, **349,923,850** non-same-day reviews, August 2025 table—last table including SM-2):

| Algorithm | Log Loss ↓ | RMSE (bins) ↓ | AUC ↑ | FSRS-6 Superiority (per collection) |
| :--- | :---: | :---: | :---: | :---: |
| **FSRS-6** (21 params, fitted) | **0.3456** | **0.0653** | **0.7051** | — |
| **FSRS-6** (published defaults — zero cold start) | **0.3661** | **0.0927** | **0.6956** | — |
| HLR (Duolingo; Settles & Meeder, 2016) | 0.469 | 0.128 | 0.637 | — |
| Anki Default SM-2 | 0.616 | 0.1724 | 0.6133 | **99.5%** (recency-weighted FSRS-6 wins) |
| Original SM-2 | 0.722 | 0.2031 | 0.6026 | **99.6%** (prior 20k-user benchmark) |

*(Caveat: SM-2 does not natively output probabilities, so its Log Loss partly reflects interval-to-probability conversion; **AUC** is conversion-independent and still shows a decisive ~+0.09–0.10 margin. Independent production validation by Taalhammer, 2026 across 164,894 real learner reviews confirmed **AUC 0.749 vs. 0.604** for SM-2. In FSRS project simulations, FSRS achieves **20–30% fewer reviews** at equal 90% retention—and zero-backend static apps like `vocabcards` can ship `FSRS-6` default weights immediately with **zero warm-up data**.)*

**Desired Retention vs. Workload (`ts-fsrs` 10,000-card simulation, 20 new/day for 500 days):**

| Desired Retention | Reviews / Day (days 401–500) | Failed Review Share | Workload Multiplier (vs. 90%) | Next Interval (`S = 40d`) |
| :---: | :---: | :---: | :---: | :---: |
| 80% | 93 | 19.9% | 0.63× | 133 d |
| 85% | 122 | 15.1% | 0.79× | 76 d |
| **90% (default)** | **157** | **10.9%** | **1.00×** | **40 d** |
| 93% | 193 | 8.5% | 1.23× | 25 d |
| 95% | 229 | 6.8% | 1.48× | 16 d |
| 97% | 316 | 4.7% | 2.02× | 9 d |

> **Recommendation:** Default `vocabcards` to **90% desired retention**, with an optional **Exam Sprint (93–95%)** preset for learners with an imminent GRE/IELTS date, rather than allowing raw massed cramming.

### 1.4 Why 4-Button Grading (`Again / Hard / Good / Easy`) Outperforms Binary `Know / Learning` — and Its Empirical Caveat

There is a crucial distinction often blurred in edtech marketing:

1. **vs. `vocabcards`'s current binary (`Know it` = permanently drop, `Still learning` = keep):** 4-button FSRS-6 massively outperforms it because **no card is ever permanently retired**, and the four ordinal responses map directly to distinct DSR state transitions:
   * **Initial Stability defaults (`FSRS-6`):** `Again` (`w0 = 0.212 d` ≈ 5h / same-day relearn), `Hard` (`w1 = 1.293 d`), `Good` (`w2 = 2.307 d`), `Easy` (`w3 = 8.296 d`).
   * **Difficulty Update:** $\Delta D = -w_6(G - 3)$ (default `w6 = 3.019`). Grading `Easy` (`G = 4`) immediately distinguishes **already-known C1/C2 words** (e.g., `adequate`, `accumulate`, `absolute`) and rockets them out to ~8 days without losing verification, while `Hard` (`G = 2`) flags *hesitant, fragile retrieval* (keeps intervals short and boosts `D`), and `Again` (`G = 1`) preserves residual stability (`S' = min(F, S·e^(w17·w18))`) instead of SM-2's naive reset to 1 day.
2. **vs. FSRS-backed binary (`Again / Good` only) — Empirical Caveat:** Community analyses on the `open-spaced-repetition` / Anki dataset (2023–2024) found **inconclusive accuracy advantages** for 4 buttons over 2 buttons *when users grade inconsistently*. Specifically, Anki's FSRS documentation explicitly warns: *"One habit breaks FSRS: pressing `Hard` when you actually forgot. FSRS treats `Hard` as a pass."*
   * **Design Solution for `vocabcards`:** Default to **4-button FSRS-6 grading WITH behavioral guardrails**:
     1. Objective anchors displayed under each button (`Again: Forgot/Wrong`, `Hard: Slow/Partial`, `Good: Correct`, `Easy: Instant`).
     2. **Quiz-gated locking** in Cloze/MCQ modes: a wrong answer automatically locks/highlights `Again` (cannot tap `Hard` to dodge a lapse), and response latency hints distinguish `Easy` (<2.5s correct) vs. `Good` vs. `Hard` (>8s correct or hint-assisted).
     3. Optional **Simple 2-button (`Again / Good`)** toggle in settings for learners wanting lower decision fatigue—still powered by full FSRS-6 DSR state under the hood.

---

## Pillar 2: Involvement Load Hypothesis (ILH) & ILH Plus

### 2.1 Theoretical Foundation: Laufer & Hulstijn (2001)

**Laufer & Hulstijn (2001)** (*Applied Linguistics*, 22(1), 1–26; DOI: `10.1093/applin/22.1.1`) operationalized Craik & Lockhart's depth-of-processing concept into three observable task factors:

* **Need (motivational, 0–2):** `0` = target word not needed; `1` = *moderate* (externally imposed by task/app); `2` = *strong* (self-imposed by learner wanting to express/know a word).
* **Search (cognitive, 0–1):** `0` = form and meaning supplied together; `1` = learner must look up form/meaning via external resource (dictionary, peer, glossary lookup).
* **Evaluation (cognitive, 0–2):** `0` = no comparison required; `1` = *moderate* (comparing word/meaning against a provided context, e.g., **contextual cloze / fill-in-the-blank** with choices); `2` = *strong* (combining word with other words in an **original sentence or composition**).

Total Involvement Load = `Need + Search + Evaluation` (range 0–5).

### 2.2 Meta-Analytic Quantification: Yanagisawa & Webb (2021, 2022)

Two landmark companion papers tested ILH across two decades of empirical SLA literature:

1. **Yanagisawa & Webb (2021)**, *To what extent does the involvement load hypothesis predict incidental L2 vocabulary learning? A meta-analysis.* ***Language Learning***, **71(2), 487–536**.
   * **Sample:** **42 empirical studies** (30 journal articles, 4 master's theses, 3 book chapters, 2 dissertations, 2 conference papers, 1 bulletin), **`N = 4,628` learners**, **398 effect sizes** (relative learning gain = proportion of unknown words learned).
   * **Variance Explained by original ILH:**
     * *Immediate posttests:* **29.1%** within-study variance; **15.4%** total variance across studies *(15.0% in preprint abstract)*.
     * *Delayed posttests:* **26.5%** within-study variance; **5.5%** total variance across studies *(5.1% in preprint abstract)*.
   * **Component Hierarchy (the decisive finding):**
     1. **Evaluation** → **Largest positive contribution** to vocabulary learning and delayed retention.
     2. **Need** → **Secondary positive contribution**.
     3. **Search** → **No statistically reliable contribution** to learning.
   * **Key Moderators:** Involvement Load had a **greater impact than time on task**; **test format** (receptive recognition vs. receptive/productive recall) and **encounter frequency** significantly moderated gains.

2. **Yanagisawa & Webb (2022 [online Oct 21, 2021])**, *Involvement Load Hypothesis Plus: Creating an improved predictive model of incidental vocabulary learning.* ***Studies in Second Language Acquisition***, **44(5), 1279–1308** (DOI: `10.1017/S0272263121000577`; Erratum in 44(5), 1502).
   * Analyzed the same **42 studies** using three-level meta-regression and model selection to construct **ILH Plus** *Effectiveness Index* formulas.
   * **Key Structural Upgrades over Original ILH:**
     1. **Unequal component weights** (rejects Laufer & Hulstijn's assumption that `1 pt Search = 1 pt Evaluation`).
     2. **Differentiated Evaluation levels** (building on Zou, 2017: distinguishing *no evaluation* < *moderate cloze selection* < *strong sentence writing* < *very strong composition writing*).
     3. **Additional empirically motivated predictors:** **frequency** of encounters/retrievals, **mode of activity** (reading/writing vs. listening/speaking/multimodal), **test format**, **test day** (forgetting decay), and **number of target words** (divided attention—fewer words per sprint = more processing per word!).

> **Note on Exact Regression Weights & Task-Time Trade-Off:** Because the full tables of Yanagisawa & Webb (2022) were behind a truncation boundary during retrieval, exact regression coefficients (`b`) are intentionally omitted here rather than estimated. Crucially, the **qualitative + variance ranking is verified verbatim** from Cambridge Core and ResearchGate abstracts. Equally important is **Folse (2006)** (cited in Yanagisawa & Webb, 2022): when learners have *limited time*, **three quick cloze retrievals (`moderate evaluation × 3`) beat one slow original sentence-writing task (`strong evaluation × 1`)**. Therefore, `vocabcards` should NOT force essay-writing on every review card—it should use **fast, high-frequency contextual evaluation** as the core loop, with sentence generation as an *optional* `Deep Practice / Leech` mode!

### 2.3 ILH Scoring: Current `vocabcards` vs. Redesigned Task Ladder

| Interaction Mode | Need | Search | Evaluation | Retrieval? | ILH Plus Verdict |
| :--- | :---: | :---: | :---: | :---: | :--- |
| **Current `vocabcards`:** See word → Flip → Read def + 2 italic sentences | 1 (task) | 0 (given) | **0** | None / covert | **Baseline Floor.** Zero comparative judgment; rapid fluency illusion. |
| **Search-only Lookup:** Prompt learner to click out to dictionary | 1 | 1 | 0 | Low | **Trap.** Search contributes ≈ 0 reliable variance (Yanagisawa & Webb, 2021). |
| **Tier 1 (New/Learning):** Scene-gated **Diagnostic Cloze MCQ** (blank target word in sentence; 4 same-POS distractors) | 1 | 0 | **1 (Moderate)** | Active (forced choice + feedback) | **Core High-ROI Loop.** Scales fast (4–8s/card), enables multiple spaced repetitions (Folse, 2006). |
| **Tier 2 (Consolidating):** **Contrastive Near-Synonym Pair** (pick between 2 close words, e.g., `abstemious` vs. `parsimonious`, `abject` vs. `abhorrent`) | 1 | 0 | **1+ (High-precision)** | Active discriminative | Sharpens semantic boundaries & register—directly targets C1/C2 nuance. |
| **Tier 3 (Optional / Leeches):** **1-Sentence Micro-Production** ("Write 1 sentence using **abeyance** about a project or policy" + self-check rubric) | **2** (if personal) | 0 | **2 (Strong)** | Productive recall | Highest per-encounter depth (Zou, 2017); best reserved for *hard/leech* cards to protect daily throughput. |

---

## Pillar 3: Dual Coding Theory, Keyword Method & Mayer's Multimedia Principles

### 3.1 Dual Coding Theory & The Abstract-Word Problem

**Paivio (1986)** (*Mental Representations: A Dual Coding Approach*, Oxford University Press) and **Clark & Paivio (1991)** (*Educational Psychology Review*, 3(3), 149–210; DOI: `10.1007/BF01320076`; updated in **Sadoski & Paivio, 2013**, 2nd ed.) propose two functionally independent yet interconnected symbolic subsystems:
* The **verbal system** (`logogens`): sequential linguistic tokens, orthography, phonology, definitions.
* The **nonverbal/imagery system** (`imagens`): synchronous visual, spatial, and episodic representations.

Cross-channel **referential connections** create additive memory traces (two retrieval routes instead of one). Crucially, DCT explains the **concreteness effect**: concrete nouns (*cathedral*, *avalanche*) readily trigger `imagens`, whereas **abstract C1/C2 words** (*abeyance*, *abnegate*, *solipsistic*, *eurytopic*, *ameliorate*) lack a single physical referent and are encoded primarily via verbal associations and **social-situational experience** (cf. Borghi et al., 2018, *Words As Social Tools* theory, PMC6687846).

### 3.2 The Keyword Method: Impressive Short-Term Gains, Critical C1/C2 Limits

**Atkinson & Raugh (1975)** (*Journal of Experimental Psychology: Human Learning and Memory*, 1(2), 126–133) taught 52 undergraduates **120 Russian words** over 3 days. On Day 4:
* **Keyword method group:** **72%** correct recall.
* **Control group (own strategy):** **46%** correct recall (**+26 percentage points**; persistent advantage 6 weeks later). *(Preceded by Raugh & Atkinson, 1974: 60 Spanish words, **88%** vs. **28%**.)*

However, **two peer-reviewed boundary conditions disqualify arbitrary keyword puns/surreal art as the *default* visual strategy for `vocabcards`'s 1,263 advanced English words**:

1. **Fragility Over Time Without Re-Testing — Wang & Thomas (1995)** (*Journal of Educational Psychology*, 87(3), 468–475; DOI: `10.1037/0022-0663.87.3.468`): Across three experiments (including obscure English words), the keyword mnemonic beat semantic-context learning immediately—**but after just 2 days, performance *reversed*, with semantic-context learning yielding higher delayed recall.** Keyword links require repeated testing to survive.
2. **Expertise Reversal & Retrieval Slowdown — van Hell & Mahn (1997)** (*Language Learning*, 47(3), 507–546): Among **experienced** foreign-language learners (Exp. 1, Dutch learners of Spanish), **direct rehearsal outperformed keyword mnemonics**; among inexperienced learners, accuracy tied while keyword learners suffered **slower retrieval reaction times**. Crucially, **meaningfully related cues beat semantically unrelated cues**.

> **Synthesis:** For advanced learners targeting C1/C2/GRE fluency, images must NOT be bizarre phonetic puns or surreal abstract montages—they must depict **meaningfully grounded, concrete situational cause-and-effect micro-stories** that link directly to the word's real-world usage schema!

### 3.3 Mayer's Cognitive Theory of Multimedia Learning (CTML) & Seductive Details

**Mayer (2020)** (*Multimedia Learning*, 3rd ed., Cambridge University Press), **Mayer & Fiorella (2014)** (*Cambridge Handbook of Multimedia Learning*, 2nd ed.), and **Fiorella & Mayer (2021)** (*Cambridge Handbook*, 3rd ed.) quantify the massive cost of extraneous processing across controlled experiments:

| CTML Principle | Positive Tests | Median Effect Size (`d` / `g`) | Source | Relevance to `vocabcards` |
| :--- | :---: | :---: | :--- | :--- |
| **Temporal Contiguity** | 9 / 9 (8 / 8) | **`d = 1.22`** (`1.31` in 2021) | Mayer & Fiorella (2014); Mayer (2021) | Show image + caption + optional audio *simultaneously* on reveal. |
| **Spatial Contiguity** | 22 / 22 (9 / 9) | **`d = 1.10`** (`0.82` in 2021) | Mayer & Fiorella (2014); Mayer (2021) | Keep crisp 1-line scene caption directly adjacent to (below, *not* stamped over) the image. |
| **Personalization** | 13 / 15 | **`d = 1.00`** | Mayer (2021) | Conversational, natural example sentences & concise UI microcopy outperform robotic WordNet jargon. |
| **Coherence** | **23 / 23** | **`d = 0.86`** | Mayer & Fiorella (2014) | **Strip** `[ant: ]`, `; ;`, Webster phonetics, hallucinated text, and decorative clutter. |
| **Redundancy** | **16 / 16** | **`d = 0.86`** | Mayer & Fiorella (2014) | Do **not** duplicate the headword in giant `UPPERCASE` inside the image *plus* `.back-word` below it *(see boundary note below)*. |
| **Signaling (Cueing)** | 24 / 28 | **`d = 0.41`** (`g+ = 0.53` ret. / `0.33` trans.) | Mayer & Fiorella (2014); **Schneider et al. (2018)**, *Educ. Res. Rev.*, 103 studies, `N = 12,201` | Highlight target word + collocate frame in example sentences & POS/valence badge. |

*(Boundary note on Redundancy: Strict redundancy harm occurs most strongly during **concurrent, system-paced narration + verbatim on-screen text**; learner-paced L2 cards benefit from concise printed text paired with **on-demand** audio rather than forced autoplay reading verbatim paragraphs. See Moreno & Mayer, 2002; Adesope & Nesbit, 2012.)*

**Seductive Details Meta-Analyses (Why Bad AI Art Hurts *Measurably*):**
* **Rey (2012)** (*Educational Research Review*, 7(3), 216–237; 39 experimental effects): Adding interesting-but-irrelevant details significantly impaired **retention (`d = 0.30`**, 34 studies, `N = 3,535`, 99% CI [0.20, 0.39]) and **transfer (`d = 0.48`**, 21 studies, `N = 1,634`, 99% CI [0.34, 0.61]). Critically, **seductive *illustrations* were the single most damaging modality**: **`d = 0.95` for retention and `d = 0.83` for transfer** (vs. `0.27` / `0.65` for seductive text)!
* **Sundararajan & Adesope (2020)** (*Educational Psychology Review*, 32(3), 707–734; 58 studies, 68 effect sizes): Confirmed a significant negative effect overall (**`g = −0.33`**), intensifying to **`g = −0.70`** for static/end-placed seductive details.

### 3.4 Forensic Diagnosis: Why `vocabcards`'s Burned-In `UPPERCASE` Labels & Legacy Images Fail

Inspecting [`generate_images.py`](file:///home/antigravity/hetmasteener/vocabcards/generate_images.py#L45-L86) and [`index.html`](file:///home/antigravity/hetmasteener/vocabcards/index.html#L152-L165) exposes **four compounding design defects**:

1. **Cue Leakage (Destroys Visual Retrieval & Cloze Utility):** `overlay_word()` burns `word.upper()` at `10%` of image height into a dark `18%` bottom gradient bar on every image. This permanently **prevents reusing any image as a visual prompt** (e.g., *image → recall word*, *image → select word*, or *cloze + scene hint*). Any appearance of the image instantaneously leaks the exact orthographic target, dropping retrieval effort to zero and erasing the testing effect.
2. **Extraneous Redundancy + ALL-CAPS Readability Penalty:** On the current card back, the learner sees **the exact same word twice within 20 pixels**: giant `UPPERCASE` `ABEYANCE` baked over the photo, and `.back-word` `abeyance` directly underneath. In addition to violating Mayer's Redundancy Principle (`d = 0.86`), ALL-CAPS text removes ascender/descender word-shape cues and slows saccadic recognition. Worse, for the **214 legacy `800×800` square images**, `index.html`'s `height: 200px; object-fit: cover` (`380×200`, `1.9:1` aspect ratio) slices off ~24% top and ~24% bottom—frequently chopping the burned-in label in half or slicing off heads/actions!
3. **Garbled Hallucinated Text = Worst-Case Seductive Detail:** The legacy 214 square `800×800` assets (and any image where the diffusion model ignored *"No text, no letters"* in `make_prompt()`) contain pseudo-Latin garbled glyphs. Human visual attention reflexively locks onto text-like shapes in images to decode them—creating pure **extraneous load** and **false orthographic interference** with the exact spelling the L2 learner is trying to consolidate. Combined with Rey (2012)'s `d = 0.83–0.95` penalty for irrelevant illustrations, **garbled art is worse than no image at all** (text-only clean cards beat corrupted imagery!).
4. **Abstract/Surreal Art vs. Concrete Situational Cause-and-Effect Micro-Stories:** `make_prompt()` currently asks for *"vivid saturated colors, imaginative scene"* with an 80-char slice of raw WordNet (e.g., for `admonished`: `: Admonish \Ad*mon"ish\, v. t. [imp. & p. p. ; p. pr.`). That yields surreal, decorative artwork with low semantic mapping (Gentner/Rey surface-feature lock-in). Replacing abstract surrealism with a **concrete 3-beat situational cause-and-effect vignette** solves C1/C2 abstractness:
   * *Example — `abeyance` (temporary suspension):* ❌ Surreal floating glowing hourglasses in purple clouds with `"ABEYANCE"` stamped across the bottom. ✅ **Clean 16:9 text-free scene:** A half-built highway overpass paused behind weathered barricades, blueprint rolls collecting dust inside a locked trailer, faded `"2020"` calendar—*actor/object + suspended state + visible consequence* (paired with a clean HTML caption *below* the image: *"Construction paused indefinitely while approvals wait."*).
   * *Example — `ameliorate` (make a bad situation better):* ❌ Neon hands holding a golden orb. ✅ **Clean 16:9 text-free before/after split:** Left shows a cramped flooded alley during heavy rain; right shows the same alley with newly installed drainage grates and dry pavement as residents walk comfortably.
   * *Example — `abnegate` (renounce/give up desire or credit):* ❌ Glowing monk dissolving into golden sparkles. ✅ **Clean 16:9 text-free scene:** A project lead stepping half a pace back to gesture toward her engineering team holding the award trophy in front of the stage microphone.

---

## Pillar 4: Example Sentences, Collocations & Noticing

### 4.1 Lexical Coverage, The Four Strands & Deliberate Word Cards

**Nation (2006)** (*Canadian Modern Language Review*, 63(1), 59–82) established corpus-based lexical thresholds for **98% text coverage** (the level needed for comfortable unassisted comprehension): **8,000–9,000 word families** for written English and **6,000–7,000** for spoken English (vs. ~95% minimal comprehension). Advanced GRE/C1–C2 decks sit precisely in this 5k–9k+ band where **incidental reading alone is too slow** (Webb, Uchihara, & Yanagisawa, 2023 meta-analysis: only **~17%** of unknown words acquired immediately from reading, **~15%** retained).

In **Nation (2013)** (*Learning Vocabulary in Another Language*, 2nd ed., Cambridge University Press), deliberate flashcard study occupies the **Language-Focused Learning strand (25%)** of a balanced **Four Strands** program:
1. **Meaning-focused input** (25%) — listening/reading comprehensible content.
2. **Meaning-focused output** (25%) — speaking/writing.
3. **Language-focused learning** (25%) — deliberate study via spaced cards, word parts, collocations.
4. **Fluency development** (25%) — fast processing of already-known items (no unknown words).

Nation's (2013, Ch. 11) empirical word-card principles directly guide `vocabcards`: **form-meaning active recall**, **spacing**, **part-of-speech + collocation frames**, **word-part/morphological awareness**, and **avoiding presenting semantically identical synonyms/antonyms together *at initial encoding*** (interference!)—save contrastive pairs for **later** review once initial traces stabilize.

### 4.2 Repetition × Context Quality: Webb (2007, 2008)

**Webb (2007)** (*Applied Linguistics*, 28(1), 46–65; DOI: `10.1093/applin/aml048`; `N = 121` Japanese EFL learners) compared **1, 3, 7, and 10 encounters** across **10 tests covering 5 aspects** of lexical knowledge (orthography, syntax, association, grammatical functions, meaning & form — each receptive and productive). Every jump in repetition improved at least one aspect; **10 encounters produced sizeable gains, yet full mastery of all aspects required >10**. In related work (Webb, 2005/2007), **productive recall learning** generated larger gains in orthography, syntax, grammatical functions, and productive meaning than receptive-only learning.

**Webb (2008)** (*Reading in a Foreign Language*, 20(2), 232–245; ERIC `EJ815123`) then held encounters **fixed at 3** and manipulated **context informativeness** (`1 = misleading/zero clues` to `4 = few logical meanings apart from the target`). The **More Informative** group (`n = 26`, contexts rated `1, 2, 3`) crushed the **Less Informative** group (`n = 24`, contexts rated `1, 9, 10`) on the MANOVA (**`F(4,45) = 4.56, p < .01, η² = .29`**):

| Measure (Max = 10) | 1 Enc. (Info #1) | 3 Enc. **Less Info** (#1,9,10) | 3 Enc. **More Info** (#1,2,3) | 7 Enc. (#1–7) | 10 Enc. (#1–10) | Context Effect (`p`, `η²`) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Recall of Form** | 4.96 (1.94) | 5.46 (2.17) | 5.96 (1.89) | 7.19 (1.41) | 7.71 (1.94) | n.s. (repetition-driven) |
| **Recognition of Form** | 6.70 (1.72) | 7.54 (1.96) | 8.00 (1.30) | 8.27 (1.51) | 8.75 (1.03) | n.s. (repetition-driven) |
| **Recall of Meaning** | 0.35 (0.65) | **0.13 (0.34)** | **1.31 (1.81)** | 2.65 (2.77) | 2.88 (2.40) | **`p < .01, η² = .17` (10×)** |
| **Recognition of Meaning** | 5.78 (2.09) | **4.38 (1.74)** | **6.77 (2.45)** | 6.50 (2.10) | 7.58 (2.12) | **`p < .001, η² = .25`** |

*Table adapted from Webb (2008), Tables 2–3 (p. 238–239), combining Webb (2007a) baselines. Control recall of form = 1.35 (1.02).*

**Two remarkable findings jump out:**
1. **Quality drives *meaning*; repetition drives *form*.** Three *informative* sentences produced **10× higher meaning recall** (`1.31` vs. `0.13`) and **outscored 7 mixed sentences on meaning recognition** (`6.77` vs. `6.50`). Conversely, uninformative/misleading sentences (`4.38`) actually performed **worse** than a single informative sentence (`5.78`)!
2. **Definition placement matters (post-inference > pre-preview):** **Elgort, Beliaeva, & Boers (2020)** and eye-tracking follow-up **Elgort et al. (2023)** (*SSLA*, summarized in Cambridge Core 2025 phrasal-verb study) proved that showing **definitions *after* encountering the word in context** produces deeper encoding and superior retention than previewing definitions beforehand (previewing causes shorter reading times and **higher skipping** of the target word in context).
3. **Contextual Diversity beats repetitive domains:** A 2026 *SSLA* study (`N = 124`, high vs. low contextual diversity across genres/topics) found **higher contextual diversity significantly improved delayed meaning recognition**, with stronger benefits for **higher-proficiency learners**—precisely matching `vocabcards`'s C1/C2 audience and validating two *distinct-domain* diagnostic sentences per card rather than two near-identical sentences.

### 4.3 Typographical Salience & The Noticing Hypothesis

**Schmidt (1990)** (*Applied Linguistics*, 11(2), 129–158; DOI: `10.1093/applin/11.2.129`) argued via the **Noticing Hypothesis** that focal awareness (*noticing*) converts linguistic *input* into *intake*. Yet **visual input enhancement (TE)** behaves differently for *grammar* vs. *lexical chunks*:

* **Grammar TE — Lee & Huang (2008)** (*Studies in Second Language Acquisition*, 30(3), 307–331; 16 studies, 20 samples): Typographic enhancement yielded only a small form gain (**`d = 0.22`**) with a small **negative trade-off on meaning processing (`d = −0.26`)**—highlighting can pull attention away from surrounding prose comprehension (also noted in Choi, 2017 for unenhanced passage text).
* **Lexical / Multiword Unit TE — Strong Positive Evidence:**
  * **Peters (2012)** (*Language Learning Journal*, 40(1), 65–79): Bolding + underlining significantly boosted retention of glossed formulaic sequences.
  * **Sonbul & Schmitt (2013)**, **Boers et al. (2017)**, & **Toomer & Elgort (2019)**: Consistently positive TE effects on form recognition and recall of collocations.
  * **Vu & Peters (2022)** (*Studies in Second Language Acquisition*, 9-week longitudinal study, **`N = 100` Vietnamese EFL learners**): **Underlining/TE significantly outperformed both reading-while-listening and reading-only** on delayed collocation form recall; prior vocabulary size and L1 congruency predicted gains.
  * **2024 Replication of Majuddin et al. (2021)** (*Language Teaching*): When learners are **made aware of the vocabulary-learning purpose** beforehand, TE gains appear immediately after a single exposure!

**Design synthesis:** Because `vocabcards` is an **intentional** study tool with **short 1-sentence contexts** (not 1,000-word novels), the passage-comprehension trade-off is minimal while the noticing benefit is maximal. **Highlight the target word AND its immediate collocate frame** on reveal (e.g., `held `**`in abeyance`**; **`abject`** `poverty`; **`abhor`** `an ideology`)—and **never** apply visual enhancement to distractors or leaked stems during active Cloze quizzes (use a crisp blank `________` instead!).

### 4.4 Lexical Chunks, Collocations & Syntagmatic Mastery

Advanced L2 fluency is phraseological, not single-word-atomic:
* **Boers, Eyckmans, Kappel, Stengers, & Demecheleer (2006)** (*Language Teaching Research*; `N = 32`, 22 teaching hours): Directing learner attention to formulaic chunks measurably improved judges' ratings of **perceived oral fluency/proficiency**.
* **Conklin & Schmitt (2008)** (*Applied Linguistics*): Both L1 and L2 speakers process formulaic sequences **significantly faster** than matched non-formulaic phrases.
* **Laufer & Waldman (2011)**: Corpus study across basic, intermediate, and **advanced** L2 writers found learners **persistently underused collocations** and produced deviant verb–noun combinations even at advanced levels.
* **Boers, Demecheleer, Coxhead, & Webb (2014)** & **Nguyen & Webb (2017)**: High **Mutual Information (MI)** collocations and **verb–noun** frames pose elevated L2 difficulty because general-purpose verbs carry low semantic weight relative to nouns—meaning flashcards must explicitly display **2–3 high-MI collocations** alongside the headword (not just raw definitions!).

---

## 5. Concrete, Testable Product Requirements for `vocabcards`

The table below translates every cited finding into falsifiable requirements tailored to `vocabcards`'s **zero-build static HTML/CSS/JS** architecture (`index.html`, `definitions.js`, `sentences.js`, `images/`).

| ID | Priority | Requirement & Current Gap | Research Basis | Concrete Acceptance Criteria (Testable) | Evaluation / A/B Metric |
| :--- | :---: | :--- | :--- | :--- | :--- |
| **REQ-01** | **P0** | **Replace permanent `Know it` / `Still learning` drop-list with `FSRS-6` DSR scheduler** (local-first `localStorage` + JSON export/import). Keep `ts-fsrs`-compatible default 21 weights; desired retention default = `0.90` (selectable `0.85 / 0.90 / 0.93 / 0.95` Exam Sprint). | Cepeda et al. (2006, 2008); Kornell (2009); Kornell & Bjork (2008); Su et al. (2023); `srs-benchmark` (2025) | Zero cards are ever permanently spliced out of review eligibility; every card stores `{S, D, R, due, reps, lapses, last_review, state}`; append-only review log persisted to `localStorage`; due queue sorted by lowest `R` first; JSON backup/restore round-trips 100% lossless. | 7-day & 30-day delayed recall rate (`≥85%` at `r = 0.90`); total reviews per mastered word vs. binary baseline. |
| **REQ-02** | **P0** | **4-Button Graded Recall (`Again / Hard / Good / Easy`) with Guardrails + optional 2-button mode.** Replace `K`/`L` buttons with `1`–`4` hotkeys displaying predicted next interval + operational rubric. Lock/default `Again` on failed quiz attempts. | FSRS-6 DSR (`w0..w3`, `w6`); Anki FSRS manual caveat on `Hard`-on-lapse | Every button shows live computed next-interval (`e.g., 10m / 1.3d / 2.3d / 8.3d`) and concise label (`Forgot / Partial / Recalled / Instant`); wrong Cloze submission disables `Hard/Easy` (allows `Again` or override warning); toggle in Settings switches UI to `Again / Good` without dropping DSR state. | Calibration error (`RMSE-bins` < 0.10 after 200+ reviews); % of lapsed quizzes logged as `Again` = `≥95%`. |
| **REQ-03** | **P0** | **Active Retrieval Gate before Flip (Post-Inference Ordering).** Never show definition or image immediately without learner effort; add 3-tier **Mode Selector**: *Recall Flip* (default for mature), *Diagnostic Cloze* (default for new/learning), *Contrastive Pair* (review). | Roediger & Karpicke (2006); Karpicke & Roediger (2008); Rowland (2014); Elgort et al. (2020) | In *Diagnostic Cloze*, Sentence 1 displays with `________` masking target word (inflection preserved) + 4 shuffled **same-POS** choices; definition/scene reveal only *after* choice or explicit `Reveal` tap (instant corrective feedback on wrong choice showing *why* distractor fails). | Immediate vs. 7-day retention gain (`target +15–20 pp` over passive flip baseline, replicating Roediger & Karpicke). |
| **REQ-04** | **P0** | **Clean & Enrich `definitions.js` (eliminate all raw WordNet/Webster artifacts).** Add structured schema fields: `lemma`, `displayForm`, `pos`, `ipa`, `coreGloss` (≤12 words, plain modern English), `register` (`formal / literary / academic / neutral`), `valence` (`positive / negative / neutral`), `collocations[]` (2–3 high-MI chunks), `confusables[]` (same-POS near-synonyms for **later** contrast). | Mayer Coherence (`d = 0.86`) & Personalization (`d = 1.00`); Nation (2013); Laufer & Waldman (2011) | Automated linter verifies across all **1,263** entries: `0` empty defs (fix 20), `0` `; ;` (fix 477), `0` `[ant:` (fix 168), `0` `\...` Webster markup (fix 35), `0` unclosed parens (fix 2), typo `meterological` → `meteorological` resolved; `lemma` mapped for all 87 `-ed`, 27 `-ing`, 13 `-ly`, 12 `-s` forms. | Automated schema CI script exits `0`; learner-rated definition clarity ≥ 4.5/5. |
| **REQ-05** | **P0** | **Purge Burned-In `UPPERCASE` Labels & Replace 214 Legacy `800×800` + 3 Broken Images.** Update `generate_images.py` to remove `overlay_word()` completely, lock aspect ratio to **`16:9`**, fix `lurid`, `macabre`, `risque`, and ban embedded text via QA check. | Mayer Redundancy (`d = 0.86`) & Coherence (`d = 0.86`); Rey (2012) seductive illustration penalty (`d = 0.83–0.95`) | `0` images with `width === height` (replace 214 square `800×800`); `0` corrupt/missing `.webp` (fix 3); OCR check flags `0` images containing >2 letters of the target word; CSS container uses `aspect-ratio: 16 / 9; object-fit: cover` so zero focal cropping occurs. | Visual QA pass rate `100%` on 214 legacy replacements; OCR cue-leak rate `0%`; image weight kept `< 90 MB` (WebP q80). |
| **REQ-06** | **P1** | **Situational Cause-and-Effect Visual Prompt Standard (16:9).** Replace *"imaginative scene, vivid saturated colors"* with a concrete **3-beat micro-story** prompt (Actor/Setting → Action/Conflict → Visible Consequence) + crisp HTML `sceneCaption` (≤10 words) directly **below** the image. Optional `Visual Hint` mode during Cloze (safe *only* once text labels are gone!). | Paivio (1986); Wang & Thomas (1995); van Hell & Mahn (1997); Mayer Spatial Contiguity (`d = 0.82–1.10`) | Every regenerated image passes a 3-point rubric: (a) concrete physical actors/objects, (b) depicts exact causal sense (no surreal/purple orbs), (c) zero baked text; caption rendered as HTML `<figcaption>` touching bottom edge of image (`gap ≤ 6px`). | Blind rater test: can an independent reader infer the word's *polarity + general sense* from image + blanked sentence ≥ 70% of the time? |
| **REQ-07** | **P1** | **Typographical Salience & Collocation Highlighting on Reveal.** Replace raw `innerHTML` italic quotes in `index.html:418` with safe DOM rendering highlighting **target word** (bold + high-contrast accent) and **collocate partner** (subtle underline), while keeping surrounding text neutral. | Schmidt (1990); Peters (2012); Boers et al. (2017); Vu & Peters (2022) | `textContent` / safe span builder (`0` raw `innerHTML` injection); target word matches regex including inflections (`abhor(?:red|ring|s)?`); collocate frame styled distinctly without distracting neon saturation; **highlighting suppressed inside active Cloze blanks**. | Collocation form-recall posttest after 2 weeks vs. unhighlighted italic baseline. |
| **REQ-08** | **P1** | **Diagnostic, Contextually Diverse Example Sentences (Webb 3–4 Rating).** Audit all 2,526 sentences in `sentences.js` against Webb's (2008) 4-point informativeness rubric; upgrade any rating `1–2` ("uninformative/opaque") sentence to rating `3–4` (diagnostic cause/contrast/consequence clue) spanning **2 distinct domains/genres** per word. | Webb (2008) (`η² = .29`, 10× meaning recall); 2026 SSLA contextual diversity (`N = 124`) | 100% of cards have 2 sentences in **different domains**, each containing a diagnostic clue (definition-in-action, contrast, or consequence) with 95–98% surrounding vocabulary at ≤5k frequency (no circular obscure words explaining obscure words!). | LLM/human audit: mean Webb informativeness score ≥ `3.3 / 4.0`; `0` sentences rated `1`. |
| **REQ-09** | **P1** | **Contrastive Near-Synonym Disambiguation Mode (Post-Initial-Encoding Only).** Use `confusables[]` metadata to unlock *Contrastive Evaluation* cards **only after** a card reaches `reps ≥ 2` and `S ≥ 3d`, preventing initial semantic interference. | Yanagisawa & Webb (2021, 2022) *Evaluation*; Nation (2013) anti-interference rule | New words (`reps < 2`) never appear side-by-side with near-synonyms; mature/consolidating words surface 2-option contextual discrimination prompts (e.g., choosing `acerbic` vs. `acrimonious` vs. `acidulous` in nuanced sentences). | Accuracy on subtle near-synonym delayed transfer quiz. |
| **REQ-10** | **P1** | **Audio-Orthographic Loop (Headword + Sentence, 1.0× & 0.75×) + IPA.** Expand `speak()` beyond isolated headword to offer sentence playback and slow-rate shadowing (`rate = 0.75`) triggered **on-demand** (no forced autoplay overlapping reading). | Mayer Temporal Contiguity (`d = 1.22–1.31`) + Redundancy boundary; Nation (2013) spoken form | Clicking `S` or audio icon plays headword (`1.0×`); `Shift+S` / snail icon plays `0.75×`; speaker icon beside each sentence reads that full sentence; IPA badge visible on reveal; zero unexpected autoplay sound on flip. | Self-reported pronunciation confidence & shadowing completion rate. |
| **REQ-11** | **P2** | **Optional "Micro-Output" Strong-Evaluation Prompt (Leeches & Opt-In).** When a card hits `lapses ≥ 3` (leech) or user toggles *Write Sentence*, prompt a 1-sentence original composition using the target word + collocate, graded against a concise checklist (correct POS? collocation? diagnostic clue?). | Laufer & Hulstijn (2001) Strong Eval = 2; Zou (2017); Folse (2006) time-efficiency balance | Triggers automatically only for leeches (non-blocking `Skip` available) so daily review pace stays <10s/card for standard reviews; saved learner sentences persist locally in `localStorage` as personal episodic cues (Strong Need = 2). | Recovery rate of leech cards (subsequent 7-day `Good/Easy` rate) vs. repeated re-flipping. |
| **REQ-12** | **P2** | **Session Micro-Pacing & Target-Word Budget (10-Word Sprint).** Introduce focused **10-new-word daily cap** (configurable `5 / 10 / 15 / 20`) + separate `Due Reviews` queue so learners never drown in massed 1,263-card stacks. Show a brief **metacognitive tip** on first run explaining *why* spaced difficulty beats cramming. | Yanagisawa & Webb (2022) `num_target_words`; Kornell (2009) 72% illusion; Nation (2013) Four Strands | Default session = `Due Reviews (up to 40)` + `New Sprint (10 words)`; end-of-session summary shows `Reviewed`, `Retention %`, and `Next Due Tomorrow`—plus explicit note: *"Hard spacing today builds 2× memory next week."* | Day-7 / Day-30 user return rate; average session duration `6–12 min`. |

---

## 6. Concrete Before / After Card Transformations (Real `vocabcards` Words)

| Word (from repo) | Current `vocabcards` Baseline (Actual Repo Content) | Research-Aligned Target Card |
| :--- | :--- | :--- |
| **`admonished`** | **Def:** `Admonish \Ad*mon"ish\, v. t. [imp. & p. p. ; p. pr.` *(broken Webster 1913!)*<br>**Image:** Burned-in `ADMONISHED` banner<br>**Front:** Just `admonished` + flip | **Lemma:** `admonish` (shown inflected: `admonished`, *v. past/pp*) · `/ədˈmɒnɪʃ/` · `negative · formal`<br>**Core gloss:** Warn or scold someone firmly yet constructively.<br>**Collocations:** `admonished` *for reckless spending* · `sternly admonish`<br>**Cloze (Front):** *"The chair ________ the committee for leaking draft findings before the vote."* (`[admonished / lauded / abated / corroborated]`)<br>**Image (16:9, NO TEXT):** Coach quietly pulling a player aside near the sidelines, pointing sternly to a playbook tablet while the player looks chastened.<br>**Caption:** *A firm private warning to correct course.* |
| **`abeyance`** | **Def:** Raw WordNet gloss<br>**Image:** Burned-in `ABEYANCE` banner<br>**Sentence:** Unhighlighted italic quote | **Headword:** `abeyance` · *n.* · `/əˈbeɪəns/` · `neutral · formal/legal`<br>**Core gloss:** A state of temporary pause or suspension.<br>**Collocations:** **`held in abeyance`** · **`fall into abeyance`**<br>**Sentence (highlighted post-reveal):** *"The highway expansion was **`held in abeyance`** for six years while impact studies sat incomplete."*<br>**Image (16:9, NO TEXT):** Half-built bridge behind barricades with dust-covered blueprints on a trailer desk.<br>**Contrast (later, `reps ≥ 2`):** `abeyance` (paused, may resume) vs. `abolition` (permanently ended). |
| **`ameliorated`** | **Def:** `Ameliorate \A*mel"io*rate\, v. t. [imp. & p. p.` *(broken!)*<br>**Binary buttons:** `Know it` (drops card forever) / `Still learning` | **Lemma:** `ameliorate` (`ameliorated`, *v.*) · `/əˈmiːliəreɪt/` · `positive · formal/academic`<br>**Core gloss:** Make a bad or painful situation noticeably better.<br>**Collocations:** `ameliorate` *living conditions* · `ameliorate` *the effects of*<br>**4-Button FSRS-6:** `1 Again (10m)` · `2 Hard (1.3d)` · `3 Good (2.3d)` · `4 Easy (8.3d)`<br>**Image (16:9, NO TEXT):** Before/after split of a flooded alley upgraded with new drainage grates and dry stone paving. |
| **`circumvents`** | **Def:** `""` *(completely empty!)* | **Lemma:** `circumvent` (`circumvents`, *v. 3sg*) · `/ˌsɜːrkəmˈvɛnt/` · `negative/neutral · formal`<br>**Core gloss:** Find a clever way around a rule, obstacle, or restriction.<br>**Collocations:** `circumvent` *regulations* · `circumvent` *the approval process*<br>**Cloze Distractors (same POS, varied valence):** `circumvents / enforces / simplifies / suspends`. |

---

## 7. Methodological Limitations & Open Questions

* **Incidental vs. Intentional Transfer:** Both Laufer & Hulstijn (2001) and Yanagisawa & Webb (2021, 2022) formally restrict ILH/ILH Plus predictions to *incidental* learning. Applying *Evaluation > Need > Search* to *deliberate* flashcard apps is an empirically grounded extrapolation consistent with retrieval-practice research (Rowland, 2014), but exact task weights inside deliberate SRS should be validated with `vocabcards`'s own review logs.
* **L1–L2 Specific Moderators:** This report addresses universal cognitive/SLA mechanisms; Vietnamese-specific L1 glossing, *Hán-Việt* cognate bridging, morphological transfer pitfalls, and dual global/Vietnamese example-sentence schema design are addressed separately in [`docs/research/03_vietnamese_learner_insights.md`](file:///home/antigravity/hetmasteener/vocabcards/docs/research/03_vietnamese_learner_insights.md).
* **Cross-Card Memory Interference in FSRS:** FSRS-6 assumes cards are independent memories. Studying inflectional variants, `confusables`, or collocation pairs partially violates independence—meaning FSRS-6 predictions will be *slightly conservative* (learners remember slightly more than predicted; Taalhammer, 2026), reinforcing that `desired_retention = 0.90` is safe and should not be pushed above `0.95`.
* **Exact Regression Coefficients:** For Yanagisawa & Webb (2022), publisher-page truncation prevented verifying the exact decimal regression weights in the ILH Plus formula tables; all claims here rely strictly on verified abstract, introduction, and methodological text.

---

## References

1. Adesope, O. O., Trevisan, D. A., & Sundararajan, N. (2017). Rethinking the use of tests: A meta-analysis of practice testing. *Review of Educational Research*, 87(3), 659–701. https://doi.org/10.3102/0034654316689306
2. Atkinson, R. C., & Raugh, M. R. (1975). An application of the mnemonic keyword method to the acquisition of a Russian vocabulary. *Journal of Experimental Psychology: Human Learning and Memory*, 1(2), 126–133.
3. Boers, F., Demecheleer, M., Coxhead, A., & Webb, S. (2014). Gauging the effects of exercises on verb–noun collocations. *Language Teaching Research*, 18(1), 54–74. *(Quoted in Cambridge Core SSLA 2021 review of collocation uptake.)*
4. Boers, F., Eyckmans, J., Kappel, J., Stengers, H., & Demecheleer, M. (2006). Formulaic sequences and perceived oral proficiency: Putting a Lexical Approach to the test. *Language Teaching Research*, 10(3), 245–261.
5. Boers, F., Demecheleer, M., He, L., Deconinck, J., Stengers, H., & Eyckmans, J. (2017). Typographic enhancement of multiword units in L2 reading. *Applied Linguistics* / cited in *SSLA* (2025) contextual learning review.
6. Cepeda, N. J., Pashler, H., Vul, E., Wixted, J. T., & Rohrer, D. (2006). Distributed practice in verbal recall tasks: A review and quantitative synthesis. *Psychological Bulletin*, 132(3), 354–380. https://doi.org/10.1037/0033-2909.132.3.354
7. Cepeda, N. J., Vul, E., Rohrer, D., Wixted, J. T., & Pashler, H. (2008). Spacing effects in learning: A temporal ridgeline of optimal retention. *Psychological Science*, 19(11), 1095–1102. *(Statistics confirmed via studycardsai & Taalhammer reviews.)*
8. Choi, S. (2017). Processing and learning of enhanced English collocations: An eye-movement study. *Language Teaching Research*, 21(3), 403–426. *(Trade-off effect confirmed via Cambridge Core SSLA 2025 review.)*
9. Clark, J. M., & Paivio, A. (1991). Dual coding theory and education. *Educational Psychology Review*, 3(3), 149–210. https://doi.org/10.1007/BF01320076
10. Conklin, K., & Schmitt, N. (2008). Formulaic sequences: Are they processed more quickly than nonformulaic language by native and nonnative speakers? *Applied Linguistics*, 29(1), 72–89.
11. Elgort, I., Beliaeva, N., & Boers, F. (2020). Contextual word learning in the first and second language: Definition placement effects. *(Summarized in Cambridge Core SSLA 2025 phrasal-verb study; follow-up eye-tracking Elgort, van de Wetering, Arrow, & Beyersmann, 2023.)*
12. Folse, K. S. (2006). The effect of type of written exercise on L2 vocabulary retention. *TESOL Quarterly*, 40(2), 273–293. *(Cited in Yanagisawa & Webb, 2022.)*
13. Karpicke, J. D., & Roediger, H. L., III. (2008). The critical importance of retrieval for learning. *Science*, 319(5865), 966–968. https://doi.org/10.1126/science.1152408
14. Kornell, N. (2009). Optimising learning using flashcards: Spacing is more effective than cramming. *Applied Cognitive Psychology*, 23(9), 1297–1317. https://doi.org/10.1002/acp.1537
15. Kornell, N., & Bjork, R. A. (2008). Optimising self-regulated study: The benefits—and costs—of dropping flashcards. *Memory*, 16(2), 125–136. https://doi.org/10.1080/09658210701763899
16. Latimier, A., Peyre, H., & Ramus, F. (2021). A meta-analytic review of the benefit of spacing out retrieval practice episodes on retention. *Educational Psychology Review*, 33, 959–987.
17. Laufer, B., & Hulstijn, J. (2001). Incidental vocabulary acquisition in a second language: The construct of task-induced involvement. *Applied Linguistics*, 22(1), 1–26. https://doi.org/10.1093/applin/22.1.1
18. Laufer, B., & Waldman, T. (2011). Verb–noun collocations in second language writing: A corpus analysis of learners' English. *Language Learning*, 61(2), 647–672.
19. Lee, S.-K., & Huang, H.-T. (2008). Visual input enhancement and grammar learning: A meta-analytic review. *Studies in Second Language Acquisition*, 30(3), 307–331.
20. Mayer, R. E. (2020). *Multimedia Learning* (3rd ed.). Cambridge University Press. *(2021 Handbook summary via UNH Teaching & Learning Resource Hub.)*
21. Mayer, R. E., & Fiorella, L. (2014). Principles for reducing extraneous processing in multimedia learning: Coherence, signaling, redundancy, spatial contiguity, and temporal contiguity principles. In R. E. Mayer (Ed.), *The Cambridge Handbook of Multimedia Learning* (2nd ed.). Cambridge University Press. https://doi.org/10.1017/CBO9781139547369.015
22. Nakata, T. (2015). Effects of expanding and equal spacing on second language vocabulary learning: Does gradually increasing spacing increase vocabulary learning? *Studies in Second Language Acquisition*, 37(4), 677–711.
23. Nation, I. S. P. (2006). How large a vocabulary is needed for reading and listening? *Canadian Modern Language Review*, 63(1), 59–82. https://doi.org/10.3138/cmlr.63.1.59
24. Nation, I. S. P. (2013). *Learning Vocabulary in Another Language* (2nd ed.). Cambridge University Press.
25. Nguyen, T. M. H., & Webb, S. (2017). Examining second language receptive knowledge of collocation and factors that affect learning. *Language Teaching Research*, 21(3), 298–320.
26. Open Spaced Repetition (`open-spaced-repetition/srs-benchmark`). (2025). *SRS Benchmark (9,999 Anki collections, ~350M non-same-day reviews, August 2025 README snapshot).* Documented in Memly (2026), Taalhammer (2026), and StudyCardsAI (2026).
27. Paivio, A. (1986). *Mental Representations: A Dual Coding Approach*. Oxford University Press.
28. Peters, E. (2012). Learning German formulaic sequences: The effect of two attention-drawing techniques. *Language Learning Journal*, 40(1), 65–79.
29. Rey, G. D. (2012). A review of research and a meta-analysis of the seductive detail effect. *Educational Research Review*, 7(3), 216–237. https://doi.org/10.1016/j.edurev.2012.05.003
30. Roediger, H. L., III, & Karpicke, J. D. (2006). Test-enhanced learning: Taking memory tests improves long-term retention. *Psychological Science*, 17(3), 249–255. https://doi.org/10.1111/j.1467-9280.2006.01693.x
31. Rowland, C. A. (2014). The effect of testing versus restudy on retention: A meta-analytic review of the testing effect. *Psychological Bulletin*, 140(6), 1432–1463. https://doi.org/10.1037/a0037559
32. Sadoski, M., & Paivio, A. (2013). *Imagery and Text: A Dual Coding Theory of Reading and Writing* (2nd ed.). Routledge.
33. Schmidt, R. (1990). The role of consciousness in second language learning. *Applied Linguistics*, 11(2), 129–158. https://doi.org/10.1093/applin/11.2.129
34. Schneider, S., Beege, M., Nebel, S., & Rey, G. D. (2018). A meta-analysis of how signaling affects learning with media. *Educational Research Review*, 23, 1–24.
35. Settles, B., & Meeder, B. (2016). A trainable spaced repetition model for language learning. *Proceedings of ACL 2016*, 1848–1858. *(Referenced via Taalhammer & SRS Benchmark summaries.)*
36. Su, J., Ye, J., Nie, L., Cao, Y., & Chen, Y. (2023). Optimizing spaced repetition schedule by capturing the dynamics of memory. *IEEE Transactions on Knowledge and Data Engineering*, 35(10), 10085–10097. https://doi.org/10.1109/TKDE.2023.3251721
37. Sundararajan, N., & Adesope, O. O. (2020). Keep it coherent: A meta-analysis of the seductive details effect. *Educational Psychology Review*, 32(3), 707–734.
38. van Hell, J. G., & Mahn, A. C. (1997). Keyword mnemonics versus rote rehearsal: Learning concrete and abstract foreign words by experienced and inexperienced learners. *Language Learning*, 47(3), 507–546.
39. Vu, D. V., & Peters, E. (2022). Incidental learning of collocations from meaningful input: A longitudinal study into three reading modes and factors that affect learning. *Studies in Second Language Acquisition*, 44(3), 685–707.
40. Wang, A. Y., & Thomas, M. H. (1995). Effect of keywords on long-term retention: Help or hindrance? *Journal of Educational Psychology*, 87(3), 468–475. https://doi.org/10.1037/0022-0663.87.3.468
41. Webb, S. (2007). The effects of repetition on vocabulary knowledge. *Applied Linguistics*, 28(1), 46–65. https://doi.org/10.1093/applin/aml048
42. Webb, S. (2008). The effects of context on incidental vocabulary learning. *Reading in a Foreign Language*, 20(2), 232–245. https://files.eric.ed.gov/fulltext/EJ815123.pdf
43. Webb, S., Uchihara, T., & Yanagisawa, A. (2023). How effective is second language incidental vocabulary learning? A meta-analysis. *Language Teaching*, 56(2), 161–180.
44. Yanagisawa, A., & Webb, S. (2021). To what extent does the involvement load hypothesis predict incidental L2 vocabulary learning? A meta-analysis. *Language Learning*, 71(2), 487–536.
45. Yanagisawa, A., & Webb, S. (2022 [online Oct 2021]). Involvement Load Hypothesis Plus: Creating an improved predictive model of incidental vocabulary learning. *Studies in Second Language Acquisition*, 44(5), 1279–1308. https://doi.org/10.1017/S0272263121000577 *(Erratum: 44(5), 1502.)*
46. Ye, J., Su, J., & Cao, Y. (2022). A stochastic shortest path algorithm for optimizing spaced repetition scheduling. *Proceedings of the 28th ACM SIGKDD Conference on Knowledge Discovery and Data Mining (KDD '22)*.
