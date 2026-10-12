// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

import { PhotoSourcesNote } from './PhotoSourcesNote';

async function render(locale: 'en' | 'tr') {
  return documentOf(await markupOf(PhotoSourcesNote({ locale })));
}

describe('PhotoSourcesNote', () => {
  it('says in one sentence that the photos have sources, in English', async () => {
    expect((await render('en')).body.textContent).toBe('Photos come from these sources.');
  });

  it('says it in Turkish', async () => {
    expect((await render('tr')).body.textContent).toBe('Fotoğraflar bu kaynaklardan alınmıştır.');
  });

  it('links the words "these sources" to the photo credits page of the same language', async () => {
    const english = (await render('en')).querySelector('a');
    expect(english?.textContent).toBe('these sources');
    expect(english?.getAttribute('href')).toBe('/en/photo-credits');
    const turkish = (await render('tr')).querySelector('a');
    expect(turkish?.textContent).toBe('bu kaynaklardan');
    expect(turkish?.getAttribute('href')).toBe('/tr/photo-credits');
  });
});
