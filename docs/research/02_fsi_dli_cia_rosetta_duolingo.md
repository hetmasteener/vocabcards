# Crash-Learning Advanced Vocabulary: Lessons from FSI, DLI, CIA/ILI, Rosetta Stone, and Duolingo

**Prepared for:** `vocabcards` (zero-build static HTML/CSS/JS flashcard app — 1,263 advanced English words)  
**Scope:** Empirical and institutional pedagogy audit — separating documented methods from viral myths — translated into concrete, zero-build product specs.

---

## Executive Summary & Repository Baseline

No legitimate intensive language program teaches an adult to master nuanced, C1/C2 vocabulary in "11 days." Across seven decades of U.S. government training (FSI, DLI/DLIFLC, CIA/ILI) and large-scale edtech research (Rosetta Stone, Duolingo), rapid vocabulary acquisition relies on five converging mechanisms:

1. **Contextualized, active production beats passive flipping** — trying to retrieve or slot a word *before* seeing or hearing the model (even when wrong) yields higher recall and transfer than passive exposure (Kang et al., 2013, cited in [Chua & Pan, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/) and [ConvoLive Research](https://convolive.com/en/research/); [Chua & Pan, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/), *d* = 0.18–0.40 cued recall, *d* = 0.25–0.67 MCQ).
2. **Collocation, register, and valence precision define advanced proficiency** — empirical work on the Interagency Language Roundtable (ILR) scale shows that control of *collocations*, *register*, and *connotation* is precisely what separates Level 2 (limited working) from Level 3 (professional working / C1) proficiency ([Long et al., 2012](https://www.researchgate.net/publication/259419768_LINGUISTIC_CORRELATES_OF_SECOND_LANGUAGE_PROFICIENCY_Proof_of_Concept_with_ILR_2-3_in_Russian)).
3. **Timing matters for semantic clusters** — presenting unfamiliar near-synonyms *simultaneously on first exposure* causes interference and slows learning ([Tinkham, 1993](https://scholarsarchive.byu.edu/cgi/viewcontent.cgi?article=1103&context=rlj); [Pérez-Serrano et al., 2022](https://pmc.ncbi.nlm.nih.gov/articles/PMC9556891/)). Near-synonym contrast drills belong *after* initial form-meaning encoding, not before.
4. **Pure visual immersion hits a hard ceiling on abstract C1/C2 words** — Rosetta Stone's text-free Dynamic Immersion works for concrete objects and basic actions but collapses on abstract, legal, diplomatic, or graded-intensity words (`abrogate`, `abeyance`, `abstemious`, `acumen`) without verbal/narrative grounding and explicit contrast.
5. **Adaptive scheduling + low-friction micro-sessions drive consistency** — Duolingo's Half-Life Regression ([Settles & Meeder, 2016](https://research.duolingo.com/papers/settles.acl16.pdf)) reduced recall prediction MAE by ≥45% over Leitner and raised daily return rates by +12% in an A/B test comparing two HLR variants; forgiving habit loops keep learners returning across months.

### Current `vocabcards` Baseline (Inspected in Repo)

| Dimension | Current Implementation (`index.html`, `definitions.js`, `sentences.js`, `images/`) | Gap vs. Intensive Pedagogy |
| :--- | :--- | :--- |
| **Deck size & assets** | 1,263 entries in `WORDS` (`definitions.js`); 1,260 `.webp` images (missing: `lurid`, `macabre`, `risque`); raw legacy dictionary fragments appear (e.g., `"admonished": "Admonish \\Ad*mon\"ish\\, v. t. [imp. & p. p. ; p. pr."`) | Inflected/noisy headwords and missing metadata (no POS, lemma, valence, register, collocations, or IPA) |
| **Interaction model** | Passive 3D flip card (`click to reveal`) with word on front, definition + image + 2 sentences on back | Zero active retrieval, cloze production, distractor evaluation, or corrective feedback |
| **Scheduling & grading** | Binary `Know it` / `Still learning` buttons persisted in `localStorage` (`vocab_known`, `vocab_index`, `vocab_queue`) | No forgetting curve, half-life/stability estimate, due queue, or lapse tracking |
| **Audio loop** | Single-word `SpeechSynthesisUtterance` (`utt.lang = 'en-US'`, default `rate`) | No slow playback (`0.72x`), no sentence-level audio, no hear-first/shadowing loop |
| **Session pacing** | Endless linear/shuffled queue of 1,263 cards | No bounded micro-sprint cycle, daily goal, streak slack, or mastery gate |

---

## 1. U.S. Government Intensive Programs: FSI, DLI (DLIFLC), and CIA (ILI)

### 1.1 Documented Pedagogy vs. Internet Myths

Popular YouTube and marketing claims advertise a "Secret CIA Method to Learn Any Language in 11 Days" (e.g., [typical viral video](https://www.youtube.com/watch?v=PFTdxTn--Kw)), framing federal agencies as possessing hidden cognitive hacks that bypass study hours. **Primary government records explicitly refute this myth.**

| Institution | Official Target | Verified Full-Time Duration | Daily Load / Format | Key Source |
| :--- | :--- | :--- | :--- | :--- |
| **FSI** (U.S. Dept. of State, est. 1947) | ILR 3/3 (General Professional Proficiency; ~high B2/C1) | Cat I: 24–30 wks (552–690 class hrs)<br>Cat II: ~36 wks (828 hrs)<br>Cat III (incl. Vietnamese): ~44 wks (1,012 hrs)<br>Cat IV: 88 wks (2,200 hrs) | **23 class hrs/wk + 17 self-study hrs/wk**; 3–6 students max (3–4 for hard languages/advanced levels); native-speaker instructors | [U.S. Dept. of State (NFATC)](https://www.state.gov/national-foreign-affairs-training-center/foreign-language-training); [Jackson & Kaplan (2001/2003)](https://www.govtilr.org/Publications/TESOL03ReadingFull.htm) |
| **DLI / DLIFLC** (DoD, Monterey) | ILR 2 / 2+ / 3 via DLPT & OPI | 36–64 wks (e.g., Russian 48 wks; Arabic, Mandarin, Korean, Persian Farsi 64 wks) | **~6 class hrs/day** + 45 min special assistance/enhancement + ~3 hrs nightly homework; 5 days/wk | [DLIFLC Language Schools](https://www.dliflc.edu/academics/language-schools/); [Scott keynote PDF](http://unicode.org/iuc/iuc29/Scott-keynote.pdf) |
| **CIA / ILI** (est. 1951) | Mission-specific S-3+ interpersonal & analytical fluency | Multi-month core courses; **4-week (~300 hr) "Total Immersion"** capstone only for officers *already at* S-2 to S-3 | 12 students, **4:1 student–teacher ratio**, 08:30–22:00 target-language schedule; French 9/11 & Spanish 10/12 hit S-3+ | [CIA ILI (2022)](https://www.cia.gov/stories/story/language-empowers-mission/); Declassified Memo [`CIA-RDP78-06217A000200020008-5` (July 12, 1974)](https://www.cia.gov/readingroom/document/cia-rdp78-06217a000200020008-5) |

Two primary-source conclusions directly dismantle the "11-day" fantasy:
- **FSI ([Jackson & Kaplan, 2001/2003](https://www.govtilr.org/Publications/TESOL03ReadingFull.htm), Lesson 4):** *"The time necessary for a learner to develop professional proficiency in each language—proven again and again over a half century of language teaching—cannot be shortened appreciably. FSI has tried to shorten programs, and it has not succeeded."*
- **CIA 1974 Total Immersion Memo ([`CIA-RDP78-06217A000200020008-5`](https://www.cia.gov/readingroom/document/cia-rdp78-06217a000200020008-5), §5):** Even after a 300-hour, 4-week, exclusive-immersion sprint produced S-3 gains in officers who *already entered* at S-2/S-2+, the Language Learning Center concluded: *"Although it would be desirable to use such TI segments to shorten and strengthen our regular full-time courses, we recognize that it probably cannot be done."*

**What *actually* makes federal programs uniquely effective** is not a secret shortcut — it is (a) extreme **time on task**, (b) **accountability to real-world task proficiency** (embassy cables & DLPT/OPI tests), (c) **diagnostic feedback** paired with **explicit focus on form**, (d) **authentic domain-relevant contexts**, and (e) **structured active drills for automaticity** — every one of which (except 25 hrs/week live instructors) *can* be faithfully engineered into software.

---

### 1.2 Contextualized Collocation Drills & Pattern Automaticity

Legacy FSI Basic Courses drew on the Audio-Lingual Method — presenting new vocabulary inside a contextualized unit dialog first, then cementing automatic retrieval through five documented drill types ([FSI Drills Guide](https://www.fsi-language-courses.org/blog/how-to-use-the-fsi-drills-for-maximum-gain/)):

1. **Substitution drills** — swap a single slot (`abrogate the treaty` → cue: `policy` → `abrogate the policy`, cue: `contract` → `abrogate the contract`) to internalize **collocational frames** rather than isolated word–definition pairs.
2. **Transformation drills** — shift grammatical form, voice, or register (`She admonished the intern.` → passive/nominalized: `The intern received a sharp admonition.`), directly addressing inflected headwords like `admonished` and `adorned`.
3. **Response drills** — cue–response pairs forcing immediate meaning selection instead of echoing.
4. **Expansion (buildup) drills** — grow a sentence outward from the lexical chunk (`in abeyance` → `held in abeyance` → `The court held the ruling in abeyance.`).
5. **Combination drills** — fuse two clauses using the target connective or evaluative modifier.

**Why collocations matter at C1/C2:** In a landmark *Studies in Second Language Acquisition* proof-of-concept validation of the ILR scale, [Long et al. (2012)](https://www.researchgate.net/publication/259419768_LINGUISTIC_CORRELATES_OF_SECOND_LANGUAGE_PROFICIENCY_Proof_of_Concept_with_ILR_2-3_in_Russian) tested 33 diagnostic tasks (18 perception, 15 production) across phonology, morphology, syntax, lexis, and **collocations**. Control of collocational appropriateness and lexical depth statistically differentiated ILR 2, 2+, and 3 learners. Knowing that *abate* means "become less intense" is B2; knowing it collocates naturally with *storm, fever, anger, demand* (and *not* with *salary* or *building height*) is C1/ILR 3.

**DLI's modern digital evolution — GLOSS:** The Defense Language Institute's free [Global Language Online Support System (GLOSS)](https://dlsdc.com/blog/gloss/) replaces generic drills with authentic short passages/audio filtered by ILR level and topic (politics, economics, culture). Crucially, every text carries **six accompanying exercises** — predicting, matching, summarizing, and answering diagnostic questions — with response-level explanatory feedback.

> **Translation for `vocabcards`:** Add a compact **collocation frame** field (2–3 natural chunks per word, e.g., `abeyance`: *hold in abeyance*, *fall into abeyance*) and support **cloze-frame substitution** where the blank targets either the headword or its idiomatic partner preposition/noun.

---

### 1.3 Active Cloze & Production Over Passive Card-Flipping

FSI's operational rule is *"Study for mastery, not completion"* ([FSI Drills Guide](https://www.fsi-language-courses.org/blog/how-to-use-the-fsi-drills-for-maximum-gain/)). Similarly, Jackson & Kaplan ([2001/2003](https://www.govtilr.org/Publications/TESOL03ReadingFull.htm), Lesson 7) highlight **automaticity** — retrieving forms fast enough to free working memory for higher-order meaning — alongside Lesson 9 (**"notice the gap"**): learners must actively *produce* language and immediately compare their output against proficient usage.

Peer-reviewed cognitive research strongly reinforces this government practice:
- **Attempt before imitation:** **Kang, Gollan, & Pashler (2013)** (*Psychonomic Bulletin & Review*, 20(6), 1259–1265; cited in [Chua & Pan, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/) and summarized in [ConvoLive Research](https://convolive.com/en/research/)) demonstrated that forcing learners to attempt retrieving/producing a foreign word *first*, and only *then* hearing the model, outperforms repeating after the model in both comprehension and production — with zero penalty to pronunciation accuracy.
- **Role-play production in CIA Total Immersion:** Attachment A of the 1974 CIA memo ([`CIA-RDP78-06217A000200020008-5`](https://www.cia.gov/readingroom/document/cia-rdp78-06217a000200020008-5)) shows technical vocabulary sessions immediately followed by unscripted small-group skits (*Cold Approach*, *Briefing*, *Walk-In*) — never passive reading lists.

> **Translation for `vocabcards`:** Defaulting to passive card-flip (`word → flip → read definition`) is the lowest-retention workflow possible. Make **active cloze / recall** the default study loop (see a diagnostic sentence with `_____` + hint toggle, pick or type the word, *then* flip/reveal the model card + audio + collocations). Add an optional self-check **produce-a-sentence** prompt on mastered reviews (evaluated locally only as a metacognitive check, or paired with exemplar comparison to "notice the gap").

---

### 1.4 Register, Connotation & Diplomatic Valence Calibration

One of the sharpest insights in FSI's published institutional lessons comes from **Lesson 9** ([Jackson & Kaplan, 2001/2003](https://www.govtilr.org/Publications/TESOL03ReadingFull.htm)): returned Peace Corps Volunteers who lived abroad for 2–3 years and sounded fluent and idiomatic routinely *failed* diplomatic precision standards because they lacked nuanced control of register and connotation — FSI had to *"take the machine apart and put it back together again,"* deliberately slowing learners down to monitor word choice.

CIA training formalized the same principle socially: Week III of the 1974 Total Immersion schedule ([`CIA-RDP78-06217A000200020008-5`](https://www.cia.gov/readingroom/document/cia-rdp78-06217a000200020008-5), Attachment A) ran a **13:30 "Cocktail Exercise" (role-play)** immediately followed by a **15:00 "Linguistic Critique of Exercise"** — explicitly calibrating diplomatic tone, rapport-building phrases, and register boundaries.

In the U.S. government's ILR assessment ([National Academies, 2020](https://www.nationalacademies.org/read/25748/chapter/4)), FSI cross-checks holistic ILR 3 ratings against a five-factor 120-point index (accent, grammar, vocabulary, fluency, comprehension) where lexical precision and appropriateness determine pass/fail.

**Why this is vital for `vocabcards`' 1,263 GRE-level words:** Nearly half of the deck carries strong evaluative **valence** (polarity) or **register** markers that raw WordNet glosses flatten out:
- **Positive / approving:** `accolade`, `acumen`, `adept`, `adroit`, `abstemious` (tempered approval/restraint)
- **Negative / critical / pejorative:** `abase`, `abhor`, `abject`, `abomination`, `abrasive`, `abysmal`, `acerbic`, `acidulous`, `acquisitive`, `acrimonious`, `adulation` (excessive/flattering praise — *NOT* neutral admiration!), `adulterate`
- **Neutral / formal / legal-academic:** `abeyance`, `abrogate`, `abridge`, `accretion`, `abscission` (technical/botanical)

> **Translation for `vocabcards`:** Tag every word in static metadata with:
> - `valence`: `positive` | `negative` | `neutral` | `mixed` (displayed as a compact subtle pill on the back — e.g., `− negative · formal`, *hidden* on the front so it doesn't leak test answers, and optionally tested explicitly as a fast valence-check micro-prompt!)
> - `register`: `formal` | `literary` | `academic` | `legal` | `technical` | `general` | `pejorative`
> - **Usage trap note** (1 line max for deceptive words, e.g., `adulation` ≠ healthy praise; `acquisitive` = greedily eager to acquire, negative tone).

---

### 1.5 Semantic Contrast Clusters — and the Interference Caveat

Advanced learners frequently ask for **near-synonym groups** (e.g., *acerbic / acidulous / acrimonious / abrasive*, or *abate / subside / mitigate / assuage*) so they can choose the exact diplomatic or GRE-precision word. **However, peer-reviewed SLA research reveals a major trap that naive flashcard apps fall into.**

- **Interference when introduced together:** [Tinkham (1993, *System* 21, 371–380; 1997)](https://scholarsarchive.byu.edu/cgi/viewcontent.cgi?article=1103&context=rlj), Waring (1997), [Nation (2000, *TESOL Journal* 9, 6–10)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9556891/), Nakata & Suzuki (2018/2019, *Studies in Second Language Acquisition* 41, 287–311), and Korochkina, Bürki, & Nickels (2021, *Journal of Memory and Language* 120) all show that **introducing brand-new words in semantically similar coordinate sets causes cross-association interference**, slower access, and higher within-set error rates.
- **Recent quantitative evidence:** [Pérez-Serrano, Nogueroles-López, & Duñabeitia (2022, *Frontiers in Psychology* 13:997951)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9556891/) (*n* = 102) tested semantically clustered vs. unrelated novel words across 1, 4, and 8 audiovisual exposures. At **8 exposures**:
  - **Cued recall accuracy:** **56.4%** (unrelated) vs. **42.6%** (semantically related) — significant Relatedness × Exposure interaction, *F*(2, 202) = 11.92, *p* < .001, η²ₚ = 0.106.
  - **Recognition error rate:** **29.2%** (unrelated) vs. **41.0%** (semantically related) — main effect *F*(1, 101) = 10.84, *p* = .001.
- **Where contrast *does* help:** Nation (2000) and [near-synonym FITB research](https://www.researchgate.net/publication/322411895_Towards_a_Better_Learning_of_Near-Synonyms_Automatically_Suggesting_Example_Sentences_via_Fill_in_the_Blank) emphasize that interference hits *completely unfamiliar or poorly established words*. Once a learner already recognizes at least one anchor term or has completed initial form–meaning encoding, **explicit contrastive disambiguation** ("how does `acrimonious` differ from `acerbic`?") sharpens lexical boundaries and eliminates confusion errors — just like DLI/FSI advanced seminars.

> **Translation for `vocabcards` — The Two-Stage Contrast Rule:**
> - **Stage 1 (New / Learning Queue):** Keep each 10-word sprint **semantically unrelated / thematically dispersed** (do *not* put `acerbic`, `acidulous`, and `acrimonious` in the same first-exposure batch!).
> - **Stage 2 (Post-Encoding Disambiguation & Card Back):** Once a word is unlocked/seen (or in the optional **"Nuance Lab"** / card-back `"Compare"` drawer), show a 1-line **Contrast Cluster** comparing it against 2–3 *already-known or high-frequency anchors*:
>   - e.g., `acrimonious` (bitter, hostile *dispute/divorce*) vs. `acerbic` (sharp, biting *wit/remark*) vs. `abrasive` (harsh, rubbing-people-wrong *manner/personality*).

---

### 1.6 Auditory-Orthographic Loop (Normal + Slow Speech Shadowing)

In both FSI drills ([FSI Drills Guide](https://www.fsi-language-courses.org/blog/how-to-use-the-fsi-drills-for-maximum-gain/)) and DLI language labs, learners are instructed to **speak responses aloud at normal volume** — never silently subvocalizing. Modern SLA research validates **shadowing** (repeating heard speech immediately, tracking prosody and stress) as an effective bottom-up phonological processing tool ([Hamada, 2016/2017/2018](http://contact.teslontario.org/wp-content/uploads/2018/08/Hamada-Shadowing.pdf); [2025 Systematic Review, *Taylor & Francis*](https://www.tandfonline.com/doi/full/10.1080/29984475.2025.2546827)): shadowing improves phoneme perception, lexical stress decoding, working-memory phonological loop capacity, and oral intelligibility.

For **advanced polysyllabic English words** (`abnegate`, `abstemious`, `aboriginal`, `acrimonious`), silent reading creates severe *orthographic–phonological decoupling* (learners recognize the spelling on the GRE yet mispronounce or fail to recognize it in fast speech). Pairing:
1. **Normal-rate speech** (`1.0x`) for prosodic realism and chunk rhythm,
2. **Slow-rate speech** (`0.72x–0.75x`) to expose syllable boundaries, stress, and consonant clusters, and
3. **Attempt-first shadowing** (try saying it from the card prompt *before* clicking normal/slow audio, per Kang et al., 2013, cited in [Chua & Pan, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/))

closes the auditory-orthographic loop **at zero hosting cost** using the browser's native `Web Speech API` (`SpeechSynthesisUtterance.rate`), upgraded from single-word playback to **word + sentence playback**.

> **Browser caveat (note for implementation):** Web Speech API voices vary across OS/Chrome/Safari; expose a simple voice selector if >1 English voice exists, gracefully handle missing `rate` nuances, and pair TTS with precomputed **IPA + primary stress marking** (`ab·STE·mi·ous /æbˈstiː.mi.əs/`).

---

### 1.7 Short Intensive "Mission Briefing" Sprints (10-Word Focused Mastery Cycles)

> **Transparency note:** "10-word mission briefing sprints" is **not** a proprietary CIA/FSI trademarked formula — it is a **product adaptation** synthesizing documented elements from all three institutions: FSI's *"mastery before advancing"* unit cycles, DLI's **45-minute enhancement blocks** and **GLOSS 6-exercise micro-modules**, and CIA Total Immersion's focused single-topic blocks with immediate critique.

For a solo learner tackling **1,263 words**, an unbounded 1,263-card scroll creates cognitive fatigue and attrition (the exact failure mode documented by [Nielson, 2011](https://scholarspace.manoa.hawaii.edu/bitstreams/282cee47-650e-4c81-96ba-58666ffb4893/download)). A bounded **10-word "Briefing Sprint" (~6–8 minutes)** converts the deck into 127 achievable missions:

1. **Briefing (60–90 sec):** Select 10 *semantically unrelated* words (e.g., 6 new/due + 4 lapse/review — keeping new words dispersed to avoid interference). Display compact mission card: word, IPA, 1-line meaning, valence/register badge, 1 collocation. Optional Normal + Slow TTS shadowing pass.
2. **Recognition & Valence Drill (~90 sec):** Rapid 4-option contextual cloze (or meaning-check) with same-POS distractors and instant contrastive feedback. Missed items re-enter the back of the *same* sprint queue (FSI mastery rule).
3. **Production & Disambiguation (~2–3 min):** Cloze with typed prefix/full word (or letter-tile word bank fallback) + 1–2 contrast checks for previously seen words (`acerbic` vs. `acrimonious`). Attempt-before-audio replay of the full winning sentence.
4. **Debrief & Graduation (~30 sec):** Summary of first-try accuracy, lapses queued for **earlier half-life review** (<24 h), and a *"Next Briefing Tomorrow?"* cue (implementation intention; Gollwitzer & Sheeran meta-analysis *d* = 0.65, cited in [ConvoLive Research](https://convolive.com/en/research/)).

---

## 2. Rosetta Stone (Dynamic Immersion): Successes & Hard Failure Mode at C1/C2

### 2.1 How It Works & Where Visual Immersion Succeeds

Founded in 1992, Rosetta Stone's **Dynamic Immersion** bans L1 translation entirely. Learners hear/read an L2 phrase and pick the matching photograph from a **4-picture contrastive matrix** (e.g., *The boy drinks water* vs. *The boy eats bread* vs. *The girl drinks water* vs. *The man runs*), progressing from concrete nouns to basic verb inflections and prepositions, plus speech repetition (`TruAccent`).

Where Dynamic Immersion genuinely succeeds:
- **Concrete, perceptually bounded vocabulary:** Physical objects, colors, quantities, spatial relations, basic bodily actions (*run, eat, drink, sleep*) — zero ambiguity in 4-way photo contrast.
- **Breaking L1 literal word-for-word translation habits:** Direct concept ↔ L2 sound/text linkage helps early beginners avoid translating every preposition or word order literally from their native language.
- **Pretesting effect with pictures:** [Chua & Pan (2026, *Cognitive Research: Principles and Implications* 11:20)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/) ran **four preregistered experiments** directly modeling Duolingo/Rosetta Stone word–image and image–word guessing-with-feedback (using concrete Spanish nouns). Guessing from 4 options *before* seeing feedback outperformed passive reading on:
  - **Cued recall:** *d* = 0.18–0.40 (Exp. 1: .41 vs. .31; Exp. 2 blocked: .40 vs. .30; Exp. 3: .56 vs. .45; Exp. 4 intermixed: .40 vs. .34).
  - **Multiple-choice recognition:** *d* = 0.25–0.67 in 3 of 4 experiments (Exp. 1: .92 vs. .81; Exp. 2: .93/.91 vs. .82/.79; Exp. 3 ceiling/null: .81 vs. .77, *p* = .173).
  - **Metacognition:** Learners *preferred* word–image pretesting over reading (56–62%, *p* ≤ .030).

### 2.2 Empirical Efficacy & Independent Critiques

| Study | Scope | Key Finding | Methodological Caveat |
| :--- | :--- | :--- | :--- |
| **[Vesselinov (2009)](http://resources.rosettastone.com/CDN/us/pdfs/Measuring_the_Effectiveness_RS-5.pdf)** | CUNY; beginner Spanish adults, 55 hrs Rosetta Stone | Mean WebCAPE 95% CI **220–255** (clears 6-course Seq. Sem. 2 threshold of 204, *below* 4-course [270] & 3-course [281]); 64.4% rose ≥1 ACTFL sublevel | Commissioned by Rosetta Stone; zero-beginner Spanish only; substantial dropout; modest (~1 semester) gain |
| **[Nielson (2011)](https://scholarspace.manoa.hawaii.edu/bitstreams/282cee47-650e-4c81-96ba-58666ffb4893/download)** | *LLT* 15(3); UMD CASL; *N* = 150 U.S. gov't employees (Spanish, Chinese, Arabic; 10 hrs/wk × 20 wks) | **Severe attrition** (*"precipitous drop-off once the study was underway"*); too few finishers to measure efficacy; concludes standalone software is *"unlikely to work by themselves"* | Workplace autonomy without instructor accountability or micro-pacing caused mass abandonment |
| **[Krashen (2013)](https://ijflt.com/wp-content/uploads/2021/03/Krashen-Rosetta-Stone.pdf)** | *IJFLE* 8(1), 22–24 | *"Tepid version of comprehensible input... not very interesting, and a long way from compelling"*; rejects marketing claim of *"fastest way"* | Theoretical & literature review critique |
| **[Lord (2016)](https://journals.ku.edu/iallt/article/download/8552/8057/18060)** | *IALLT J.* 46(1), 1–35; university Spanish comparison (45 hrs) | Comparable basic test scores to classroom beginners, **but** RS learners lacked conversational strategies, relied more on English in oral interviews, and *"felt lost at times and desired more explicit instruction"* | Small exploratory cohorts |

### 2.3 Exactly Where Dynamic Immersion Breaks Down on Abstract C1/C2/GRE Words

Notice that **every experiment in [Chua & Pan (2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/) used concrete, imageable nouns** (*bridge, egg, ball*). Even their introduction notes the boundary condition from **Potts & Shanks (2014)**: for obscure verbal definitions (*hispid–bristly*), bare pretesting rarely drives cued recall without semantic/verbal grounding.

Rosetta Stone's visual-only principle hits an **unrecoverable semantic wall** across the core of `vocabcards`:

| Word Category (in `vocabcards`) | Examples from `definitions.js` | Why Image-Only Immersion Fails | What Is Required Instead |
| :--- | :--- | :--- | :--- |
| **Legal / procedural / institutional verbs & nouns** | `abrogate`, `abeyance`, `accede`, `admonished` | A photo of a judge with a gavel could mean *rule, sentence, adjourn, postpone, veto, nullify, fine,* or *swear in* — **massive referential ambiguity**. | **Diagnostic cause–effect sentence** (e.g., *"Congress voted to abrogate the century-old treaty"*) + clean concise gloss. |
| **Graded intensity & nuanced attitudes** | `abase` vs. `abashed` vs. `abject`; `acerbic` vs. `acidulous` vs. `acrimonious` | Photos show "someone looking upset/stern" — indistinguishable across shame, embarrassment, misery, bitterness, and sarcasm! | **Situational narrative image** (supporting memory anchor, *never* sole definition) + **valence/intensity tag + contrast pair**. |
| **Habitual traits & dispositions** | `abstemious`, `acquisitive`, `adamant`, `adroit`, `adept` | A person refusing cake could be *allergic, full, fasting, dieting, disgusted,* or *abstemious* (habitual moderation!). | Temporal/habitual **verbal framing** (*"even during banquets, he stayed abstemious"*). |
| **Excessive / ironic valence** | `adulation` (excessive flattery), `accolade` (merited honor) | Both depict cheering crowds/awards! Text-free visuals **cannot distinguish ironic/pejorative degree** from sincere praise. | Explicit **valence warning** + diagnostic sentence showing sycophancy vs. merit. |
| **Abstract temporal/spatial/scientific terms** | `aberration`, `accretion`, `abscission`, `ubiquitous` | Surreal/symbolic AI art adds extraneous cognitive load and garbled hallucinated text labels without grounding the precise rule. | Clean, **text-free** visual metaphor *only as an optional episodic hook* — **never** with burned-in uppercase word labels (which leak the answer on visual quizzes and violate redundancy principles). |

> **Key takeaway for `vocabcards`:** Do **not** emulate Rosetta Stone's "zero-verbal-definition / 4-photo-only" doctrine. Instead, **borrow its visual–verbal guessing-with-feedback mechanic *inverted for C1/C2***: use a **4-option textual contextual cloze** (plus clean, text-free situational images on the card back/reveal as a *secondary episodic memory hook*, never as the primary semantic teacher).

---

## 3. Duolingo & Modern Adaptive Apps

### 3.1 Half-Life Regression (Settles & Meeder, ACL 2016) & Zero-Build Adaptation

In *"A Trainable Spaced Repetition Model for Language Learning"* ([ACL 2016, pp. 1848–1858](https://aclanthology.org/P16-1174/); [PDF](https://research.duolingo.com/papers/settles.acl16.pdf); [code & dataset](https://github.com/duolingo/halflife-regression)), Settles & Meeder modeled forgetting explicitly with an exponential decay curve grounded in Ebbinghaus/Pimsleur psycholinguistics:

$$\hat{p} = 2^{-\Delta / \hat{h}}, \qquad \hat{h}_{\Theta}(\mathbf{x}) = 2^{\Theta \cdot \mathbf{x}}$$

where $\Delta$ is elapsed time since last practice, $\hat{h}$ is estimated **memory half-life** (time until recall drops to 50%), and feature vector $\mathbf{x}$ encodes interaction history (`history_correct`, `history_incorrect`, `sqrt` transforms, and lexeme tags). The model jointly optimizes recall probability error and half-life prediction ($\alpha (h - \hat{h}_{\Theta}(\mathbf{x}))^2$ — dropping the $h$ term more than doubled MAE).

**Verified Results ([Settles & Meeder, 2016](https://research.duolingo.com/papers/settles.acl16.pdf); [secondary verification](https://axolotladventure.com/research/04-adaptive-engine-mastery-and-feedback); [stats fact-check](https://studycardsai.com/blog/spaced-repetition-statistics)):**
- Evaluated on **12.9 million** Duolingo learner–lexeme practice traces (approx. 13M dataset release):
  - **Mean Absolute Error (MAE):** HLR achieved **0.128** vs. **0.235** (Leitner production baseline) and **0.445** (Pimsleur) — a **≥45% MAE reduction** vs. Leitner.
  - **Feature ablation:** Practice history (`history_seen`, `history_correct`/`incorrect`, and half-life loss term) drove nearly all gains; **lexeme tag features had limited impact** (and overfitting word features actually hurt cold-start courses).
- **Production A/B test (`3.3M` students, 2 weeks):** Raised **daily engagement/return rate by +12%** for any activity. **Precision caveat:** that +12% came from comparing *two versions of Duolingo's own HLR model* (dropping overfit word features to generalize to new courses), *not* from comparing spaced repetition vs. zero SRS ([studycardsai.com](https://studycardsai.com/blog/spaced-repetition-statistics); [LLMday slides](https://llmday.com/2026-san-francisco-q4/slides/Qazybek_Beken_UC_Berkeley_The_LLM_Is_Not_the_System.pdf?v=42c0ae7631)).

**Crucial architecture lesson for `vocabcards` (single-learner static app):**  
You *cannot* train regression weights $\Theta$ or Duolingo's population-scale Birdbrain model from one learner's `localStorage` logs! As noted in adaptive-engine analyses, *"with fixed weights HLR collapses to a Leitner-style rule"* ([axolotladventure.com](https://axolotladventure.com/research/04-adaptive-engine-mastery-and-feedback)). Therefore, `vocabcards` should implement a **lightweight, deterministic, client-side half-life / DSR scheduler** (~40 lines of vanilla JS in `localStorage`) — either **fixed-parameter HLR** (for simple transparent `"Strength %"` meters derived from $p = 2^{-\Delta/h}$) or **FSRS default parameters** (stability $S$, difficulty $D$, retrievability $R$, 90% target retention — e.g., Anki's built-in FSRS benchmarked at log loss 0.3456 vs. SM-2's 0.616/0.722, [srs-benchmark summary](https://studycardsai.com/blog/spaced-repetition-statistics)). Store `{ reps, lapses, h, d, due, lastSeen, stage }` per word — and preserve export/import JSON backup so zero user progress is lost.

---

### 3.2 Birdbrain & Progressive Scaffolding (Recognition → Cloze → Active Recall)

Duolingo's **Birdbrain** model ([Bicknell & Brust, 2020](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/)) estimates both learner proficiency and exercise difficulty, feeding a **Session Generator** that targets "just-right" (*i* + 1) challenge — skipping already-mastered material while avoiding demoralizing overload. In A/B tests, Birdbrain-constructed lessons increased both learning gains and retention. *(Note: Birdbrain also has an important limitation documented in [evaluating LLM-generated lessons, 2026](https://arxiv.org/html/2603.18873v1): it optimizes difficulty, not professional domain relevance — another reason `vocabcards` should let learners pick/prioritize domain tags or sprint packs!)*

Paired with Birdbrain, *The Duolingo Method* whitepaper ([Freeman, Kittredge, Wilson, & Pajak, 2023](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf)) lowers learner anxiety by starting with **receptive exercises + optional tappable hints** and escalating task demand progressively. For `vocabcards`, each word can track a deterministic **4-rung Mastery Ladder** stored in `localStorage`:

| Stage | Task Type | Cognitive Demand | Advancement Rule |
| :--- | :--- | :--- | :--- |
| **0 — New (Briefing)** | Word + IPA + normal/slow audio + concise gloss + collocation + 1 diagnostic sentence | Familiarization (low anxiety) | Completes initial Briefing card view |
| **1 — Recognition** | 4-option **definition / clue match** *or* **valence polarity check** (`+ / − / 0`) with optional tappable hint | Evaluation / Recognition | Correct on first try → Stage 2 |
| **2 — Contextual Cloze** | Diagnostic sentence with `_____` blank; **4 smart same-POS distractors** (or word bank) | Contextual Evaluation & Collocation | Correct on first try (no hint) → Stage 3 |
| **3 — Active Recall / Contrast** | **Typed cloze** (with optional first-letter hint) **or** **Near-synonym contrast pair** (`acerbic` vs. `acrimonious`) + read-aloud shadowing | Cued Production / Fine Disambiguation | Correct on delayed review (≥1 day gap) → spaced maintenance (interval grows via `h`/FSRS) |

*Rule on failures:* Any wrong answer drops the item back one rung (or schedules an immediate intra-sprint retry + short `<24h` half-life), while **never locking the learner out** (see §3.4 on hearts dark patterns).

---

### 3.3 Smart Distractor Engineering (and the Double-Key Trap)

Naive random distractors (e.g., matching a verb `abrogate` against adjectives `abstemious`, `acrimonious`, `aboriginal`) teach **zero vocabulary** — learners eliminate three options purely by syntax (`to _____ the treaty` must be a verb!) or negative/positive tone.

NLP/CALL assessment literature highlights two complementary constraints ([AI in CALL Survey, 2025](https://arxiv.org/html/2505.02032v1); [DET Interactive Listening, 2024](https://pmc.ncbi.nlm.nih.gov/articles/PMC11571064/); [Closed-Loop Cloze/MCQ Generation, 2026](https://arxiv.org/html/2609.26087)):
1. **Grammatical & pragmatic plausibility:** Distractors must match the **same part of speech (POS)**, **inflectional form** (e.g., all past participles for `admonished`), **register**, and **similar valence/frequency** — forcing genuine semantic processing rather than syntactic guessing.
2. **Avoiding the "double-key" (over-similarity) trap:** As [closed-loop cloze item research (2026)](https://arxiv.org/html/2609.26087) and [PTAM distractor studies (2023)](https://www.psychologie-aktuell.com/fileadmin/Redaktion/Journale/ptam_2023-1/PTAM__1-2023_3_kor.pdf) warn, cloze items fail far more often than MCQs because a distractor that is *too* synonymous becomes a defensible second correct answer (**keyable distractor**). For example, in *"The diplomat's _____ tone ended talks"*, offering *both* `acrimonious` and `acerbic` without extra context breaks fairness — *unless* the sentence explicitly contains a discriminating cue (e.g., *"filled with bitter mutual resentment"*, favoring `acrimonious`).

**Zero-build distractor algorithm for `vocabcards`:**
- Precompute per-word metadata (`pos`, `inflection`, `valence`, `register`, `cluster_id`, `hard_distractors[3]` optionally LLM-audited offline at build-time with **semantic-substitution & collocational-cue-ban** checks, per [arXiv:2609.26087](https://arxiv.org/html/2609.26087) R0–R4 rules!).
- Runtime fallback selector in vanilla JS:
  1. Match exact `pos` + `inflection` (e.g., base verb vs. `-ed` vs. `-ing`).
  2. Prefer matching `valence` (when available) so tone doesn't trivially give away the answer — *unless* the exercise is explicitly a Valence Drill.
  3. Exclude any word sharing the same `synonym_group` / `cluster_id` (unless the sentence was explicitly authored as a *Stage 3 Contrast* item).
  4. Never leak the headword root/stem inside the sentence (check regex word boundaries & stem prefix) or inside any burned-in image!

---

### 3.4 Streak Mechanics, Micro-Pacing & Dark Patterns to Avoid

Duolingo's behavioral telemetry provides empirical proof that **consistency beats binge cramming**, alongside clear evidence on **what to copy vs. what to reject**:

- **What works (evidence-backed):**
  - **Bite-sized sessions (~5–8 min):** Short sessions remove the *"I don't have time"* barrier and keep working-memory load manageable (2024 microlearning review cited in [Million Whys](https://millionwhys.com/blog/apps-that-make-you-smarter); [Duolingo Method, 2023](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf)).
  - **Forgiving streaks ("slack"):** [Mansur (2022, Duolingo Blog)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) reports that learners reaching a 7-day streak are **3.6× more likely to complete their course** (correlational, not causal!), streak-extension animations lifted 7-day new-learner retention by **+1.7%**, and allowing up to **two Streak Freezes** *increased* relative DAUs by **+0.38%** rather than inducing laziness — consistent with UPenn/UCLA goal-slack findings (Sharif & Shu, 2017: *"5 of 7 days"* reserve goals outperform rigid 7/7 rules).
  - **Implementation intentions:** Closing a finished sprint with *"When will you run tomorrow's briefing?"* taps Gollwitzer & Sheeran's *d* = 0.65 effect ([ConvoLive Research](https://convolive.com/en/research/)).
- **Dark patterns to AVOID in `vocabcards`:**
  - **Hearts / Energy walls** that punish mistakes and block study after wrong answers — directly anti-learning, incentivizing error avoidance and safe guessing over productive struggle ([KeyToTech 2026 Architecture Guide](https://keytotech.com/blog/build-language-learning-app-architecture)).
  - **Presence-based streaks** (crediting merely opening the app) or **purchasable streak freezes** — reward genuine effort instead, e.g., **1 completed 10-word Briefing Sprint OR 15 spaced reviews** = 1 day, with **2 automatic rolling rest days per 7 days** built right into `localStorage` ([Memdora, 2026](https://arxiv.org/html/2607.25096v1)).
  - **Speed-over-accuracy leaderboards** — encourage shallow tapping instead of reflective evaluation of C1/C2 nuance.

---

### 3.5 Instant Corrective Feedback Loops

*The Duolingo Method* ([Freeman et al., 2023](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf)) explicitly grounds Duolingo's instant feedback in **Butler, Karpicke, & Roediger (2008)** (*Correcting a Metacognitive Error*): immediate answer feedback not only remediates **errors** (preventing false encoding and leveraging the hypercorrection effect), it also dramatically boosts retention of **low-confidence *correct* guesses** — learners who got lucky or hesitated need confirmation to consolidate the trace!

Compare three tiers of feedback:
- **Weak (binary flashcard/app anti-pattern):** `Wrong` / red X → learner knows *that* they failed, not *why* (`abrogate` vs. `abridge`?).
- **Strong (FSI/CIA/GLOSS style — "notice the gap"):** Immediate **elaborated contrastive feedback**:
  1. Highlight the target word **and its collocation frame** inside the completed sentence.
  2. Display *both* the user's wrong choice and the correct word side by side (1 line each: gloss + valence + collocation — e.g., *"You chose **abridge** (shorten a text/speech) · Correct: **abrogate** (formally cancel/repeal a treaty or law — legal register)."*).
  3. Trigger auto-replay (optional mute toggle) of the **correct sentence** in TTS so the learner hears the right form immediately in context.
  4. Re-queue the missed item **2–3 cards later inside the same sprint** (and shorten its next half-life `h`).

---

## 4. Feature Matrix Table: Translating Research Into `vocabcards`

All recommendations below preserve `vocabcards`' **zero-build static HTML/CSS/JS architecture** (precomputed static `.js`/`.json` data loaded via `<script>` tags + `localStorage` persistence + native `Web Speech API` — zero backend, zero bundler, offline-ready).

| Source / Program | Practice or Anti-Pattern | Verdict | Evidence Basis | Concrete `vocabcards` Design Spec |
| :--- | :--- | :---: | :--- | :--- |
| **FSI** | Contextualized collocation drills (substitution, expansion, transformation) | **ADOPT** | [FSI Drills Guide](https://www.fsi-language-courses.org/blog/how-to-use-the-fsi-drills-for-maximum-gain/); [Long et al. (2012)](https://www.researchgate.net/publication/259419768_LINGUISTIC_CORRELATES_OF_SECOND_LANGUAGE_PROFICIENCY_Proof_of_Concept_with_ILR_2-3_in_Russian) (ILR 2→3) | Add `collocations[]` (2–3 natural frames) + `lemma` + `forms[]` per word in `vocab_meta.js`; highlight target chunk in sentence cloze; flag inflected headwords (e.g., `admonished` → lemma `admonish`). |
| **FSI / CIA** | Active production & "attempt before model" over passive card flipping | **ADOPT** | Kang et al. (2013, via [Chua & Pan, 2026](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/)); [Chua & Pan (2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/) (*d* = 0.18–0.40); CIA 1974 TI skits | Make **Cloze/Quiz mode** default (passive Flip mode remains available as `"Browse"` toggle). Require choice/typed answer *before* revealing definition + back image + audio. |
| **FSI / CIA** | Register, diplomatic tone & valence calibration + immediate critique | **ADOPT** | [Jackson & Kaplan (2001/2003)](https://www.govtilr.org/Publications/TESOL03ReadingFull.htm) Lesson 9; CIA "Cocktail Exercise"; ILR 3 | Add `valence` (`pos`/`neg`/`neutral`/`mixed`), `register` (`formal`/`legal`/`literary`/`academic`), and 1-line `nuance_trap` note. Show on reveal/feedback; add fast optional Valence Drill (`+ / − / 0`). |
| **FSI / SLA** | Introducing unfamiliar near-synonyms *simultaneously* | **AVOID** *(re-sequence)* | [Tinkham (1993)](https://scholarsarchive.byu.edu/cgi/viewcontent.cgi?article=1103&context=rlj); [Pérez-Serrano et al. (2022)](https://pmc.ncbi.nlm.nih.gov/articles/PMC9556891/) (42.6% vs. 56.4% recall) | **Two-Stage Rule:** Assign `cluster_id` to prevent co-scheduling related new words inside the same 10-word sprint. Unlock `compare_with[]` contrast cards *only* in Stage 3 / card-back `"Nuance"` drawer after initial encoding. |
| **FSI / DLI** | Out-loud auditory-orthographic loop (normal + slow speech shadowing) | **ADOPT** | [Hamada (2016/2018)](http://contact.teslontario.org/wp-content/uploads/2018/08/Hamada-Shadowing.pdf); [2025 Review](https://www.tandfonline.com/doi/full/10.1080/29984475.2025.2546827); [FSI Drills](https://www.fsi-language-courses.org/blog/how-to-use-the-fsi-drills-for-maximum-gain/) | Upgrade `speak()` in `index.html` to 4 buttons/shortcuts: Word `1.0x` (`S`), Word `0.72x` (`Shift+S` / 🐢), Sentence `1.0x` (`A`), Sentence `0.72x`. Add `ipa` + stressed syllable display (`ab·STE·mi·ous`). |
| **FSI / DLI / CIA** | Bounded intensive cycles ("mission briefings") + "mastery not completion" | **ADAPT** | Adapted from FSI mastery rule, DLI 45-min / GLOSS 6-task modules, CIA daily blocks | Replace endless 1,263-card scroll with **10-word Briefing Sprints** (6–8 min): Brief → Check → Cloze/Produce → Debrief. Missed words re-queue inside the same sprint until answered correctly once. |
| **DLI GLOSS** | Authentic multi-exercise texts & topic filtering | **ADAPT** | [GLOSS review (DLS, 2023)](https://dlsdc.com/blog/gloss/) | Tag words by `domain` (`law/policy`, `science`, `psychology`, `rhetoric`, `literary`, `general`) so learners can run domain-focused sprints (fixing Birdbrain's content-relevance gap). |
| **FSI / CIA Myth** | Marketing promises of "fluency in 11 days" / skipping distributed practice | **AVOID** | [State Dept. hours](https://www.state.gov/national-foreign-affairs-training-center/foreign-language-training); [`CIA-RDP78-06217A000200020008-5`](https://www.cia.gov/readingroom/document/cia-rdp78-06217a000200020008-5) | Frame UI honestly as a **127-briefing multi-month mastery path** (e.g., 10–15 words/day = ~90–125 days to first pass + spaced reviews). Show **actual forecasted retention**, never inflated "100% mastered" counters. |
| **Rosetta Stone** | Visual–verbal guessing-with-feedback pretesting | **ADAPT** | [Chua & Pan (2026)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/) (*d* = 0.25–0.67 MCQ, *d* = 0.18–0.40 cued recall) | Use guessing-with-feedback *textually* (4-option contextual cloze / gloss match before reveal). Keep clean, **text-free** situational images as secondary episodic hooks on reveal — never hide definitions behind photos. |
| **Rosetta Stone** | Text-free immersion (banning concise glosses / L1 scaffolds) & burned-in labels | **AVOID** | [Lord (2016)](https://journals.ku.edu/iallt/article/download/8552/8057/18060); [Krashen (2013)](https://ijflt.com/wp-content/uploads/2021/03/Krashen-Rosetta-Stone.pdf); abstract C1/C2 analysis (§2.3) | Always provide crisp, cleaned L2 definitions (replacing raw WordNet/Webster artifacts like `admonished`), optional toggleable L1 gloss scaffold (per Research Report 03), and **strip hallucinated/uppercase text from images** (plus generate the 3 missing `.webp` files: `lurid`, `macabre`, `risque`). |
| **Rosetta Stone** | Monotonous identical exercise format across hundreds of items + zero support | **AVOID** | [Nielson (2011)](https://scholarspace.manoa.hawaii.edu/bitstreams/282cee47-650e-4c81-96ba-58666ffb4893/download) severe attrition; [Lord (2016)](https://journals.ku.edu/iallt/article/download/8552/8057/18060) | Rotate **4–5 crisp exercise templates** within each sprint (Gloss Match, Valence Check, Contextual Cloze, Typed Prefix Recall, Near-Synonym Contrast) + clear progress & debrief. |
| **Duolingo (HLR)** | Exponential forgetting curve scheduling (`p = 2^(-Δ/h)`) | **ADAPT** | [Settles & Meeder (2016)](https://research.duolingo.com/papers/settles.acl16.pdf) (≥45% MAE cut; +12% A/B return rate) | Replace binary `vocab_known` Set with per-word `srs` map in `localStorage` (`{ h, d, due, reps, lapses, stage }`) using **fixed-parameter HLR or FSRS default weights** + 4-button rating (`Again/Hard/Good/Easy`) on flip cards & automatic mapping from quiz outcomes. Add JSON export/import backup. |
| **Duolingo (Birdbrain)** | Progressive scaffolding & tappable hints | **ADOPT** | [Bicknell & Brust (2020)](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/); [Duolingo Method (2023)](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf) | 4-rung `stage` ladder (`Briefing → Recognition → Cloze → Typed/Contrast`). Provide optional **tappable hints** (1: register/valence, 2: first letter, 3: L1/synonym anchor); *record `hintUsed = true` so hinted answers don't inflate `h` / advance stage prematurely.* |
| **Duolingo / NLP** | Smart same-POS / same-valence distractors (without double-keys) | **ADOPT** | [AI in CALL (2025)](https://arxiv.org/html/2505.02032v1); [arXiv:2609.26087 (2026)](https://arxiv.org/html/2609.26087); [DET (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11571064/) | Precompute `pos`, `inflection`, `valence`, `cluster_id`, and offline-audited `hard_distractors[3]` per word. Runtime filter enforces matching POS/inflection, avoids same `cluster_id` (unless Stage 3 contrast), and verifies zero stem leakage. |
| **Duolingo** | Micro-sessions + forgiving streaks ("slack") | **ADAPT** | [Mansur (2022)](https://blog.duolingo.com/how-duolingo-streak-builds-habit/) (3.6× corr., +0.38% DAU w/ 2 Freezes) | Effort-based streak in `localStorage`: **1 completed sprint (10 words) OR 15 due reviews = 1 day**, plus **2 automatic rolling rest days per 7 days** (no fake purchases). Quiet, honest debrief counter + optional local `"daily goal"` selector (`5 / 10 / 20` words). |
| **Duolingo** | Instant elaborated corrective feedback (incl. low-confidence correct) | **ADOPT** | [Duolingo Method (2023)](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf) citing Butler et al. (2008); FSI/CIA critique | After *every* answer (right or wrong), show a compact 1–2 line feedback drawer: target collocation bolded in sentence + if wrong, side-by-side comparison (`chosen` vs. `target` gloss/valence/register) + optional TTS replay. No blocking popups. |
| **Duolingo** | Hearts/energy penalties, speed leaderboards, presence-only streak | **AVOID** | [KeyToTech (2026)](https://keytotech.com/blog/build-language-learning-app-architecture); [Memdora (2026)](https://arxiv.org/html/2607.25096v1) | Zero error caps, zero timers penalizing reflection, zero fake XP/coins. Making mistakes in C1/C2 nuance drills is the core encoding mechanism. |

---

## 5. Priority Implementation Roadmap (Zero-Build `vocabcards`)

1. **P0 — Data Cleanup & Minimal Schema Enrichment (offline Python script → `vocab_meta.js`):**
   - Audit and fix raw legacy dictionary entries (like `admonished` Webster markup) and generate the 3 missing `.webp` files (`lurid`, `macabre`, `risque`).
   - Add per-word static JSON fields: `lemma`, `pos`, `inflection`, `ipa`, `stress_display`, `gloss_short` (≤12 words), `valence`, `register`, `domain`, `collocations[2–3]`, `cluster_id`, `compare_with[]`, `nuance_trap`, and offline-verified `distractors[3]`.
2. **P1 — Core Learning Engine (`index.html`, vanilla JS + `localStorage`):**
   - Replace binary `vocab_known` Set with **fixed-parameter HLR/FSRS-lite scheduler** (`h`, `d`, `due`, `stage`, `lapses`) + 4-button manual grade + JSON backup/restore.
   - Ship **10-word Briefing Sprint** mode (semantically dispersed selection, intra-sprint error re-queueing, 4-stage progression, elaborated side-by-side corrective feedback).
   - Upgrade **TTS loop** to normal (`1.0x`) + slow (`0.72x`) for both headword and sentence, plus IPA/stress cue.
3. **P2 — Nuance & Habit Layer:**
   - Add **Stage 3 Near-Synonym Contrast Lab** (`cluster_id` pairs unlocked post-encoding) and fast **Valence Calibration Drill** (`+ / − / 0`).
   - Add **effort-based streak with 2 automatic rolling rest days per week**, sprint debrief screen with retrievability forecast (`Avg recall: 88%`), and keyboard shortcuts (`1–4` pick MCQ option, `H` hint, `S`/`Shift+S` word TTS normal/slow, `A`/`Shift+A` sentence TTS normal/slow, `Space` reveal).

---

## References

1. **U.S. Department of State — National Foreign Affairs Training Center (FSI).** *Foreign Language Training.* [state.gov](https://www.state.gov/national-foreign-affairs-training-center/foreign-language-training)
2. **Jackson, F. H., & Kaplan, M. A. (2001/2003).** *Theory and Practice in Government Language Teaching.* Foreign Service Institute / ILR (TESOL 2003 draft). [govtilr.org](https://www.govtilr.org/Publications/TESOL03ReadingFull.htm)
3. **National Academies of Sciences, Engineering, and Medicine (2020).** *A Principled Approach to Language Assessment: Considerations for the U.S. Foreign Service Institute* (Ch. 2: The FSI Testing Context). Washington, DC: NAP. [nationalacademies.org](https://www.nationalacademies.org/read/25748/chapter/4)
4. **FSI Language Courses.** *How to Use the FSI Drills for Maximum Gain.* [fsi-language-courses.org](https://www.fsi-language-courses.org/blog/how-to-use-the-fsi-drills-for-maximum-gain/)
5. **Defense Language Institute Foreign Language Center (DLIFLC).** *Language Schools* & *eLearning.* [dliflc.edu/academics/language-schools](https://www.dliflc.edu/academics/language-schools/) | [dliflc.edu/elearning](https://www.dliflc.edu/elearning/) | [Scott keynote PDF](http://unicode.org/iuc/iuc29/Scott-keynote.pdf)
6. **Diplomatic Language Services (2023).** *App of the Month: GLOSS (`gloss.dliflc.edu`).* [dlsdc.com](https://dlsdc.com/blog/gloss/)
7. **Long, M. H., Gor, K., Jackson, S., et al. (2012).** Linguistic Correlates of Second Language Proficiency: Proof of Concept with ILR 2–3 in Russian. *Studies in Second Language Acquisition*, 34, 99–126. [ResearchGate](https://www.researchgate.net/publication/259419768_LINGUISTIC_CORRELATES_OF_SECOND_LANGUAGE_PROFICIENCY_Proof_of_Concept_with_ILR_2-3_in_Russian)
8. **Central Intelligence Agency (2022).** *Language Empowers Mission: The Intelligence Language Institute.* [cia.gov](https://www.cia.gov/stories/story/language-empowers-mission/)
9. **Central Intelligence Agency — FOIA Reading Room (1974, declassified 2001).** *"Total Immersion" Language Training Experiment* (`CIA-RDP78-06217A000200020008-5`). [cia.gov/readingroom](https://www.cia.gov/readingroom/document/cia-rdp78-06217a000200020008-5)
10. **Hamada, Y. (2016/2018).** *Shadowing for Language Teaching.* TESL Ontario *Contact*. [PDF](http://contact.teslontario.org/wp-content/uploads/2018/08/Hamada-Shadowing.pdf) | **2025 Systematic Review:** *Taylor & Francis.* [tandfonline.com](https://www.tandfonline.com/doi/full/10.1080/29984475.2025.2546827)
11. **Pérez-Serrano, M., Nogueroles-López, M., & Duñabeitia, J. A. (2022).** Effects of semantic clustering and repetition on incidental vocabulary learning. *Frontiers in Psychology*, 13:997951. [PMC9556891](https://pmc.ncbi.nlm.nih.gov/articles/PMC9556891/) *(also reviewing Tinkham 1993/1997, Waring 1997, Nation 2000, Nakata & Suzuki 2018, Korochkina et al. 2021)*
12. **Vesselinov, R. (2009).** *Measuring the Effectiveness of Rosetta Stone®.* Queens College, CUNY (commissioned report). [PDF](http://resources.rosettastone.com/CDN/us/pdfs/Measuring_the_Effectiveness_RS-5.pdf)
13. **Nielson, K. B. (2011).** Self-study with language learning software in the workplace: What happens? *Language Learning & Technology*, 15(3), 110–129. [ScholarSpace](https://scholarspace.manoa.hawaii.edu/bitstreams/282cee47-650e-4c81-96ba-58666ffb4893/download)
14. **Krashen, S. (2013).** Rosetta Stone: Does not provide compelling input, research reports at best suggestive, conflicting reports on users' attitudes. *International Journal of Foreign Language Education*, 8(1), 22–24. [PDF](https://ijflt.com/wp-content/uploads/2021/03/Krashen-Rosetta-Stone.pdf)
15. **Lord, G. (2016).** Rosetta Stone for Language Learning: An Exploratory Study. *IALLT Journal of Language Learning Technologies*, 46(1), 1–35. [journals.ku.edu](https://journals.ku.edu/iallt/article/download/8552/8057/18060)
16. **Settles, B., & Meeder, B. (2016).** A Trainable Spaced Repetition Model for Language Learning. *Proceedings of the 54th Annual Meeting of the ACL*, 1848–1858. DOI: `10.18653/v1/P16-1174`. [ACL Anthology](https://aclanthology.org/P16-1174/) | [PDF](https://research.duolingo.com/papers/settles.acl16.pdf) | [GitHub](https://github.com/duolingo/halflife-regression)
17. **Bicknell, K., & Brust, C. (2020).** *Learning how to help you learn: Introducing Birdbrain!* Duolingo Blog. [blog.duolingo.com](https://blog.duolingo.com/learning-how-to-help-you-learn-introducing-birdbrain/)
18. **Freeman, C., Kittredge, A., Wilson, H., & Pajak, B. (2023).** *The Duolingo Method for App-based Teaching and Learning.* Duolingo Research Whitepaper. [PDF](https://duolingo-papers.s3.amazonaws.com/reports/Duolingo_whitepaper_duolingo_method_2023.pdf)
19. **Mansur, O. (2022).** *The habit-building research behind your Duolingo streak.* Duolingo Blog. [blog.duolingo.com](https://blog.duolingo.com/how-duolingo-streak-builds-habit/)
20. **Chua, T. J. E., & Pan, S. C. (2026).** Duolingo-inspired pretesting with words and pictures improves vocabulary learning. *Cognitive Research: Principles and Implications*, 11:20. [PMC12965936](https://pmc.ncbi.nlm.nih.gov/articles/PMC12965936/) *(also citing Kang, Gollan, & Pashler 2013 and Potts & Shanks 2014)*
21. **AI in CALL Survey (2025) & Closed-Loop Cloze/MCQ Generation (2026).** Distractor generation & key-ability constraints. [arXiv:2505.02032](https://arxiv.org/html/2505.02032v1) | [arXiv:2609.26087](https://arxiv.org/html/2609.26087) | [DET Interactive Listening (2024)](https://pmc.ncbi.nlm.nih.gov/articles/PMC11571064/)
22. **ConvoLive Research (2026), StudyCardsAI (2026), & AxolotlAdventure (2026).** Syntheses of Kang et al. (2013), Sharif & Shu (2017), Settles & Meeder (2016) caveats, and FSRS-6/7 `srs-benchmark` metrics. [convolive.com](https://convolive.com/en/research/) | [studycardsai.com](https://studycardsai.com/blog/spaced-repetition-statistics) | [axolotladventure.com](https://axolotladventure.com/research/04-adaptive-engine-mastery-and-feedback)
23. **Memdora (2026) & KeyToTech (2026).** Effort-based rewards vs. gamification dark patterns. [arXiv:2607.25096](https://arxiv.org/html/2607.25096v1) | [keytotech.com](https://keytotech.com/blog/build-language-learning-app-architecture)
