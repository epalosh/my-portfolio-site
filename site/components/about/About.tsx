'use client';

/* About: the title, the paragraph and the portrait (the hero's crop), placed on the 16-column grid.
   Entrance: the photo leads, wiping down from its top edge (1s, expo in-out, no zoom) once it is 12% into the window;
   the paragraph's lines ripple up .6s after the photo starts (.8s each, .02s apart, expo out). If the paragraph comes
   on screen first, it waits for the photo up to 1s. The title rises with the reveal layer.
   Phones show their own layout (.pab, "Lede"): no visible title and no photo; the first sentence set large, the rest
   small in a narrower column to the right under a rule. Reveal: the lede's lines rise; then the rule draws and the
   rest's lines rise (lib/motion/phone.ts). */

import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { about, img } from '@/content/site';
import { Pic } from '@/components/media/Pic';
import { SectionTitle } from '@/components/text/Line';
import { SplitText } from '@/components/text/SplitText';
import { fontReady, motionOn } from '@/lib/motion/env';
import { draw, isPhone, lines, motionSet, triggers } from '@/lib/motion/phone';
import './about.css';

const TOP = 'inset(0% 0% 100% 0%)';
const SHOW = 'inset(0% 0% 0% 0%)';
const TX = { dur: 0.8, stagger: 0.02, ease: 'expo.out' };
const PH = { dur: 1, ease: 'expo.inOut' };
/* the photo gates at 12% into the window; the lines at 8%, then follow the photo's start by .6s (waiting at most 1s) */
const ORDER = [
  { k: 'ph', m: 12 },
  { k: 'tx', m: 8, after: 'ph', gap: 0.6, wait: 1 },
] as const;

type Key = 'ph' | 'tx';
type Piece = { el: HTMLElement | null; state: 'wait' | 'play' | 'done'; tl: gsap.core.Timeline | null; t0: number | null; gated: boolean; armed: boolean; waits: boolean };

