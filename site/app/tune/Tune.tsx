'use client';

/* The spacing playground (development only, see page.tsx). The home page runs in a phone- or desktop-sized frame; each
   slider sets one vertical gap, measured as the visible distance between two edges. Gaps stack, so changing one moves
   everything below it. Values persist in localStorage; "Copy changes" lists the changed gaps to bake into the CSS.
   Phone values read in px / 16; desktop values in the page's own rem (100vw / 90: 16px at 1440). */

import { useCallback, useEffect, useRef, useState } from 'react';

type Ctx = { d: Document; w: Window };
type Delta = (id: string) => number;
type Ctl = {
  id: string; group: string; label: string;
  edges: (c: Ctx) => [number, number];
  /* the CSS value now (px), read from the untouched page; the slider moves it by as much as the gap moves */
  base?: (c: Ctx) => number;
  /* or: the part of the gap the CSS value does not hold, read with the mode's stacked base applied (value = gap − off) */
  off?: (c: Ctx) => number;
  css: (b: number, delta: Delta) => string;
  always?: boolean;
};
type Mode = {
  key: string; name: string; media: string; sizes: readonly (readonly [number, number])[];
  unit: (c: Ctx) => number; base: string; ctls: Ctl[];
};
type Measured = Record<string, { v0: number; b0: number }>;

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
const kebab = (p: string) => p.replace(/[A-Z]/g, (m) => '-' + m.toLowerCase());

/* a CSS property on one element, moved by as much as its gap moves */
const prop = (id: string, group: string, label: string, s: string, p: keyof CSSStyleDeclaration & string, edges: Ctl['edges']): Ctl => ({
  id, group, label, edges,
  base: (c) => px(c, s, p),
  css: (v) => `#page ${s}{${kebab(p)}:${v}px!important}`,
});

/* ---------- phones ---------- */

/* a gap between two sections: the first's bottom padding folds into the second's top padding */
const between = (id: string, group: string, label: string, a: string, b: string, bTop: (c: Ctx) => number): Ctl => ({
  id, group, label,
  edges: (c) => [lastBot(c, a), bTop(c)],
  base: (c) => px(c, a, 'paddingBottom') + px(c, b, 'paddingTop'),
  css: (v) => `#page ${a}{padding-bottom:0!important}#page ${b}{padding-top:${v}px!important}`,
});

const PHONE: Mode = {
  key: 'phone-tune', name: 'Phone', media: '(max-width:760px)', sizes: [[375, 812], [390, 844], [430, 932]],
  unit: () => 16,
  /* the hero's space above the name and below the links become fixed heights */
  base: '#page .s-hero .phx{min-height:0!important;padding-top:0!important;padding-bottom:0!important}'
    + '#page .s-hero .phx::before,#page .s-hero .phx::after{content:"";flex:0 0 auto!important}',
  ctls: [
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
    between('proj-top', 'About', 'About → Projects & Ventures', '#about', '#projects', (c) => top(c, '#projects .shead')),
    prop('proj-cards', 'Projects & Ventures', 'Title → cards', '.s-proj .psc', 'marginTop', (c) => [bot(c, '#projects .shead'), top(c, '#projects .psc')]),
    prop('contact-edge', 'Projects & Ventures', 'Cards → dark block', '#projects', 'paddingBottom', (c) => [lastBot(c, '#projects'), top(c, '#contact')]),
    prop('contact-top', 'Contact', 'Dark block top → heading', '#contact', 'paddingTop', (c) => [top(c, '#contact'), top(c, '#contact .hd')]),
    between('footer-top', 'Contact', 'Contact → footer', '#contact', '#footer', (c) => firstTop(c, '#footer')),
  ],
};

/* ---------- desktop ---------- */

/* Desktop sections are each a screen with their content centred, which would swallow a moved gap. Here they stack
   instead (no screen height, no centring, no padding or margins of their own), and each gap below is set as the next
   section's top padding: gap − (the space under the last section's content + the space above the next one's title). */
const gapTo = (id: string, group: string, label: string, a: string, b: string, first: string): Ctl => ({
  id, group, label,
  edges: (c) => [lastBot(c, a), top(c, first)],
  off: (c) => (bot(c, a) - lastBot(c, a)) + (top(c, first) - top(c, b)),
  css: (v) => `#page ${b}{padding-top:${v}px!important}`,
});

