/* POST /api/stats/hit: one page view. Returns this visitor's number and city (for "you" on /stats). */

import { isBot, recordHit } from '@/lib/stats/record';

export async function POST(request: Request) {
  const h = request.headers;
  if (isBot(h) || h.get('sec-purpose')?.includes('prefetch')) return new Response(null, { status: 204 });
  try {
    const info = await request.json().catch(() => ({}));
    const hit = await recordHit(h, info && typeof info === 'object' ? info : {});
    if (!hit) return new Response(null, { status: 204 });
    return Response.json(hit, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    console.error('[stats] hit failed', err);
    return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  }
}
