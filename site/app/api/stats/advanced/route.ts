/* GET /api/stats/advanced: the numbers behind /stats/advanced. Cached a minute at the edge. */

import { connection } from 'next/server';
import { readAdvanced } from '@/lib/stats/advanced';

export async function GET() {
  await connection();
  try {
    const data = await readAdvanced();
    return Response.json(data, { headers: { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=120' } });
  } catch (err) {
    console.error('[stats] advanced read failed', err);
    return Response.json({ error: 'unavailable' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  }
}
