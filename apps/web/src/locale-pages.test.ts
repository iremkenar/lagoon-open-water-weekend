import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async () => (key: string) => key),
}));

import LocaleLayout from './app/[locale]/layout';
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

beforeEach(() => vi.clearAllMocks());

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
