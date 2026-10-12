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
  it('lists every photo once, with the footer photo and the map backdrop together because they come from the same source', async () => {
    const page = await render();
    const sources = new Set(images.map((i) => i.sourceUrl));
    expect(page.querySelectorAll('li')).toHaveLength(sources.size);
    expect(sources.size).toBe(images.length - 1);
  });

  it('names the photographer and the site, and links to the source address, for every image', async () => {
    const page = await render();
    const links = [...page.querySelectorAll('li a')];
    expect(links.map((a) => a.getAttribute('href'))).toEqual([
      ...new Set(images.map((i) => i.sourceUrl)),
    ]);
    const unique = images.filter(
      (image, index) => images.findIndex((i) => i.sourceUrl === image.sourceUrl) === index,
    );
    unique.forEach((image, index) => {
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

  it('says where each image is used, for the banners and the footer', async () => {
    const items = [...(await render()).querySelectorAll('li')];
    const used = items.map((li) => li.querySelector('p')?.textContent);
    expect(used).toEqual([
      'Used on: Home page banner',
      'Used on: Footer on every page; Map backdrop on the five course pages',
      'Used on: Courses page banner',
      'Used on: Schedule page banner',
      'Used on: Start lists page banner',
      'Used on: Results page banner',
      'Used on: Photo credits page banner',
      'Used on: 1.5 km swim page banner',
      'Used on: 3 km swim page banner',
      'Used on: 6 km swim page banner',
      'Used on: 4x500 m relay page banner',
      "Used on: Kids' fun swim page banner",
    ]);
  });

  it('shows no image of its own', async () => {
    expect((await render()).querySelector('img')).toBeNull();
  });

  it('is written in Turkish too', async () => {
    const page = await render('tr');
    expect(page.querySelector('li a')?.textContent).toBe('Fotoğraf: Artem Bryzgalov (Unsplash)');
    expect(page.body.textContent).toContain('Ana sayfa başlığı görseli');
  });

  it('says that the 1.5 km image is mirrored, and says it for no other', async () => {
    const items = [...(await render()).querySelectorAll('li')];
    const mirrored = items.filter((li) => li.textContent?.includes('The image is mirrored.'));
    expect(mirrored).toHaveLength(1);
    expect(mirrored[0]?.textContent).toContain('1.5 km swim page banner');
  });

  it('says it in Turkish', async () => {
    const text = (await render('tr')).body.textContent ?? '';
    expect(text.match(/Görsel yatayda çevrilmiştir\./g)).toHaveLength(1);
  });
});
