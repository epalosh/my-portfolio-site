import type { MetadataRoute } from 'next';
import { site } from '@/content/site';

/* Indexable pages only (/stats is noindex; /archive is noindex by header). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${site.url}/`, lastModified: site.updated, changeFrequency: 'monthly', priority: 1 },
    /* not linked from the home page: the sitemap is how crawlers find it */
    { url: `${site.url}/experience`, lastModified: site.updated, changeFrequency: 'monthly', priority: 0.8 },
  ];
}
