// @vitest-environment jsdom
import { Suspense } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { elementsOf, type FoundElement } from './element-tree.test-helper';

vi.mock('server-only', () => ({}));
vi.mock('next-intl/server', async () => (await import('./intl-server.test-helper')).intlServerMock);

const notFoundSignal = Object.assign(new Error('NEXT_HTTP_ERROR_FALLBACK;404'), {
  digest: 'NEXT_HTTP_ERROR_FALLBACK;404',
});
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw notFoundSignal;
  },
}));

import ResultsPage, { generateMetadata as resultsMetadata } from './app/[locale]/results/page';
import StartListsPage, {
  generateMetadata as startListsMetadata,
} from './app/[locale]/start-lists/page';

const name = (e: FoundElement) => (typeof e.type === 'function' ? e.type.name : '');
const named = (tree: FoundElement[], wanted: string) => tree.filter((e) => name(e) === wanted);

beforeEach(() => {
  process.env.SITE_URL = 'https://lagoon.example';
  delete process.env.ALLOW_INDEXING;
});

const pages = [
  ['results', (locale: string) => ResultsPage({ params: Promise.resolve({ locale }) })],
  ['start lists', (locale: string) => StartListsPage({ params: Promise.resolve({ locale }) })],
] as const;

describe.each(pages)('the %s page', (_name, render) => {
  it.each(['de', 'EN', ''])('answers 404 for the locale "%s"', async (locale) => {
    await expect(render(locale)).rejects.toBe(notFoundSignal);
  });

  it('has a compact hero, the synthetic-people note and the course sections', async () => {
    const tree = elementsOf(await render('en'));
    expect(named(tree, 'Hero')[0]?.props.compact).toBe(true);
    expect(named(tree, 'SyntheticNote')[0]?.props.locale).toBe('en');
    expect(named(tree, 'CourseSections')).toHaveLength(1);
  });

  it('streams the course sections behind a skeleton', async () => {
    const tree = elementsOf(await render('tr'));
    const boundary = tree.find((e) => e.type === Suspense);
    expect(boundary).toBeDefined();
    expect(named(elementsOf(boundary?.props.fallback), 'Skeleton')).toHaveLength(1);
  });

  it('puts the note before the sections', async () => {
    const order = elementsOf(await render('en')).map(name);
    expect(order.indexOf('SyntheticNote')).toBeLessThan(order.indexOf('CourseSections'));
  });
});

describe('the results page', () => {
  it('is titled Results and asks for the results sections', async () => {
    const tree = elementsOf(await ResultsPage({ params: Promise.resolve({ locale: 'en' }) }));
    expect(named(tree, 'Hero')[0]?.props.title).toBe('Results');
    expect(named(tree, 'CourseSections')[0]?.props.view).toBe('results');
  });

  it('explains the tables with the legend', async () => {
    const tree = elementsOf(await ResultsPage({ params: Promise.resolve({ locale: 'tr' }) }));
    expect(named(tree, 'ResultsLegend')[0]?.props.locale).toBe('tr');
    expect(named(tree, 'Hero')[0]?.props.title).toBe('Sonuçlar');
  });

  it('has metadata with both language alternates', async () => {
    const metadata = await resultsMetadata({ params: Promise.resolve({ locale: 'en' }) });
    expect(metadata.title).toBe('Results');
    expect(metadata.alternates?.canonical).toBe('https://lagoon.example/en/results');
    expect(metadata.alternates?.languages).toMatchObject({
      tr: 'https://lagoon.example/tr/results',
      en: 'https://lagoon.example/en/results',
    });
  });
});

describe('the start lists page', () => {
  it('is titled Start lists and asks for the start list sections', async () => {
    const tree = elementsOf(await StartListsPage({ params: Promise.resolve({ locale: 'en' }) }));
    expect(named(tree, 'Hero')[0]?.props.title).toBe('Start lists');
    expect(named(tree, 'CourseSections')[0]?.props.view).toBe('startLists');
  });

  it('has no results legend', async () => {
    const tree = elementsOf(await StartListsPage({ params: Promise.resolve({ locale: 'en' }) }));
    expect(named(tree, 'ResultsLegend')).toHaveLength(0);
  });

  it('has metadata in Turkish', async () => {
    const metadata = await startListsMetadata({ params: Promise.resolve({ locale: 'tr' }) });
    expect(metadata.title).toBe('Başlangıç listeleri');
    expect(metadata.alternates?.canonical).toBe('https://lagoon.example/tr/start-lists');
  });
});
