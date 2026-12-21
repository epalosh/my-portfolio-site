'use client';

/* The phone spacing playground (development only, see page.tsx). The home page runs in a phone-sized frame; each
   slider sets one vertical gap, measured as the visible distance between two edges. Gaps stack, so changing one moves
   everything below it. Values persist in localStorage; "Copy" lists the changed gaps to bake into the CSS. */

import { useCallback, useEffect, useRef, useState } from 'react';

type Ctx = { d: Document; w: Window };
type Ctl = {
  id: string; group: string; label: string;
  edges: (c: Ctx) => [number, number];
  base: (c: Ctx) => number;
  css: (b: number) => string;
  always?: boolean;
};
type Measured = Record<string, { v0: number; b0: number }>;

const KEY = 'phone-tune';
const SIZES = [[375, 812], [390, 844], [430, 932]] as const;
const REM = 16;

/* the first rendered match: phone and desktop markup share class names, and one of them is display: none */
const el = (c: Ctx, s: string) => [...c.d.querySelectorAll<HTMLElement>(s)].find((e) => e.getClientRects().length > 0 && e.getBoundingClientRect().height > 0) ?? null;
const rect = (c: Ctx, s: string) => {
  const e = el(c, s);
  if (!e) throw new Error(`missing ${s}`);
  const r = e.getBoundingClientRect();
  return { top: r.top + c.w.scrollY, bottom: r.bottom + c.w.scrollY };
};
const top = (c: Ctx, s: string) => rect(c, s).top;
const bot = (c: Ctx, s: string) => rect(c, s).bottom;
const px = (c: Ctx, s: string, p: keyof CSSStyleDeclaration) => parseFloat(String(c.w.getComputedStyle(el(c, s)!)[p])) || 0;
const kids = (c: Ctx, s: string) => [...(el(c, s)?.children ?? [])].map((k) => k.getBoundingClientRect()).filter((r) => r.height > 0);
const lastBot = (c: Ctx, s: string) => Math.max(...kids(c, s).map((r) => r.bottom)) + c.w.scrollY;
const firstTop = (c: Ctx, s: string) => Math.min(...kids(c, s).map((r) => r.top)) + c.w.scrollY;

/* a gap between two sections: the first's bottom padding folds into the second's top padding */
const between = (id: string, group: string, label: string, a: string, b: string, bTop: (c: Ctx) => number): Ctl => ({
  id, group, label,
  edges: (c) => [lastBot(c, a), bTop(c)],
  base: (c) => px(c, a, 'paddingBottom') + px(c, b, 'paddingTop'),
  css: (v) => `#page ${a}{padding-bottom:0!important}#page ${b}{padding-top:${v}px!important}`,
});
const prop = (id: string, group: string, label: string, s: string, p: 'marginTop' | 'paddingTop' | 'paddingBottom', edges: Ctl['edges']): Ctl => ({
  id, group, label, edges,
  base: (c) => px(c, s, p),
  css: (v) => `#page ${s}{${p.replace(/[A-Z]/, (m) => '-' + m.toLowerCase())}:${v}px!important}`,
});

