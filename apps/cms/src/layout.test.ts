import { describe, expect, it, vi, beforeEach } from 'vitest';

const cookieJar: { theme?: string } = {};

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'lagoon-theme' && cookieJar.theme ? { name, value: cookieJar.theme } : undefined,
  }),
}));

import { isValidElement, type ReactElement } from 'react';
import RootLayout, { metadata } from './app/layout';

interface Found {
  type: unknown;
  props: Record<string, unknown>;
}

function elementsOf(node: unknown): Found[] {
  if (Array.isArray(node)) return node.flatMap(elementsOf);
  if (!isValidElement(node)) return [];
  const element = node as ReactElement<Record<string, unknown>>;
  return [{ type: element.type, props: element.props }, ...elementsOf(element.props.children)];
}

async function tree() {
  const root = await RootLayout({ children: 'content' });
  return { root: root as unknown as Found, found: elementsOf(root) };
}

beforeEach(() => {
  delete cookieJar.theme;
});

describe('CMS root layout', () => {
  it('is an English document', async () => {
    expect((await tree()).root.props.lang).toBe('en');
  });

  it('has a title', () => {
    expect(String(metadata.title)).toBe('Lagoon CMS');
  });

  it('renders no theme attribute without a stored choice', async () => {
    expect((await tree()).root.props['data-theme']).toBeUndefined();
  });

  it.each(['light', 'dark', 'high-contrast'])(
    'renders data-theme="%s" from the cookie',
    async (theme) => {
      cookieJar.theme = theme;
      expect((await tree()).root.props['data-theme']).toBe(theme);
    },
  );

  it('ignores a cookie value that is not a theme', async () => {
    cookieJar.theme = 'purple';
    expect((await tree()).root.props['data-theme']).toBeUndefined();
  });

  it('puts the skip link first, a main landmark with the target id, and the theme switch in the header', async () => {
    cookieJar.theme = 'dark';
    const { found } = await tree();
    const body = found.find((e) => e.type === 'body');
    const [first] = elementsOf(body?.props.children);
    expect(typeof first?.type === 'function' && first.type.name).toBe('SkipLink');
    expect(found.find((e) => e.type === 'main')?.props.id).toBe('main-content');
    const themeSwitch = found.find(
      (e) => typeof e.type === 'function' && e.type.name === 'ThemeSwitch',
    );
    expect(themeSwitch?.props.initial).toBe('dark');
  });
});
