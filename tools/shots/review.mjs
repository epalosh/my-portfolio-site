// Builds review.html: every variant at real card size (341 × 171, the 1440px desktop frame), plus a row picker that
// shows one chosen variant per project side by side, as the site's Projects row would.
import { readdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORDER = ['openfov', 'satori', 'oasis', 'detailer'];
const CURRENT = { openfov: 'openfov.jpg', satori: 'satori.jpg', oasis: 'oasis.jpg', detailer: 'detailer.jpg' };

export function buildReview(root) {
  const outDir = join(root, 'out');
  const data = {};
  for (const p of ORDER) {
    const d = join(outDir, p);
    const files = existsSync(d) ? readdirSync(d) : [];
    const list = files.filter((f) => f.endsWith('.jpg')).map((f) => ({ f, t: statSync(join(d, f)).mtimeMs | 0 })).sort((a, b) => b.t - a.t);
    data[p] = [{ id: 'current', src: `/site/assets/img/${CURRENT[p]}` },
      ...list.map(({ f, t }) => { const id = f.replace('.jpg', ''); const mp4 = files.includes(id + '.mp4');
        return { id, src: `/out/${p}/${f}?v=${t}`, video: mp4 ? `/out/${p}/${id}.mp4?v=${statSync(join(d, id + '.mp4')).mtimeMs | 0}` : null }; })];
  }
  const html = `<!doctype html><meta charset="utf-8"><title>Project images: review</title>
<style>
  body { margin: 0; background: #F7F7F7; color: #1A1A1A; font: 500 13px/1.3 'Inter Tight', -apple-system, sans-serif; }
  header { position: sticky; top: 0; z-index: 5; background: #F7F7F7; padding: 20px 32px 16px; border-bottom: 1px solid rgba(0,0,0,.12); }
  h1 { font-size: 20px; letter-spacing: -.02em; margin: 0 0 12px; }
  .row { display: grid; grid-template-columns: repeat(4, 341px); gap: 24px; }
  .row figure { margin: 0; } .row img, .row video { width: 341px; height: 171px; object-fit: contain; background: #E9E9E9; display: block; }
  .row select { margin-top: 6px; width: 100%; font: inherit; }
  .phoneRow { display: flex; gap: 12px; margin-top: 12px; } .phoneRow img, .phoneRow video { width: 270px; height: 135px; object-fit: contain; background: #E9E9E9; }
  section { padding: 28px 32px; border-bottom: 1px solid rgba(0,0,0,.08); }
  h2 { font-size: 16px; margin: 0 0 14px; text-transform: capitalize; }
  .grid { display: grid; grid-template-columns: repeat(auto-fill, 341px); gap: 22px 24px; }
  .grid figure { margin: 0; cursor: zoom-in; } .grid img, .grid video { width: 341px; height: 171px; object-fit: contain; background: #E9E9E9; display: block; }
  figcaption { margin-top: 6px; opacity: .55; }
  #big { position: fixed; inset: 0; background: rgba(10,10,10,.92); display: none; place-items: center; z-index: 9; cursor: zoom-out; }
  #big img, #big video { max-width: 94vw; max-height: 88vh; } .loop { color: #0a7; font-weight: 600; } #big p { color: #ddd; position: absolute; bottom: 16px; left: 0; right: 0; text-align: center; }
</style>
<header><h1>Project images: pick one per project to see the row</h1>
  <div class="row" id="row"></div><div class="phoneRow" id="phone"></div></header>
<main id="main"></main><div id="big"><div id="bigm"></div><p></p></div>
<script>
const data = ${JSON.stringify(data)};
const media = (v, lazy) => v.video ? '<video src="' + v.video + '" poster="' + v.src + '" autoplay muted loop playsinline' + (lazy ? ' preload="none"' : '') + '></video>' : '<img' + (lazy ? ' loading="lazy"' : '') + ' src="' + v.src + '">';
const pick = JSON.parse(localStorage.pick || '{}');
const row = document.getElementById('row'), phone = document.getElementById('phone'), main = document.getElementById('main');
function draw() {
  row.innerHTML = ''; phone.innerHTML = '';
  for (const p of Object.keys(data)) {
    const v = data[p].find((x) => x.id === pick[p]) || data[p][data[p].length - 1];
    const f = document.createElement('figure');
    f.innerHTML = media(v) + '<select>' + data[p].map((x) => '<option' + (x.id === v.id ? ' selected' : '') + '>' + x.id + '</option>').join('') + '</select>';
    f.querySelector('select').onchange = (e) => { pick[p] = e.target.value; localStorage.pick = JSON.stringify(pick); draw(); };
    row.appendChild(f);
    phone.insertAdjacentHTML('beforeend', media(v));
  }
}
for (const p of Object.keys(data)) {
  const s = document.createElement('section');
  s.innerHTML = '<h2>' + p + ' <span style="opacity:.45;font-weight:500">(' + (data[p].length - 1) + ' variants)</span></h2><div class="grid">' +
    data[p].map((v) => '<figure data-p="' + p + '" data-id="' + v.id + '">' + media(v) + '<figcaption>' + v.id + (v.video ? ' <span class=loop>▶ loop</span>' : '') + '</figcaption></figure>').join('') + '</div>';
  main.appendChild(s);
}
main.onclick = (e) => { const f = e.target.closest('figure'); if (!f) return;
  const v = data[f.dataset.p].find((x) => x.id === f.dataset.id);
  document.getElementById('bigm').innerHTML = v.video ? '<video src="' + v.video + '" autoplay muted loop playsinline></video>' : '<img src="' + v.src + '">'; big.querySelector('p').textContent = f.dataset.p + ' / ' + f.dataset.id + '  (click a tile to also pick it with shift-click)';
  if (e.shiftKey) { pick[f.dataset.p] = f.dataset.id; localStorage.pick = JSON.stringify(pick); draw(); return; }
  big.style.display = 'grid'; };
big.onclick = () => big.style.display = 'none';
draw();
</script>`;
  writeFileSync(join(root, 'review.html'), html);
  console.log('review.html updated');
}

if (process.argv[1] && process.argv[1].endsWith('review.mjs')) buildReview(dirname(fileURLToPath(import.meta.url)));
