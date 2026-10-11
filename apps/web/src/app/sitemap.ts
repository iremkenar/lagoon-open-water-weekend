import type { MetadataRoute } from 'next';
import { getCourses } from '../lib/api';
import { buildSitemap } from '../lib/sitemap';
import { siteUrl } from '../lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const courses = await getCourses();
  return buildSitemap(
    siteUrl(),
    courses.map((course) => course.id),
  );
}