const DESKTOP: Mode = {
  key: 'desktop-tune', name: 'Desktop', media: '(min-width:761px)', sizes: [[1440, 900], [1280, 800], [1024, 768]],
  unit: (c) => parseFloat(c.w.getComputedStyle(c.d.documentElement).fontSize) || 16,
  base: '#page > :is(#experience,#involvements,#about,#projects,#contact){min-height:0!important;justify-content:flex-start!important;'
    + 'padding-top:0!important;padding-bottom:0!important;margin-top:0!important}#page > #footer{padding-top:0!important}',
  ctls: [
    prop('d-hero-bl', 'Hero', 'Top of stage → paragraph', '.s-hero .st > .bl', 'top', (c) => [top(c, '.s-hero .st'), top(c, '.s-hero .st > .bl')]),
    prop('d-hero-ph', 'Hero', 'Paragraph → portrait', '.s-hero .st > .ph', 'top', (c) => [bot(c, '.s-hero .st > .bl'), top(c, '.s-hero .st > .ph')]),
    prop('d-hero-nm', 'Hero', 'Name → bottom of first screen', '.s-hero', 'paddingBottom', (c) => [bot(c, '.s-hero .st > .nm'), bot(c, '.s-hero')]),
    /* Experience keeps its distance from the name when the name moves */
    { id: 'd-exp-top', group: 'Hero', label: 'Name → Experience',
      edges: (c) => [bot(c, '.s-hero .st > .nm'), top(c, '#experience .shead')],
      off: (c) => (bot(c, '.s-hero') - bot(c, '.s-hero .st > .nm')) + (top(c, '#experience .shead') - top(c, '#experience')),
      css: (v, delta) => `#page #experience{padding-top:${v - delta('d-hero-nm')}px!important}`, always: true },
    prop('d-exp-list', 'Experience', 'Title → list', '#experience > .wrap', 'marginTop', (c) => [bot(c, '#experience .shead'), top(c, '#experience > .wrap')]),
    gapTo('d-inv-top', 'Experience', 'List → Involvements', '#experience', '#involvements', '#involvements .shead'),
    prop('d-inv-cards', 'Involvements', 'Title → cards', '#involvements > .lat', 'marginTop', (c) => [bot(c, '#involvements .shead'), top(c, '#involvements > .lat')]),
    gapTo('d-about-top', 'Involvements', 'Cards → About', '#involvements', '#about', '#about > .ab-st'),
    gapTo('d-proj-top', 'About', 'About → Projects & Ventures', '#about', '#projects', '#projects .shead'),
    prop('d-proj-rows', 'Projects & Ventures', 'Title → projects', '#projects > .rows', 'marginTop', (c) => [bot(c, '#projects .shead'), top(c, '#projects > .rows')]),
    { id: 'd-contact-edge', group: 'Projects & Ventures', label: 'Projects & Ventures → dark block',
      edges: (c) => [lastBot(c, '#projects'), top(c, '#contact')],
      off: (c) => bot(c, '#projects') - lastBot(c, '#projects'),
      css: (v) => `#page #projects{padding-bottom:${v}px!important}` },
    { id: 'd-contact-top', group: 'Contact', label: 'Dark block top → heading',
      edges: (c) => [top(c, '#contact'), top(c, '#contact .hd')],
      off: (c) => top(c, '#contact .hd') - top(c, '#contact'),
      css: (v) => `#page #contact{padding-top:${v}px!important}` },
    gapTo('d-footer-top', 'Contact', 'Contact → footer', '#contact', '#footer', '#footer > .a'),
    prop('d-footer-b', 'Contact', 'Footer links → bottom line', '#footer > .b', 'marginTop', (c) => [bot(c, '#footer > .a'), top(c, '#footer > .b')]),
  ],
};

const MODES = [PHONE, DESKTOP];
const BAND = '#tune-band{position:absolute;left:0;right:0;z-index:2147483647;pointer-events:none;background:rgba(255,72,48,.22);'
  + 'border-top:1px solid rgba(255,72,48,.9);border-bottom:1px solid rgba(255,72,48,.9)}';
const load = (key: string): Record<string, number> => { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; } };
const frameDone = (w: Window) => new Promise((r) => w.requestAnimationFrame(() => w.requestAnimationFrame(r)));

