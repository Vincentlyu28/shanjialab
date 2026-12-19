import type { MetadataRoute } from 'next';
import { blogArticles } from '@/lib/blog-content';
import { blogHref } from '@/lib/blog';
import { siteUrl } from '@/lib/seo';

// GitHub Pages uses the static export; no request-time server is available.
export const dynamic = 'force-static';
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['/', '/evaluations/', '/hospital/', '/blog/', '/papers/', '/about/'];
  return [
    ...pages.map(path => ({url: siteUrl(path)})),
    ...blogArticles.map(post => ({url: siteUrl(blogHref(post.slug))})),
  ];
}
