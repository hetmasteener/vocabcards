# Vocabulary practice improvements for Cards and Context Quiz

**Scope** — Content and feedback quality in the existing study flow. This proposal adds no modes, learner classifications, storage fields, or research tasks for learners or maintainers.

## Learning goal

Help learners retrieve an English word after a delay and understand how to use it in a different sentence. Keep the existing exam decks, scheduled reviews, optional language support, and offline behavior.

## Requirements and limits of the evidence

| What to keep or improve | Evidence and boundary |
| --- | --- |
| Keep reviews distributed over time. Use the current due queue. | [Kim & Webb (2022), meta-analysis of spaced practice in second language learning](https://doi.org/10.1111/lang.12479). Spacing supports delayed learning. The research does not establish a universal day on which a word becomes mastered or validate this app's exact scheduling algorithm. |
| Keep Choose and Type. Give learners a chance to answer before displaying the solution, then show the target and the completed sentence. Preserve the option to reveal when stuck. | [Yang et al. (2021), systematic review and meta-analysis of classroom quizzing](https://doi.org/10.1037/bul0000309). Practice testing supports learning across settings. This broader evidence does not establish that typing always beats multiple choice for Vietnamese learners. |
| Improve the existing pair of examples for each revised word. Keep the target sense stable while varying the situation and surrounding words. Use the current sentence rotation. | [Frances, Martin & Duñabeitia (2020), contextual diversity in incidental vocabulary learning](https://doi.org/10.1371/journal.pone.0237570). This study concerns reading. Applying variety to quiz prompts is an editorial judgment. No particular number of examples or gain in exam scores is established. |
| Keep Vietnamese glosses available through the current hint controls. Check that each gloss fits the sense in both examples. | [Yanagisawa, Webb & Uchihara (2020), meta-regression on glossing in second-language reading](https://doi.org/10.1017/S0272263119000688). Glosses can support vocabulary learning during reading. The timing of a quiz hint is a design choice. |

## Example for editors

For *mitigate* in the sense *giảm nhẹ*, the two existing example slots could illustrate different uses.

- “The city planted trees to mitigate the effects of extreme heat.”
- “The factory installed quieter machines to mitigate noise pollution near the school.”

Both blanks also allow *reduce*. Feedback should identify *mitigate* as the deck target and show its use in the sentence. Avoid telling the learner that *reduce* is bad English. An exact match can establish whether the target was entered. It cannot judge every possible completion.

## Acceptance checks

- For each edited pair, check the meaning, grammar, natural word combinations, and Vietnamese gloss together. Confirm the target can be blanked without leaving its spelling visible in the prompt.
- Check the same item in Context Quiz and Sprint. When two valid examples are available, preserve rotation. Keep the existing fallback when only one works.
- In Type, keep the answer hidden until the learner responds or asks for help. In Listen & Type, play the word as intended. Describe a successful dictation as listening and spelling practice. It cannot certify independent word retrieval or pronunciation.
- Preserve saved progress and the current review schedule. Do not award new badges or infer speaking ability from a quiz score.
- For future content edits, regenerate the existing bundles and run `python3 scripts/build_dataset.py --check` and `python3 tests/validate_vocab.py --full`. These checks establish data integrity only.

## Standard for future additions

For each proposed learning feature, cite a study or synthesis that tests the relevant skill, identify the population and outcome, and state how the proposed exercise differs. Prefer direct second-language evidence when available. Keep unsupported scoring rules, effectiveness claims, and new tools out of scope. The references above provide a rationale for practice principles. They do not establish outcomes for this particular app.
