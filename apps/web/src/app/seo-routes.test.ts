import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
const api = { getCourses: vi.fn() };
vi.mock('../lib/api', () => ({ getCourses: () => api.getCourses() }));

import robots from './robots';
import sitemap from './sitemap';

beforeEach(() => {
  process.env.SITE_URL = 'https://lagoon.example';
  delete process.env.ALLOW_INDEXING;
  api.getCourses.mockReset();
});

describe('robots.txt', () => {
  it('disallows everything by default', () => {
    expect(robots()).toEqual({ rules: { userAgent: '*', disallow: '/' } });
  });

  it('allows crawling and names the sitemap when indexing is on', () => {
    process.env.ALLOW_INDEXING = '1';
    expect(robots()).toEqual({
      rules: { userAgent: '*', allow: '/' },
      sitemap: 'https://lagoon.example/sitemap.xml',
    });
  });

  it('refuses an invalid flag instead of guessing', () => {
    process.env.ALLOW_INDEXING = 'yes';
    expect(() => robots()).toThrow('Invalid ALLOW_INDEXING');
  });
});

describe('sitemap.xml', () => {
  it('lists both languages of every page and every course the API knows', async () => {
    api.getCourses.mockResolvedValue([{ id: '1500m' }, { id: '6km' }]);
    const urls = (await sitemap()).map((entry) => entry.url);
    expect(urls).toHaveLength(14);
    expect(urls).toContain('https://lagoon.example/en/results');
    expect(urls).toContain('https://lagoon.example/tr/courses/6km');
    expect(urls).toContain('https://lagoon.example/en');
  });

  it('lets an API failure through instead of publishing a half-empty sitemap', async () => {
    api.getCourses.mockRejectedValue(new Error('down'));
    await expect(sitemap()).rejects.toThrow('down');
  });
});
