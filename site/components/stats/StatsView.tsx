'use client';

/* /stats: the public numbers, on a dot map. Four totals (visitors, countries, cities, live), the world map with the top
   cities in ink (ringed: a visit in the last 24 hours; hollow: the farthest visitor), a North America close-up on phones,
   then the top cities, countries and the latest arrivals. Refreshes every 20s while in view. */

import { useEffect, useMemo, useRef, useState } from 'react';
import type { Stats } from '@/lib/stats/read';
import { LAND_PATH, NA_VIEWBOX, WORLD_VIEWBOX, dotSize, inNorthAmerica, northAmerica, placeLabels, world, type Placed } from '@/lib/stats/map';
import { ME_EVENT, ME_KEY, type Me } from './Tracker';
import './stats.css';

const fmt = (n: number) => n.toLocaleString('en-US');
const ago = (t: number, now: number) => {
  const m = Math.floor((now - t) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.floor(m / 60);
  return h < 24 ? `${h} h ago` : `${Math.floor(h / 24)} d ago`;
};

function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [w, setW] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

type Pin = Placed & { ringed: boolean; hollow: boolean };

/* one map: grey land dots, ink city dots, optional rings and labels */
function DotMap({ viewBox, pins, label, stroke, fontPx, refEl }: { viewBox: string; pins: Pin[]; label: string; stroke: number; fontPx: number; refEl: React.Ref<HTMLElement> }) {
  return (
    <figure className="map" role="img" aria-label={label} ref={refEl}>
      <svg viewBox={viewBox} aria-hidden="true"><path d={LAND_PATH} fill="none" style={{ stroke: 'var(--dots)' }} strokeWidth={stroke} strokeLinecap="round" /></svg>
      {pins.map((p, i) => (
        <span key={i} aria-hidden="true">
          <span className={`pin${p.hollow ? ' hollow' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.d, height: p.d, margin: `${-p.d / 2}px 0 0 ${-p.d / 2}px` }} />
          {p.ringed && <span className="ring" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.d + 10, height: p.d + 10, margin: `${-p.d / 2 - 5}px 0 0 ${-p.d / 2 - 5}px` }} />}
          {p.show && p.text && (
            <span className="lab" style={{
              fontSize: fontPx, top: `calc(${p.y}% + ${p.dy}px)`,
              ...(p.side === 'r' ? { left: `calc(${p.x}% + ${p.d / 2 + 6}px)` } : { right: `calc(${100 - p.x}% + ${p.d / 2 + 6}px)` }),
            }}>{p.text}</span>
          )}
        </span>
      ))}
    </figure>
  );
}

function RingKey() {
  return <span className="key"><span className="keyring" aria-hidden="true"><span /></span>Visit in the last 24 hours</span>;
}

export function StatsView() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [failed, setFailed] = useState(false);
  const [me, setMe] = useState<Me | null>(null);
  const [phone, setPhone] = useState(false);
  const [faq, setFaq] = useState(false);
  const [worldRef, worldW] = useWidth<HTMLElement>();
  const [naRef, naW] = useWidth<HTMLElement>();

  /* the numbers, now and every 20s while the page is in view */
  useEffect(() => {
    let alive = true;
    const load = () => {
      if (document.visibilityState !== 'visible') return;
      fetch('/api/stats').then((r) => (r.ok ? (r.json() as Promise<Stats>) : Promise.reject(r.status)))
        .then((s) => { if (alive) { setStats(s); setFailed(false); } }, () => { if (alive) setFailed(true); });
    };
    load();
    const id = window.setInterval(load, 20_000);
    document.addEventListener('visibilitychange', load);
    return () => { alive = false; clearInterval(id); document.removeEventListener('visibilitychange', load); };
  }, []);

  /* this visit's city (from the tracker), and the phone layout */
  useEffect(() => {
    const read = () => { try { const m = localStorage.getItem(ME_KEY); if (m) setMe(JSON.parse(m)); } catch { /* none */ } };
    const onMe = (e: Event) => setMe((e as CustomEvent<Me>).detail);
    read();
    window.addEventListener(ME_EVENT, onMe);
    const mq = matchMedia('(max-width: 760px)');
    const onMq = () => setPhone(mq.matches);
    onMq();
    mq.addEventListener('change', onMq);
    return () => { window.removeEventListener(ME_EVENT, onMe); mq.removeEventListener('change', onMq); };
  }, []);

  const cities = useMemo(() => stats?.topCities.filter((c) => c.lat != null && c.lon != null) ?? [], [stats]);
  const max = stats?.topCities[0]?.visits ?? 1;
  const isMe = (city: string, country: string) => !!me && me.city === city && me.country === country;
  const far = stats?.farthest ?? null;
  const farIsTop = !!far && cities.some((c) => c.city === far.city && c.country === far.country);

  const worldPins = useMemo<Pin[]>(() => {
    if (!stats || !worldW) return [];
    const marks = cities.map((c) => {
      const p = world(c.lat!, c.lon!);
      const you = isMe(c.city, c.country);
      const text = phone ? (you ? '(you)' : '') : you ? `${c.city} (you)` : c.city;
      return { ...p, d: phone ? dotSize(c.visits, max, 3, 7) : dotSize(c.visits, max, 5, 12), text, ringed: !phone && c.recent, hollow: false };
    });
    if (far && !farIsTop) {
      const p = world(far.lat, far.lon);
      marks.push({ ...p, d: phone ? 6 : 9, text: phone ? '' : far.city, ringed: false, hollow: true });
    }
    const placed = placeLabels(marks, worldW, phone ? 13 : 13);
    return placed.map((p, i) => ({ ...p, ringed: marks[i].ringed, hollow: marks[i].hollow }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, worldW, phone, me]);

  const naPins = useMemo<Pin[]>(() => {
    if (!stats || !naW) return [];
    const marks = cities.filter((c) => inNorthAmerica(c.lat!, c.lon!)).map((c) => ({
      ...northAmerica(c.lat!, c.lon!), d: dotSize(c.visits, max, 5, 9),
      text: isMe(c.city, c.country) ? `${c.city} (you)` : c.city, ringed: c.recent, hollow: false,
    }));
    const placed = placeLabels(marks, naW, 12);
    return placed.map((p, i) => ({ ...p, ringed: marks[i].ringed, hollow: false }));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats, naW, me]);

  const totals = [
    { k: 'Visitors', v: stats ? fmt(stats.visitors) : '–' },
    { k: 'Countries', v: stats ? fmt(stats.countries) : '–' },
    { k: 'Cities', v: stats ? fmt(stats.cities) : '–' },
    { k: 'Live', v: stats ? fmt(stats.live) : '–', live: true },
  ];
  const topCountries = (stats?.topCountries ?? []).slice(0, phone ? 6 : 10);
  const cmax = topCountries[0]?.visits ?? 1;
  const mapLabel = cities.length
    ? `Dot map of the world. Ink dots mark the top visitor cities: ${cities.map((c) => c.city).join(', ')}.`
    : 'Dot map of the world.';

  return (
    <div className="s-stats">
      <h1 className="vh">Stats</h1>
      {failed && !stats && <p className="note">The numbers can’t be reached right now. Try again in a moment.</p>}

      <dl className="totals" aria-live="polite">
        {totals.map((t) => (
          <div key={t.k}>
            <dt>{t.live && <span className="live" aria-hidden="true" />}{t.k}</dt>
            <dd>{t.v}</dd>
          </div>
        ))}
      </dl>

      <h2 className="ww">Worldwide</h2>
      <DotMap refEl={worldRef} viewBox={WORLD_VIEWBOX} pins={worldPins} label={mapLabel} stroke={phone ? 2.1 : 1.5} fontPx={13} />
      <div className="keyrow desk"><RingKey /></div>

      {/* phones only (hidden by CSS on desktop, where its width reads 0 and it places nothing) */}
      <section className="na">
          <h2>North America</h2>
          <DotMap refEl={naRef} viewBox={NA_VIEWBOX} pins={naPins} label={`Close-up dot map of North America${naPins.length ? ' with ' + naPins.map((p) => p.text).join(', ') + ' marked' : ''}`} stroke={1.5} fontPx={12} />
          <div className="keyrow small"><RingKey /></div>
      </section>

      <div className="lists">
        <section className="list l-cities">
          <h2>Top cities</h2>
          <ol>
            {stats && !stats.topCities.length && <li className="empty">No visits yet.</li>}
            {stats?.topCities.map((c, i) => (
              <li key={c.city + c.cc} className={i ? '' : 'lead'}>
                <span className="dot" aria-hidden="true" style={{ width: dotSize(c.visits, max, 5, 12), height: dotSize(c.visits, max, 5, 12) }} />
                <span className="nm"><span className="t">{c.city} {isMe(c.city, c.country) && <span className="you">you</span>}</span><span className="bar" aria-hidden="true"><span style={{ width: `${Math.round((c.visits / max) * 100)}%` }} /></span></span>
                <span className="v">{fmt(c.visits)}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="list l-countries">
          <h2>Countries</h2>
          <ol>
            {stats && !topCountries.length && <li className="empty">No visits yet.</li>}
            {topCountries.map((c, i) => (
              <li key={c.cc} className={i ? '' : 'lead'}>
                <span className="rank">{String(i + 1).padStart(2, '0')}</span>
                <span className="nm"><span className="t">{c.country}</span><span className="bar" aria-hidden="true"><span style={{ width: `${Math.round((c.visits / cmax) * 100)}%` }} /></span></span>
                <span className="v">{fmt(c.visits)}</span>
              </li>
            ))}
          </ol>
        </section>
        <section className="list l-arrivals">
          <h2>Just arrived</h2>
          <ol>
            {stats && !stats.arrivals.length && <li className="empty">No visits yet.</li>}
            {stats?.arrivals.map((a, i) => (
              <li key={a.t + a.city} className={i ? '' : 'lead'}>
                <span className="when">{i === 0 && <span className="live" aria-hidden="true" />}{ago(a.t, stats.at)}</span>
                <span>{a.city}<span className="dim2">, {a.country}</span></span>
              </li>
            ))}
          </ol>
          {far && (
            <div className="far">
              <p className="k">Farthest visitor</p>
              <p className="city">{far.city}, {far.country}</p>
              <p className="d">{fmt(Math.round(far.km * 0.621371))} miles from USC.</p>
            </div>
          )}
        </section>
      </div>

      <footer className="faq">
        <h2>
          <button type="button" className="q" aria-expanded={faq} aria-controls="faq-a" onClick={() => setFaq((o) => !o)}>
            How does this work?
            <svg className="chev" width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.25" aria-hidden="true"><path d="M2 4.25l4 4 4-4" /></svg>
          </button>
        </h2>
        <div id="faq-a" className={`a${faq ? ' open' : ''}`} inert={!faq}>
          <div><p>These statistics are tracked through my hosting service, Vercel. It’s kinda fun to see who’s visiting, and from where! To get this data, no cookies or IP addresses are involved.</p></div>
        </div>
      </footer>
    </div>
  );
}
