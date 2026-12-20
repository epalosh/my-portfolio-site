// Captures the real Satori product (archived demo, served by archive/scripts/serve.mjs on :4400) at 2×.
// Writes src/satori/*.png. Usage: node capture-satori.mjs
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';

const BASE = 'http://localhost:4400/archive/satori-prod-demo/';
const OUT = new URL('./src/satori/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });

async function session(theme, vw = 1440, vh = 900) {
  const ctx = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 2, colorScheme: theme });
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: 'networkidle' });
  const skip = page.getByRole('button', { name: 'Skip tour' });
  if (await skip.count()) await skip.click();
  if (theme === 'light') { const t = page.getByText('Light mode'); if (await t.count()) await t.first().click(); }
  return { ctx, page };
}

/* hide the archive frame and the demo-mode banner, close the tour, so only the product shows */
async function clean(page) {
  await page.addStyleTag({ content: `
    .ep-portfolio-bar, .ep-frame-l, .ep-frame-r, .ep-frame-b, body > footer { display: none !important; }
    .ep-stage { inset: 0 !important; }
    .ep-stage > div > .h-9.bg-accent-teal { display: none !important; }
  ` });
  for (let i = 0; i < 3; i++) {
    const skip = page.getByRole('button', { name: 'Skip tour' });
    if (await skip.count()) { await skip.first().click().catch(() => {}); await page.waitForTimeout(300); }
  }
  await page.mouse.move(5, 5);
  await page.waitForTimeout(500);
}

for (const theme of ['dark', 'light']) {
  const { ctx, page } = await session(theme);
  await clean(page);
  await page.screenshot({ path: `${OUT}home-${theme}.png` });
  const modules = await page.$$eval('a[href*="/modules/"]', (as) => [...new Set(as.map((a) => a.href))]);
  console.log(theme, 'modules', modules);
  let i = 0;
  for (const href of modules.filter((h) => /modules\/d/.test(h))) {
    i++;
    await page.goto(href, { waitUntil: 'networkidle' });
    await page.waitForTimeout(1200);
    await clean(page);
    await page.screenshot({ path: `${OUT}module${i}-${theme}.png` });
    await page.screenshot({ path: `${OUT}module${i}-${theme}-full.png`, fullPage: true });
  }
  await ctx.close();
}
/* a wide, short viewport suits a 2:1 card */
{
  const { ctx, page } = await session('dark', 1600, 800);
  const modules = await page.$$eval('a[href*="/modules/"]', (as) => [...new Set(as.map((a) => a.href))]);
  let i = 0;
  for (const href of modules.filter((h) => /modules\/d/.test(h))) {
    i++; await page.goto(href, { waitUntil: 'networkidle' }); await page.waitForTimeout(1200); await clean(page);
    await page.screenshot({ path: `${OUT}module${i}-dark-wide.png` });
  }
  await ctx.close();
}
await browser.close();
