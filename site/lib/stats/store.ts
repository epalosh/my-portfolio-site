/* The stats store: Redis (Vercel Marketplace), reached through REDIS_URL.
   One connection per function instance, reused across requests (Fluid compute). Every key is prefixed with the
   deployment environment, so local and preview tests never touch production's numbers. */

import { createClient, type RedisClientType } from 'redis';

let client: RedisClientType | null = null;
let connecting: Promise<RedisClientType> | null = null;

export async function redis(): Promise<RedisClientType> {
  if (client?.isReady) return client;
  if (connecting) return connecting;
  const url = process.env.REDIS_URL;
  if (!url) throw new Error('REDIS_URL is not set');
  const c: RedisClientType = createClient({ url, socket: { connectTimeout: 4000, reconnectStrategy: (n) => Math.min(n * 200, 2000) } });
  c.on('error', (err) => console.error('[stats] redis', err.message));
  connecting = c.connect().then(() => { client = c; connecting = null; return c; }, (err) => { connecting = null; throw err; });
  return connecting;
}

const ENV = process.env.VERCEL_ENV ?? 'dev';
/* stats:<env>:<name> */
export const key = (...parts: (string | number)[]) => ['stats', ENV, ...parts].join(':');
