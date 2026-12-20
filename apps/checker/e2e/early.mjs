// Regression test: a sample clicked the instant the page loads must still finish,
// and an empty file must show an inline error on the start screen.
import { chromium } from 'playwright-core';
const URL_ = process.env.URL ?? 'http://localhost:4173/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const out = {};
for (let i = 0; i < 3; i++) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(URL_ + '?lang=en', { waitUntil: 'commit' });
  await page.click('[data-sample="esote-sample-mistakes.xml"]');
  const t0 = Date.now();
  await page.waitForSelector('#result:not([hidden])', { timeout: 30000 });
  out[`early${i}`] = Date.now() - t0;
  await ctx.close();
}
const ctx = await browser.newContext();
const page = await ctx.newPage();
await page.goto(URL_ + '?lang=en');
await page.setInputFiles('#file', { name: 'empty.xml', mimeType: 'text/xml', buffer: Buffer.alloc(0) });
await page.waitForFunction(() => document.querySelector('#start-error')?.textContent);
out.empty = await page.textContent('#start-error');
out.emptyFocus = await page.evaluate(() => document.activeElement?.id);
out.startVisible = await page.isVisible('#start');
console.log(JSON.stringify(out, null, 1));
await browser.close();
