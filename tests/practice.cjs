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
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
