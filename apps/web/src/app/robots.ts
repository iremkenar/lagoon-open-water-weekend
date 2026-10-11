import type { MetadataRoute } from 'next';
import { buildRobots } from '../lib/robots';
import { indexingAllowed, siteUrl } from '../lib/site';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  return buildRobots(siteUrl(), indexingAllowed());
}
