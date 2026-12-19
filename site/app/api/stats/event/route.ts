/* POST /api/stats/event: one thing done on a page (a section reached, a scroll depth, a link, a copy, the dark theme).
   Only known names are counted (lib/stats/record.ts). */

import { isBot, recordEvent } from '@/lib/stats/record';

export async function POST(request: Request) {
  if (isBot(request.headers)) return new Response(null, { status: 204 });
  try {
    const e = await request.json().catch(() => ({}));
    if (e && typeof e === 'object') await recordEvent(e);
  } catch (err) { console.error('[stats] event failed', err); }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
