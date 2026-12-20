// Quick look at a composition: node compositions/satori/peek.mjs <file.html> <outdir> [t1 t2 …] — screenshots at 1× (times in ms for .anim)
import { chromium } from 'playwright-core';
import { serve } from '../../serve.mjs';
const [file, out, ...ts] = process.argv.slice(2);
const server = await serve(0); const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: 1 });
await page.goto(`${origin}/compositions/satori/${file}`, { waitUntil: 'networkidle' });
await page.waitForFunction(() => !document.body.dataset.wait, null, { timeout: 30000 }).catch(() => {});
const name = file.replace(/\.(anim\.)?html$/, '');
for (const t of ts.length ? ts : ['0']) {
  await page.evaluate(async (t) => { for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; } if (window.seek) await window.seek(t);
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); }, Number(t));
  await page.screenshot({ path: `${out}/${name}-${t}.png` });
}
await browser.close(); server.close();
