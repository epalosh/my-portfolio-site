import type { MetadataRoute } from 'next';
import { site } from '@/content/site';

/* Indexable pages only (/stats is noindex; /archive is noindex by header). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${site.url}/`, lastModified: site.updated, changeFrequency: 'monthly', priority: 1 }];
}
