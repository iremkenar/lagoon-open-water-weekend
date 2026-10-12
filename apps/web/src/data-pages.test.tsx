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
import PhotoCreditsPage, {
  generateMetadata as photoCreditsMetadata,
} from './app/[locale]/photo-credits/page';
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

  it('has a compact hero and the course sections, with no page-level note or legend', async () => {
    const tree = elementsOf(await render('en'));
    expect(named(tree, 'Hero')[0]?.props.compact).toBe(true);
    expect(named(tree, 'CourseSections')).toHaveLength(1);
    expect(named(tree, 'SyntheticNote')).toHaveLength(0);
    expect(named(tree, 'ResultsLegend')).toHaveLength(0);
  });

  it('has a photo in its header', async () => {
    const tree = elementsOf(await render('en'));
    const background = elementsOf(named(tree, 'Hero')[0]?.props.background)[0];
    expect(name(background as FoundElement)).toBe('PhotoBackground');
  });

  it('streams the course sections behind a skeleton', async () => {
    const tree = elementsOf(await render('tr'));
    const boundary = tree.find((e) => e.type === Suspense);
    expect(boundary).toBeDefined();
    expect(named(elementsOf(boundary?.props.fallback), 'Skeleton')).toHaveLength(1);
  });
});

describe('the banner photo of each data page', () => {
  it.each([
    ['results', ResultsPage, 'results'],
    ['start lists', StartListsPage, 'start-lists'],
  ])('the %s page uses its own image', async (_label, Page, imageId) => {
    const tree = elementsOf(await Page({ params: Promise.resolve({ locale: 'en' }) }));
    const background = elementsOf(named(tree, 'Hero')[0]?.props.background)[0];
    expect(background?.props.imageId).toBe(imageId);
  });
});

describe('the results page', () => {
  it('is titled Results and asks for the results sections', async () => {
    const tree = elementsOf(await ResultsPage({ params: Promise.resolve({ locale: 'en' }) }));
    expect(named(tree, 'Hero')[0]?.props.title).toBe('Results');
    expect(named(tree, 'CourseSections')[0]?.props.view).toBe('results');
  });

  it('has the Turkish title', async () => {
    const tree = elementsOf(await ResultsPage({ params: Promise.resolve({ locale: 'tr' }) }));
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

  it('has metadata in Turkish', async () => {
    const metadata = await startListsMetadata({ params: Promise.resolve({ locale: 'tr' }) });
    expect(metadata.title).toBe('Başlangıç listeleri');
    expect(metadata.alternates?.canonical).toBe('https://lagoon.example/tr/start-lists');
  });
});

describe('the photo credits page', () => {
  it.each(['de', 'EN', ''])('answers 404 for the locale "%s"', async (locale) => {
    await expect(PhotoCreditsPage({ params: Promise.resolve({ locale }) })).rejects.toBe(
      notFoundSignal,
    );
  });

  it('has a compact hero titled Photo credits with its photo, and the credits list', async () => {
    const tree = elementsOf(await PhotoCreditsPage({ params: Promise.resolve({ locale: 'en' }) }));
    const [hero] = named(tree, 'Hero');
    expect(hero?.props.title).toBe('Photo credits');
    expect(hero?.props.compact).toBe(true);
    expect(elementsOf(hero?.props.background)[0]?.props.imageId).toBe('photo-credits');
    expect(named(tree, 'PhotoCredits')[0]?.props.locale).toBe('en');
  });

  it('has the Turkish title and metadata with both alternates', async () => {
    const tree = elementsOf(await PhotoCreditsPage({ params: Promise.resolve({ locale: 'tr' }) }));
    expect(named(tree, 'Hero')[0]?.props.title).toBe('Fotoğraf kaynakları');
    const metadata = await photoCreditsMetadata({ params: Promise.resolve({ locale: 'tr' }) });
    expect(metadata.alternates?.canonical).toBe('https://lagoon.example/tr/photo-credits');
    expect(metadata.alternates?.languages).toMatchObject({
      en: 'https://lagoon.example/en/photo-credits',
    });
  });
});
