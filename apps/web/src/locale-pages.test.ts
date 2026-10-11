import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('next-intl/server', () => ({
  setRequestLocale: vi.fn(),
  getTranslations: vi.fn(async () => (key: string) => key),
  getLocale: vi.fn(async () => 'tr'),
}));

import LocaleLayout from './app/[locale]/layout';
import CatchAllPage from './app/[locale]/[...rest]/page';
import NotFoundPage from './app/[locale]/not-found';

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

describe('unknown paths under a locale', () => {
  it('answer 404 through the catch-all route', async () => {
    const error = await failure(() => Promise.resolve(CatchAllPage()));
    expect(isNotFound(error)).toBe(true);
  });

  it('render a not-found page with a heading, a message and a link home', async () => {
    const element = (await NotFoundPage()) as unknown as { props: { children: unknown } };
    const text = JSON.stringify(element.props.children);
    expect(text).toContain('notFound.title');
    expect(text).toContain('notFound.body');
    expect(text).toContain('notFound.home');
    expect(text).toContain('"href":"/tr"');
  });
});
