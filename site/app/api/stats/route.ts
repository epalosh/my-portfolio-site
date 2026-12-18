/* GET /api/stats: the public numbers behind /stats. Cached briefly at the edge, so a busy stats page costs the
   database a read every 15 seconds at most. */

import { connection } from 'next/server';
import { readStats } from '@/lib/stats/read';

export async function GET() {
  await connection();
  try {
    const stats = await readStats();
    return Response.json(stats, { headers: { 'Cache-Control': 'public, s-maxage=15, stale-while-revalidate=45' } });
  } catch (err) {
    console.error('[stats] read failed', err);
    return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
