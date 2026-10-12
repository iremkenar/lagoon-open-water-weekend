// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { documentOf, markupOf } from '../render.test-helper';

vi.mock('server-only', () => ({}));
vi.mock(
  'next-intl/server',
  async () => (await import('../intl-server.test-helper')).intlServerMock,
);

import { ResultsLegend } from './ResultsLegend';

async function render(locale: 'en' | 'tr' = 'en') {
  return documentOf(await markupOf(ResultsLegend({ locale })));
}

const terms = (page: Document) => [...page.querySelectorAll('dt')].map((t) => t.textContent);

describe('ResultsLegend', () => {
  it('is a labelled region with a heading', async () => {
    const page = await render();
    const section = page.querySelector('section');
    expect(section?.getAttribute('aria-labelledby')).toBe(page.querySelector('h2')?.id);
    expect(page.querySelector('h2')?.textContent).toBe('How to read the tables');
  });

  it('explains every column', async () => {
    expect(terms(await render())).toEqual(
      expect.arrayContaining(['Rank', 'Bib', 'Age group', 'Time', 'Time behind']),
    );
  });

  it('explains every status code', async () => {
    const text = (await render()).body.textContent ?? '';
    for (const expected of [
      'DNF',
      'Did not finish',
      'DNS',
      'Did not start',
      'DSQ',
      'Disqualified',
      'OTL',
      'Over the time limit',
    ]) {
      expect(text).toContain(expected);
    }
  });

  it('explains the medal and the plaque', async () => {
    expect(terms(await render())).toEqual(expect.arrayContaining(['Medal', 'Plaque']));
  });

  it('explains how the age group is written', async () => {
    expect((await render()).body.textContent).toMatch(/W 25-29/);
  });

  it('is written in Turkish too', async () => {
    const page = await render('tr');
    expect(page.querySelector('h2')?.textContent).toBe('Tablolar nasıl okunur');
    expect(terms(page)).toEqual(expect.arrayContaining(['Sıra', 'Göğüs no', 'Yaş grubu']));
  });
});
