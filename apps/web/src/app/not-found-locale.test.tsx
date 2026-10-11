// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { elementsOf } from '../element-tree.test-helper';

vi.mock('next-intl/server', async () => {
  const helper = await import('../intl-server.test-helper');
  return { ...helper.intlServerMock, getLocale: async () => state.locale };
});

const state = { locale: 'en' as 'en' | 'tr' };

import LocaleNotFound, { generateMetadata } from './[locale]/not-found';

describe('the page-not-found page inside a locale', () => {
  it('speaks English with a link to the English home page', async () => {
    state.locale = 'en';
    const tree = elementsOf(await LocaleNotFound());
    const text = JSON.stringify(tree.map((e) => e.props.children));
    expect(text).toContain('Page not found');
    expect(text).toContain('Back to the home page');
    expect(tree.find((e) => e.type === 'a')?.props.href).toBe('/en');
  });

  it('speaks Turkish with a link to the Turkish home page', async () => {
    state.locale = 'tr';
    const tree = elementsOf(await LocaleNotFound());
    const text = JSON.stringify(tree.map((e) => e.props.children));
    expect(text).toContain('Sayfa bulunamadı');
    expect(tree.find((e) => e.type === 'a')?.props.href).toBe('/tr');
  });

  it('tells the navigation that no page is current', async () => {
    const tree = elementsOf(await LocaleNotFound());
    expect(tree.some((e) => typeof e.type === 'function' && e.type.name === 'NotFoundMarker')).toBe(
      true,
    );
  });

  it('has one level-one heading', async () => {
    const tree = elementsOf(await LocaleNotFound());
    expect(tree.filter((e) => e.type === 'h1')).toHaveLength(1);
  });

  it('sets the title through metadata, in the page language, and renders no title element of its own', async () => {
    state.locale = 'tr';
    expect((await generateMetadata()).title).toBe('Sayfa bulunamadı');
    expect(elementsOf(await LocaleNotFound()).some((e) => e.type === 'title')).toBe(false);
  });
});
