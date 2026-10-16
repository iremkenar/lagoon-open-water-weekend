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
  it('refuses an invalid flag instead of guessing', () => {
    process.env.ALLOW_INDEXING = 'yes';
    expect(() => robots()).toThrow('Invalid ALLOW_INDEXING');
  });
});

describe('sitemap.xml', () => {
  it('lets an API failure through instead of publishing a half-empty sitemap', async () => {
    api.getCourses.mockRejectedValue(new Error('down'));
    await expect(sitemap()).rejects.toThrow('down');
  });
});
