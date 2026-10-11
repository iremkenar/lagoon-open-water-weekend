// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const state = { pathname: '/en' };
vi.mock('next/navigation', () => ({ usePathname: () => state.pathname }));

import { PathLanguageSwitch } from './PathLanguageSwitch';

const languages = [
  { code: 'tr', label: 'Türkçe' },
  { code: 'en', label: 'English' },
];

function hrefs() {
  return Object.fromEntries(
    screen
      .getAllByRole('link')
      .map((link) => [link.getAttribute('hreflang'), link.getAttribute('href')]),
  );
}

beforeEach(() => {
  state.pathname = '/en';
});

describe('PathLanguageSwitch', () => {
  it('is a navigation landmark with the given name and marks the current language', () => {
    render(<PathLanguageSwitch label="Language" current="en" languages={languages} />);
    expect(screen.getByRole('navigation', { name: 'Language' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'EN English' }).getAttribute('aria-current')).toBe(
      'true',
    );
  });

  it('links the home page of each language from the home page', () => {
    render(<PathLanguageSwitch label="Language" current="en" languages={languages} />);
    expect(hrefs()).toEqual({ tr: '/tr', en: '/en' });
  });

  it('keeps the visitor on the same page when switching language', () => {
    state.pathname = '/en/courses/3km';
    render(<PathLanguageSwitch label="Language" current="en" languages={languages} />);
    expect(hrefs()).toEqual({ tr: '/tr/courses/3km', en: '/en/courses/3km' });
  });

  it('works from a Turkish page', () => {
    state.pathname = '/tr/schedule';
    render(<PathLanguageSwitch label="Dil" current="tr" languages={languages} />);
    expect(hrefs()).toEqual({ tr: '/tr/schedule', en: '/en/schedule' });
  });

  it('does not rewrite a path that only starts with the letters of a locale', () => {
    state.pathname = '/english-notes';
    render(<PathLanguageSwitch label="Language" current="en" languages={languages} />);
    expect(hrefs()).toEqual({ tr: '/tr', en: '/en' });
  });
});
