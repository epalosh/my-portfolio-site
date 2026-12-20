// Renders every compositions/<project>/<variant>.html to out/<project>/<variant>.jpg at 2400 × 1200, then rebuilds review.html.
// Usage: node render.mjs [project] [variant]
import { chromium } from 'playwright-core';
import { readdirSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { buildReview } from './review.mjs';
import { serve } from './serve.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const [onlyProject, onlyVariant] = process.argv.slice(2);
const comps = join(root, 'compositions');

const server = await serve(0);
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: 2 });
for (const project of readdirSync(comps)) {
  if (onlyProject && project !== onlyProject) continue;
  const dir = join(comps, project);
  mkdirSync(join(root, 'out', project), { recursive: true });
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.html') && !f.endsWith('.anim.html'))) {
    const variant = f.replace(/\.html$/, '');
    if (onlyVariant && variant !== onlyVariant) continue;
    await page.goto(`${origin}/compositions/${project}/${f}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.body.dataset.wait, null, { timeout: 15000 }).catch(() => console.warn('  (timed out waiting on', f, ')'));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(150);
    const out = join(root, 'out', project, `${variant}.jpg`);
    await page.screenshot({ path: out, type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1200, height: 600 } });
    console.log('rendered', project, variant);
  }
}
await browser.close();
server.close();
buildReview(root);
