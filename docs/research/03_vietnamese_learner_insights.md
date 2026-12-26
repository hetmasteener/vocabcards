# Vietnamese L1 Learner Insights for Advanced English (C1/C2, GRE, IELTS 7.5+) Vocabulary Acquisition

> **Scope & Purpose:** Evidence synthesis translating peer-reviewed Second Language Acquisition (SLA), bilingual psycholinguistics, Vietnamese historical/contrastive linguistics, and intercultural ELT research into concrete product and content requirements for `vocabcards` (1,263-word static web flashcard deck).
> **Baseline audited:** [`words.txt`](file:///home/antigravity/hetmasteener/vocabcards/words.txt), [`definitions.js`](file:///home/antigravity/hetmasteener/vocabcards/definitions.js), [`sentences.js`](file:///home/antigravity/hetmasteener/vocabcards/sentences.js), and [`index.html`](file:///home/antigravity/hetmasteener/vocabcards/index.html).

---

## Executive Summary

Vietnamese L1 learners tackling C1/C2, GRE, and IELTS 7.5+ English bring a **high-value hidden advantage** (the literary Sino-Vietnamese / *Từ Hán-Việt* register) alongside **predictable cross-linguistic bottlenecks** (analytic morphology, tonal/non-stress prosody, `C(V)(C)` syllable constraints prohibiting coda clusters, and literal L1→L2 collocation transfer). Current `vocabcards` leaves all four levers unused—and actively introduces friction via inflected headwords, missing/corrupted definitions, default-rate-only TTS, and zero Vietnamese or phonological scaffolding.

| Research Pillar | Core Evidence Finding | Concrete `vocabcards` Specification |
| :--- | :--- | :--- |
| **1. L1 Glossing & Scaffolding** | Glossing nearly doubles retention vs. unglossed reading (45.3% vs. 26.6% immediate; 33.4% vs. 19.8% delayed; Yanagisawa et al., 2020). L1 glosses outperform L2 glosses overall (delayed *b* = 0.052, *p* = .048; Kim et al., 2024: *g* = 0.33), while Vietnamese advanced learners can benefit more from L2 definitions once proficiency is high (Hung & Hoang, 2023). | 3-state **Vietnamese Scaffold Mode** toggle: `On` / **`Tap to Reveal` (default)** / `Off`, preserving retrieval effort before revealing L1 support. |
| **2. *Từ Hán-Việt* Lexical Bridge** | Sino-Vietnamese comprises ~35–40% of general dictionaries (Phạm Hùng Việt et al., 2017; Hoàng Phê) but rises to **~60–70% in formal/academic/technical registers** (Trần Quang Huy, 2024; Alves, 2007, 2009), paralleling English's Greco-Latin GRE layer. Semantic drift and domain collisions make naive auto-mapping dangerous. | Curated `han_viet` field with `han_viet_fit` (`strong` \| `partial` \| `none`) and a mandatory `nuance_note` whenever register, polarity, or modern domain diverges (e.g., *đại lượng* ≠ *magnanimous* for STEM learners). |
| **3. Tailored Example Sentences** | Culturally familiar schemas lower extraneous load and improve literal/inferential comprehension (Carrell & Eisterhold, 1983; Alptekin, 2006; Erten & Razı, 2009), yet tourist-trope localization infantilizes learners and deprives them of high-frequency academic collocations (Nguyen & Webb, 2017: **45%** collocation recognition after 7 yrs). | **Dual-Sentence Strategy**: `s_global` (authentic international/academic diagnostic collocation) **+** `s_viet` (dignified, modern Vietnamese/diaspora schema across 6 domains—**zero** tourist clichés). |
| **4. Transfer Pitfalls (Morphology, Phonology, Register)** | Vietnamese is isolating/analytic (no tense/POS inflection) and tonal without culminative word stress (Nguyen & Ingram, 2005; Nguyen et al., 2008). Coda cluster accuracy follows `C` (40–53%) > `CC` (2–11%) > `CCC` (**0%**; Hansen, 2004); morphological `{-s}` post-consonant is omitted **50.7%** of the time (Disney & Le, 2024). | **Lemmatize all headwords** + compact inflection/word-family strip; display **IPA with primary/secondary stress (`ˈ`/`ˌ`)**; **dual-speed TTS** (`1.0×` / `0.72×`) + sentence audio; **coda-cluster badge**; `register`, `valence`, and 2–3 diagnostic collocations. |

---

## Repository Baseline Audit (Vietnamese Learner Lens)

Direct inspection of the 1,263-word deck reveals concrete defects that disproportionately hurt Vietnamese L1 learners:

| File | Audit Finding | Impact on Vietnamese L1 Learners |
| :--- | :--- | :--- |
| [`words.txt`](file:///home/antigravity/hetmasteener/vocabcards/words.txt) | **1,263** headwords, including **87** ending in `-ed` (mixing true adjectives like `abashed`, `estranged` with inflected verbs like `admonished`, `ameliorated`, `evinced`, `impeded`, `glowered`, `remunerated`), **10** ending in `-s` (excl. `-ss/-us/-is/-os/-as`, e.g., `circumvents`, `condones`, `secretes`, `plaudits`, `progenitors`), and **27** ending in `-ing` (e.g., `baying`, `displacing`, `encroaching`, `enervating`, `extenuating`). | Because Vietnamese does not inflect verbs or nouns, storing `ameliorated` instead of lemma `ameliorate` or `circumvents` instead of `circumvent` obscures the citation form, blocks morpheme segmentation, and triggers dictionary lookup failures. |
| [`definitions.js`](file:///home/antigravity/hetmasteener/vocabcards/definitions.js) | **20 `null` definitions** (e.g., `circumvents`, `condones`, `secretes`, `pangs`, `peons`, `progenitors`, `goosebumps`, `finagled`, `flummoxed`, `recapitulated`, `burgeoning`, `complicit`, `blasé`, typo `meterological`), **35 GCIDE/Webster backslash artifacts** (e.g., `admonished`: `"Admonish \\Ad*mon\"ish\\, v. t. [imp. & p. p. ; p. pr."`; `ameliorated`: `"Ameliorate \\A*mel\"io*rate\\, v. t. [imp. & p. p. "`), and **477 entries** containing WordNet `; ;` artifacts. | Broken or archaic L2 definitions eliminate comprehension entirely on precisely the high-utility formal items Vietnamese learners need most. Under L2-only conditions, incomprehensible glosses cancel out the entire glossing benefit (Yanagisawa et al., 2020). |
| [`sentences.js`](file:///home/antigravity/hetmasteener/vocabcards/sentences.js) | Spot-checks show quality inconsistencies: `ephemeral` sentence 1 omits the target word entirely; `ubiquitous` sentence 2 reads `"Ubiquitous means present everywhere simultaneously; …"` (a tautological meta-definition rather than contextual usage). | Eliminates diagnostic collocation modeling—critical when Vietnamese EFL university majors recognize fewer than half of common collocations (Nguyen & Webb, 2017). |
| [`index.html`](file:///home/antigravity/hetmasteener/vocabcards/index.html) | `speak()` calls `speechSynthesis.speak(new SpeechSynthesisUtterance(queue[idx]))` at default rate only (lines 472–477). Zero IPA, zero stress markers, zero slow-speed playback, zero sentence TTS, zero Vietnamese glosses or *Hán-Việt* tags. | Leaves learners blind to English lexical stress, vowel reduction (schwa), and `CC`/`CCC` coda clusters (`circumvents` `/-nts/`, `admonished` `/-ʃt/`), reinforcing silent reading without phonological encoding. |

---

## 1. L1 Glossing & Bilingual Scaffolding Meta-Analyses

### 1.1 Empirical Evidence: L1 vs. L2 vs. L1+L2 Dual Glossing

The long-standing EFL dogma that "native language glosses ruin immersion" is **not supported** by modern SLA meta-analyses—provided glosses are designed thoughtfully rather than used as passive translations.

| Study / Synthesis | Scope | Key Quantitative Findings | Proficiency & Format Nuance |
| :--- | :--- | :--- | :--- |
| **Yanagisawa, Webb, & Uchihara (2020)** — *Studies in Second Language Acquisition*, 42(2), 411–438 | **42 studies**, 359 effect sizes, *N* = 3,802 (3-level meta-regression, cluster-robust SEs) | Glossed vs. unglossed reading: **45.3%** vs. **26.6%** immediate (*b* = −0.187, *p* < .001); **33.4%** vs. **19.8%** delayed (*b* = −0.136, *p* < .001). Immediate ranking: **L1+L2 > L1 > L2** (`L1 > L2`: *b* = 0.040, *p* = .075; `L1+L2 vs L1`: *p* = .367; `L1+L2 vs L2`: *p* = .139). Delayed ranking: **L1 > L1+L2 > L2** (**`L1 > L2`: *b* = 0.052, *p* = .048**; `L1+L2 vs L1`: *p* = .962; `L1+L2 vs L2`: *p* = .138). | **No significant interaction** between gloss language (L1/L2) and proficiency (caveated: few primary studies directly contrasted proficiency). **Multiple-choice glosses** ranked #1; **hyperlinked/interactive** glosses outperformed non-interactive in-text glosses & glossaries (which did *not* beat no-gloss on delayed tests: *p* = .147, *p* = .412). |
| **Kim, Lee, & Lee (2024)** — *Language Teaching Research*, 28(1), 7–28 (online first 2020) | **26 studies**, 30 independent samples, 78 ESs, *N* = 2,189 (direct L1 vs. L2 contrasts) | Overall advantage for L1 over L2 glossing: **Hedges' *g* = 0.33** (SE = 0.09, *p* < .001). Across 21 studies measuring vocabulary specifically (reported via Boers, 2022): ***g* = 0.44** immediate, ***g* = 0.28** delayed. | **Significant proficiency moderation**: L1 advantage was strongest for **beginners** and attenuated for intermediate/higher-proficiency learners. Effect was larger on immediate vocabulary posttests than delayed tests or reading comprehension. |
| **Hung & Hoang (2023)** — *VNU Journal of Foreign Studies*, 39(3), 65–84 | **Vietnamese L1 learners** (*N* = 180, ULIS–VNU Hanoi); intermediate vs. advanced × {control, L1, L2} | Glossing outperformed unglossed control on both reading comprehension and incidental vocabulary uptake (2-way ANOVA). | **Crossover interaction in Vietnam**: **Intermediate** Vietnamese learners achieved deeper comprehension and recall with **L1 (Vietnamese)** glosses, whereas **advanced** learners performed better with **L2 (English)** glosses. |
| **Zhang & Ma (2024)** (synthesizing textual glossing; cited in Frontiers 2026 & *DAL* 2024) | 20 studies on textual glosses | Moderate, enduring effect of textual glossing on L2 vocabulary acquisition; gloss position and mode moderated gains. | No statistically significant difference for gloss language alone—underscoring that **interaction design** (position, click-to-reveal, assessment format) can matter as much as L1 vs. L2. |
| **Ramezanali, Uchihara, & Faez (2021)** — *TESOL Quarterly*, 55(1), 105–133; **Yun (2011)**; **Vahedi et al. (2016)** | Multimodal glossing meta-analyses (text + picture/audio vs. single-mode) | Adding a visual/multimodal channel yields moderate-to-large gains over text-only glosses (Yanagisawa et al., 2020 cite Vahedi et al., 2016: ***g* = 0.46**; Yun, 2011: ***g* = 0.84**—note secondary reviews vary on Yun's subset; Ramezanali et al., 2021 confirm multimodal advantage on recall). | In Yanagisawa et al. (2020), single-mode auditory glosses trended highest (*b* = 0.221 vs. pictorial on delayed, *p* = .091), though underpowered (*k* = 2: incl. Rassaei, 2017). **Combining** clean text + scene visual + audio is stronger than any lone channel. |
| **Vu & Peters (2020, 2021)** — *RELC Journal*; *SSLA* | **Vietnamese EFL learners** reading single words & collocations | Reading with **textual input enhancement** (underlining/bolding target items) and **reading-while-listening** significantly boosted single-word and collocation gains over reading-only. | Confirms Vietnamese EFL learners benefit directly from typographically salient target words paired with synchronized spoken input. |

> **Methodological honesty on the proficiency discrepancy:** Why did Yanagisawa et al. (2020) find *no* L1/L2 × proficiency interaction while Kim et al. (2024) and Hung & Hoang (2023) *did*? Two reasons: (1) Yanagisawa et al. coded study-level proficiency across different papers (low statistical power for cross-study interaction), whereas Hung & Hoang directly manipulated proficiency within the same Vietnamese population; and (2) **L2 definitions only work when every word inside the definition is already comfortably known** (the 95–98% lexical coverage threshold; Hu & Nation, 2000; Laufer & Ravenhorst-Kalovski, 2010). On GRE/C2 items—even for IELTS 7.5+ Vietnamese learners—raw WordNet definitions often contain *another* obscure word (e.g., `abhor`: "find repugnant"; `enervating`: "causing debilitation"). When the L2 gloss is opaque, L1 scaffolding wins immediately; when the L2 gloss is written in plain high-frequency English (CEFR B1–B2 defining vocabulary), advanced learners thrive in L2-first mode.

### 1.2 Do Vietnamese Glosses Help or Hurt Retention & Immersion?

Psycholinguistic theory explains **both** the benefit and the danger:

- **Why L1 helps (especially at initial encoding):** Under the **Revised Hierarchical Model (RHM)** (Kroll & Stewart, 1994, *Journal of Memory and Language*, 33, 149–174), learners encode new L2 forms onto pre-existing L1 lexical labels and a shared conceptual store. Because L1 conceptual links are much stronger than L2 links, a concise Vietnamese gloss anchors an unambiguous concept rapidly, prevents misinterpretation, and lowers cognitive load—especially for abstract C1/C2 traits (`obsequious`, `capricious`, `abstruse`) that resist literal pictures. Contrastive translation tasks can even boost collocation learning beyond L2-only reading (Laufer & Girsai, 2008, *Applied Linguistics*, 29(4), 694–716). Bilingual diagnostics in Vietnam likewise rely on L1 glosses to eliminate construct-irrelevant definition errors (Nguyen & Nation, 2011, *RELC Journal*, 42(1), 86–99).
- **When L1 hurts (permanent passive display):** If the Vietnamese translation sits visibly beside the English headword on the card **front** or immediately above the English definition on every review, learners bypass direct **L2→concept** retrieval and rely solely on shallow **L2→L1 lexical mediation**. Yoshii (2006, *Language Learning & Technology*, 10(3), 85–101) documented sharper forgetting rates on delayed meaning-recall tests for L1-glossed words compared with L2-glossed words in some conditions, and permanently visible glosses forfeit the retrieval step that hyperlinked/interactive glosses unlock (Webb & Nation, 2017; Yanagisawa et al., 2020).
- **Why L1+L2 Dual Glossing bridges the gap:** In Yanagisawa et al. (2020), **L1+L2** ranked #1 on immediate posttests and tied L1 on delayed posttests (*p* = .962), while studies like Xu (2010) and Ko (2017) noted L1+L2 gives beginners instant precision *and* gives advancing learners rich L2 semantic phrasing (synonyms, register, constraints on use).

### 1.3 Product Recommendation: Toggleable 3-State Vietnamese Scaffold Mode

Implement a persistent, one-tap setting in the study header (stored in `localStorage`) rather than forcing a single language policy:

| Mode | Card Front | Card Back / Answer View | Best For | SLA Rationale |
| :--- | :--- | :--- | :--- | :--- |
| **`On`** | Hidden (never leak L1 on recall prompt) | Shows **plain-English L2 definition** first, with **Vietnamese gloss + *Hán-Việt* tag** directly visible beneath | B1–B2 learners, first encounter (`New` / `Learning` cards), rapid triage | Mirrors L1+L2 dual glossing (highest immediate gain in Yanagisawa et al., 2020; Kim et al., 2024 beginner edge). |
| **`Tap to Reveal` *(Default)*** | Hidden | Shows **plain-English L2 definition** + examples first; Vietnamese gloss & *Hán-Việt* badge sit behind a clean pill button (`Tiếng Việt / Hán-Việt` or hotkey `V`) | **All learners**, especially IELTS 6.5–8.0 & GRE prep | Implements **interactive/hyperlinked glossing** (Webb & Nation, 2017): forces an L2 conceptual attempt *before* consulting L1, preventing crutching while eliminating lookup friction. |
| **`Off`** | Hidden | Pure English immersion (plain L2 definition, synonyms, collocations, examples only) | C1+/IELTS 8.0+ / mature review cards | Aligns with Hung & Hoang (2023) advanced-Vietnamese L2 advantage and strengthens direct L2→concept links in the RHM. |

**Adaptive enhancement (optional, lightweight JS):** Track `viPeekCount` per card alongside SRS state. Even in `On` mode, suggest graduating to `Tap to Reveal` once a word reaches mature status (e.g., interval ≥ 14 days / 3 consecutive `Good`/`Easy` ratings); conversely, surface a subtle `"Need a Vietnamese hint? [V]"` pill after `Again` is clicked twice.

---

## 2. The *Từ Hán-Việt* (Sino-Vietnamese) Lexical Bridge

### 2.1 How Large Is It—and Why Do Sources Disagree?

Public summaries frequently state that "60–70% of Vietnamese vocabulary is Chinese." Academic linguistics reveals an important **register split** that makes the analogy to English **exact**:

- **Core / Everyday Vietnamese (`Thuần Việt` + nativized Old Sino-Vietnamese):** Dictionary audits of *general* modern Vietnamese put Sinitic-origin words closer to **~35–40%**—e.g., **~35%** in Phạm Hùng Việt et al. (2017, *Từ ngữ Hán Việt – Tiếp nhận và sáng tạo*) and **~40%** in Hoàng Phê's standard *Từ điển tiếng Việt* (see also Alves, 2006, 2009). In casual spoken conversation, the share is lower still; everyday concrete words (*nước* "water," *trời* "sky," *đất* "earth," *lửa* "fire") are overwhelmingly native Vietic/Austroasiatic.
- **Formal, Literary, Academic & Technical Vietnamese (`Từ Hán-Việt`):** In formal written registers, journalism, law, science, medicine, and philosophy, Sino-Vietnamese rises to **~60–70%** (Trần Quang Huy, 2024, citing Yuan & Hao, 2017; Võ Thị Mai Hoa, 2019 reports **~65%** / 7,800–10,900 bisyllabic entries depending on corpus; Alves, 2007, 2009). Vũ (2011, cited in Nguyễn & Nguyễn) counted **5,861 of 10,479 words (55.9%)** as Sino-Vietnamese in formal political documents.

This mirrors English's own **diglossic lexical stratification**:

| Register Layer | English | Vietnamese | Example Pair |
| :--- | :--- | :--- | :--- |
| **Everyday / Concrete** | Germanic / Anglo-Saxon core | *Thuần Việt* (native Vietic) | *water* / *nước*; *sky* / *trời*; *forgive* / *tha thứ* |
| **Formal / Academic / GRE** | **Greco-Latin borrowings** (French/Latin/Greek) | ***Từ Hán-Việt*** (literary Middle Chinese layer) | *hydroelectric* / *thủy điện*; *astronomy* / *thiên văn*; *magnanimous* / *khoan dung, độ lượng* |

Crucially, Mark Alves (*Brill Encyclopedia of Chinese Language and Linguistics*; Alves, 2009, 2018) notes that *literary* Sino-Vietnamese compounds are **psychologically recognizable** to educated Vietnamese speakers as formal, abstract morphemes—**"much as English speakers recognize Latin and Greek cognates."** For a Vietnamese university student studying `omniscient`, `hegemony`, or `ephemeral`, mapping the word to *toàn tri*, *bá quyền*, or *phù du* activates a *register-matched* high-level schema instantly—something casual colloquial glosses (*biết hết*, *làm trùm*, *ngắn lắm*) fail to encode!

### 2.2 Verified *Từ Hán-Việt* Bridge Examples (Real `vocabcards` Headwords)

Every English headword below was verified inside [`words.txt`](file:///home/antigravity/hetmasteener/vocabcards/words.txt); *Chữ Hán* are listed only where confirmed in lexical references (Wiktionary/academic sources) to avoid unverified glyphs.

| Headword (Lemma) | *Từ Hán-Việt* Bridge | Literal / Origin Note | Everyday *Thuần Việt* Contrast | Fit | Register & Usage Note |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **ephemeral** | **phù du** (蜉蝣) | "mayfly" — born & dies within a day (exact conceptual parallel to Greek *ephēmeros*) | *thoáng qua, ngắn ngủi* | **Partial→Strong** | *Phù du* nails literary/philosophical *ephemeral*, though it adds poetic/Buddhist impermanence absent in neutral tech/science uses ("ephemeral token"). |
| **ameliorated** → **`ameliorate`** | **cải thiện** (改善) | "reform-make good" (standard modern formal verb) | *làm cho đỡ hơn / khá hơn* | **Strong** | Near-exact register & valence match for formal/policy contexts (`ameliorate working conditions` ↔ *cải thiện điều kiện làm việc*). |
| **ubiquitous** | **phổ biến** | "widely spread / prevailing" (avoid archaic *vô sở bất tại*) | *có mặt khắp nơi* | **Partial** | *Phổ biến* is high-frequency and natural, but weaker than English *ubiquitous* ("everywhere at once"). Pair with *có mặt khắp nơi*. |
| **magnanimous** | **khoan dung** (寬容) / **độ lượng** | *khoan dung*: broad-accepting; *độ lượng*: generous-capacity | *rộng lượng, hào sảng* | **Strong** | **Do NOT use *đại lượng* (大量) unqualified** (see §2.3 collision trap!). |
| **omniscient** | **toàn tri** (全知) | "all-knowing" (morpheme-for-morpheme calque of Latin *omnis* + *sciens*) | *biết tất cả* | **Strong** | Textbook literary/narrative parallel (*omniscient narrator* ↔ *người kể chuyện toàn tri*). |
| **hegemony** | **bá quyền** (霸權) | "hegemon-authority" (exact IR/political-science match) | *sự thống trị* | **Strong** | Instant anchor for university IR, history, and IELTS Task 2 essays. |
| **panacea** | **thần dược** (神藥) / *liều thuốc vạn năng* (萬能) | "divine medicine" / "ten-thousand-ability" | *thuốc chữa bách bệnh* | **Strong** | Note ironic/skeptical tone in English ("no single *panacea*") matches Vietnamese *không có thần dược nào*. |
| **posthumous** | **truy tặng** (for awards) | "retrospectively confer" (*truy-* = posthumously/after death) | *sau khi mất* | **Partial** | *Truy tặng* covers awards/titles only; broader uses (*posthumous novel*) require *sau khi qua đời* / *di cảo*. |
| **clandestine** | **bí mật** (祕密) / *ngầm* | "secret, hidden" (add *lén lút* for illicit nuance) | *giấu giếm, lén lút* | **Partial** | *Bí mật* is neutral; English *clandestine* carries stronger covert/illicit semantic prosody (*clandestine meeting*). |
| **malevolent** | **ác ý** (noun/modifier) / **thâm độc** | *ác*: evil/wicked; *ý*: intent (exact match to Latin *male* + *volens* "ill-wishing"!) | *xấu bụng, độc ác* | **Strong** | Highlight the morpheme parallel: `mal-` (*ác*) + `vol-` (*ý*). |
| **altruistic** | **vị tha** (for-other) | *vị* (爲, "for") + *tha* ("others"); antonym *vị kỷ* | *không ích kỷ, biết nghĩ cho người khác* | **Strong** | Morpheme-perfect parallel to Latin *alter* ("other"). |
| **abnegate** | **khắc kỷ** (克己) — sense 1 only | "conquer/restrain the self" | *tự kiềm chế; từ bỏ (quyền lợi/chức vụ)* | **Partial** | *Khắc kỷ* covers ascetic self-denial (often conflated with *Stoic*); sense 2 (*abnegate power*) requires *từ bỏ*. |

### 2.3 When **NOT** to Force a *Từ Hán-Việt* Equivalent (5 Failure Modes)

Forcing Sino-Vietnamese onto every card causes **active lexical interference**. Curators and LLM content pipelines must enforce five hard guardrails:

1. **Modern Domain / Homonym Collisions**
   - *Case:* **`đại lượng` (大量)** is listed in older literary dictionaries as "magnanimous, generous," *but* in modern Vietnamese STEM education its dominant meaning is **mathematical/physical quantity** (*đại lượng vật lý*, *đại lượng vô hướng*). Glossing `magnanimous` as *đại lượng* misleads the exact tech/university audience studying GRE/IELTS!
   - *Fix:* Use *khoan dung / độ lượng / rộng lượng* instead.
2. **Sino-Vietnamese Semantic Drift & False Friends** (Broadening, Narrowing, Complete Shift — Trần Quang Huy, 2024)
   - Across centuries of independent Vietnamese evolution, many *Hán-Việt* words diverged sharply from their Sinitic etymons—classic traps for learners who also know Mandarin/Japanese or rely on naive cross-lingual dictionaries:
     - *bác sĩ* (`博士`): medical doctor in Vietnamese, **not** PhD.
     - *khốn nạn* (`困難`): despicable/wretched in Vietnamese, **not** merely "difficult."
     - *thủ thuật* (`手術`): trick/technique/maneuver in Vietnamese, **not** "surgical operation" (which is *phẫu thuật*).
     - *biểu tình* (`表情`): public protest/demonstration, **not** "facial expression."
     - *tự ái* (`自愛`): touchy/easily offended, **not** positive "self-love."
     - *cứu cánh* (`究竟`): ultimate goal/end-purpose, **not** "actually/after all."
     - *phong lưu* (`風流`): affluent/refined lifestyle, differing from Chinese senses.
   - *Rule:* Never generate Vietnamese glosses by running English → Chinese → Hán-Việt phonological conversion! Always validate against **modern Vietnamese dictionaries** (e.g., Hoàng Phê) and usage frequency.
3. **Archaic, Bookish, or Obscure Compounds**
   - Don't force literary 4-character *thành ngữ* or dead compounds when modern Vietnamese learners don't know them either—an obscure gloss replaces one unknown word with two. E.g., prefer *có mặt khắp nơi / phổ biến* over archaic *vô sở bất tại* for `ubiquitous`; prefer *khó hiểu / trừu tượng* over obscure classical compounds for `abstruse`.
4. **Fabricated Compounds for Non-Sinitic / Idiomatic English Words**
   - Concrete Anglo-Saxon idioms, Germanic vivid verbs, and playful coinages have **zero** natural *Hán-Việt* bridge. Force-tagging `goosebumps` (in `words.txt`), `gumption`, `bloviated`, or `slovenly` with pseudo-academic compounds sounds robotic and hurts semantic intuition. Set `han_viet: null` and `han_viet_fit: "none"`, using vivid *thuần Việt* equivalents instead (`goosebumps` → *nổi da gà*; `gumption` → *bản lĩnh, sự táo bạo*; `bloviated` → *nói dài dòng, khoa trương*; `slovenly` → *luộm thuộm, cẩu thả*).
5. **Valence / Connotation Distortion**
   - Even genuinely useful *Hán-Việt* pairs can shift **semantic prosody**. In everyday Vietnamese, *thực dụng* (for `pragmatic`) often sounds slightly calculating or materialistic, whereas English *pragmatic* ("a pragmatic compromise") is neutral-to-positive. Similarly, *nhạy cảm* skews negative/awkward compared with English `sensitive` (which can be admiring, e.g., "a sensitive portrayal"). Whenever polarity differs, append a 1-line `nuance_note` rather than letting the *Hán-Việt* tag overwrite English connotation.

---

## 3. Answering the Key Question: "Should Example Sentences Be Tailored for Vietnamese Learners?"

> **Verdict: YES — as a paired Dual-Sentence Architecture (`s_global` + `s_viet`), NEVER as a replacement for natural global/academic English.**

### 3.1 Theoretical Evidence: Schema Theory & Intercultural ELT

1. **Schema Theory & Cognitive Load:**
   - **Carrell & Eisterhold (1983, *TESOL Quarterly*, 17(4), 553–573)** and **Carrell (1987, *TESOL Quarterly*, 21(3), 461–481)** established that L2 comprehension is an interactive transaction between bottom-up lexical decoding and top-down **content/cultural schemata**. When an example sentence relies on an unfamiliar cultural script (e.g., an American baseball idiom, a British parliamentary procedure, or an obscure Western literary reference), working memory is consumed decoding the *setting*—starving attention from the target GRE word.
   - **Alptekin (2006, *System*, 34(4), 494–508)** demonstrated empirically that cultural familiarity significantly improves both **literal and inferential** L2 reading comprehension.
   - **Erten & Razı (2009, *Reading in a Foreign Language*, 21(1), 60–77)** ran a 2×2 experiment with advanced EFL university students comparing original vs. culturally *nativized* short stories (with or without scaffolding activities). Nativized texts produced **significantly higher comprehension**, and crucially, **classroom activities could not erase the cultural-schema gap** on the un-nativized text.
   - **Pulido (2004, *The Reading Matrix*, 4(2), 20–53)** further linked cultural/topic familiarity directly to **incidental vocabulary acquisition** during reading—familiar contexts free capacity to notice new word forms and infer meaning.

2. **Intercultural Competence & Vietnamese EFL Textbook Research:**
   - **Cortazzi & Jin (1999, in Hinkel ed., *Culture in Second Language Teaching and Learning*, pp. 196–219)** categorize ELT cultural content into three mirrors: **Source culture** (learners' own—Vietnam), **Target culture** (Inner Circle English-speaking societies), and **International culture** (global English-as-a-lingua-franca contexts).
   - Empirical audits of Vietnam's national *Global Success* textbook series reveal a **double imbalance**:
     - **Nguyen, Marlina, & Cao (2025, *PASAA*, 70, 204–238)** found heavy emphasis on sanitized "modernized" global trends without balanced cultural representation across source, native, and international perspectives.
     - A 2024 analysis of *Global Success Tiếng Anh 6* (*HNUE Journal of Science*, 2024) documented over-reliance on **surface "product" culture** (famous landmarks, food items) while neglecting **persons and perspectives**—calling for authentic, human-level cultural content.
   - Research on Vietnamese tertiary EFL learners' intercultural competence (e.g., *PLOS ONE* / PMC10881358, adapting Byram's *savoirs*) confirms that advanced learners need **both** the vocabulary to articulate their *own* society to international peers **and** exposure to global/academic contexts where English functions across cultures.
   - **Collocation fidelity warning:** **Nguyen & Webb (2017, *Language Teaching Research*, 21(3), 298–320)** found that after **7 years** of formal English instruction, Vietnamese university English majors recognized only **45%** of collocations formed from the most frequent 1,000–3,000 word families. If example sentences were *exclusively* localized around Vietnamese proper nouns and everyday scenes, learners would miss the high-frequency international academic, legal, scientific, and journalistic collocations tested on IELTS, TOEFL, and GRE!

### 3.2 Weighing the Trade-Off: All-Localized vs. All-Global vs. Dual-Sentence

| Dimension | All-Global Only (Current Baseline) | All-Vietnamese Only | **Dual-Sentence (`s_global` + `s_viet`)** |
| :--- | :--- | :--- | :--- |
| **Extraneous Cognitive Load** | Higher when referencing obscure Western idioms/history | Lowest | **Minimized** via `s_viet` anchor, then transferred via `s_global` |
| **Emotional / Episodic Resonance** | Variable (sometimes detached/generic) | High *if dignified*; cringe/alienating *if stereotyped* | **High & authentic** (learners remember real urban/family/career stakes) |
| **Academic & GRE Collocation Coverage** | Strong | Risk of narrow topics & "Vietglish" calques | **Preserved 100%** by `s_global` |
| **Intercultural Competence (Cortazzi & Jin, 1999)** | Target/International only | Source only (insular) | **All three**: Target/International (`s_global`) + modern Source (`s_viet`) |
| **Tone & Dignity** | Respectful | High risk of tourist clichés (*phở*, *nón lá*, *cyclo*) | **Strict anti-stereotype rubric** enforced on `s_viet` |

### 3.3 The 6 Approved Thematic Pillars for `s_viet` (Zero Tourist Tropes)

When crafting `s_viet`, rotate naturally across modern, lived Vietnamese and Vietnamese-diaspora contexts—never exoticizing the learner:

1. **HCMC / Hanoi Tech, Fintech & Startups** — engineering sprints, product launches, software architecture, Series A due diligence, remote teams bridging Saigon and San Francisco/Singapore.
2. **University, Research & Scholarship Prep** — VNU/HUST lab research, Fulbright/Chevening essays, IELTS/GRE study groups, peer review, academic integrity.
3. **Family & Intergenerational Dynamics** — Tet expectations, career pivots away from medicine/law, supporting aging parents, diaspora communication gaps, quiet parental pride.
4. **Monsoon, Coastal & Climate Adaptation** — Mekong Delta salinity intrusion, Da Nang typhoon resilience, urban flooding drainage, rooftop solar, heat-island architecture.
5. **Urban Commerce, Supply Chains & Manufacturing** — electronics assembly hubs in Bac Ninh/Binh Duong, coffee-export contracts (Robusta vs. specialty Arabica), metro transit rollouts, SME credit.
6. **Contemporary Arts, Architecture & Cultural Heritage** — Saigon modernist buildings, Hue conservation ethics, independent film festivals, digital preservation of *Chữ Nôm*, literature/music criticism.

*(Note: Diaspora contexts—e.g., Westminster, San Jose, Melbourne, Berlin Vietnamese professionals and students—belong seamlessly here too!)*

### 3.4 Good vs. Bad `s_viet` Rubric (with Real `vocabcards` Words)

| Criterion | ❌ Bad `s_viet` (Avoid) | ✅ Good `s_viet` (Ship) |
| :--- | :--- | :--- |
| **Cultural authenticity vs. cliché** | *"The tourist's joy over eating delicious phở in Hanoi was **ephemeral**."* (tourist trope; weak context; flat cliché) | *"Her relief during the rainy-season dry spell proved **ephemeral**: by dusk, the District 2 intersection was knee-deep again."* (lived urban reality; cause–effect clue!) |
| **Natural English collocation (zero Vietglish)** | *"My boss is very **magnanimous** when he gives us lucky money in Tết."* (forced holiday drop + clunky collocation) | *"In a **magnanimous** gesture after winning the ministry tender, the founder subcontracted the rural-connectivity phase to the runner-up."* (`magnanimous gesture`; dignified commerce) |
| **Diagnostic meaning (no tautology)** | *"In Vietnam, smartphones are **ubiquitous**, which means they are everywhere at once."* (mirrors repo defect in `ubiquitous` S2!) | *"QR-code payment placards have become so **ubiquitous** in Hanoi that even third-generation tea vendors hesitate to break a 500,000-dong note."* (shows scale & consequence) |
| **Grammar & form modeling** | *"He **circumvents** traffic jam by motorbike in Ho Chi Minh City."* (missing article/plural; tourist-motorbike cliché; weak register match) | *"Rather than waiting six weeks for paper sign-offs, the fintech startup **circumvented** the bottleneck by licensing an existing e-KYC gateway—prompting an immediate compliance audit."* (authentic regulatory collocation!) |
| **Modern dignity & nuance** | *"A Vietnamese monk should **abnegate** pho and coffee to stay pure."* (reductive caricature) | *"To fund his younger sister's tuition abroad, he chose to **abnegate** his own master's application for two years—framing the delay as duty rather than sacrifice."* (intergenerational stakes + exact meaning) |
| **Policy / academic register match** | *"The weather was **ameliorated** by drinking iced tea in Saigon."* (nonsensical collocation; register clash) | *"Elevated sea walls and mangrove restoration **ameliorated** dry-season salinity in the Mekong Delta, though engineers warned the relief would be temporary."* (real collocation + domain precision) |

**Hard validation checklist for every `s_viet` sentence:**
- [ ] Contains the exact target word (or an unambiguously bolded inflection) — fixes `ephemeral` S1 bug!
- [ ] Uses natural, C1-idiomatic English collocations that a *Financial Times* or *Economist* editor would publish unchanged.
- [ ] Passes the **"Remove the Vietnamese proper noun" test**: if you swapped *Hanoi/Mekong Delta* for *Bangkok/Amsterdam*, the sentence still demonstrates the target word vividly and accurately.
- [ ] Contains **zero** food/souvenir/costume tropes (*phở, bánh mì, nón lá, áo dài, xích lô, street-food paradise*) unless the headword itself lexically pertains to cuisine, apparel, or tourism.
- [ ] Complements—never duplicates—`s_global`, giving the learner **two distinct contexts** (supporting *varied encounters*; Nation, 2013; Vu & Peters, 2021).

---

## 4. Vietnamese–English Linguistic Transfer Pitfalls

### 4.1 Analytic / Isolating Grammar & Morphological Opacity

Vietnamese is a prototypical **analytic/isolating** language: words are invariant morphemes with **no inflectional marking** for verb tense, aspect, voice, subject–verb agreement, noun number, case, or comparative degree (Thompson, 1965/1987; Ngo, 2020, *Vietnamese: An Essential Grammar*; Honey, 1987/2001). Temporal and grammatical relations are expressed via standalone particles (*đã, đang, sẽ, bị, được, các, những*) and word order.

**Three downstream effects on advanced English vocabulary learning:**
1. **Headword & POS ambiguity:** When `vocabcards` stores inflected items directly as headwords (`admonished`, `ameliorated`, `circumvents`, `condones`, `evinced`, `impeded`, `bloviated`, `remunerated`, `secretes`), Vietnamese learners must simultaneously deduce the root lemma, part of speech, *and* lexical meaning. Worse, several `-ed`/`-ing` forms straddle **verb participles vs. lexicalized adjectives** (`estranged`, `abashed`, `incensed`, `enervating`, `exacting`).
2. **Broken dictionary & derivational transfer:** In our audit, **all three** inflected `-s` verbs inspected (`circumvents`, `condones`, `secretes`) returned `null` in [`definitions.js`](file:///home/antigravity/hetmasteener/vocabcards/definitions.js), and **dozens** of the 35 GCIDE backslash artifacts occurred on `-ed`/`-ing` headwords (`admonished`, `ameliorated`, `aggrandized`, `belied`, `coerced`, `conferred`, `displacing`, `disseminated`, `effaced`, `evinced`).
3. **Production omission of bound morphemes:** Corpus/error analyses of Vietnamese EFL learners consistently document high omission rates for third-person singular `-s`, past-tense `-ed`, and plural `-s`, alongside derivational word-class confusion (e.g., substituting adjective/noun/verb forms in IELTS writing; cf. Vu & Peters, 2021).

**Concrete `vocabcards` fix:**
- **Lemmatize all headwords** where the entry is simply an inflected verb or plural noun: `admonished` → **`admonish`**, `ameliorated` → **`ameliorate`**, `circumvents` → **`circumvent`**, `condones` → **`condone`**, `secretes` → **`secrete`**. Keep truly lexicalized adjectives (`abashed`, `estranged`, `incensed`, `satiated`, `enervating`, `cloying`) as standalone lemmas when that is the primary dictionary headword.
- Add a compact **`forms` / `word_family` strip** beneath the headword:
  - `abnegate` *(v.)* → `abnegates · abnegated · abnegating` · **family:** `abnegation` *(n.)*, `self-abnegating` *(adj.)*
- Visually tag **POS switches and stress shifts** within word families (e.g., *CON-duct* (n.) vs. *con-DUCT* (v.); *ab-NE-gate* → *ab-ne-GA-tion*!).

### 4.2 Lexical Stress & Final Consonant Clusters (Phonology & Prosody)

Vietnamese and English occupy near-opposite poles on both **word prosody** and **syllable structure**:

| Feature | Vietnamese (L1) | English (L2) | Transfer Risk on GRE/C1–C2 Words |
| :--- | :--- | :--- | :--- |
| **Syllable & Word Prosody** | Largely monosyllabic morphemes; **6 tones** (Northern standard) combining pitch contour + voice quality; **no culminative lexical stress** (phonetic tendency only, not an active phonological contrast; **Nguyen & Ingram, 2005**, *TESOL Quarterly*, 39(2), 309–319; **Nguyen, Ingram, & Pensalfini, 2008**, *Journal of Phonetics*, 36(1), 158–190). | **Stress-timed**, culminative primary/secondary lexical stress with massive **unstressed vowel reduction** to schwa `/ə/` (e.g., `ephemeral` `/ɪˈfɛm.ər.əl/`). | Learners flatten multisyllabic words into **equal-weight syllables** (Honey, 1987/2001), mis-assign stress, fail to reduce unstressed vowels, or over-rely on pitch (`F0`) rather than duration/vowel quality. Acoustic perception lags behind spelling recognition ("stress deafness" effects on non-stress L1 speakers). |
| **Syllable Template** | `C(V)(C)` — **zero** onset clusters and **zero** coda clusters. Word-final consonants limited to **unreleased voiceless stops** (`/p, t, k/`), **nasals** (`/m, n, ŋ/`), and glides. Zero word-final fricatives (`/s, z, f, v, θ, ð, ʃ, ʒ/`) or affricates (`/tʃ, dʒ/`)! (Avery & Ehrlich, 1992; Honey, 1987/2001.) | Up to `CCC` onsets and `CCCC` codas (`strengths`, `prompts`); word-final stops are **released/aspirated** and carry contrast + grammar (`-ed`, `-s`). | Systematic **coda deletion, stopping, or devoicing** (e.g., `/f, v/ → [p]`, `/θ, ð/ → [t]`, `/s, z/` dropped or stopped) — erasing both lexical identity and grammatical tense/agreement. |

**Two landmark quantitative studies prove how severe the coda bottleneck is:**

1. **Hansen (2004, *Studies in Second Language Acquisition*, 26(1), 85–124)** — 1-year longitudinal study of two adult Saigon Vietnamese speakers (**15,826 tokens**):
   - Singleton codas (`C`): **40–53%** target-like accuracy across Times 1–3.
   - Two-member clusters (`CC`, e.g., `admonished` `/-ʃt/`): **2–11%** accuracy (female: 5% → 4% → 2%; male: 9% → 7% → 11%).
   - Three-member clusters (`CCC`, e.g., `circumvents` `/-nts/`): **0% accuracy across the entire year** for *both* participants!
   - Clear accuracy hierarchy: **`C > CC > CCC`**.
2. **Disney & Le (2024, *Languages*, 9(10), 327)** — Authentic spoken monologue data from 16 adult Vietnamese learners (Hanoi University of Science & Technology / Plymouth Marjon):
   - Overall omission rate of word-final `/s~z/`: **28.4%**.
   - **Morphological `{-s}` preceded by a consonant** (precisely the environment of `circumvents` `/-nts/` or `evinced` `/-nst/`!): **50.7% omission rate!**
   - Phonological cluster complexity and morphological status **stack additively**, while higher word frequency improves accuracy—meaning **low-frequency GRE/C2 words with coda clusters are at the absolute peak of failure risk!**

**Why current `vocabcards` fails here:** A single default-rate `speechSynthesis` call on the headword alone (`index.html`, line 474) cannot expose internal syllable timing, schwa reduction, unreleased vs. released codas, or connected-speech linking across sentence boundaries.

**Concrete `vocabcards` audio & IPA spec:**
1. **IPA with explicit primary (`ˈ`) and secondary (`ˌ`) stress marks** on every card (e.g., `circumvent` `/ˌsɜːr.kəmˈvɛnt/`, `circumvents` `/ˌsɜːr.kəmˈvɛnts/`, `admonish` `/ədˈmɒn.ɪʃ/`, `admonished` `/ədˈmɒn.ɪʃt/`, `abnegate` `/ˈæb.nɪ.ɡeɪt/`, `ephemeral` `/ɪˈfɛm.ər.əl/`), plus an optional visual stress-syllable line (`e·PHEM·er·al`, `cir·cum·VENT`, `AB·ne·gate`).
2. **Dual-speed headword TTS (`1.0×` normal + `0.72×` slow):**
   - `1.0×` models natural stress-timed rhythm and schwa reduction (preventing artificial syllable-by-syllable habits).
   - `0.72×` makes `CC`/`CCC` codas, final fricatives (`/s, z, ʃ, θ, ð/`), and voicing contrasts audibly inspectable for shadowing (cf. reading-while-listening gains in Vu & Peters, 2020, 2021; auditory gloss potential in Rassaei, 2017 / Yanagisawa et al., 2020).
   - **Important Web Speech API caveat:** Slowing below `0.65×` distorts synthetic formant contours on many browser voices; pin slow mode to **`0.70–0.75×`**. Also add a UK/US accent toggle (`en-US` / `en-GB`) for IELTS vs. TOEFL/GRE prep, with graceful fallback.
3. **Sentence-level TTS** (play icon next to `s_global` and `s_viet`) to train connected speech linking and phrasal stress.
4. **Coda-Cluster & Final-Sound Micro-Badge** (auto-computable from CMUdict/IPA at build time!): highlight risky word endings (e.g., `CCC coda /-nts/` on `circumvents`, `final /-ʃt/` on `admonished`, `final /-s/` vs. `/-z/`), prioritizing **intelligibility** over native-like perfection (Derwing & Munro, 2005; Levis, 2005).

### 4.3 Register, Connotation, Collocation & Semantic Prosody

Beyond grammar and phonology, three semantic/pragmatic pitfalls dominate advanced Vietnamese EFL writing and speaking (IELTS Band 7→8, graduate admissions, workplace communication):

1. **Literal L1→L2 Collocation Calques:** Learners translating word-for-word from Vietnamese produce non-idiomatic combinations—e.g., *"light street"* (*đèn đường*), *"heavy work"* (*công việc nặng nhọc*), *"high building"* (*nhà cao tầng*) (documented in recent Vietnamese EFL speaking error analyses, e.g., *European Journal of Foreign Language Teaching*, 2026). At C1/C2, the stakes escalate: memorizing isolated GRE glosses leads to unnatural essays (*"make an amelioration"*, *"circumvent a friend"*). Remember **Nguyen & Webb (2017)**: only **45%** collocation recognition on *basic* 1k–3k words after 7 years!
2. **Connotation / Valence Blindness:** Vietnamese learners frequently treat synonym clusters as interchangeable (`meticulous` vs. `pedantic` vs. `fastidious`; `stubborn` vs. `resolute` vs. `obdurate`; `frugal` vs. `parsimonious`; `pragmatic` vs. `calculating`). Deploying a **negative-polarity** GRE word in a praise sentence costs heavily on IELTS Lexical Resource and TOEFL/GRE writing.
3. **Register Flatness:** Learners trained on bilingual glossaries often mix casual conversational words with archaic/literary GRE items in the same paragraph without sensing `literary` vs. `academic` vs. `formal` vs. `neutral` boundaries—or misjudge the **directness/hedging** conventions of academic English prose.

**Concrete `vocabcards` fix:** Every card back displays:
- **Register chip:** `academic` | `formal` | `literary` | `neutral` | `ironic`
- **Valence / polarity chip:** `+ positive` | `− negative` | `± neutral`
- **2–3 high-frequency diagnostic collocations** (e.g., `ephemeral`: *ephemeral nature of*, *ephemeral trend*, *ephemeral fame*; `circumvent`: *circumvent a restriction / oversight / sanction / regulation*)
- **1-line near-synonym contrast** when confusing (e.g., `magnanimous` vs. `generous` — *magnanimous* specifically implies nobility *after victory, insult, or rival conflict*, not merely giving money).

---

## 5. Recommended Card Data Schema (Static Zero-Build Friendly)

To preserve `vocabcards`' zero-build architecture, keep **all Vietnamese and phonological extensions in an optional, separate JS file** (e.g., `vi_scaffold.js` or `entries_meta.js`) loaded after `definitions.js` and `sentences.js` (or merged into a single clean `vocab_data.js` JSON object). Example entries illustrating how all 4 pillars come together:

```json
{
  "circumvent": {
    "lemma": "circumvent",
    "original_headword": "circumvents",
    "pos": "v.",
    "ipa_us": "/ˌsɜːr.kəmˈvɛnt/",
    "ipa_uk": "/ˌsɜː.kəmˈvɛnt/",
    "stress_cue": "cir·cum·VENT",
    "forms": ["circumvents", "circumvented", "circumventing"],
    "coda_alert": "3rd-person 'circumvents' ends in CCC cluster /-nts/ — release /t/ + /s/",
    "register": "formal",
    "valence": "negative/cautious",
    "definition_en": "find a way around a rule, obstacle, or control—often cleverly or unfairly",
    "collocations": ["circumvent regulations", "circumvent a ban", "circumvent oversight"],
    "s_global": "Investigators found that the shell companies had circumvented trade sanctions by routing shipments through three intermediaries.",
    "s_viet": "Rather than waiting six weeks for paper sign-offs, the fintech startup circumvented the bottleneck with an e-KYC gateway—triggering an immediate compliance audit.",
    "vi_gloss": "lách luật; tìm cách vượt qua (quy định, trở ngại)",
    "han_viet": "quy tránh (partial) / lách qua",
    "han_viet_fit": "none",
    "nuance_note": "No crisp Hán-Việt compound; 'lách luật / né tránh rào cản' captures the slightly illicit nuance better than literal translation."
  },
  "magnanimous": {
    "lemma": "magnanimous",
    "pos": "adj.",
    "ipa_us": "/mæɡˈnæn.ɪ.məs/",
    "stress_cue": "mag·NAN·i·mous",
    "forms": ["magnanimity (n.)", "magnanimously (adv.)"],
    "coda_alert": null,
    "register": "formal / literary",
    "valence": "positive",
    "definition_en": "generous and noble in spirit, especially toward a rival or someone less powerful",
    "collocations": ["magnanimous gesture", "magnanimous in victory", "magnanimous concession"],
    "s_global": "She was magnanimous in victory, praising her rival's preparation rather than gloating over the narrow margin.",
    "s_viet": "In a magnanimous gesture after winning the ministry tender, the founder subcontracted the rural-connectivity phase to the runner-up.",
    "vi_gloss": "cao thượng, khoan dung, độ lượng (đặc biệt khi thắng thế hoặc trước đối thủ)",
    "han_viet": "khoan dung (寬容) / độ lượng",
    "han_viet_fit": "strong",
    "nuance_note": "Avoid 'đại lượng' (大量) — modern STEM learners read it as 'physical/mathematical quantity.' Emphasizes grace after victory/conflict, not merely giving money."
  },
  "ephemeral": {
    "lemma": "ephemeral",
    "pos": "adj.",
    "ipa_us": "/ɪˈfɛm.ər.əl/",
    "stress_cue": "e·PHEM·er·al",
    "forms": ["ephemerally (adv.)", "ephemerality (n.)"],
    "coda_alert": null,
    "register": "literary / academic",
    "valence": "neutral",
    "definition_en": "lasting for a very short time",
    "collocations": ["ephemeral trend", "ephemeral fame", "ephemeral data"],
    "s_global": "Viral fame on short-video platforms is notoriously ephemeral, peaking inside a week and vanishing by the next news cycle.",
    "s_viet": "Her relief during the rainy-season dry spell proved ephemeral: by dusk, the District 2 intersection was knee-deep again.",
    "vi_gloss": "phù du, ngắn ngủi, chóng tàn",
    "han_viet": "phù du (蜉蝣)",
    "han_viet_fit": "strong",
    "nuance_note": "'Phù du' (mayfly) evokes poetic/philosophical impermanence; in science/computing, English 'ephemeral' is purely neutral (e.g., 'ephemeral stream', 'ephemeral key')."
  }
}
```

---

## 6. Prioritized Implementation & Validation Plan

| Priority | Action | Effort | Validation Metric |
| :--- | :--- | :--- | :--- |
| **P0** | **Lemmatize inflected headwords** & replace all **20 `null`**, **35 GCIDE**, and **477 `; ;`** definition entries with plain-English B1–B2 defining vocabulary; add `forms` strip. | Content script + QA | 0 `null` definitions; 0 backslash/semicolon artifacts; 100% target-word presence in `s_global` & `s_viet`. |
| **P0** | **Add IPA + stress markers + `1.0×` / `0.72×` TTS + sentence TTS + `coda_alert`** in `index.html`. | Low (pure JS + Web Speech API + static IPA lookup) | Audio plays cleanly in Chrome/Safari/Edge; learners pass a 10-item stress/coda shadowing spot-check. |
| **P1** | **Implement 3-state Vietnamese Scaffold Mode (`On` / `Tap to Reveal` [default] / `Off`)** with `vi_gloss`, curated `han_viet`, `han_viet_fit`, and `nuance_note`. | Medium (content curation + small UI toggle) | Pilot with 10–20 Vietnamese IELTS/GRE learners: track `viPeekCount` decay across SRS reviews & 7-day delayed meaning-recall scores. |
| **P1** | **Rewrite examples using the Dual-Sentence Strategy (`s_global` + `s_viet`)** honoring the 6 modern pillars & anti-stereotype rubric. | Medium–High (editorial pass across 1,263 words) | 0 tourist clichés on automated regex audit (`pho|phở|banh mi|non la|ao dai|cyclo|street food`); 100% pass the "remove proper noun" test. |
| **P2** | **Add `register`, `valence`, and 2–3 `collocations` pills** + optional near-synonym disambiguation cards (linked with active cloze exercises from Reports 01 & 02). | Medium | Pilot learner essay/cloze test checks polarity/register accuracy (e.g., *pedantic* vs. *meticulous*, *pragmatic* vs. *thực dụng*). |

---

## 7. References

- **Abraham, L. B. (2008).** Computer-mediated glosses in second language reading comprehension and vocabulary learning: A meta-analysis. *Computer Assisted Language Learning*, 21(3), 199–226.
- **Alptekin, C. (2006).** Cultural familiarity in inferential and literal comprehension in L2 reading. *System*, 34(4), 494–508.
- **Alves, M. J. (2006).** Linguistic research on the origins of the Vietnamese language: An overview. *Journal of Vietnamese Studies*, 1(1–2), 104–130.
- **Alves, M. J. (2007).** Sino-Vietnamese grammatical borrowing: An overview. In Y. Matras & J. Sakel (Eds.), *Grammatical Borrowing in Cross-Linguistic Perspective* (pp. 343–362). Mouton de Gruyter.
- **Alves, M. J. (2009).** Loanwords in Vietnamese. In M. Haspelmath & U. Tadmor (Eds.), *Loanwords in the World's Languages: A Comparative Handbook* (pp. 617–637). Mouton de Gruyter.
- **Alves, M. J. (2018).** Chinese loanwords in Vietnamese. *Encyclopedia of Chinese Language and Linguistics*. Brill. https://referenceworks.brill.com/display/entries/ECLO/COM-000170.xml
- **Avery, P., & Ehrlich, S. (1992).** *Teaching American English Pronunciation*. Oxford University Press.
- **Boers, F. (2022).** Glossing and vocabulary learning. *Language Teaching*, 55(1), 1–23. https://www.cambridge.org/core/journals/language-teaching/article/glossing-and-vocabulary-learning/1A85EFA456F7F6DDC19CF91D31B17AE3
- **Carrell, P. L. (1987).** Content and formal schemata in ESL reading. *TESOL Quarterly*, 21(3), 461–481.
- **Carrell, P. L., & Eisterhold, J. C. (1983).** Schema theory and ESL reading pedagogy. *TESOL Quarterly*, 17(4), 553–573.
- **Cortazzi, M., & Jin, L. (1999).** Cultural mirrors: Materials and methods in the EFL classroom. In E. Hinkel (Ed.), *Culture in Second Language Teaching and Learning* (pp. 196–219). Cambridge University Press.
- **Derwing, T. M., & Munro, M. J. (2005).** Second language accent and pronunciation teaching: A research-based approach. *TESOL Quarterly*, 39(3), 379–397.
- **Disney, S. J., & Le, N. C. L. (2024).** Word-final /s/-/z/ omission in Vietnamese English. *Languages*, 9(10), 327. https://www.mdpi.com/2226-471x/9/10/327
- **Erten, İ. H., & Razı, S. (2009).** The effects of cultural familiarity on reading comprehension. *Reading in a Foreign Language*, 21(1), 60–77.
- **Hansen, J. G. (2004).** Developmental sequences in the acquisition of English L2 syllable codas: A preliminary study. *Studies in Second Language Acquisition*, 26(1), 85–124. https://www.cambridge.org/core/journals/studies-in-second-language-acquisition/article/developmental-sequences-in-the-acquisition-of-english-l2-syllable-codas-a-preliminary-study/1349AE40BA84DA102C8E9010FABAC1FD
- **Hoàng Phê (Ed.).** (2003). *Từ điển tiếng Việt* [Vietnamese Dictionary]. NXB Đà Nẵng.
- **Honey, P. J. (1987/2001).** Vietnamese speakers. In M. Swan & B. Smith (Eds.), *Learner English: A Teacher's Guide to Interference and Other Problems* (1st ed. 1987; 2nd ed. 2001). Cambridge University Press.
- **Hu, M., & Nation, I. S. P. (2000).** Unknown vocabulary density and reading comprehension. *Reading in a Foreign Language*, 13(1), 403–430.
- **Hung, N. T., & Hoang, N. H. (2023).** Effects of first language and second language glosses on learners' reading comprehension and vocabulary retention. *VNU Journal of Foreign Studies*, 39(3), 65–84. https://doi.org/10.63023/2525-2445/jfs.ulis.5052
- **Kim, H. S., Lee, J. H., & Lee, H. (2024).** The relative effects of L1 and L2 glosses on L2 learning: A meta-analysis. *Language Teaching Research*, 28(1), 7–28. https://doi.org/10.1177/1362168820981394
- **Kroll, J. F., & Stewart, E. (1994).** Category interference in translation and picture naming: Evidence for asymmetric connections between bilingual memory representations. *Journal of Memory and Language*, 33(2), 149–174.
- **Laufer, B., & Girsai, N. (2008).** Form-focused instruction in second language vocabulary learning: A case for contrastive analysis and translation. *Applied Linguistics*, 29(4), 694–716.
- **Laufer, B., & Ravenhorst-Kalovski, G. C. (2010).** Lexical threshold revisited: Lexical text coverage, learners' vocabulary size and reading comprehension. *Reading in a Foreign Language*, 22(1), 15–30.
- **Levis, J. M. (2005).** Changing contexts and shifting paradigms in pronunciation teaching. *TESOL Quarterly*, 39(3), 369–377.
- **Nation, I. S. P. (2013).** *Learning Vocabulary in Another Language* (2nd ed.). Cambridge University Press.
- **Ngo, B. N. (2020).** *Vietnamese: An Essential Grammar*. Routledge.
- **Nguyen, L. T. C., & Nation, P. (2011).** A bilingual vocabulary size test of English for Vietnamese learners. *RELC Journal*, 42(1), 86–99.
- **Nguyen, T. A. T., & Ingram, J. (2005).** Vietnamese acquisition of English word stress. *TESOL Quarterly*, 39(2), 309–319.
- **Nguyen, T., Ingram, C. L., & Pensalfini, R. (2008).** Prosodic transfer in Vietnamese acquisition of English contrastive stress patterns. *Journal of Phonetics*, 36(1), 158–190.
- **Nguyen, T. M., Marlina, R., & Cao, P. (2025).** English textbooks in the modern world: Cultural representation in an EFL textbook from Vietnam. *PASAA*, 70, 204–238. https://digital.car.chula.ac.th/cgi/viewcontent.cgi?article=1840&context=pasaa
- **Nguyen, T. M. H., & Webb, S. (2017).** Examining second language receptive knowledge of collocation and factors that affect learning. *Language Teaching Research*, 21(3), 298–320. https://doi.org/10.1177/1362168816639619
- **Phạm Hùng Việt et al. (2017).** *Từ ngữ Hán Việt – Tiếp nhận và sáng tạo* [Sino-Vietnamese Words: Reception and Creation]. NXB Khoa học Xã hội.
- **Pulido, D. (2004).** The effect of cultural familiarity on incidental vocabulary acquisition through reading. *The Reading Matrix*, 4(2), 20–53.
- **Ramezanali, N., Uchihara, T., & Faez, F. (2021).** Efficacy of multimodal glossing on second language vocabulary learning: A meta-analysis. *TESOL Quarterly*, 55(1), 105–133.
- **Taylor, A. (2006).** The effects of CALL versus traditional L1 glosses on L2 reading comprehension. *CALICO Journal*, 23(2), 309–318.
- **Thompson, L. C. (1965/1987).** *A Vietnamese Reference Grammar*. University of Hawai'i Press.
- **Trần Quang Huy (2024).** Sự chuyển dịch về mặt ngữ nghĩa của từ Hán Việt và những lỗi sai khi dịch Việt–Trung, Trung–Việt [The semantic alterations of Sino-Vietnamese words and common translation errors]. *Tạp chí Khoa học và Công nghệ – Đại học Đà Nẵng*, 22(8). https://jst-ud.vn/jst-ud/article/download/9282/6267/23464
- **Vu, D. V., & Peters, E. (2020).** Learning L2 vocabulary from reading-only, reading-while-listening, and reading with textual input enhancement: Insights from Vietnamese EFL learners. *RELC Journal*.
- **Vu, D. V., & Peters, E. (2021).** Vocabulary in English language learning, teaching, and testing in Vietnam: A review. *Education Sciences*, 11(9), 563. https://doi.org/10.3390/educsci11090563
- **Webb, S., & Nation, P. (2017).** *How Vocabulary Is Learned*. Oxford University Press.
- **Yanagisawa, A., Webb, S., & Uchihara, T. (2020).** How do different forms of glossing contribute to L2 vocabulary learning from reading?: A meta-regression analysis. *Studies in Second Language Acquisition*, 42(2), 411–438. https://doi.org/10.1017/S0272263119000688
- **Yoshii, M. (2006).** L1 and L2 glosses: Their effects on incidental vocabulary learning. *Language Learning & Technology*, 10(3), 85–101.
- **Yun, J. (2011).** The effects of hypertext glosses on L2 vocabulary acquisition: A meta-analysis. *Computer Assisted Language Learning*, 24(1), 39–58.