const CTLS: Ctl[] = [
  /* the hero stops centring itself: the space above the name and below the links become fixed heights */
  { id: 'hero-top', group: 'Hero', label: 'Bar → name', always: true,
    edges: (c) => [top(c, '.s-hero .phx'), top(c, '.s-hero .ptop')],
    base: (c) => top(c, '.s-hero .ptop') - top(c, '.s-hero .phx'),
    css: (v) => `#page .s-hero .phx::before{height:${v}px!important}` },
  prop('hero-name', 'Hero', 'Name → upper line', '.s-hero .pfx', 'marginTop', (c) => [bot(c, '.s-hero .ptop'), top(c, '.s-hero .pfx')]),
  prop('hero-cur', 'Hero', 'Upper line → “Currently”', '.s-hero .pfx .w', 'paddingTop', (c) => [top(c, '.s-hero .pfx .w'), top(c, '.s-hero .pfx .w dt')]),
  prop('hero-curb', 'Hero', '“Currently” → lower line', '.s-hero .pfx .w', 'paddingBottom',
    (c) => [bot(c, '.s-hero .pfx .w') - px(c, '.s-hero .pfx .w', 'paddingBottom'), top(c, '.s-hero .pfx .pr')]),
  prop('hero-links', 'Hero', 'Lower line → links', '.s-hero .pfx .pr', 'paddingTop', (c) => [top(c, '.s-hero .pfx .pr'), top(c, '.s-hero .pfx .ln')]),
  { id: 'hero-bot', group: 'Hero', label: 'Links → Experience', always: true,
    edges: (c) => [bot(c, '.s-hero .pfx'), top(c, '#experience .shead')],
    base: (c) => bot(c, '.s-hero .phx') - bot(c, '.s-hero .pfx'),
    css: (v) => `#page .s-hero .phx::after{height:${v}px!important}` },
  prop('exp-list', 'Experience', 'Title → list', '.s-exp .esc', 'marginTop', (c) => [bot(c, '#experience .shead'), top(c, '#experience .esc')]),
  between('inv-top', 'Experience', 'List → Involvements', '#experience', '#involvements', (c) => top(c, '#involvements .shead')),
  prop('inv-cards', 'Involvements', 'Title → cards', '.s-inv .lat', 'marginTop', (c) => [bot(c, '#involvements .shead'), top(c, '#involvements .lat')]),
  between('about-top', 'Involvements', 'Cards → About', '#involvements', '#about', (c) => top(c, '.s-about .pab')),
  prop('about-rest', 'About', 'Big text → small text', '.s-about .pab .rest', 'marginTop', (c) => [bot(c, '.s-about .pab .lead'), top(c, '.s-about .pab .rest')]),
  between('proj-top', 'About', 'About → Projects', '#about', '#projects', (c) => top(c, '#projects .shead')),
  prop('proj-cards', 'Projects', 'Title → cards', '.s-proj .psc', 'marginTop', (c) => [bot(c, '#projects .shead'), top(c, '#projects .psc')]),
  prop('contact-edge', 'Projects', 'Cards → dark block', '#projects', 'paddingBottom', (c) => [lastBot(c, '#projects'), top(c, '#contact')]),
  prop('contact-top', 'Contact', 'Dark block top → heading', '#contact', 'paddingTop', (c) => [top(c, '#contact'), top(c, '#contact .hd')]),
  between('footer-top', 'Contact', 'Contact → footer', '#contact', '#footer', (c) => firstTop(c, '#footer')),
];

const HERO_BASE = '#page .s-hero .phx{min-height:0!important;padding-top:0!important;padding-bottom:0!important}'
  + '#page .s-hero .phx::before,#page .s-hero .phx::after{content:"";flex:0 0 auto!important}';
const BAND = '#tune-band{position:absolute;left:0;right:0;z-index:2147483647;pointer-events:none;background:rgba(255,72,48,.22);'
  + 'border-top:1px solid rgba(255,72,48,.9);border-bottom:1px solid rgba(255,72,48,.9)}';

const rem = (v: number) => `${+(v / REM).toFixed(2)}rem`;
const load = (): Record<string, number> => { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { return {}; } };

