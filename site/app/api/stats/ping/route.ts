/* POST /api/stats/ping: a heartbeat while a page is open and in view (the "Live" count), carrying the seconds in view
   and the distance scrolled since the last one. */

import { isBot, recordPing } from '@/lib/stats/record';

export async function POST(request: Request) {
  if (isBot(request.headers)) return new Response(null, { status: 204 });
  try {
    const beat = await request.json().catch(() => ({}));
    await recordPing(request.headers, beat && typeof beat === 'object' ? beat : {});
  } catch (err) { console.error('[stats] ping failed', err); }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
