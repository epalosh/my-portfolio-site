/* The dot map: a world bitmap, 200 × 76 cells of 1.8° each (equirectangular, 82.8°N to 54°S), drawn as one SVG path of
   round dots, plus the projections that place a city on it (in % of the map box). The bitmap was rasterised from
   Natural Earth's 1:50m land (world-atlas): a cell is land when at least 5 of 16 sample points in it fall on land. */

/* each row: alternating runs of sea and land cells */
const W = '50.15.1.22.2.3 46.15.2.28.18.6.11.1.4.1.19.4 37.2.3.3.1.12.2.29.18.6.42.3 32.5.2.1.4.2.1.9.5.28.20.1.24.4.15.1.1.8 32.1.1.2.1.3.5.1.1.9.12.21.42.3.14.15.13.4.2.1 30.12.1.3.1.2.1.8.11.19.41.2.7.2.4.28.6.2 12.4.15.2.1.9.3.3.1.11.9.18.25.1.1.1.13.2.6.51 9.35.1.6.1.3.2.5.8.1.1.15.22.12.12.67 0.3.5.47.2.1.1.6.5.12.26.15.1.76 0.5.2.47.4.7.5.10.7.5.15.14.1.78 10.41.1.3.4.5.7.7.10.3.14.94 8.41.8.3.1.2.9.5.26.7.2.86 8.10.1.29.9.4.14.1.27.7.2.74.3.6 10.5.8.25.8.9.32.1.5.2.1.4.3.66.9.3 11.2.12.26.6.9.31.2.5.2.1.2.3.65.9.5 9.1.16.28.2.12.27.5.5.2.2.67.10.4 26.1.1.27.1.13.25.3.1.3.2.77.7.2 29.40.25.1.2.83.7.1 29.34.5.2.29.79.1.1 31.33.3.4.26.81.1.1 31.36.32.18.1.2.1.56 31.31.1.2.34.8.1.8.5.55.2.3 31.30.34.7.4.2.2.6.7.50.5.2 31.28.36.6.4.1.2.2.1.61.6.1 31.28.36.5.9.1.1.2.2.51.3.2.6.2 32.26.37.4.2.5.1.1.4.1.2.53.2.2.4.2 33.25.38.10.12.1.1.47.3.2.1.5 34.22.39.12.12.48.5.2 35.20.39.15.2.7.1.49.4.1 36.15.1.3.39.74 36.10.8.1.38.34.2.38 37.1.1.7.8.2.36.27.1.8.3.36 38.1.1.6.45.29.1.11.5.29.1.1 41.5.7.4.34.29.1.12.5.26 41.5.4.2.4.2.33.30.1.11.6.9.3.9.1.1 42.5.1.3.8.3.29.30.2.9.8.7.5.7.1.2 44.7.40.31.1.8.9.6.6.8.7.1 48.6.36.32.2.5.12.4.9.7.5.2 50.4.37.36.14.4.9.7.6.2 52.2.5.3.29.33.3.2.13.3.9.2.1.4.7.2 52.2.4.8.26.37.13.3.13.2.8.1 54.13.26.35.16.1.9.2.12.2 57.12.25.33.17.1.10.2.7.2.3.1 57.14.24.2.6.24.26.2.1.2.5.3 56.16.33.21.28.4.4.4 56.16.33.20.30.3.2.6.1.1 55.20.30.19.32.2.3.4.1.2.5.1 55.23.27.18.33.3.2.4.1.2.3.1.1.6 55.25.26.16.35.2.7.2.7.6.3.1 55.26.26.15.37.3.15.7 56.25.26.15.39.3.1.1.10.6 56.24.27.15.47.1.12.2 57.22.28.16.50.2.4.1 57.22.28.16.4.1.44.4.2.2 58.21.27.17.2.3.41.7.2.3 60.18.28.16.2.4.40.13 61.17.29.13.4.4.39.15 61.17.29.13.4.3.37.19 61.16.31.12.4.3.36.21 61.13.34.12.4.3.36.22 61.12.35.10.45.22 60.13.36.9.45.22 60.12.37.8.47.21 60.12.38.7.47.21 60.11.39.6.48.5.6.9 60.10.94.2.10.8 59.10.108.7.13.1 59.9.111.1.1.1.15.2 59.7.131.1 59.5.117.2.12.2 59.5.129.3 58.5.129.3 58.5 58.5 58.4 59.3';

export const WORLD_VIEWBOX = '0 0 1000 380';
/* North America, for the phone's close-up */
export const NA_VIEWBOX = '27.8 21.7 361.1 175';

let land = '';
W.split(' ').forEach((row, r) => {
  let c = 0;
  row.split('.').forEach((run, i) => {
    const n = +run;
    if (i % 2) for (let k = 0; k < n; k++) land += 'M' + ((c + k) * 5 + 2.5) + ' ' + (r * 5 + 2.5) + 'h0';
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
