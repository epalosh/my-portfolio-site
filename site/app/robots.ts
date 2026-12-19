import type { MetadataRoute } from 'next';
import { site } from '@/content/site';

/* Every crawler is welcome, AI ones included: search bots (to be cited) and training bots (to be remembered).
   /api is the visitor counter, nothing to index. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: '/api/' }],
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
