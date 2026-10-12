// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { images } from '../lib/images';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

import { PhotoCredits } from './PhotoCredits';

async function render(locale: 'en' | 'tr' = 'en') {
  return documentOf(await markupOf(PhotoCredits({ locale })));
}

describe('PhotoCredits', () => {
  it('lists every image in the manifest once', async () => {
    const page = await render();
    expect(page.querySelectorAll('li')).toHaveLength(images.length);
  });

  it('names the photographer and the site, and links to the source address, for every image', async () => {
    const page = await render();
    const links = [...page.querySelectorAll('li a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual(images.map((i) => i.sourceUrl));
    images.forEach((image, index) => {
      expect(links[index]?.textContent).toBe(`Photo by ${image.author} on ${image.site}`);
    });
  });

  it('opens no window of its own and passes no referrer or opener to the other site', async () => {
    const page = await render();
    for (const link of page.querySelectorAll('li a')) {
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      expect(link.hasAttribute('target')).toBe(false);
    }
  });

  it('says where each image is used', async () => {
    const text = (await render()).body.textContent ?? '';
    for (const used of [
      'Home page header',
      'Footer',
      '1.5 km swim page',
      '3 km swim page',
      '6 km swim page',
      '4x500 m relay page',
      "Kids' fun swim page",
    ]) {
      expect(text).toContain(used);
    }
  });

  it('shows no image of its own', async () => {
    expect((await render()).querySelector('img')).toBeNull();
  });

  it('is written in Turkish too', async () => {
    const page = await render('tr');
    expect(page.querySelector('li a')?.textContent).toBe('Fotoğraf: Artem Bryzgalov (Unsplash)');
    expect(page.body.textContent).toContain('Ana sayfa başlığı');
  });
});
