// Renders animated compositions to seamless MP4 loops (+ a poster JPG and a small GIF for comparison).
// A composition is animated when its file name ends in `.anim.html`. Its <body> sets:
//   data-duration="4000"   loop length in ms (required)
//   data-fps="30"           optional, default 30
// Time is driven frame by frame, so output is smooth and deterministic:
//   - every CSS animation / transition / WAAPI animation is paused and set to currentTime = t
//     (write CSS animations with `animation-duration` = the loop length, or a divisor of it, so the loop is seamless)
//   - if the page defines `window.seek = async (t) => {...}`, it is awaited each frame (use it for <video> seeking,
//     canvas drawing or anything JS-driven). t is in ms.
//   - `data-wait` on <body> works as in render.mjs.
// Usage: node render-anim.mjs [project] [variant] [--scale 1.333] [--gif]
// Output: out/<project>/<variant>.mp4 (1600×800 by default), <variant>.jpg (poster, frame at data-poster ms or 60%); <variant>.gif only with --gif.
import { chromium } from 'playwright-core';
import { readdirSync, mkdirSync, rmSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { serve } from './serve.mjs';
import { buildReview } from './review.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n, d) => { const i = args.indexOf(n); return i < 0 ? d : args.splice(i, 2)[1]; };
const scale = Number(flag('--scale', '1.3334'));
const gif = args.includes('--gif') && args.splice(args.indexOf('--gif'), 1); // GIFs are opt-in: MP4 is the deliverable
const [onlyProject, onlyVariant] = args;
const comps = join(root, 'compositions');

const server = await serve(0);
const origin = 'http://127.0.0.1:' + server.address().port;
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 600 }, deviceScaleFactor: scale });

for (const project of readdirSync(comps)) {
  if (onlyProject && project !== onlyProject) continue;
  const dir = join(comps, project);
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.anim.html'))) {
    const variant = f.replace(/\.anim\.html$/, '');
    if (onlyVariant && variant !== onlyVariant) continue;
    await page.goto(`${origin}/compositions/${project}/${f}`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !document.body.dataset.wait, null, { timeout: 30000 }).catch(() => console.warn('  (timed out waiting on', f, ')'));
    await page.evaluate(() => document.fonts.ready);
    const { duration, fps, poster } = await page.evaluate(() => ({
      duration: Number(document.body.dataset.duration || 4000), fps: Number(document.body.dataset.fps || 30),
      poster: document.body.dataset.poster ? Number(document.body.dataset.poster) : null }));
    const frames = Math.round(duration / 1000 * fps);
    const tmp = join(root, '.frames', project, variant);
    rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
    mkdirSync(join(root, 'out', project), { recursive: true });
    const seek = (t) => page.evaluate(async (t) => {
      for (const a of document.getAnimations()) { a.pause(); a.currentTime = t; }
      if (window.seek) await window.seek(t);
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, t);
    for (let i = 0; i < frames; i++) {
      await seek(i * 1000 / fps);
      await page.screenshot({ path: join(tmp, `${String(i).padStart(4, '0')}.png`), clip: { x: 0, y: 0, width: 1200, height: 600 } });
    }
    await seek(poster ?? duration * .6);
    const base = join(root, 'out', project, variant);
    await page.screenshot({ path: base + '.jpg', type: 'jpeg', quality: 90, clip: { x: 0, y: 0, width: 1200, height: 600 } });
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', join(tmp, '%04d.png'),
      '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'slow', '-movflags', '+faststart', base + '.mp4']);
    if (gif) execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(fps), '-i', join(tmp, '%04d.png'), '-vf',
      `fps=${Math.min(fps, 20)},scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=192[p];[b][p]paletteuse=dither=sierra2_4a`, base + '.gif']);
    rmSync(tmp, { recursive: true, force: true });
    console.log('animated', project, variant, `${frames} frames`);
  }
}
await browser.close();
server.close();
buildReview(root);
