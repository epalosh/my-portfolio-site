import path from 'node:path';
import type { NextConfig } from 'next';

/* The archive of earlier versions is its own static Vercel project (../archive). Its address comes from
   ARCHIVE_ORIGIN; every /archive/* request is proxied there unchanged, before this app looks at its own files. */
const ARCHIVE_ORIGIN = (process.env.ARCHIVE_ORIGIN ?? (process.env.VERCEL ? '' : 'http://localhost:4400')).replace(/\/$/, '');
if (!ARCHIVE_ORIGIN) throw new Error('ARCHIVE_ORIGIN is not set: the /archive proxy would have nowhere to go.');

const nextConfig: NextConfig = {
  /* this app's own folder is the workspace root (a stray lockfile higher up must not be picked) */
  turbopack: { root: path.join(__dirname) },
  cacheComponents: true,
  partialPrefetching: true,
  /* archived Next.js exports expect their trailing slashes kept exactly as requested */
  skipTrailingSlashRedirect: true,
  images: { qualities: [75, 85] },
  /* archived versions hold outdated information: keep them out of search results (the archive project sends the same
     header; this covers the proxied responses on the live domain too) */
  async headers() {
    return [{ source: '/archive/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
  async redirects() {
    return [
      { source: '/archive', destination: '/', permanent: false },
      /* old path still linked from usc.so (USC Explore) */
      { source: '/grad', destination: '/', permanent: true },
      /* the old resume path, still linked from the archived v1.0/v2.0 sites and old resumes */
      { source: '/resume', destination: '/experience', permanent: true },
      { source: '/Detailer', destination: '/archive/detailer/', permanent: true },
      { source: '/Detailer/', destination: '/archive/detailer/', permanent: true },
      { source: '/satori-prod-demo', destination: '/archive/satori-prod-demo/', permanent: true },
      { source: '/satori-prod-demo/', destination: '/archive/satori-prod-demo/', permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: '/archive/:path+/', destination: `${ARCHIVE_ORIGIN}/archive/:path+/` },
        { source: '/archive/:path+', destination: `${ARCHIVE_ORIGIN}/archive/:path+` },
      ],
      afterFiles: [{ source: '/recommendation', destination: '/files/recommendation.pdf' }],
      fallback: [],
    };
  },
};

export default nextConfig;
