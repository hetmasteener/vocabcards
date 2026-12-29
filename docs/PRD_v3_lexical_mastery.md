# Product Requirements Document: `vocabcards` v3.0 — Lexical Mastery Beyond Flashcards

| Field | Value |
| :--- | :--- |
| **Product** | `vocabcards` v3.0 — From Active-Recall Flashcard Trainer to Lexical Mastery System |
| **Document Status** | **Draft v1.0 — Strategic Architecture & Product Specification** |
| **Date** | December 28, 2026 |
| **Primary Audience** | Engineering, Curriculum & Linguistics, Visual QA, Product Reviewers |
| **Baseline** | `vocabcards` v2.2 (`main` @ `60ce695` — 1,263 canonical headwords, FSRS-6 21-param DSR, 5 exam decks, multi-language theme packs, neural headword audio, offline PWA) |
| **Related Docs** | [`PRD.md`](./PRD.md) (v2.0 baseline), [`01_cognitive_sla_scholar.md`](./research/01_cognitive_sla_scholar.md), [`02_fsi_dli_cia_rosetta_duolingo.md`](./research/02_fsi_dli_cia_rosetta_duolingo.md), [`03_vietnamese_learner_insights.md`](./research/03_vietnamese_learner_insights.md) |
| **Scope Constraint** | Preserve zero-build static GitHub Pages + offline PWA architecture, `<= 360 KB` gzip / `<= 1.2 MB` raw core boot bundle, and 100% key parity across all 1,263 NFC headwords in `words.txt`. |

---

## 1. Executive Summary — Breaking the "Flashcard Ceiling"

### 1.1 Diagnosis: Why v2.x Still Hits a Hard Ceiling

`vocabcards` v2.2 succeeds at one specific, high-yield slice of vocabulary acquisition — what Paul Nation's **Four Strands** framework classifies as *language-focused deliberate study* (~25% of a healthy learning diet). It delivers published FSRS-6 scheduling, anti-interference interleaving (`Smart Order` and `10-Word Sprint`), neural headword audio, and toggleable L1 scaffolding (*Từ Hán-Việt*, *Tatsama*, and *Chengyu* bridges).

However, honest pedagogical review reveals **five structural walls** that cap learners at *receptive flashcard recognition* rather than *durable, transferable lexical ownership*:

| # | Structural Wall | Concrete Symptom in v2.2 | Cognitive / SLA Consequence |
| :--- | :--- | :--- | :--- |
| **1** | **Instance Memorization ("Frozen-Sentence Trap")** | Every word is locked to 2 static sentences (`s_global` + `s_viet`). | By review #3–4, learners pattern-match the sentence frame (*"the San Jose clinic sentence"*) instead of abstracting the underlying lexical concept across contexts. |
| **2** | **Frequency & Utility Blindness** | Default `Smart Order` mixes high-leverage C1 academic workhorses (`mitigate`, `equivocal`, `pragmatic`, `pervasive`, `tenuous`) equally with ultra-rare GRE relics (`eurytopic`, `abscission`, `juvenescence`, `humbuggery`, `skulduggery`) and assumes every learner starts from zero. | Finite daily FSRS review capacity is burned equally on words seen weekly and words seen twice a decade. |
| **3** | **Receptive–Productive & Register Chasm** | Single-word cloze fills inside pre-built syntax never test Nation's *Constraints on Use* (reflexive grammar like `abase oneself`, collocation fitness, formal vs. conversational register, or error detection). Crucial usage tips are trapped inside `vi_tip` (930/1,263 entries). | Learners recognize a gloss in 2 seconds yet produce unidiomatic sentences (*"my manager abased me"*), misuse literary words in casual prose, or confuse near-synonyms (*discreet* vs. *discrete*). |
| **4** | **Zero Morphological Leverage** | 1,263 entries (including 63 inflected headwords like `condones` and `upbraided`) are studied as isolated facts, leaving ~65–70% transparent Greco-Latin morphology (`ab-` + `base`, `mal-` + `feasance`, `equi-` + `voc-`, `magn-` + `anim-`) unused. | Learners pay a 1× memorization cost per entry instead of unlocking 3–5× generative transfer across related academic word families. |
| **5** | **Closed Deck / Missing Personal *Need*** | Zero mechanism to connect app reviews to articles, books, papers, or conversations the learner actually encounters this week. | Without Laufer & Hulstijn's *Need* factor or external re-activation loops, FSRS only keeps words alive inside the app and decays rapidly once reviews stop. |

### 1.2 v3.0 Vision & The 3-Stage Mastery Progression Ladder

> **Vision:** Evolve `vocabcards` from a very good *spaced-repetition flashcard trainer* into a rare, zero-backend **Lexical Mastery System** that deliberately moves learners from initial form–meaning hooks to unseen-context transfer, grammatical/register precision, morphological generalization, and real-world reading integration.

Instead of treating all 1,263 words with a single flat loop, v3.0 introduces a **3-Stage Mastery Ladder** layered directly atop FSRS-6 stability (`s`) and retrieval evidence:

```mermaid
flowchart LR
    S1["Stage 1: Encoding & Initial Retrieval (s < 7d)"] --> S2["Stage 2: Contextual Transfer & Production (7d <= s < 21d)"]
    S2 --> S3["Stage 3: Precision, Register & Active Mastery (s >= 21d)"]
```

| Stage | Stability Gate | Primary Task Formats | Required Pass Evidence | Badge / State |
| :--- | :--- | :--- | :--- | :--- |
| **Stage 1 — Encoding** | `s < 7d` (or new/relearning) | Dual-code `Cards` (Word → Meaning), Sprint Preview *with* sentence context, 4-choice `Context Quiz` | Unprompted recall or clean first-try recognition | `Learning` / `Review` |
| **Stage 2 — Transfer & Production** | `7d <= s < 21d` | **Unseen transfer contexts** (Pillar 1), `Type` / `Meaning → Word` / `Listen & Type` (disambiguated with meaning cue), card-back morphological breakdown (Pillar 4) | At least 1 clean **unprompted productive** pass (`Type`, `Dictation`, or `Meaning → Word`) on an unseen sentence | `Transferring` (also eligible for existing `Mastered` compatibility once `s >= 21d`) |
| **Stage 3 — Precision & Active Mastery** | `s >= 21d` | **Usage & Register Discrimination Lab** (Pillar 2: spot idiomatic usage among 2 diagnostic traps) + optional 1-sentence micro-output prompt | Passed Stage 2 + at least 1 clean Stage 3 `Usage Lab` pass without hints (`usageLabPassed === true`) | **`Active Mastery`** (distinct from recognition-only review) |