export function Tune() {
  const frame = useRef<HTMLIFrameElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [mi, setMi] = useState(1);
  const [size, setSize] = useState(0);
  const [scale, setScale] = useState(1);
  const [unit, setUnit] = useState(16);
  const [m, setM] = useState<Measured | null>(null);
  const [vals, setVals] = useState<Record<string, number>>({});
  const [active, setActive] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const mode = MODES[mi];
  const [w, h] = mode.sizes[size] ?? mode.sizes[0];

  const ctx = useCallback((): Ctx | null => {
    const f = frame.current;
    return f?.contentDocument && f.contentWindow ? { d: f.contentDocument, w: f.contentWindow } : null;
  }, []);

  /* measure the untouched page (entrance animations finished, no overrides), then with the mode's stacked base */
  const measure = useCallback(async () => {
    const c = ctx();
    if (!c) return;
    setM(null);
    c.d.getElementById('tune-css')?.remove();
    await c.d.fonts.ready;
    await new Promise((r) => setTimeout(r, 300));
    c.d.getAnimations().forEach((a) => { try { a.finish(); } catch { /* infinite */ } });
    await frameDone(c.w);
    const out: Measured = {};
    const bad: string[] = [];
    const v0s: Record<string, number> = {};
    for (const k of mode.ctls) {
      try {
        const [a, b] = k.edges(c);
        v0s[k.id] = b - a;
        if (k.base) out[k.id] = { v0: b - a, b0: k.base(c) };
      } catch (e) { bad.push(`${k.label}: ${(e as Error).message}`); }
    }
    if (mode.ctls.some((k) => k.off)) {
      const st = c.d.createElement('style');
      st.textContent = `@media ${mode.media}{${mode.base}}`;
      c.d.head.appendChild(st);
      for (const k of mode.ctls) {
        if (!k.off || !(k.id in v0s)) continue;
        try { out[k.id] = { v0: v0s[k.id], b0: v0s[k.id] - k.off(c) }; } catch (e) { bad.push(`${k.label}: ${(e as Error).message}`); }
      }
      st.remove();
    }
    setErr(bad.join('\n'));
    setUnit(mode.unit(c));
    const saved = load(mode.key);
    setVals(Object.fromEntries(Object.keys(out).map((id) => [id, saved[id] ?? out[id].v0])));
    setM(out);
  }, [ctx, mode]);

  /* the frame can finish loading before hydration attaches onLoad */
  useEffect(() => {
    const d = frame.current?.contentDocument;
    if (d?.readyState === 'complete' && d.URL !== 'about:blank') measure();
  }, [size, mi, measure]);

  /* write the overrides into the framed page (at the mode's widths only) */
  useEffect(() => {
    const c = ctx();
    if (!c || !m) return;
    let st = c.d.getElementById('tune-css');
    if (!st) { st = c.d.createElement('style'); st.id = 'tune-css'; c.d.head.appendChild(st); }
    const delta: Delta = (id) => (m[id] ? vals[id] - m[id].v0 : 0);
    const rules = mode.ctls.filter((k) => m[k.id] && (k.always || k.off || Math.abs(delta(k.id)) > .01))
      .map((k) => k.css(Math.max(k.id === 'd-hero-ph' ? -1e4 : 0, m[k.id].b0 + delta(k.id)), delta)).join('');
    st.textContent = `${BAND}@media ${mode.media}{${mode.base}${rules}}`;
    const saved = Object.fromEntries(Object.keys(m).filter((id) => Math.abs(delta(id)) > .01).map((id) => [id, vals[id]]));
    localStorage.setItem(mode.key, JSON.stringify(saved));
  }, [vals, m, ctx, mode]);

  /* the highlighted gap: a band over it, scrolled into view when it is first picked */
  const band = useCallback((id: string | null, scroll: boolean) => {
    const c = ctx();
    if (!c) return;
    let b = c.d.getElementById('tune-band');
    const k = mode.ctls.find((x) => x.id === id);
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
  }, [ctx, mode]);
  useEffect(() => { band(active, true); }, [active, band]);
  useEffect(() => { band(active, false); }, [vals]); // eslint-disable-line react-hooks/exhaustive-deps

  /* fit the frame to the pane */
  useEffect(() => {
    const fit = () => { const s = stage.current; if (s) setScale(Math.min(1, (s.clientHeight - 48) / h, (s.clientWidth - 48) / w)); };
    const ro = new ResizeObserver(fit);
    if (stage.current) ro.observe(stage.current);
    return () => ro.disconnect();
  }, [w, h]);

  const rem = (v: number) => `${+(v / unit).toFixed(2)}rem`;
  const changed = m ? mode.ctls.filter((k) => m[k.id] && Math.abs(vals[k.id] - m[k.id].v0) > .01) : [];
  const summary = changed.length ? [`${mode.name} (${w} × ${h})`, ...changed.map((k) => `${k.group} · ${k.label}: ${rem(vals[k.id])} (was ${rem(m![k.id].v0)})`)].join('\n') : '';
  const groups = [...new Set(mode.ctls.map((k) => k.group))];

  return (
    <div className="tune">
      <style>{TUNE_CSS}</style>
      <aside className="tp">
        <header>
          <h1>Spacing</h1>
          <p>Each slider is one gap. Moving a gap moves everything below it.{mi === 1 && ' Desktop sections stack here instead of each filling a screen.'}</p>
          <div className="row">
            <div className="seg">
              {MODES.map((x, i) => <button key={x.key} className={i === mi ? 'on' : ''} onClick={() => { setMi(i); setSize(i === 1 ? 0 : 1); setActive(null); }}>{x.name}</button>)}
            </div>
            <select value={size} onChange={(e) => setSize(+e.target.value)}>
              {mode.sizes.map(([sw, sh], i) => <option key={i} value={i}>{sw} × {sh}</option>)}
            </select>
          </div>
          <div className="row">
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
            {mode.ctls.filter((k) => k.group === g && m[k.id]).map((k) => {
              const v = vals[k.id], v0 = m[k.id].v0;
              const dirty = Math.abs(v - v0) > .01;
              const lo = k.id === 'd-hero-ph' ? Math.min(0, v0 - 10 * unit) : v0 - m[k.id].b0;
              return (
                <label key={k.id} className={`ct${active === k.id ? ' on' : ''}${dirty ? ' dirty' : ''}`}
                  onMouseEnter={() => setActive(k.id)} onFocus={() => setActive(k.id)}>
                  <span className="lb">{k.label}</span>
                  <span className="vl">{rem(v)}{dirty && <button className="rs" title={`Reset to ${rem(v0)}`} onClick={(e) => { e.preventDefault(); setVals({ ...vals, [k.id]: v0 }); }}>↺</button>}</span>
                  <input type="range" min={lo} max={Math.max(v0 * 2, v0 + 10 * unit, 4 * unit)} step={unit / 8} value={v}
                    onChange={(e) => setVals({ ...vals, [k.id]: +e.target.value })} />
                </label>
              );
            })}
          </section>
        ))}
        {summary && <pre className="sum">{summary}</pre>}
      </aside>
      <div className="stage" ref={stage} onMouseEnter={() => setActive(null)}>
        <div className={`tframe ${mi === 0 ? 'tf-phone' : 'tf-desk'}`} style={{ width: w, height: h, transform: `scale(${scale})` }}>
          <iframe key={`${mi}-${size}`} ref={frame} src="/" width={w} height={h} title={`Home page at ${w} wide`} onLoad={measure} />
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
.tp .row { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 6px; }
.tp select, .tp header button { font: inherit; padding: 5px 9px; border: 1px solid #cfcfca; border-radius: 6px; background: #fff; cursor: pointer; color: inherit; }
.tp header button:disabled { opacity: .4; cursor: default; }
.tp .seg { display: inline-flex; }
.tp .seg button { border-radius: 0; }
.tp .seg button:first-child { border-radius: 6px 0 0 6px; }
.tp .seg button:last-child { border-radius: 0 6px 6px 0; margin-left: -1px; }
.tp .seg button.on { background: #151515; color: #fff; border-color: #151515; }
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
.tframe { flex: none; transform-origin: center; background: #000; overflow: hidden; }
.tframe.tf-phone { border-radius: 28px; box-shadow: 0 0 0 10px #111, 0 30px 60px rgba(0,0,0,.25); }
.tframe.tf-desk { border-radius: 6px; box-shadow: 0 0 0 1px #c9c9c4, 0 30px 60px rgba(0,0,0,.2); }
.tframe iframe { display: block; border: 0; }
@media (max-width: 760px) {
  .tune { grid-template-columns: 1fr; grid-template-rows: minmax(0, 1fr) 46%; }
  .tp { order: 2; border-right: 0; border-top: 1px solid #d6d6d2; padding-top: 12px; }
  .tp header p { display: none; }
}
`;