export function Tune() {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState(1);
  const [scale, setScale] = useState(1);
  const [m, setM] = useState<Measured | null>(null);
  const [vals, setVals] = useState<Record<string, number>>({});
  const [active, setActive] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [w, h] = SIZES[size];

  const ctx = useCallback((): Ctx | null => {
    const f = frame.current;
    return f?.contentDocument && f.contentWindow ? { d: f.contentDocument, w: f.contentWindow } : null;
  }, []);

  /* measure the untouched page: entrance animations finished, no overrides */
  const measure = useCallback(async () => {
    const c = ctx();
    if (!c) return;
    setM(null);
    c.d.getElementById('tune-css')?.remove();
    await c.d.fonts.ready;
    await new Promise((r) => setTimeout(r, 300));
    c.d.getAnimations().forEach((a) => { try { a.finish(); } catch { /* infinite */ } });
    const out: Measured = {};
    const bad: string[] = [];
    for (const k of CTLS) {
      try {
        const [a, b] = k.edges(c);
        out[k.id] = { v0: b - a, b0: k.base(c) };
      } catch (e) { bad.push(`${k.label}: ${(e as Error).message}`); }
    }
    setErr(bad.join('\n'));
    const saved = load();
    setVals(Object.fromEntries(Object.keys(out).map((id) => [id, saved[id] ?? out[id].v0])));
    setM(out);
  }, [ctx]);

  /* the frame can finish loading before hydration attaches onLoad */
  useEffect(() => {
    const d = frame.current?.contentDocument;
    if (d?.readyState === 'complete' && d.URL !== 'about:blank') measure();
  }, [size, measure]);

  /* write the overrides into the framed page (phone widths only) */
  useEffect(() => {
    const c = ctx();
    if (!c || !m) return;
    let st = c.d.getElementById('tune-css');
    if (!st) { st = c.d.createElement('style'); st.id = 'tune-css'; c.d.head.appendChild(st); }
    const rules = CTLS.filter((k) => m[k.id] && (k.always || Math.abs(vals[k.id] - m[k.id].v0) > .01))
      .map((k) => k.css(Math.max(0, m[k.id].b0 + vals[k.id] - m[k.id].v0))).join('');
    st.textContent = `${BAND}@media (max-width:760px){${HERO_BASE}${rules}}`;
    const changed = Object.fromEntries(Object.entries(vals).filter(([id]) => m[id] && Math.abs(vals[id] - m[id].v0) > .01));
    localStorage.setItem(KEY, JSON.stringify({ ...load(), ...changed, ...Object.fromEntries(Object.keys(m).filter((id) => !(id in changed)).map((id) => [id, undefined])) }));
  }, [vals, m, ctx]);

  /* the highlighted gap: a band over it, scrolled into view when it is first picked */
  const band = useCallback((id: string | null, scroll: boolean) => {
    const c = ctx();
    if (!c) return;
    let b = c.d.getElementById('tune-band');
    const k = CTLS.find((x) => x.id === id);
    if (!k) { b?.remove(); return; }
    if (!b) { b = c.d.createElement('div'); b.id = 'tune-band'; c.d.body.appendChild(b); }
    try {
      const [ya, yb] = k.edges(c);
      Object.assign(b.style, { top: `${Math.min(ya, yb)}px`, height: `${Math.abs(yb - ya)}px` });
      if (scroll) {
        const vh = c.w.innerHeight;
        if (ya < c.w.scrollY + vh * .15 || yb > c.w.scrollY + vh * .85) c.w.scrollTo({ top: Math.max(0, (ya + yb) / 2 - vh / 2), behavior: 'instant' });
      }
    } catch { b.remove(); }
  }, [ctx]);
  useEffect(() => { band(active, true); }, [active, band]);
  useEffect(() => { band(active, false); }, [vals]); // eslint-disable-line react-hooks/exhaustive-deps

  /* fit the phone to the pane's height */
  useEffect(() => {
    const fit = () => { const s = stage.current; if (s) setScale(Math.min(1, (s.clientHeight - 48) / h, (s.clientWidth - 48) / w)); };
    const ro = new ResizeObserver(fit);
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, [w, h]);

  const changed = m ? CTLS.filter((k) => m[k.id] && Math.abs(vals[k.id] - m[k.id].v0) > .01) : [];
  const summary = changed.map((k) => `${k.group} · ${k.label}: ${rem(vals[k.id])} (was ${rem(m![k.id].v0)})`).join('\n');
  const groups = [...new Set(CTLS.map((k) => k.group))];

  return (
    <div className="tune">
      <style>{TUNE_CSS}</style>
      <aside className="tp">
        <header>
          <h1>Phone spacing</h1>
          <p>Each slider is one gap. Moving a gap moves everything below it.</p>
          <div className="row">
            <select value={size} onChange={(e) => setSize(+e.target.value)}>
              {SIZES.map(([sw, sh], i) => <option key={i} value={i}>{sw} × {sh}</option>)}
            </select>
            <button onClick={() => setVals(Object.fromEntries(Object.entries(m ?? {}).map(([id, x]) => [id, x.v0])))} disabled={!changed.length}>Reset all</button>
            <button onClick={() => { navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 1200); }} disabled={!changed.length}>
              {copied ? 'Copied' : 'Copy changes'}
            </button>
          </div>
        </header>
        {!m && <p className="note">Measuring the page…</p>}
        {err && <pre className="err">{err}</pre>}
        {m && groups.map((g) => (
          <section key={g}>
            <h2>{g}</h2>
            {CTLS.filter((k) => k.group === g && m[k.id]).map((k) => {
              const v = vals[k.id], v0 = m[k.id].v0, max = Math.max(v0 * 2, v0 + 10 * REM, 4 * REM);
              const dirty = Math.abs(v - v0) > .01;
              return (
                <label key={k.id} className={`ct${active === k.id ? ' on' : ''}${dirty ? ' dirty' : ''}`}
                  onMouseEnter={() => setActive(k.id)} onFocus={() => setActive(k.id)}>
                  <span className="lb">{k.label}</span>
                  <span className="vl">{rem(v)}{dirty && <button className="rs" title={`Reset to ${rem(v0)}`} onClick={(e) => { e.preventDefault(); setVals({ ...vals, [k.id]: v0 }); }}>↺</button>}</span>
                  <input type="range" min={v0 - m[k.id].b0} max={max} step={REM / 8} value={v}
                    onChange={(e) => setVals({ ...vals, [k.id]: +e.target.value })} />
                </label>
              );
            })}
          </section>
        ))}
        {changed.length > 0 && <pre className="sum">{summary}</pre>}
      </aside>
      <div className="stage" ref={stage} onMouseEnter={() => setActive(null)}>
        <div className="phone" style={{ width: w, height: h, transform: `scale(${scale})` }}>
          <iframe key={size} ref={frame} src="/" width={w} height={h} title="Home page at phone width" onLoad={measure} />
        </div>
      </div>
    </div>
  );
}

