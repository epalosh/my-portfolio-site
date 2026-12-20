// Rebuild of the OpenFOV main window (src/openfov/ui/main_window.py, axis_panel.py, pose_readout.py,
// resources/ui/openfov.qss). Layout and colours follow the source; the camera frame is a stock photo, and every
// landmark / angle shown is the real MediaPipe output for that photo (from <src>.face.json).
import { mk, getJSON, size, gizmo, curve, PREVIEW_INDICES, C } from '/compositions/openfov/of.js';

const css = `
.ofw { position:absolute; width:1080px; background:#14181d; color:#e2e6ea; font:400 12.7px/1.2 'Segoe UI','Inter Tight',system-ui,sans-serif; overflow:hidden; border:1px solid #2c333b; }
.ofw .tb { height:32px; display:flex; align-items:center; padding:0 0 0 12px; background:#10141a; border-bottom:1px solid #2c333b; color:#d6dbe1; font-size:12px }
.ofw .tb .ic { width:14px; height:14px; border-radius:50%; background:#34ae9e; margin-right:9px }
.ofw .tb .ctl { margin-left:auto; display:flex; height:100% }
.ofw .tb .ctl i { width:46px; height:100%; position:relative }
.ofw .tb .ctl i::before { content:''; position:absolute; left:18px; top:15px; width:10px; height:1px; background:#9aa4ad }
.ofw .tb .ctl i.mx::before { top:11px; height:9px; width:9px; background:none; border:1px solid #9aa4ad }
.ofw .tb .ctl i.x::before, .ofw .tb .ctl i.x::after { content:''; position:absolute; left:17px; top:15px; width:13px; height:1px; background:#9aa4ad; transform:rotate(45deg) }
.ofw .tb .ctl i.x::after { transform:rotate(-45deg) }
.ofw .mb { height:24px; display:flex; gap:18px; align-items:center; padding:0 12px; font-size:12.5px; color:#d6dbe1 }
.ofw .mb u { text-decoration:none; border-bottom:1px solid #d6dbe1 }
.ofw .body { padding:10px 12px; display:flex; flex-direction:column; gap:10px }
.ofw .split { display:flex; gap:10px }
.ofw .left { flex:1; display:flex; flex-direction:column; gap:6px }
.ofw .row { display:flex; align-items:center; gap:6px; height:30px }
.ofw .combo { flex:1; height:28px; background:#1a1f25; border:1px solid #2c333b; border-radius:3px; padding:0 10px; display:flex; align-items:center; position:relative }
.ofw .combo::after { content:''; position:absolute; right:10px; top:10px; width:5px; height:5px; border-right:1.5px solid #9aa4ad; border-bottom:1.5px solid #9aa4ad; transform:rotate(45deg) }
.ofw .btn { height:30px; padding:0 14px; display:flex; align-items:center; background:#232a32; border:1px solid #353e48; border-radius:3px }
.ofw .cam { position:relative; background:#0a0d10; height:var(--camh,330px) }
.ofw .right { width:300px; display:flex; flex-direction:column; gap:6px }
.ofw .pose { height:220px; background:#0a0d10 }
.ofw .badge { color:#7a838c; font-size:12px; padding-left:2px }
.ofw .ro { background:#1a1f25; border:1px solid #2c333b; border-radius:4px; padding:10px 12px; flex:1; font:400 18.6px/1.3 'JetBrains Mono',Consolas,monospace; white-space:pre; color:#d6dbe1 }
.ofw .axes { display:flex; gap:8px }
.ofw .ax { flex:1; background:#1a1f25; border:1px solid #2c333b; border-radius:4px; padding:8px 10px 10px; display:flex; flex-direction:column; gap:6px }
.ofw .ax .t { display:flex; align-items:center; gap:14px; height:22px } .ofw .ax .t b { font-weight:700; margin-right:auto }
.ofw .cb { display:flex; align-items:center; gap:6px; color:#d6dbe1 }
.ofw .cb i { width:16px; height:16px; border:1px solid #44505c; border-radius:3px; background:#1a1f25; position:relative }
.ofw .cb.on i { background:#34ae9e; border-color:#34ae9e }
.ofw .cb.on i::after { content:''; position:absolute; left:5px; top:1.5px; width:4px; height:8px; border-right:2px solid #0f1216; border-bottom:2px solid #0f1216; transform:rotate(45deg) }
.ofw .sl { display:flex; align-items:center; gap:8px; height:22px } .ofw .sl > span:first-child { width:78px }
.ofw .track { flex:1; height:4px; border-radius:2px; background:#2c333b; position:relative }
.ofw .track b { position:absolute; left:0; top:0; bottom:0; width:20%; background:#34ae9e; border-radius:2px }
.ofw .track i { position:absolute; left:20%; top:50%; width:14px; height:14px; margin:-7px 0 0 -7px; border-radius:50%; background:#cfeae5; border:1px solid #34ae9e }
.ofw .rs { color:#7a838c; font-size:10.7px }
.ofw .crv { height:118px }
`;