*Backward compatibility:* Existing v2.x `isMastered(card)` records (`state === 'review' && s >= 21 && reps >= 3 && recalledUnprompted === true`) remain valid and display cleanly without wiping learner history; `Active Mastery` is an explicit higher-confidence milestone requiring unseen transfer and usage discrimination.

### 1.3 SLA Evidence Synthesis (Five Pillars)

| Pillar | Empirical SLA Principle | Foundational Research | v3.0 Product Decision |
| :--- | :--- | :--- | :--- |
| **1. Unseen Transfer Contexts** | Words met across *diverse* topics, syntax, and genres build richer, context-independent semantic representations than repeated exposures to the same sentence (contextual diversity effect). | Bolger, Balass, Landen & Perfetti (2008); Nation (2013); Webb (2008) | Curate 3–5 unseen transfer contexts + multi-word mini-passages per word in lazy-loaded `data/v3/transfer_*.json`; never repeat the same prompt on maturing reviews until exhausted. |
| **2. Error-Spotting & Register Lab** | Nation's 9 dimensions of word knowledge place *Collocations* and *Constraints on Use* (register, valency, frequency) alongside meaning. *Evaluation* (judging fit/appropriateness) drives the largest share of Involvement Load gains. | Nation (2013); Yanagisawa & Webb (2021, 2022 — 42 studies, `N = 4,628`); Butler et al. (2008) elaborated feedback | Ship `Usage Lab`: 3-sentence usage judgment (1 idiomatic + 2 diagnostic error distractors) with error-class explanations + universal English `usage_note` decoupled from `vi_tip`. |
| **3. Utility Tiers & Placement** | Vocabulary learning ROI obeys steep Zipfian diminishing returns; testing prior knowledge prevents wasting study time on already-mastered bands while keeping learners in the zone of proximal development. | Nation & Beglar (2007) Vocabulary Size Test; Nation (2013) cost–benefit principle; Kornell (2009) | Partition all 1,263 words into 4 corpus-informed utility tiers (`tiers.json`) + optional 2-minute adaptive placement diagnostic that staggers already-known lower tiers into future FSRS reviews. |
| **4. Morphological Word Families** | Grouping derivations under transparent stems/roots multiplies receptive & productive vocabulary leverage — *after* initial encoding, avoiding early same-root/form interference. | Bauer & Nation (1993); Schmitt (2010); Tinkham (1993/1997) & Laufer (1988) anti-interference | Ship clickable morpheme pills + canonical lemma links (`morphology.json`) on card backs and a **post-acquisition** Root Explorer drawer; strictly forbid same-root clustering on `state === 'new'` queues. |
| **5. Personal Capture & *Need*** | *Need* (encountering an unknown word in authentic reading/listening) strongly boosts encoding strength, and integrating incidental reading with deliberate SRS closes Nation's Four Strands loop. | Laufer & Hulstijn (2001) ILH; Nation (2013) Four Strands | Ship 100% client-side **Passage Scanner** + **`"My Words"` Custom Deck** (`vocab_custom_v3`) + `?capture=` bookmarklet/iOS Shortcut deep link, integrated into FSRS-6 and Context Quiz. |

---

## 2. Pillar 1 — Unseen Transfer Contexts (`data/v3/transfer_contexts_*.json`)

### 2.1 Problem Statement

With only `s_global` and `s_viet`, a learner who reviews `equivocal` or `abstemious` 5 times over 60 days sees the exact same sentence pair repeatedly. Recall becomes **episodic cue-binding** to surrounding words (*"San Jose"*, *"hostile tribunal"*), producing a false sense of mastery that collapses when the word appears in a different syntactic frame or genre.

### 2.2 Product Requirements

