import { beforeEach, describe, expect, it, vi } from 'vitest';

const cookieJar: { theme?: string } = {};

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'lagoon-theme' && cookieJar.theme ? { name, value: cookieJar.theme } : undefined,
  }),
}));

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async () => (key: string) => key),
  getMessages: vi.fn(async () => ({ error: { title: 'T' }, home: { eyebrow: 'E' }, nav: {} })),
}));

import LocaleLayout, { generateMetadata as layoutMetadata } from './app/[locale]/layout';
import GlobalNotFound, { metadata } from './app/global-not-found';
import { elementsOf } from './element-tree.test-helper';
import en from '../messages/en.json';
import tr from '../messages/tr.json';

interface Props {
  lang?: string;
  children?: unknown;
}

async function rendered(locale: string): Promise<{ props: Props }> {
  const element = await LocaleLayout({
    children: 'content',
    params: Promise.resolve({ locale }),
  });
  return element as unknown as { props: Props };
}

async function failure(run: () => Promise<unknown>): Promise<unknown> {
  try {
    await run();
  } catch (error) {
    return error;
  }
  return undefined;
}

function isNotFound(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    String((error as { digest: unknown }).digest).includes('404')
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  delete cookieJar.theme;
});

describe('locale layout', () => {
  it.each(['tr', 'en'])('sets lang="%s" on the html element', async (locale) => {
    expect((await rendered(locale)).props.lang).toBe(locale);
  });

  it.each(['de', 'EN', 'tr-TR', ''])(
    'answers 404 for the unsupported locale "%s"',
    async (locale) => {
      expect(isNotFound(await failure(() => rendered(locale)))).toBe(true);
    },
  );
});

describe('global not-found page', () => {
  const element = GlobalNotFound() as unknown as { props: { lang?: string; children: unknown } };
  const markup = JSON.stringify(element.props.children);

  it('is a complete document in the default language', () => {
    expect(element.props.lang).toBe('en');
  });

  it('shows the message in both languages, because the locale of an unknown path is not known', () => {
    expect(markup).toContain(en.notFound.title);
    expect(markup).toContain(tr.notFound.title);
    expect(markup).toContain(en.notFound.body);
    expect(markup).toContain(tr.notFound.body);
  });

  it('marks the Turkish part as Turkish', () => {
    expect(markup).toContain('"lang":"tr"');
  });

  it('links to both language home pages', () => {
    expect(markup).toContain('"href":"/en"');
    expect(markup).toContain('"href":"/tr"');
  });
});

describe('global not-found document structure', () => {
  const element = GlobalNotFound();

  it('has a title naming the error in both languages', () => {
    expect(String(metadata.title)).toContain(en.notFound.title);
    expect(String(metadata.title)).toContain(tr.notFound.title);
  });

  it('has exactly one h1, in the document language, and the Turkish heading is an h2', () => {
    const headings = elementsOf(element).filter((e) => /^h[1-6]$/.test(String(e.type)));
    expect(headings.map((h) => h.type)).toEqual(['h1', 'h2']);
    expect(headings[0]?.props.children).toBe(en.notFound.title);
    expect(headings[1]?.props.children).toBe(tr.notFound.title);
  });
});

describe('locale layout metadata', () => {
  it('keeps every page, including the not-found and error pages, out of search engines unless indexing is on', async () => {
    delete process.env.ALLOW_INDEXING;
    const off = await layoutMetadata({ params: Promise.resolve({ locale: 'en' }) });
    expect(off.robots).toEqual({ index: false, follow: false });
    process.env.ALLOW_INDEXING = '1';
    process.env.SITE_URL = 'https://lagoon.example';
    const on = await layoutMetadata({ params: Promise.resolve({ locale: 'en' }) });
    expect(on.robots).toEqual({ index: true, follow: true });
    delete process.env.ALLOW_INDEXING;
  });
});