export async function appWindow(host, o) {
  if (!document.getElementById('ofw-css')) { const s = document.createElement('style'); s.id = 'ofw-css'; s.textContent = css; document.head.appendChild(s); }
  const d = await getJSON(o.src + '.face.json');
  const fmt = (n, v) => `${n}${' '.repeat(6 - n.length)}${((v >= 0 ? '+' : '-') + Math.abs(v).toFixed(2)).padStart(7)}°`;
  const axis = (name, key) => `<div class="ax"><div class="t"><b>${name}</b><span class="cb on"><i></i>enabled</span><span class="cb"><i></i>invert</span></div>
    <div class="sl"><span>Sensitivity:</span><span class="track"><b></b><i></i></span><span style="width:52px">1.00x</span><span class="rs">Reset</span></div>
    <div class="row" style="height:28px"><span style="width:78px">Curve:</span><span class="combo">Linear (default)</span></div>
    <svg class="crv" data-k="${key}"></svg></div>`;
  const w = document.createElement('div'); w.className = 'ofw'; host.appendChild(w);
  if (o.camh) w.style.setProperty('--camh', o.camh + 'px');
  w.innerHTML = `<div class="tb"><span class="ic"></span>OpenFOV<span class="ctl"><i></i><i class="mx"></i><i class="x"></i></span></div>
  <div class="mb"><span><u>F</u>ile</span><span><u>P</u>rofile</span><span><u>V</u>iew</span><span><u>H</u>elp</span></div>
  <div class="body">
    <div class="split">
      <div class="left">
        <div class="row"><span>Camera:</span><span class="combo">${o.camera || 'USB Camera'}</span><span style="width:4px"></span><span class="btn">Calibrate</span><span class="btn">Pause preview</span></div>
        <div class="cam"><svg class="camsvg" width="100%" height="100%"></svg></div>
        <div class="row"><span>Profile:</span><span class="combo" style="flex:0 0 220px">iRacing</span><span class="btn">Save</span><span class="btn">Save As…</span><span class="btn">Rename…</span><span class="btn">Delete</span></div>
      </div>
      <div class="right">
        <svg class="pose"></svg>
        <div class="badge">● no game detected</div>
        <div class="badge">○ no game is reading head tracking</div>
        <div class="ro">${fmt('yaw', d.yaw)}\n${fmt('pitch', d.pitch)}\n${fmt('roll', d.roll)}</div>
      </div>
    </div>
    <div class="axes">${axis('Yaw', 'yaw')}${axis('Pitch', 'pitch')}${axis('Roll', 'roll')}</div>
  </div>`;
  // camera preview: aspect-preserving fit on #0a0d10, mirrored like the app's preview, green crosses on the 21 preview landmarks
  const camsvg = w.querySelector('.camsvg'), [cx, cy, cw, ch] = o.crop;
  camsvg.setAttribute('viewBox', `${cx} ${cy} ${cw} ${ch}`); camsvg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
  const flip = o.mirror ? `translate(${2 * cx + cw} 0) scale(-1 1)` : '';
  const cp = mk('clipPath', { id: 'camclip' }, mk('defs', {}, camsvg)); mk('rect', { x: cx, y: cy, width: cw, height: ch }, cp);
  const g = mk('g', { transform: flip }, mk('g', { 'clip-path': 'url(#camclip)' }, camsvg));
  mk('image', { href: o.src, x: 0, y: 0, width: d.w, height: d.h, style: o.grade ? `filter:${o.grade}` : '' }, g);
  const r = cw / 640 * 3 * (o.crossScale || 1), sw = cw / 640 * 2 * (o.crossScale || 1);
  for (const i of PREVIEW_INDICES) { const [x, y] = d.pts[i]; mk('path', { d: `M${x - r} ${y}H${x + r}M${x} ${y - r}V${y + r}`, stroke: o.crossColor || 'rgb(60,230,90)', 'stroke-width': sw }, g); }
  // pose widget (mapped pose == raw pose with linear curves at 1.00x)
  const pose = w.querySelector('.pose'), pw = 300, ph = 220; pose.setAttribute('viewBox', `0 0 ${pw} ${ph}`);
  const pg = mk('g', {}, pose);
  mk('path', { d: `M8 ${ph / 2}H${pw - 8}M${pw / 2} 8V${ph - 8}`, stroke: 'rgb(30,36,42)', 'stroke-width': 1, 'stroke-dasharray': '4 3' }, pg);
  gizmo(pg, pw / 2, ph / 2, Math.min(pw, ph) * 0.36, d, { crosshair: false });
  // curve editors with the live input dot at the real angle
  for (const s of w.querySelectorAll('.crv')) {
    const W = s.clientWidth || 316, H = 118; s.setAttribute('viewBox', `0 0 ${W} ${H}`);
    curve(mk('g', {}, s), 10, 10, W - 20, H - 20, { preset: 'linear', live: d[s.dataset.k] });
  }
  return { w, d };
}
