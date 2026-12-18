/* POST /api/stats/ping: a heartbeat while a page is open and in view (the "Live" count). */

import { isBot, recordPing } from '@/lib/stats/record';

export async function POST(request: Request) {
  if (isBot(request.headers)) return new Response(null, { status: 204 });
  try { await recordPing(request.headers); } catch (err) { console.error('[stats] ping failed', err); }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
}
