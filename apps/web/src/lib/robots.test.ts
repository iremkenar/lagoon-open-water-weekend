import { describe, expect, it } from 'vitest';
import { buildRobots } from './robots';

const base = 'https://lagoon.example';

describe('buildRobots', () => {
  it('disallows everything for every crawler when indexing is off', () => {
    expect(buildRobots(base, false)).toEqual({ rules: { userAgent: '*', disallow: '/' } });
  });

  it('names no sitemap when indexing is off', () => {
    expect(buildRobots(base, false)).not.toHaveProperty('sitemap');
  });

  it('allows everything and names the sitemap when indexing is on', () => {
    expect(buildRobots(base, true)).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: `${base}/sitemap.xml`,
    });
  });

  it('does not allow anything when indexing is off', () => {
    expect(JSON.stringify(buildRobots(base, false))).not.toContain('"allow"');
  });
});
