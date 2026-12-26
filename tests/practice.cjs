// Optional browser smoke test. Run with Node, Playwright and Chromium installed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
    page.setDefaultTimeout(3000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(process.env.TEST_URL || pathToFileURL(require.resolve('../index.html')).href);
    const firstWord = await page.locator('#flashcardMount .headword-lg').innerText();
    await page.click('#tabCloze');
    const choices = page.locator('#clozeMount .choice-btn');
    assert.equal(await choices.count(), 4);
    await page.selectOption('#quizFormat', 'type');
    const input = page.locator('#quizAnswer');
    assert.equal(await choices.count(), 0);
    await input.fill('  ' + firstWord.toUpperCase() + '  ');
    await input.press('Enter');
    assert.match(await page.locator('.feedback-verdict').innerText(), /Correct!/);
    await page.keyboard.press('Enter');
    await input.fill('draft');
    await page.getByRole('button', { name: 'First letter' }).click();
    assert.equal(await input.inputValue(), 'draft');
    await page.keyboard.press('1');
    await input.fill('wrong');
    await input.press('Enter');
    const verdict = page.locator('.feedback-verdict');
    assert.match(await verdict.innerText(), /Target word/);
    assert.ok(await page.isDisabled('#quizFormat'));
    await page.keyboard.press('Enter');
    assert.equal(await input.inputValue(), '');
    await page.selectOption('#quizFormat', 'choose');
    assert.equal(await choices.count(), 4);
    await choices.first().click();
    assert.ok(await verdict.isVisible());
    const cards = require('../data/lexicon.json');
    const dialog = page.locator('#practice');
    const click = name => dialog.getByRole('button', { name, exact: true }).click();
    const answer = page.locator('#practiceAnswer');
    await page.click('#tabFlashcard');
    // Capture utterances without depending on a particular OS voice.
    await page.addInitScript(() => {
      if (sessionStorage.noAudio) { delete window.speechSynthesis; return; }
      window.spoken = [];
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: {
        cancel() {}, getVoices() { return []; }, addEventListener() {},
        speak(u) {
          window.spoken.push([u.text, u.rate]);
          if (window.failAudio) u.onerror({ error: 'synthesis-failed' });
        }
      } });
    });
    await page.reload();
    await page.click('#dictationStart');
    const last = () => page.evaluate(() => window.spoken.at(-1));
    const [spoken, rate] = await last();
    const card = cards.find(c => (c.ttsText || c.word) === spoken);
    assert.ok(card);
    assert.equal(await dialog.locator('strong').count(), 0);
    assert.ok(!(await dialog.innerText()).includes(card.ipa));
    await click('Slow');
    assert.ok((await last())[1] < rate);
    await answer.fill(card.word);
    await answer.press('Enter');
    assert.ok((await dialog.innerText()).includes(card.ipa));
    assert.ok((await dialog.innerText()).includes(card.vi));
    await click('Play sentence');
    assert.equal((await last())[0], card.s_viet || card.s_global);
    await page.evaluate(() => { window.failAudio = true; });
    await click('Next');
    assert.match(await dialog.innerText(), /Audio unavailable/);
    for (let i = 0; i < 4; i++) await click('Skip');
    assert.match(await dialog.innerText(), /1 \/ 1 matched/);
    await page.evaluate(() => { window.failAudio = false; });
    await click('New round');
    const missed = await last();
    await click('Show answer');
    await click('Next');
    for (let i = 0; i < 4; i++) await click('Skip');
    await click('Retry missed words');
    assert.deepEqual(await last(), missed);
    await click('Close');
    await page.evaluate(() => { sessionStorage.noAudio = 'yes'; });
    await page.reload();
    await page.click('#dictationStart');
    await click('Open Context Quiz');
    assert.ok(await choices.first().isVisible());
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
