'use client';

/* /stats/advanced: everything else the site counts (lib/stats/advanced.ts), in the stats page's own parts: totals in
   hairline cells, ranked lists with grey bars (the leader in ink), and column charts in the same greys.
   Groups: totals; over time; when; on the page (sections, scroll depth, links); where from; devices and settings.
   Reached only from the hidden corner of the statistics page's bar. */

import { useEffect, useState } from 'react';
import type { Advanced, Row } from '@/lib/stats/advanced';
import './stats.css';
import './advanced.css';

const fmt = (n: number) => n.toLocaleString('en-US');
const pct = (n: number, of: number) => (of ? Math.min(100, Math.round((n / of) * 100)) : 0);

function duration(s: number): string {
  if (s < 60) return `${Math.round(s)}s`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ${Math.round(s % 60)}s`;
  const h = Math.floor(m / 60);
  if (h < 48) return `${h}h ${m % 60}m`;
  return `${Math.floor(h / 24)}d ${h % 24}h`;
}

function distance(px: number): string {
  const ft = px / 96 / 12; /* CSS pixels: 96 to the inch */
  return ft < 5280 ? `${fmt(Math.round(ft))} ft` : `${(ft / 5280).toFixed(ft < 52800 ? 2 : 1)} mi`;
}

/* a ranked list: rank, name over its bar, value (a count, or a share of `of`) */
function List({ title, rows, of, top = 8, cls = '' }: { title: string; rows: Row[]; of?: number; top?: number; cls?: string }) {
  const max = rows[0]?.n ?? 1;
  return (
    <section className={`list ${cls}`}>
      <h2>{title}</h2>
      <ol>
        {!rows.length && <li className="empty">Nothing yet.</li>}
        {rows.slice(0, top).map((r, i) => (
          <li key={r.label} className={i ? '' : 'lead'}>
            <span className="rank">{String(i + 1).padStart(2, '0')}</span>
            <span className="nm"><span className="t">{r.label}</span><span className="bar" aria-hidden="true"><span style={{ width: `${Math.round((r.n / max) * 100)}%` }} /></span></span>
            <span className="v">{of ? `${pct(r.n, of)}%` : fmt(r.n)}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* a column chart: one column per value, the tallest in ink, labels under some columns */
function Columns({ values, labels, titles, cls = '' }: { values: number[]; labels: (string | null)[]; titles: string[]; cls?: string }) {
  const max = Math.max(1, ...values);
  const top = values.indexOf(Math.max(...values));
  return (
    <div className={`cols ${cls}`} role="img" aria-label={titles.map((t, i) => `${t}: ${values[i]}`).join(', ')}>
      <div className="plot">
        {values.map((v, i) => (
          <span key={i} className={`c${v && i === top ? ' top' : ''}`} title={`${titles[i]}: ${fmt(v)}`}>
            <span style={{ height: `${(v / max) * 100}%` }} />
          </span>
        ))}
      </div>
      <div className="axis" aria-hidden="true">{labels.map((l, i) => <span key={i}>{l}</span>)}</div>
    </div>
  );
}

const HOURS = Array.from({ length: 24 }, (_, h) => (h % 12 || 12) + (h < 12 ? 'am' : 'pm'));
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const day = (d: string, o: Intl.DateTimeFormatOptions) => new Date(d + 'T12:00:00Z').toLocaleDateString('en-US', { ...o, timeZone: 'UTC' });

export function AdvancedView() {
  const [a, setA] = useState<Advanced | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () => fetch('/api/stats/advanced')
      .then((r) => (r.ok ? (r.json() as Promise<Advanced>) : Promise.reject(r.status)))
      .then((d) => { if (live) { setA(d); setFailed(false); } }, () => { if (live) setFailed(true); });
    load();
    const id = window.setInterval(load, 60_000);
    return () => { live = false; clearInterval(id); };
  }, []);

  const v = a?.visitors ?? 0;
  const back = a?.lists.visit.find((r) => r.label === 'Returning')?.n ?? 0;
  const days = a?.days ?? [];
  /* the chart: a column a day, or a week (ending today) once there are more than 90 days */
  const step = days.length > 90 ? 7 : 1;
  const spans = Array.from({ length: Math.ceil(days.length / step) }, (_, i) => days.slice(Math.max(0, days.length - (i + 1) * step), days.length - i * step)).reverse();
  const every = Math.ceil(spans.length / 6);
  const week = days.slice(-7).reduce((s, d) => s + d.visitors, 0);
  const month = days.slice(-30).reduce((s, d) => s + d.visitors, 0);
  const best = days.reduce<{ d: string; visitors: number } | null>((b, d) => (d.visitors > (b?.visitors ?? 0) ? d : b), null);
  const hv = a?.homeViews ?? 0;
  const bestHour = a ? a.hours.indexOf(Math.max(...a.hours)) : -1;
  const bestDay = a ? a.weekdays.indexOf(Math.max(...a.weekdays)) : -1;
  const any = (xs: number[] | undefined) => !!xs?.some((x) => x > 0);

  const totals = [
    { k: 'Page views', v: a ? fmt(a.views) : '–' },
    { k: 'Visitors', v: a ? fmt(v) : '–' },
    { k: 'Time per visitor', v: a ? duration(v ? a.seconds / v : 0) : '–' },
    { k: 'Returning visitors', v: a ? `${pct(back, v)}%` : '–' },
    { k: 'Time on the site, all told', v: a ? duration(a.seconds) : '–' },
    { k: 'Scrolled, all told', v: a ? distance(a.px) : '–' },
    { k: 'Visitors’ distance to USC, all told', v: a ? `${fmt(Math.round(a.km * 0.621371))} mi` : '–' },
    { k: 'Found the dark mode', v: a ? fmt(a.darkOn) : '–' },
  ];

  return (
    <div className="s-stats s-adv">
      <h1 className="vh">Advanced statistics</h1>
      {failed && !a && <p className="note">The numbers can’t be reached right now. Try again in a moment.</p>}

      <dl className="totals t2" aria-live="polite">
        {totals.map((t) => (
          <div key={t.k}><dt>{t.k}</dt><dd>{t.v}</dd></div>
        ))}
      </dl>
      <p className="since">
        {a?.since ? `Counting since ${new Date(a.since).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}. ` : ''}
        Each visitor is counted once a day; hours and weekdays are the visitor’s own.
      </p>

      <h2 className="gh">Over time</h2>
      <div className="row">
        <div className="span-12">
          <h3 className="ch">{step === 1 ? 'Visitors a day, all time' : 'Visitors a week, all time'}</h3>
          <Columns
            values={spans.map((s) => s.reduce((n, d) => n + d.visitors, 0))}
            labels={spans.map((s, i) => ((spans.length - 1 - i) % every === 0 ? day(s[0].d, { month: 'short', day: 'numeric' }) : null))}
            titles={spans.map((s) => (step === 1 ? day(s[0].d, { weekday: 'short', month: 'short', day: 'numeric' }) : `Week of ${day(s[0].d, { month: 'short', day: 'numeric', year: 'numeric' })}`))}
          />
        </div>
        <div className="side">
        <h3 className="ch">At a glance</h3>
        <dl className="facts">
          <div><dt>Last 7 days</dt><dd>{fmt(week)}</dd></div>
          <div><dt>Last 30 days</dt><dd>{fmt(month)}</dd></div>
          <div><dt>Best day</dt><dd>{best ? fmt(best.visitors) : '–'}<span className="sub">{best ? day(best.d, { month: 'short', day: 'numeric', year: 'numeric' }) : ''}</span></dd></div>
        </dl>
        </div>
      </div>

      <h2 className="gh">When</h2>
      <div className="row">
        <div className="span-10">
          <h3 className="ch">Hour of the day{any(a?.hours) && <span className="sub"> · busiest {HOURS[bestHour]}</span>}</h3>
          <Columns values={a?.hours ?? Array(24).fill(0)} labels={HOURS.map((h, i) => (i % 3 === 0 ? h : null))} titles={HOURS} cls="tight" />
        </div>
        <div className="span-6">
          <h3 className="ch">Day of the week{any(a?.weekdays) && <span className="sub"> · busiest {DAYS[bestDay]}</span>}</h3>
          <Columns values={a?.weekdays ?? Array(7).fill(0)} labels={DAYS.map((d) => d.slice(0, 3))} titles={DAYS} cls="wide" />
        </div>
      </div>

      <h2 className="gh">On the page</h2>
      <div className="row">
        <section className="list p-sec">
          <h2>Sections reached</h2>
          <ol>
            {(a?.sections ?? []).map((s, i) => (
              <li key={s.id} className={i ? 'sec3' : 'sec3 lead'}>
                <span className="rank">{String(i + 1).padStart(2, '0')}</span>
                <span className="nm"><span className="t">{s.label}</span><span className="bar" aria-hidden="true"><span style={{ width: `${pct(s.reached, hv)}%` }} /></span></span>
                <span className="v">{pct(s.reached, hv)}%</span>
                <span className="v">{duration(s.seconds)}</span>
              </li>
            ))}
          </ol>
          <p className="key">Share of home page views that reached each section, and the time spent on it, all told.</p>
        </section>
        <section className="list p-depth">
          <h2>Scroll depth</h2>
          <ol>
            {['25', '50', '75', '100'].map((d, i) => (
              <li key={d} className={i ? '' : 'lead'}>
                <span className="rank">{d}%</span>
                <span className="nm"><span className="t">{d === '100' ? 'The very end' : `${d}% down the page`}</span><span className="bar" aria-hidden="true"><span style={{ width: `${pct(a?.depth[d] ?? 0, hv)}%` }} /></span></span>
                <span className="v">{pct(a?.depth[d] ?? 0, hv)}%</span>
              </li>
            ))}
          </ol>
          <p className="key">Share of home page views.</p>
        </section>
        <div className="p-links">
          <List title="Links followed" rows={a?.lists.clicks ?? []} top={6} />
          <dl className="facts one">
            <div><dt>Email address copied</dt><dd>{a ? fmt(a.copies) : '–'}</dd></div>
          </dl>
        </div>
      </div>

      <h2 className="gh">Where from</h2>
      <div className="row quarters">
        <List title="Sources" rows={a?.lists.source ?? []} />
        <List title="Campaign links" rows={a?.lists.campaign ?? []} />
        <List title="Continents" rows={a?.lists.continent ?? []} />
        <List title="States and regions" rows={a?.lists.region ?? []} />
      </div>

      <h2 className="gh">Devices and settings</h2>
      <div className="row quarters">
        <List title="Devices" rows={a?.lists.device ?? []} of={v} />
        <List title="Browsers" rows={a?.lists.browser ?? []} of={v} />
        <List title="Systems" rows={a?.lists.os ?? []} of={v} />
        <List title="Screens" rows={a?.lists.screen ?? []} />
        <List title="Languages" rows={a?.lists.lang ?? []} />
        <List title="Time zones" rows={a?.lists.tz ?? []} />
        <List title="Colour scheme" rows={a?.lists.scheme ?? []} of={v} />
        <List title="New or returning" rows={a?.lists.visit ?? []} of={v} />
      </div>
      <div className="row quarters">
        <List title="Pages viewed" rows={a?.lists.pages ?? []} />
      </div>
    </div>
  );
}