describe('locale layout chrome', () => {
  async function tree(locale = 'tr') {
    const element = await LocaleLayout({
      children: 'content',
      params: Promise.resolve({ locale }),
    });
    return {
      element: element as unknown as { props: Record<string, unknown> },
      found: elementsOf(element),
    };
  }

  it('renders no theme attribute without a stored choice, so the system setting applies', async () => {
    const { element } = await tree();
    expect(element.props['data-theme']).toBeUndefined();
  });

  it.each(['light', 'dark', 'high-contrast'])(
    'renders data-theme="%s" from the cookie',
    async (theme) => {
      cookieJar.theme = theme;
      const { element } = await tree();
      expect(element.props['data-theme']).toBe(theme);
    },
  );

  it('ignores a cookie value that is not a theme', async () => {
    cookieJar.theme = 'purple';
    const { element } = await tree();
    expect(element.props['data-theme']).toBeUndefined();
  });

  it('puts the skip link first in the body, pointing at the main landmark', async () => {
    const { found } = await tree();
    const body = found.find((e) => e.type === 'body');
    const [first] = elementsOf(body?.props.children);
    expect(typeof first?.type === 'function' && first.type.name).toBe('SkipLink');
    const main = found.find((e) => e.type === 'main');
    expect(main?.props.id).toBe('main-content');
    expect(main?.props.tabIndex).toBe(-1);
  });

  it('offers the language and theme switches in the header, with the current locale and theme', async () => {
    cookieJar.theme = 'dark';
    const { found } = await tree('tr');
    const named = (name: string) =>
      found.find((e) => typeof e.type === 'function' && e.type.name === name);
    expect(named('PathLanguageSwitch')?.props.current).toBe('tr');
    expect(named('PathLanguageSwitch')?.props.languages).toEqual([
      { code: 'tr', label: 'Türkçe' },
      { code: 'en', label: 'English' },
    ]);
    expect(named('ThemeSwitch')?.props.initial).toBe('dark');
  });

  it('offers the site navigation with links to the five main pages of the locale', async () => {
    const { found } = await tree('tr');
    const nav = found.find((e) => typeof e.type === 'function' && e.type.name === 'SiteNav');
    expect(nav?.props.label).toBe('nav.label');
    expect(nav?.props.links).toEqual([
      { href: '/tr', label: 'nav.home' },
      { href: '/tr/courses', label: 'nav.courses' },
      { href: '/tr/schedule', label: 'nav.schedule' },
      { href: '/tr/start-lists', label: 'nav.startLists' },
      { href: '/tr/results', label: 'nav.results' },
    ]);
  });

  it('ends every page with a footer of links, the demo notice and the synthetic-people note, after the main landmark', async () => {
    const { found } = await tree('tr');
    const footer = found.find((e) => typeof e.type === 'function' && e.type.name === 'SiteFooter');
    expect(footer?.props.label).toBe('footer.label');
    expect(footer?.props.notices).toEqual(['site.demoNotice', 'people.syntheticNote']);
    const background = elementsOf(footer?.props.background)[0];
    expect(background?.props.imageId).toBe('footer');
    expect(background?.props.priority).toBeFalsy();
    expect(footer?.props.links).toEqual([
      { href: '/tr', label: 'nav.home' },
      { href: '/tr/courses', label: 'nav.courses' },
      { href: '/tr/schedule', label: 'nav.schedule' },
      { href: '/tr/start-lists', label: 'nav.startLists' },
      { href: '/tr/results', label: 'nav.results' },
    ]);
    expect(footer?.props.links).not.toContainEqual(
      expect.objectContaining({ href: '/tr/photo-credits' }),
    );
    const sources = elementsOf(footer?.props.sourcesNote)[0];
    expect(typeof sources?.type === 'function' && sources.type.name).toBe('PhotoSourcesNote');
    expect(sources?.props.locale).toBe('tr');
    const order = found.map((e) => (e.type === 'main' ? 'main' : e === footer ? 'footer' : ''));
    expect(order.indexOf('main')).toBeLessThan(order.indexOf('footer'));
  });

  it('puts the navigation on the left and the language and theme switches together at the right end of one row from 640 px up', async () => {
    const { found } = await tree('en');
    const row = found.find(
      (e) => typeof e.props.className === 'string' && e.props.className.includes('sm:flex-nowrap'),
    );
    expect(row).toBeDefined();
    const classes = String(row?.props.className).split(/\s+/);
    expect(classes).toEqual(
      expect.arrayContaining([
        'flex',
        'flex-wrap',
        'items-center',
        'justify-between',
        'sm:flex-nowrap',
        'gap-y-2',
      ]),
    );
    const children = (
      Array.isArray(row?.props.children) ? row?.props.children : [row?.props.children]
    ) as { type: unknown; props: Record<string, unknown> }[];
    const [nav, right] = children;
    expect(typeof nav?.type === 'function' && nav.type.name).toBe('SiteNav');
    const rightNames = elementsOf(right).map((e) =>
      typeof e.type === 'function' ? e.type.name : '',
    );
    expect(
      String((right as { props: { className?: string } }).props.className).split(/\s+/),
    ).toEqual(expect.arrayContaining(['ml-auto', 'gap-3']));
    expect(rightNames.indexOf('PathLanguageSwitch')).toBeGreaterThan(-1);
    expect(rightNames.indexOf('ThemeSwitch')).toBeGreaterThan(
      rightNames.indexOf('PathLanguageSwitch'),
    );
  });

  it('keeps the skip link before the header, so it stays first in the tab order', async () => {
    const { found } = await tree('en');
    const body = found.find((e) => e.type === 'body');
    const order = elementsOf(body?.props.children).map((e) =>
      typeof e.type === 'function' ? e.type.name : String(e.type),
    );
    expect(order.indexOf('SkipLink')).toBe(0);
    expect(order.indexOf('SkipLink')).toBeLessThan(order.indexOf('header'));
  });

  it('lets the page-not-found content switch off the current-page mark in the navigation', async () => {
    const { found } = await tree('en');
    const provider = found.find(
      (e) => typeof e.type === 'function' && e.type.name === 'NavStateProvider',
    );
    const inside = elementsOf(provider?.props.children);
    expect(inside.some((e) => typeof e.type === 'function' && e.type.name === 'SiteNav')).toBe(
      true,
    );
    expect(inside.some((e) => e.type === 'main')).toBe(true);
  });

  it('gives client components only the error messages, not the whole message file', async () => {
    const { found } = await tree('en');
    const provider = found.find(
      (e) => typeof e.type === 'function' && e.type.name === 'NextIntlClientProvider',
    );
    expect(provider?.props.locale).toBe('en');
    expect(provider?.props.messages).toEqual({ error: { title: 'T' } });
  });
});
