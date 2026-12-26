// Optional browser smoke test. Run with Node, Playwright and Chromium installed.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const cards = require('../data/lexicon.json');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
    page.setDefaultTimeout(3000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.goto(process.env.TEST_URL || pathToFileURL(require.resolve('../index.html')).href);
    await page.click('#recallStart');
    const dialog = page.locator('#practice');
    const click = name => dialog.getByRole('button', { name, exact: true }).click();
    const answer = page.locator('#practiceAnswer');
    const prompt = () => dialog.locator('strong').innerText();
    const first = await prompt();
    await click('First letter');
    await answer.fill('wrong');
    await answer.press('Enter');
    assert.match(await dialog.innerText(), /target word/);
    await page.keyboard.press('Enter');
    for (let i = 1; i < 5; i++) {
      const clue = await prompt();
      const matches = cards.filter(c => clue === c.vi + ' (' + c.pos + ')');
      if (matches.length > 1) {
        await click('First letter');
        const initial = await dialog.locator('.practice-actions button').nth(1).innerText();
        matches.sort((a, b) => Number(b.word.startsWith(initial[0])) - Number(a.word.startsWith(initial[0])));
      }
      await answer.fill('  ' + matches[0].word.toUpperCase() + ' ');
      await answer.press('Enter');
      assert.match(await dialog.innerText(), /Matched!/);
      await page.keyboard.press('Enter');
    }
    assert.match(await dialog.innerText(), /4 \/ 5 matched/);
    await click('Retry missed words');
    assert.equal(await prompt(), first);
    assert.ok(await dialog.evaluate(d => d.scrollWidth <= d.clientWidth));
    await page.keyboard.press('Escape');
    assert.equal(await dialog.isVisible(), false);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
})();
