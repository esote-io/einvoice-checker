// End-to-end smoke test in real Chrome: samples, upload of a PDF, language switch, accessibility scan.
import { chromium } from 'playwright-core';
import { AxeBuilder } from '@axe-core/playwright';
const URL_ = process.env.URL ?? 'http://localhost:4173/';
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const requests = [];
page.on('request', (r) => requests.push(r.url()));
await page.goto(URL_ + '?lang=en');
const axeStart = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
await page.click('[data-sample="esote-sample-mistakes.xml"]');
await page.waitForSelector('#result:not([hidden])', { timeout: 60000 });
const h1 = await page.textContent('#result-h1');
const titles = await page.$$eval('.issue-title', (els) => els.map((e) => e.textContent));
await page.screenshot({ path: '/tmp/shot-mistakes.png', fullPage: true });
const axeResult = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
await page.click('[data-lang="de"]');
const h1de = await page.textContent('#result-h1');
const titlesDe = await page.$$eval('.issue-title', (els) => els.map((e) => e.textContent));
await page.click('#again');
await page.setInputFiles('#file', process.env.PDF);
await page.waitForSelector('#result:not([hidden])', { timeout: 60000 });
const h1pdf = await page.textContent('#result-h1');
await page.screenshot({ path: '/tmp/shot-pdf.png', fullPage: true });
// download report
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
const dlPath = '/tmp/report.pdf'; await dl.saveAs(dlPath);
await page.setViewportSize({ width: 390, height: 844 });
await page.screenshot({ path: '/tmp/shot-mobile.png', fullPage: true });
console.log(JSON.stringify({ h1, titles, h1de, titlesDe, h1pdf,
  axeStart: axeStart.violations.map((v) => `${v.id}: ${v.nodes.length}`), axeResult: axeResult.violations.map((v) => `${v.id}: ${v.nodes.length} ${v.nodes[0]?.target}`),
  errors, external: requests.filter((u) => !u.startsWith(URL_.replace(/\/$/, '')) && !u.startsWith('data:') && !u.startsWith('blob:')) }, null, 1));
await browser.close();