1. **Genre-Diverse Context Pool (3–5 contexts per word):**
   - Each headword in Tier 1 & Tier 2 (Phase 3B, ~700 words) and eventually all 1,263 words receives **3–5 unseen single-sentence transfer contexts** across distinct domains:
     - `academic`: research abstract, economics, ecology, sociology, or linguistics prose
     - `journalism`: investigative reporting, policy analysis, science reporting
     - `workplace`: engineering postmortem, legal/compliance memo, product/operations review
     - `narrative`: contemporary fiction, memoir, or natural spoken dialogue
   - At least one context per word uses an **alternate inflection or syntactic slot** (where grammatically natural for the word's primary `pos` — e.g., noun plural, past/participle, adverbial complement, passive vs. active frame) so learners generalize beyond one frozen phrase.
2. **Multi-Word Mini-Passages (Consolidation Reading):**
   - Curate short **2–3 sentence paragraphs (40–70 words)** embedding **2–3 mature words** (`s >= 14d`) from the same tier without semantic-cluster or synform collisions.
   - Surface 1 optional mini-passage at the end of a `10-Word Sprint` or inside a `Transfer Check` card, rewarding real reading comprehension of newly learned words together.
3. **Selection & Non-Repetition Rule:**
   - When `card.reps >= 2 || card.s >= 7` in `Context Quiz` or `10-Word Sprint`, select randomly (deterministically seeded) from transfer context IDs **not yet present** in `card.usedTransferIds[]`.
   - Record the shown context ID in `card.usedTransferIds[]` on graded submission (capped at last 12 IDs to keep storage compact). Only wrap around once all contexts for that word have been seen.
   - During **Stage 1** (`reps < 2 && s < 7d`), continue using `s_global` / `s_viet` (paired cleanly with matching illustrations). On unseen transfer contexts, **hide cultural illustrations pre-answer** so the scene never mismatches the new genre or leaks meaning.
4. **Authoring & Pedagogical Guardrails:**
   - **Affirmative instantiation mandatory:** Zero dual-negated *"refused to X"* / *"instead of X"* examples where the target word does not actually occur.
   - **Webb diagnostic density:** 3–4 natural contextual clues (cause/effect, contrast, appositive, outcome), `12–34` words per sentence, zero meta-definitions, zero tourist clichés.
   - **Exact blanker compatibility:** Every transfer sentence must pass the repo's Unicode `/giu` blanker (`blankSentence`) with zero residual stem leaks and proper `a(n)` masking.

### 2.3 Lazy-Loaded Data Schema

Sharded by tier (`data/v3/transfer_t1.json` .. `transfer_t4.json`) so learners only download the tiers they actually study:

```json
{
  "schemaVersion": 1,
  "tier": 1,
  "contexts": {
    "mitigate": [
      {
        "id": "mit-t1-acad",
        "genre": "academic",
        "text": "Wetland buffer zones along the estuary substantially mitigate peak storm surges during late-autumn cyclones.",
        "formUsed": "mitigate",
        "note": "Verb + abstract harm object (risk, impact, damage, surge)."
      },
      {
        "id": "mit-t1-work",
        "genre": "workplace",
        "text": "Staggered database rollouts mitigated the outage window when a schema migration triggered unexpected lock contention.",
        "formUsed": "mitigated",
        "note": "Past-tense transitive use in engineering postmortem."
      },
      {
        "id": "mit-t1-jour",
        "genre": "journalism",
        "text": "City transit planners added shaded bus transfers to mitigate heat exposure for commuters waiting on concrete arterial roads.",
        "formUsed": "mitigate",
        "note": "Notice 'mitigate' reduces severity; it does not eliminate the problem completely."
      }
    ]
  },
  "passages": [
    {
      "id": "p-001",
      "words": ["mitigate", "tenuous", "pervasive"],
      "genre": "journalism",
      "text": "Auditors warned that pervasive sensor drift had compromised three coastal gauges, leaving the agency's flood forecast on tenuous footing. Until replacement units arrive, emergency coordinators plan to mitigate risk by cross-checking satellite altimetry every six hours."
    }
  ]
}
```

---

## 3. Pillar 2 — Error-Spotting & Register/Collocation Discrimination Lab (`data/v3/usage_lab_*.json`)

### 3.1 Problem Statement

A learner who knows *"abase = lower someone's dignity"* or *"discreet = tactful"* still frequently fails real C1/C2 reading, editing, and writing tasks because they lack **constraints on use** — grammatical frames (reflexivity, prepositions, transitivity), semantic prosody (positive vs. negative typical objects), register boundaries (academic/literary vs. casual), and homophone/synform distinctions.

### 3.2 Product Requirements

#### 3.2.1 Universal English `usage_note` (Decoupled from `vi_tip`)

Right now, high-value grammatical constraints (such as `abase oneself` appearing in `vi_tip`) are invisible to Global, Hindi, Chinese, and VI-hidden users. v3.0 introduces a concise, English-only `usage_note` (`<= 140` chars, optional inside `data/v3/usage_lab_*.json` and rendered directly on the card back for all themes):

- `abase`: *"Usually reflexive ('abase oneself before someone'); formal/literary. Do not confuse with 'abate' or casual 'belittle'."*
- `condones`: *"Base lemma: 'condone' (takes a harmful act/behavior as object, e.g., 'condone fraud' — never 'condone a person')."*
- `discreet`: *"Adjective = tactful/cautious. Homophone of 'discrete' (/dɪˈskriːt/) = separate/distinct."*

#### 3.2.2 Exercise Format A: Usage Judgment ("Spot the Idiomatic Usage")

Presented as a new `Usage Lab` option in the `Context Quiz` **Answer** selector (`Choose · Type · Listen & Type · Usage Lab`) and automatically injected into `10-Word Sprint` for **Stage 3** cards (`s >= 21d`):

- **Prompt:** `"Which sentence uses abase naturally and idiomatically?"` (no gloss, no tone badge, no illustration pre-answer!).
- **Options (3 concise sentences, shuffled deterministically via FNV-1a/Mulberry32):**
  - **1 valid sentence** — idiomatic grammar frame, natural collocation, appropriate register.
  - **2 diagnostic invalid distractors**, each tagged with a distinct error class:
    1. `grammar`: broken valency, missing reflexive, wrong preposition, or POS shift (e.g., *"The committee abased on the new zoning rules before lunch."*).
    2. `collocation`: semantic-prosody or selectional clash (e.g., *"The pastry chef gently abased the croissants with melted butter before baking."*).
    3. `register`: bizarrely incongruent register/tone (e.g., *"Hey, can you grab an encomium receipt from the vending machine?"*).
    4. `confusable`: swaps in the meaning of a look-alike or homophone (e.g., *"After an hour of calm breathing, his anger slowly abased."* — confusing `abase` with `abate`).
- **Post-Answer Elaborated Feedback (Butler et al. 2008):**
  - Highlights why the valid sentence succeeds (frame + collocation + register).
  - Annotates *both* invalid sentences with a compact error-class pill (`Grammar frame`, `Collocation`, `Register`, `Confusable`) and a **1-line correction** showing the natural word/structure that *would* fit.

#### 3.2.3 Exercise Format B: Register & Quick-Fix Check (Optional Variant)

For high-register literary C2 words (`obloquy`, `lachrymose`, `encomium`, `perspicacious`, `sesquipedalian`), show 1 over-formal workplace email or text message and ask the learner to classify it (`Natural here` / `Too formal or literary — better in essays` / `Grammatically off`) and reveal the crisp B2/C1 everyday substitute (e.g., `obloquy` → *harsh public criticism*).

#### 3.2.4 FSRS & Mastery Integration

- Clean first-try pass without hints sets `recalledUnprompted = true`, allows `Easy (4)`, and sets `usageLabPassed = true` — promoting qualifying cards (`s >= 21d` + Stage 2 passed) to **`Active Mastery`**.
- Incorrect pick forces `Again (1)`, logs the error tag (`grammar`/`collocation`/`register`/`confusable`) locally inside `card.usageErrorTags` so future sprints gently prioritize the learner's weak dimension, and re-queues the word in-session.

### 3.3 Lazy-Loaded Data Schema

```json
{
  "schemaVersion": 1,
  "tier": 3,
  "items": {
    "abase": {
      "usageNote": "Usually reflexive ('abase oneself before someone'); formal/literary. Distinct from 'abate' (subside) and casual 'belittle'.",
      "register": "formal/literary",
      "judgment": {
        "valid": {
          "text": "Rather than risk losing his post, the minister chose to abase himself before the hostile committee, repeating a scripted apology.",
          "why": "Uses the canonical reflexive frame 'abase oneself before <authority>' in a formal context involving public humiliation."
        },
        "distractors": [
          {
            "errorType": "confusable",
            "text": "After an hour of quiet rainfall, the floodwater along the embankment slowly began to abase.",
            "why": "Confuses 'abase' (humiliate/degrade) with 'abate' (become less intense or subside)."
          },
          {
            "errorType": "collocation",
            "text": "To keep the release schedule realistic, the product manager abased two minor dashboard features until next quarter.",
            "why": "'Abase' requires dignity or self-respect as its target; for dropping or cutting features, use 'defer' or 'scale back'."
          }
        ]
      }
    }
  }
}
```

### 3.4 Quality Guardrails

Every Usage Lab item MUST be authored or linguistically reviewed so that **distractors are unambiguously wrong** — never subtle borderline choices where a native editor would shrug and say *"well, maybe in 19th-century poetry."* Automated CI verifies exact shape (`1 valid` + `>= 2 distractors`), target word presence in all 3 sentences, valid `errorType` enum, non-empty `why` explanation (`<= 180` chars), and zero duplicate sentences.

---

## 4. Pillar 3 — Adaptive Placement Diagnostic & Frequency/Utility Tiers (`data/v3/tiers.json`)

### 4.1 Problem Statement

The default 1,263-word pool treats every word as equally urgent and every learner as a complete novice. A strong C1 student preparing for IELTS 8.0 or professional writing wastes weeks grinding `mitigate`/`tenuous` they already own — or worse, quits after encountering `eurytopic`, `abscission`, and `juvenescence` in the first hour.

### 4.2 Four Utility & Frequency Tiers

Every entry in `words.txt` is assigned deterministically to exactly one tier combining **corpus frequency bands** (SUBTLEX-US / COCA / BNC academic frequency — stored only as offline build inputs, not shipped raw) with **existing `data/wordlists.json` exam overlap** (`toefl-awl`, `toefl-ibt`, `barrons-gre-333`, `magoosh-gre`, `gregmat-gre`):

| Tier | Name | Target Count | Inclusion Criteria | Example Words | Recommended Role |
| :---: | :--- | :---: | :--- | :--- | :--- |
| **1** | **High-Yield C1 Core** | ~300 | Top academic/professional corpus band OR present in `toefl-awl` / high-frequency `toefl-ibt` | `mitigate`, `pervasive`, `pragmatic`, `equivocal`, `tenuous`, `ambivalence`, `undermine`, `bolster` | Mandatory core; default starting queue |
| **2** | **C1/C2 Intellectual & Exam** | ~400 | Mid-high academic/essay band OR in 2+ GRE decks (`barrons-gre-333`, `magoosh-gre`, `gregmat-gre`) | `abstemious`, `acumen`, `ephemeral`, `magnanimous`, `recalcitrant`, `specious` | Strong ROI for GRE/IELTS 7.5+ & serious reading |
| **3** | **Literary & Advanced GRE** | ~350 | Lower corpus frequency, high GRE/literary payoff | `abase`, `obloquy`, `quixotic`, `lachrymose`, `encomium`, `vindictive` | Optional depth & precision |
| **4** | **Rare / Specialist Curiosities** | ~213 | Ultra-low modern frequency, domain-specific or archaic GRE relics | `eurytopic`, `abscission`, `juvenescence`, `humbuggery`, `skulduggery`, `condign` | Opt-in completionist tier; deprioritized by default |

*Note:* Exam decks (`barrons-gre-333`, `toefl-awl`, etc.) remain intact and selectable in `Deck options ▾`. Utility tiers govern the **default `All Words` order** and can also be filtered directly (`Tier 1`–`Tier 4` chips inside `Deck options`).

### 4.3 2-Minute Adaptive Placement Diagnostic

- **Entry points:** Non-blocking banner/card on first visit (*"Know some of these already? Take a 2-minute placement check"*) + relaunch button in **Settings → Display & Study**. Users can skip immediately and start at Tier 1.
- **Test Design (16–20 items, ~90–120 seconds):**
  - **2-phase adaptive staircase** preventing both boredom and illusion of competence:
    1. **Warm Calibration (6–8 rapid items):** Start at Tier 2. Each item presents a headword with `"I know this well"` / `"Fuzzy or new"`.
    2. **Verification Cloze/Usage Probe (10–12 objective items):** Immediately verify claimed knowledge! Claiming `"I know this well"` at Tier `T` triggers a crisp objective cloze (from `s_global` / transfer context, **4 options including an "Unsure" choice to discourage lucky guessing**) at Tier `T` or `T + 1`.
  - **Scoring State Machine (pure client-side, deterministic, zero backend):**
    - Track estimated ability score `theta` initialized at `2.0` (range `1.0–4.5`).
    - Self-report `"Fuzzy/new"` → `theta -= 0.45`, no penalty shame.
    - Verified objective correct → `theta += 0.55` (step up if `2` consecutive hits at current tier).
    - Verified objective wrong or `"Unsure"` → `theta -= 0.65` (mark tier as frontier).
    - Terminate after `18` items OR when posterior confidence across 2 consecutive tiers stabilizes (`>= 6` verification items answered).
- **Actionable Output (Never Permanently Deletes Words!):**
  - Displays estimated frontier (e.g., *"Strong command of Tier 1 — recommended start: Tier 2 (C1/C2 Intellectual)"*).
  - Primary CTA: **Start at Tier `<k>`** (sets default queue priority).
  - Secondary opt-in checkbox: **"Push likely-known Tier 1..`<k-1>` words out to staggered review (14–35 days)"** — seeds FSRS records with `state = 'review'`, `s = 21`, `d = 4.0`, `reps = 2`, `recalledUnprompted = false`, staggered deterministically via `fnv1a32(word) % 21` days (mirroring the repo's safe v1→v2 migration pattern!) so known words never trigger a Day-1 avalanche *and* are still verified later by spaced review instead of permanently deleted.

### 4.4 Data Schema (`data/v3/tiers.json`)

```json
{
  "schemaVersion": 1,
  "method": "Hybrid frequency band (SUBTLEX/COCA/BNC academic) + exam-list overlap (AWL, TOEFL iBT, Barron's 333, Magoosh, GregMat)",
  "tierMeta": {
    "1": { "label": "Core C1", "short": "T1", "desc": "High-yield academic & professional vocabulary." },
    "2": { "label": "Exam C1/C2", "short": "T2", "desc": "Standard GRE, IELTS 7.5+, and essay vocabulary." },
    "3": { "label": "Literary", "short": "T3", "desc": "Advanced literary and lower-frequency GRE words." },
    "4": { "label": "Rare GRE", "short": "T4", "desc": "Specialist, archaic, and ultra-rare test curiosities." }
  },
  "words": {
    "mitigate": { "tier": 1, "band": "high", "lists": ["toefl-ibt", "magoosh-gre", "gregmat-gre"] },
    "abase": { "tier": 3, "band": "low", "lists": ["barrons-gre-333", "gregmat-gre"] },
    "eurytopic": { "tier": 4, "band": "rare", "lists": [] }
  }
}
```

### 4.5 Tier-Aware `Smart Order`

In `buildSmartOrder(words, seed)`, partition `words` into Tier 1..4 buckets (when `tiers.json` is loaded and the user hasn't picked A–Z), run the existing alphabetic-stride + synform anti-interference ordering *within each tier*, then concatenate `T1 -> T2 -> T3 -> T4`. Thus Day 1 starts with high-utility words (`mitigate`, `pervasive`, `tenuous`) with zero look-alike clustering.

---

## 5. Pillar 4 — Morphological Word Families & Greco-Latin Root Networks (`data/v3/morphology.json`)

### 5.1 Problem Statement

At C1/C2, ~65–70% of English words are transparent Greco-Latin builds (`ab-` + `base`, `mal-` + `feasance`, `equiv-` + `voc-` + `-al`, `magn-` + `anim-` + `-ous`, `circum-` + `vent`). Studying them — and 63 inflected forms like `condones`, `upbraided`, `displacing` — as unrelated strings forfeits massive structural transfer and ignores the exact morpheme-compound logic the app already leverages on the Vietnamese (*Hán-Việt*) side.

### 5.2 Product Requirements

1. **Card-Back Morpheme Breakdown (Progressive, Revealed Post-Flip):**
   - For transparent words, display a crisp `Word Parts` row below Synonyms/Confusables:
     - e.g., `equivocal`: `[equi- "equal"] + [voc- "voice, call"] + [-al "adj."]`
     - e.g., `abase`: `[a- "to, down"] + [base "low (Lat. bassus)"]`
     - e.g., `magnanimous`: `[magn- "great"] + [anim- "mind, spirit"] + [-ous "adj."]`
   - For opaque/native/idiomatic words (e.g., `bungle`, `goosebumps`, `skulduggery`), omit the row completely — **never invent fake folk etymologies**.
2. **Canonical Lemma & Derived Word-Family Chips:**
   - Every one of the **63 inflected headwords** links cleanly to its canonical base lemma (`condones` → `condone`, `upbraided` → `upbraid`, `displacing` → `displace`) and lists 2–4 high-utility derived forms (`n. abasement`, `adj. abased`, `v. equivocate`, `n. equivocation`) so learners internalize the entire family at once while keeping all 1,263 `words.txt` keys untouched.
3. **Post-Acquisition Root Explorer Drawer (Hard Anti-Interference Guardrail):**
   - **Critical SLA constraint (Tinkham 1993/1997; Laufer 1988):** NEVER group same-root words together during *initial* encoding (`state === 'new'`) in `Smart Order` or `10-Word Sprint` — studying `equivocal`, `vociferous`, `revoke`, and `advocate` on Day 1 causes semantic blurring.
   - Instead, clicking any root pill (e.g., `voc- · voice/call`) opens a lightweight **Root Explorer Drawer** showing:
     - Root origin (`Latin vocare / vox — voice, call`),
     - In-deck siblings grouped by learner status (`Seen/Review` vs. `Locked as New — unlock in regular study first` or expandable read-only preview with clear contrast definitions),
     - A **"Consolidate Seen Siblings"** button that starts a mini comparison review strictly for words sharing that root that have `reps >= 1`.
4. **Cross-Linguistic Morpheme Mirror (Vietnamese, Hindi, Chinese Themes):**
   - Where a theme's L1 register bridge (`Hán-Việt`, *Tatsama*, or *Chengyu*) uses a parallel transparent compound, show an optional 1-line parallel alignment (e.g., *magn- + anim-* ↔ *đại* (great) + *lượng* caveat / *khoan dung*; *equi- + voc-* ↔ *song* (two) + *nghĩa* (meaning)), reinforcing structural decoding habits across both languages.

### 5.3 Lazy-Loaded Data Schema (`data/v3/morphology.json`)

```json
{
  "schemaVersion": 1,
  "roots": {
    "voc": {
      "label": "voc- / vok-",
      "origin": "Latin",
      "gloss": "voice, call",
      "words": ["equivocal", "vociferous", "irrevocable", "avocation"]
    },
    "anim": {
      "label": "anim-",
      "origin": "Latin",
      "gloss": "mind, spirit, breath",
      "words": ["magnanimous", "equanimity", "animosity", "pusillanimous"]
    }
  },
  "entries": {
    "equivocal": {
      "lemma": "equivocal",
      "parts": [
        { "morpheme": "equi-", "gloss": "equal", "role": "prefix" },
        { "morpheme": "voc-", "gloss": "voice, call", "role": "root", "rootId": "voc" },
        { "morpheme": "-al", "gloss": "pertaining to", "role": "suffix" }
      ],
      "family": [
        { "form": "equivocate", "pos": "v." },
        { "form": "equivocation", "pos": "n." },
        { "form": "unequivocal", "pos": "adj." }
      ]
    },
    "condones": {
      "lemma": "condone",
      "parts": [
        { "morpheme": "con-", "gloss": "completely", "role": "prefix" },
        { "morpheme": "don-", "gloss": "give, pardon", "role": "root", "rootId": "don" }
      ],
      "family": [
        { "form": "condone", "pos": "v." },
        { "form": "condonation", "pos": "n." }
      ]
    }
  }
}
```

---

## 6. Pillar 5 — Personal Capture ("My Words") & Real-World Encounter Loops

### 6.1 Problem Statement

The #1 predictor of durable retention in Laufer & Hulstijn's Involvement Load Hypothesis is **Need** — encountering a word because *you* wanted to understand an article, paper, book, or colleague's memo. A static, closed 1,263-word list cannot harness personal encounter salience, and offers zero bridge back to Nation's other 3 strands (meaning-focused input, meaning-focused output, and fluency development).

### 6.2 Product Requirements (100% Local-First, Zero-Backend)

#### 6.2.1 "Scan a Passage" Tool (In-App Paste Box)

Accessible via a compact action inside `Deck options ▾` and a header/About entry (`Capture` / `Scan text`):

- Learner pastes any real-world excerpt (up to ~2,500 words; pure client-side processing — **zero text leaves the device**).
- Tokenizer reuses the app's Unicode matcher (`buildUnicodeMatcher` + lemma/inflection stems from `morphology.json`) to render the passage cleanly with safe DOM nodes (`el` + `textContent`):
  1. **Highlighted In-Deck Matches:** Shows exact count (e.g., *"Found 7 words from your deck: `mitigate`, `tenuous`, `equivocal`…"*), lets the learner inspect quick definitions inline, and offers:
     - **Prioritize in Next Sprint / Queue** — boosts matched words to the front of the learner's study queue and attaches the surrounding sentence from the pasted passage as a **personal encounter context** (`card.customContext = { text, source, capturedAt }`)!
  2. **One-Click Capture for Out-of-Deck Words:** Clicking any unfamiliar word in the passage opens the **Quick-Add `"My Words"` drawer** pre-filled with the word AND the exact surrounding sentence extracted from the passage.

#### 6.2.2 `"My Words"` Custom Deck (`vocab_custom_v3`)

Full first-class citizen across the app — stored locally in `localStorage` + `IndexedDB` mirror and included automatically in **Export / Import JSON**:

- **Minimal Quick-Add Form** (takes <15 seconds):
  - `word` (required, trimmed, NFC-normalized, length `<= 48`, prototype-safe key guard)
  - `pos` (optional enum: `n.`, `v.`, `adj.`, `adv.`, `prep.`, `phr.`, `interj.`)
  - `definition` (required, plain text)
  - `contextSentence` (optional but strongly encouraged — *"Paste the sentence where you met it"*)
  - `sourceNote` (optional — e.g., *"The Economist, Dec 2026"*)
  - `collocation` & `nativeGloss` (optional)
- **Full Study Integration:**
  - Appears as an exam/deck selector option: **`My Words (<N>)`**, AND can be mixed into `All Words` / `10-Word Sprint` (toggleable, default: prioritize due `My Words`!).
  - Works seamlessly in **Cards** (Word → Meaning and Meaning → Word), **Context Quiz** (`Choose`, `Type`, `Listen & Type` — reusing the Unicode `/giu` blanker and drawing same-POS distractors from the 1,263-word lexicon when `contextSentence` contains the target word!), and **FSRS-6 scheduling**.
  - Audio playback falls back gracefully to `window.speechSynthesis` since custom words do not have pre-recorded MP3 clips.
- **Optional BYOK Enrichment Interface (Strictly Opt-In, Disabled by Default):**
  - Core product remains **100% serverless, zero-API-key, and offline-capable**.
  - Power users can export/import a documented `my-words-template.json` batch schema to enrich custom entries externally (e.g., adding collocations, transfer sentences, or Usage Lab items) and re-import safely through the strict schema validator.

#### 6.2.3 URL Quick-Capture Deep Link (`?capture=...`)

Support capturing directly while reading on desktop or iOS Safari without copy-paste friction:

```text
https://hetmasteener.github.io/vocabcards/?capture=perspicacious&context=The%20perspicacious%20editor%20cut%20two%20redundant%20chapters.&source=The%20Atlantic
```

- Opening a `?capture=` URL opens the Quick-Add dialog pre-populated strictly as plain text via `.value` / `textContent` (never HTML-interpreted, stripping control characters, capping lengths).
- Provide a copyable 1-line **Bookmarklet** and **iOS Shortcut setup guide** inside the Capture modal so any selected word + surrounding sentence on a webpage launches right into `vocabcards`.

### 6.3 Storage Schema (`vocab_custom_v3`)

```json
{
  "schemaVersion": 1,
  "words": {
    "perspicacious": {
      "word": "perspicacious",
      "pos": "adj.",
      "def": "Having a ready insight into and clear understanding of complex things.",
      "contextSentence": "The perspicacious editor cut two redundant chapters and clarified the central thesis.",
      "sourceNote": "The Atlantic, Dec 2026",
      "collocation": "perspicacious observer",
      "nativeGloss": "sắc sảo, tinh tường",
      "createdAt": 1766980000000,
      "tone": "positive"
    }
  }
}
```

*Safety Rules:* Strict `isSafeKey()` check (rejects `__proto__`, `constructor`, `prototype`), hard cap of `500` custom words (`~400 KB` max JSON) to protect iOS Safari `localStorage` quotas, full `textContent` rendering only, and exact round-trip preservation in Export/Import JSON.

---

## 7. Architecture, Bundle-Budget Discipline & Migration (`v2 → v3`)

### 7.1 Zero-Build Static & Lazy-Loading Architecture

```text
vocabcards/
├── index.html, styles.css, app.js     # Core zero-build app shell
├── definitions.js, sentences.js,      # Core boot bundles (MUST stay <= 360 KB gz / <= 1.2 MB raw)
│   enrichments.js, theme_packs.js,
│   wordlists.js
├── data/
│   ├── lexicon.json, wordlists.json,  # Canonical v2 sources
│   │   themes.json, clean_images.json
│   └── v3/                            # Lazy-loaded on demand + cached via sw.js (NOT on initial boot!)
│       ├── tiers.json                 # ~25 KB gz — fetched on boot-idle / placement / Deck options
│       ├── morphology.json            # ~45 KB gz — fetched lazily on first card flip or Root Explorer open
│       ├── transfer_t1.json .. t4.json# ~50–80 KB gz each — fetched per active tier only when s >= 7d or reps >= 2
│       └── usage_lab_t1.json .. t4.json# ~45–70 KB gz each — fetched per active tier on Usage Lab / Stage 3
└── sw.js                              # Adds lazy-data cache bucket (vocabcards-v3data-v1) with LRU trim
```

- **Graceful `file://` & Offline Fallback:** When `fetch('./data/v3/...')` fails (e.g., offline before first visit or opened via `file://` where CORS blocks local `fetch`), the app silently falls back to v2.2 behavior (existing `s_global`/`s_viet`, default Smart Order, no broken cards or error dialogs).
- **Zero-Regression Core Bundle Budget:** The existing CI budget (`RAW_BUDGET_BYTES = 1_200_000`, `GZ_BUDGET_BYTES = 360_000`) continues to gate the core boot JS files; v3 lazy shards have separate per-file budgets (`<= 90 KB gz` each).
- **Service Worker Strategy:** Cache `data/v3/*.json` in a dedicated `V3_DATA_CACHE` using stale-while-revalidate so updates propagate cleanly without breaking offline study.

### 7.2 Non-Destructive Storage Migration (`schemaVersion: 2 → 3`)

Extend per-card SRS records **additively** (no breaking renames of existing fields, keeping `vocab_srs_v2` readable and `vocab_known` backward-synced):

```json
{
  "s": 24.6,
  "d": 4.2,
  "due": 1769100000000,
  "lastReview": 1766980000000,
  "reps": 5,
  "lapses": 0,
  "state": "review",
  "recalledUnprompted": true,
  "lastSentIdx": 1,
  "usedTransferIds": ["mit-t1-acad", "mit-t1-work"],
  "usageLabPassed": true,
  "usageErrorTags": [],
  "customContext": {
    "text": "Regional central banks moved early to mitigate currency volatility.",
    "source": "Financial Times",
    "capturedAt": 1766950000000
  },
  "tierSeeded": false
}
```

- `sanitizeCard()` initializes missing v3 fields cleanly (`usedTransferIds: []`, `usageLabPassed: false`, `usageErrorTags: []`, `customContext: null`, `tierSeeded: false`).
- Existing `readOnlyProtection` continues to guard against opening newer save files in older app versions.
- Export JSON bundles `srs`, `prefs`, `streak`, and `customWords` (`vocab_custom_v3`) in one portable file.

### 7.3 Updated UI Integration Points (Minimal Chrome Creep)

| Surface | v3.0 Addition | Design Discipline |
| :--- | :--- | :--- |
| **`Cards` back** | `Word Parts` morpheme pills (clickable → Root Explorer), `usage_note` line, `Base form` chip (already planned in review fixes) | Collapsible or compact below synonyms; **never** shown on card front. |
| **`Deck options ▾`** | Tier filter pills (`T1`–`T4`), `Scan a Passage` trigger, `My Words` deck option | Hidden inside existing tray; initial study screen stays calm and uncluttered. |
| **`Context Quiz` selector** | Add 4th option: `Usage Lab` (error-spotting & register discrimination) | Reuses existing `quiz-format-select` dropdown; auto-labeled with `Stage 3` badge when unlocked. |
| **`10-Word Sprint`** | Mix 1–2 `Usage Lab` items for `s >= 21d` words; pull unseen transfer sentences for `s >= 7d`; optional mini-passage wrap-up | Sprint remains ~3–4 minutes; no extra friction or timers. |
| **`Settings`** | `Run 2-Min Placement Check`, `Prioritize My Words in Sprint`, `Export / Import` (includes custom words) | Reuse existing modal groups; no new top-level navigation tabs beyond existing 4 (`Cards`, `Context Quiz`, `10-Word Sprint`, `About`). |

---

## 8. Validation, Phased Rollout, Metrics, Non-Goals & Risks

### 8.1 Automated CI Validation Extensions (`tests/validate_vocab.py`)

Add opt-in / progressive validators matching each v3 shard's presence:

1. **`tiers.json` parity:** Exact 1,263 key match vs. `words.txt`; `tier ∈ {1, 2, 3, 4}`; cross-check `lists[]` against `data/wordlists.json`.
2. **`morphology.json` integrity:** Every `entries` key exists in `words.txt`; every `rootId` resolves inside `roots`; every `roots[id].words[]` member exists in `words.txt` (zero orphan refs).
3. **`transfer_t*.json` hygiene:** Unique context IDs; `12–34` word count; zero meta-defs; zero tourist clichés; dual-negation warning; **exact Node 22 Unicode `/giu` blanker check** with zero residual stem leaks; mini-passage word membership verification.
4. **`usage_lab_t*.json` validity:** Exactly 1 `valid` + `>= 2` `distractors`; target word/inflection present in all 3 sentences; valid `errorType` enum (`grammar`, `collocation`, `register`, `confusable`); `usageNote <= 140` chars; `why <= 180` chars.
5. **Custom-word safety tests (Node):** Verify `validateCustomWord()` blocks `__proto__`/XSS payloads, enforces the 500-word cap, strips control characters from `?capture=` URLs, and round-trips through Export/Import JSON.
6. **Core bundle & anti-interference checks:** Core JS files stay `<= 360 KB gz`; unit test verifying `Smart Order` and `10-Word Sprint` do **not** cluster same-root `state === 'new'` words together.

### 8.2 Phased Rollout Plan

| Phase | Deliverables | Effort & Dependency | Why First / Sequencing |
| :--- | :--- | :--- | :--- |
| **Phase 3A — Prioritization & Structure** | `data/v3/tiers.json` (all 1,263 words) + Tier-aware `Smart Order` + **2-Minute Adaptive Placement Diagnostic** + Universal English `usage_note` + `data/v3/morphology.json` & post-acquisition **Root Explorer** | Medium — zero changes to existing sentences/images; immediate ROI on Day 1 | Highest leverage-to-effort ratio: stops learners from wasting time on `eurytopic` before `mitigate` and unlocks Greco-Latin family transfer immediately. |
| **Phase 3B — Transfer & Precision** | `data/v3/transfer_t1.json` + `transfer_t2.json` (~700 Tier 1–2 words, 3 contexts each + 40 mini-passages) + `data/v3/usage_lab_t1.json` + `usage_lab_t2.json` + high-confusion Tier 3 traps (`abase`, `discreet`/`discrete`, `flout`/`flaunt`, `eminent`/`imminent`) + **`Active Mastery` Stage 3 badge** | High (primarily linguistic authoring & QA) — depends on Phase 3A tiers | Breaks the Frozen-Sentence Trap and solves the receptive–productive/register chasm where learners actually need it most (Tiers 1–2 first, Tiers 3–4 follow). |
| **Phase 3C — Real-World Loop** | **Passage Scanner** + **`"My Words"` Custom Deck (`vocab_custom_v3`)** + `?capture=` Bookmarklet / iOS Shortcut guide + optional BYOK enrichment JSON import spec | Medium — purely client-side engineering; zero linguistic authoring bottleneck | Closes Nation's Four Strands loop by turning the learner's own daily reading into personalized, high-*Need* SRS reviews. |
| **Phase 3D — Full Corpus Tail** | Expand `transfer_t3/t4.json` and `usage_lab_t3/t4.json` to remaining ~563 Tier 3–4 words + richer multi-word reading passages | Incremental wave authoring (same shard pattern as v2.2 image waves) | Completes 100% coverage without delaying Tier 1–2 impact. |

### 8.3 Success Metrics (Measurable Targets)

| Pillar | Metric | Target |
| :--- | :--- | :--- |
| **Transfer** | First-try accuracy on **unseen** `transfer_contexts` for Stage 2 cards (`7d <= s < 21d`) | `>= 80%` |
| **Precision** | First-try accuracy on **Stage 3 `Usage Lab`** (1 valid vs. 2 diagnostic traps) | `>= 75%` |
| **Utility / ROI** | Median completion time for Placement Diagnostic; % of advanced learners skipping/staggering `>= 20%` known words | `<= 120s`; `>= 50%` of returning C1 learners |
| **Morphology** | Accuracy lift on unseen sibling words sharing a studied root vs. unrelated Tier 2–3 controls | `+10 pp` or higher |
| **Personal *Need*** | 14-day retention rate of learner-captured `"My Words"` vs. assigned default-deck words | Measurable positive lift (`>= +5 pp`) |
| **Performance & Safety** | Core boot bundle gzip; initial LCP regression; console/a11y/XSS errors | `<= 360 KB gz`; `< 50 ms` regression; `0` errors |

### 8.4 Explicit Non-Goals

- **No mandatory accounts, cloud sync, or server database:** Local-first (`localStorage` + `IndexedDB` + JSON Export/Import) remains the default contract.
- **No mandatory LLM API dependency:** Core studying, placement, Passage Scanner, and `"My Words"` work 100% offline with zero API keys or runtime inference costs.
- **No engagement-hacking gamification:** No hearts, lives, XP currencies, streak-freeze monetization, leaderboards, or countdown timers.
- **No canonical key churn:** Never rename, merge, or delete any of the 1,263 existing keys in `words.txt` (inflected headwords stay keyed and link outward via `morphology.json` `lemma`).
- **No replacement of real input/output:** `vocabcards` explicitly tells learners (on `About`) that deliberate study is ~25% of mastery and pairs best with authentic reading, listening, and writing.

### 8.5 Risks & Mitigations

| Risk | Likelihood | Impact | Mitigation |
| :--- | :---: | :---: | :--- |
| **Ambiguous Usage Lab distractors** (*"two sentences actually sound okay"*) | High | High | Mandate distinct error-class tags (`grammar`/`collocation`/`register`/`confusable`) + explicit `why` explanation; run independent native-level spot-audit (20 items per shard) before merge; let learners flag unclear items locally into an exclusion list. |
| **Same-root interference via Root Explorer** | Medium | Medium | Enforce hard separation of same-root `state === 'new'` words in `Smart Order` and `Sprint`; default Root Explorer to show/consolidate `reps >= 1` siblings first with explicit notice before expanding unseen ones. |
| **Lazy-fetch failures on `file://` or flaky mobile connections** | Medium | Low | Graceful silent fallback to v2.2 data when `fetch` rejects; cache fetched shards in `sw.js` `V3_DATA_CACHE` for full offline replay after first load. |
| **iOS Safari `localStorage` pressure from `"My Words"` + `usedTransferIds`** | Low | High | Cap custom words at `500`, cap `usedTransferIds` at last `12` IDs per card, mirror to `IndexedDB`, and keep `Export JSON` prominent inside Settings. |
| **Authoring fatigue / low-quality LLM filler in transfer contexts** | Medium | High | Roll out by utility tier (Tiers 1–2 first = ~700 words) rather than rushing all 1,263 at once; enforce Webb clue rubric, affirmative instantiation, and Unicode blanker checks in CI. |
| **Placement over-seeding (user clicks "I know" optimistically)** | Medium | Medium | Objective verification probes (with `"Unsure"` option to defeat guessing) validate self-reports, and lower-tier words are **staggered** (`14–35d` review), never permanently dropped. |

---

## 9. Version History

| Version | Date | Summary |
| :--- | :--- | :--- |
| **1.0** | 2026-12-28 | Initial v3.0 Lexical Mastery PRD translating the post-v2.2 pedagogical review into a concrete, zero-build 5-pillar architecture: Unseen Transfer Contexts, Usage & Register Discrimination Lab, Frequency/Utility Tiers + Adaptive Placement, Morphological Root Networks, and Local-First Personal Capture (`"My Words"` + Passage Scanner + `?capture=`). |