const TUNE_CSS = `
html, body { margin: 0; height: 100%; background: #e9e9e6; }
.tune { position: fixed; inset: 0; display: grid; grid-template-columns: 340px 1fr; font: 13px/1.35 var(--font-inter-tight, system-ui), system-ui, sans-serif; color: #151515; }
.tp { overflow-y: auto; background: #fafaf8; border-right: 1px solid #d6d6d2; padding: 18px 18px 40px; }
.tp h1 { font-size: 17px; margin: 0 0 4px; font-weight: 600; }
.tp header p { margin: 0 0 12px; color: #666; }
.tp .row { display: flex; gap: 6px; flex-wrap: wrap; }
.tp select, .tp header button { font: inherit; padding: 5px 9px; border: 1px solid #cfcfca; border-radius: 6px; background: #fff; cursor: pointer; color: inherit; }
.tp header button:disabled { opacity: .4; cursor: default; }
.tp section { margin-top: 18px; }
.tp h2 { font-size: 11px; text-transform: uppercase; letter-spacing: .08em; color: #888; margin: 0 0 4px; font-weight: 600; }
.ct { display: grid; grid-template-columns: 1fr auto; row-gap: 2px; padding: 7px 8px; margin: 0 -8px; border-radius: 6px; cursor: default; }
.ct.on { background: rgba(255,72,48,.09); }
.ct .vl { font-variant-numeric: tabular-nums; color: #555; display: flex; gap: 6px; align-items: center; }
.ct.dirty .vl { color: #d2361f; font-weight: 600; }
.ct .rs { font: inherit; border: 0; background: none; padding: 0; cursor: pointer; color: #999; }
.ct input { grid-column: 1 / -1; width: 100%; accent-color: #d2361f; margin: 2px 0 0; }
.note { color: #888; }
.err { color: #b00; white-space: pre-wrap; font-size: 11px; }
.sum { margin-top: 20px; padding: 10px; background: #f0efe9; border-radius: 6px; white-space: pre-wrap; font-size: 11px; }
.stage { position: relative; overflow: hidden; display: grid; place-items: center; }
.phone { flex: none; transform-origin: center; background: #000; border-radius: 28px; box-shadow: 0 0 0 10px #111, 0 30px 60px rgba(0,0,0,.25); overflow: hidden; }
.phone iframe { display: block; border: 0; }
@media (max-width: 760px) {
  .tune { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) 46%; }
  .tp { order: 2; border-right: 0; border-top: 1px solid #d6d6d2; padding-top: 12px; }
  .tp header p { display: none; }
}
`;
