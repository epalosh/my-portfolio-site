/* The dot map: a hand-made world bitmap, 100 × 38 cells of 3.6° each (equirectangular, 82.8°N to about 52°S), drawn as
   one SVG path of round dots, plus the projections that place a city on it (in % of the map box). */

/* each row: alternating runs of sea and land cells */
const W = '32.13 18.8.5.14.31.3 17.8.3.1.4.12.25.14 5.14.5.1.1.6.2.10.11.3.9.32 4.29.2.7.1.3.7.5.2.40 4.29.2.4.4.3.5.6.1.42 4.20.4.5.2.3.13.4.1.42 5.1.7.14.1.6.14.2.2.37.4.2 14.21.12.42.4.1 15.19.15.40 15.18.16.11.1.27.1.1 15.16.16.4.2.34.2.1 16.14.17.3.1.1.4.28.1.1.2.1 16.13.19.5.7.24.1.4 18.10.19.37 18.5.4.1.18.38 19.4.4.1.17.21.3.14 21.5.2.1.16.21.4.4.2.4 23.3.19.20.5.3.3.4.3.2 25.2.3.1.14.19.6.3.4.3.3.2 26.2.1.4.13.18.7.2.4.1.1.1.3.2 28.8.11.17.13.2.3.1.1.1 28.8.16.11.14.2.1.4 27.12.14.9.15.2.1.4.2.3 27.13.13.8.18.2.2.1.3.4 28.12.13.8.19.2.6.4 28.12.13.9.1.1.22.2.1.1 29.10.14.8.1.2.20.7 30.9.14.7.2.2.18.9 30.8.16.6.2.2.17.11 30.7.17.5.22.12 30.6.18.5.23.11 30.5.20.3.24.3.2.5 29.5.54.4.6.2 29.4.57.1.6.2 29.3.64.2 29.3 29.2';

export const WORLD_VIEWBOX = '0 0 1000 380';
/* North America, for the phone's close-up */
export const NA_VIEWBOX = '27.8 21.7 361.1 175';

let land = '';
W.split(' ').forEach((row, r) => {
  let c = 0;
  row.split('.').forEach((run, i) => {
    const n = +run;
    if (i % 2) for (let k = 0; k < n; k++) land += 'M' + ((c + k) * 10 + 5) + ' ' + (r * 10 + 5) + 'h0';
    c += n;
  });
});
export const LAND_PATH = land;

/* city → % of the box */
export const world = (lat: number, lon: number) => ({ x: (lon + 180) / 3.6, y: (82.8 - lat) / 1.368 });
export const northAmerica = (lat: number, lon: number) => ({ x: (lon + 170) / 1.3, y: (75 - lat) / 0.63 });
export const inNorthAmerica = (lat: number, lon: number) => lon < -52 && lon > -170 && lat > 7 && lat < 75;

/* dot size grows with the square root of visits */
export const dotSize = (visits: number, max: number, base: number, range: number) => Math.round(base + Math.sqrt(visits / Math.max(1, max)) * range);

/* Labels: placed greedily, biggest city first, on the first side that collides with no label already placed and no
   other city's dot (right, left, then a line above or below on either side); a label with no room is left off (the list
   below names it). */
export type Mark = { x: number; y: number; d: number; text: string };
export type Placed = Mark & { side: 'l' | 'r'; dy: number; show: boolean };

export function placeLabels(marks: Mark[], widthPx: number, fontPx: number): Placed[] {
  const heightPx = widthPx * 0.38;
  const boxes: { l: number; r: number; t: number; b: number }[] = [];
  /* every dot (with room for its ring) is in the way of every label but its own */
  const dots = marks.map((m) => {
    const cx = (m.x / 100) * widthPx, cy = (m.y / 100) * heightPx, h = m.d / 2 + 6;
    return { l: cx - h, r: cx + h, t: cy - h, b: cy + h };
  });
  const tries: ['l' | 'r', number][] = [['r', 0], ['l', 0], ['r', -1], ['l', -1], ['r', 1], ['l', 1]];
  return marks.map((m, i) => {
    const cx = (m.x / 100) * widthPx, cy = (m.y / 100) * heightPx, w = m.text.length * fontPx * 0.56 + 8, h = fontPx * 1.25;
    for (const [side, row] of tries) {
      const dy = row * (h + 2);
      const l = side === 'r' ? cx + m.d / 2 + 6 : cx - m.d / 2 - 6 - w;
      const box = { l, r: l + w, t: cy + dy - h / 2, b: cy + dy + h / 2 };
      if (box.l < 0 || box.r > widthPx) continue;
      const hits = (o: { l: number; r: number; t: number; b: number }) => box.l < o.r && box.r > o.l && box.t < o.b && box.b > o.t;
      if (boxes.some(hits) || dots.some((o, j) => j !== i && hits(o))) continue;
      boxes.push(box);
      return { ...m, side, dy, show: true };
    }
    return { ...m, side: 'r' as const, dy: 0, show: false };
  });
}