export function About() {
  const stage = useRef<HTMLDivElement>(null);
  const [cut, setCut] = useState(false);
  const run = useRef<{ onLines: (lines: HTMLElement[]) => void } | null>(null);

  useEffect(() => {
    const st = stage.current;
    const say = st?.querySelector<HTMLElement>('.say');
    const fr = st?.querySelector<HTMLElement>('.fr');
    if (!st || !say || !fr || !motionOn()) return;
    let alive = true;
    const timers: number[] = [];
    const ios: IntersectionObserver[] = [];
    const later = (fn: () => void, ms: number) => { timers.push(window.setTimeout(fn, ms)); };
    const now = () => performance.now() / 1000;
    const ctx = gsap.context(() => {}, st);

    const P: Record<Key, Piece> = {
      tx: { el: say, state: 'wait', tl: null, t0: null, gated: false, armed: false, waits: false },
      ph: { el: fr, state: 'wait', tl: null, t0: null, gated: false, armed: false, waits: false },
    };
    const buildTx = (lines: HTMLElement[]) => ctx.add(() => {
      const tl = gsap.timeline({ paused: true, onComplete: () => { P.tx.state = 'done'; } });
      tl.fromTo(lines, { yPercent: 105 }, { yPercent: 0, duration: TX.dur, stagger: TX.stagger, ease: TX.ease }, 0);
      return tl;
    }) as unknown as gsap.core.Timeline;
    const buildPh = () => ctx.add(() => {
      const tl = gsap.timeline({ paused: true, onComplete: () => { P.ph.state = 'done'; } });
      tl.fromTo(fr, { clipPath: TOP }, { clipPath: SHOW, duration: PH.dur, ease: PH.ease }, 0);
      return tl;
    }) as unknown as gsap.core.Timeline;

    /* scheduling: a piece starts once it is on screen (its gate) and, if it follows another, not before that one's
       start + gap; if the one it follows has not started, it waits at most `wait` seconds */
    const deps = (k: Key) => ORDER.filter((s) => 'after' in s && s.after === k);
    const play = (k: Key) => {
      const p = P[k];
      if (!alive || p.state !== 'wait') return;
      p.state = 'play';
      p.t0 = now();
      p.tl?.play(0);
      deps(k).forEach(check);
    };
    const arm = (k: Key, d: number) => {
      const p = P[k];
      if (p.armed) return;
      p.armed = true;
      if (d > 0.01) later(() => play(k), d * 1000); else play(k);
    };
    function check(s: (typeof ORDER)[number]) {
      const p = P[s.k];
      if (!p.gated || p.armed || p.state !== 'wait') return;
      const q = 'after' in s ? P[s.after] : null;
      if (!q || (q.state === 'done' && q.t0 == null)) { arm(s.k, 0); return; }
      if (q.t0 != null) { arm(s.k, Math.max(0, q.t0 + ('gap' in s ? s.gap : 0) - now())); return; }
      if (!p.waits) {
        p.waits = true;
        later(() => { if (p.state === 'wait' && !p.armed) arm(s.k, 0); }, ('wait' in s ? s.wait : 1) * 1000);
      }
    }
    const gate = (s: (typeof ORDER)[number]) => {
      const el = P[s.k].el!;
      const io = new IntersectionObserver((es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        io.disconnect();
        P[s.k].gated = true;
        check(s);
      }, { rootMargin: `0px 0px -${s.m}% 0px` });
      io.observe(el);
      ios.push(io);
    };

    /* the first cut builds both tweens and arms the gates; a later re-cut (width or typeface changed) swaps the line
       elements, so the lines' tween is rebuilt on the new ones with its state carried over */
    run.current = {
      onLines: (lines) => {
        if (!alive) return;
        if (!P.ph.tl) {
          P.tx.tl = buildTx(lines);
          P.ph.tl = buildPh();
          st.classList.add('ab-armed');
          ORDER.forEach(gate);
          return;
        }
        const old = P.tx.tl, t = old ? old.time() : 0;
        old?.kill();
        P.tx.tl = buildTx(lines);
        if (P.tx.state === 'done') P.tx.tl.progress(1);
        else if (P.tx.state === 'play') P.tx.tl.play(t);
      },
    };
    /* cut only once the paragraph's own typeface has arrived, so the first cut is the true one */
    fontReady(say).then(() => requestAnimationFrame(() => { if (alive) setCut(true); }));

    return () => {
      alive = false;
      run.current = null;
      timers.forEach(clearTimeout);
      ios.forEach((io) => io.disconnect());
      ctx.revert();
      st.classList.remove('ab-armed');
    };
  }, []);

  /* phones: the lede's lines rise (.8s, .02s apart) once it is in view; then the rest's rule draws and its lines rise */
  const pab = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = pab.current;
    if (!el || !isPhone() || !motionOn()) return;
    const lead = el.querySelector<HTMLElement>('.lead'), rest = el.querySelector<HTMLElement>('.rest'), rp = rest?.querySelector<HTMLElement>('p') ?? null;
    if (!lead || !rest || !rp) return;
    el.classList.add('cutting');
    const set = motionSet();
    const t = triggers();
    let alive = true;
    document.fonts.ready.then(() => requestAnimationFrame(() => {
      if (!alive) return;
      const a = lines(set, lead, 0, .02, 800);
      const b = [draw(set, rest.querySelector<HTMLElement>('.hr'), 0, 1400), ...lines(set, rp, .15, .02, 800)];
      el.classList.remove('cutting');
      t.when(lead, () => set.play(a));
      t.when(rest, () => set.play(b));
    }));
    return () => { alive = false; t.stop(); set.cancel(); };
  }, []);
  const k = about.search(/\.\s/) + 1;
  const lede = about.slice(0, k), rest = about.slice(k).trim();

  return (
    <section id="about" className="sec s-about">
      <div className="ab-st" ref={stage}>
        <SectionTitle>About</SectionTitle>
        <div className="txt">
          <SplitText as="p" className="say" variant="pl" text={about} cut={cut} onLines={(l) => run.current?.onLines(l)} />
        </div>
        <figure className="ph">
          <span className="fr"><Pic media={img.portrait} r={0.8} sizes="(max-width: 760px) 260px, 16vw" /></span>
        </figure>
      </div>
      <div className="pab" ref={pab}>
        <h2 className="vh">About</h2>
        <p className="lead">{lede}</p>
        <div className="rest"><i className="hr" aria-hidden="true" /><p>{rest}</p></div>
      </div>
    </section>
  );
}
