import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { LanguageSwitch } from './LanguageSwitch';

const languages = [
  { code: 'tr', label: 'Türkçe', href: '/tr/results' },
  { code: 'en', label: 'English', href: '/en/results' },
] as const;

function renderSwitch(current: string = 'en') {
  return render(<LanguageSwitch label="Language" current={current} languages={languages} />);
}

describe('LanguageSwitch', () => {
  it('is a labelled navigation landmark with one link per language', () => {
    renderSwitch();
    const nav = screen.getByRole('navigation', { name: 'Language' });
    expect(within(nav).getAllByRole('link')).toHaveLength(2);
  });

  it('shows only the short code as visible text, in capitals', () => {
    renderSwitch();
    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['TR', 'EN']);
  });

  it('names each link with the visible code and the full language name, so the visible text is in the name', () => {
    renderSwitch();
    for (const [code, label] of [
      ['TR', 'Türkçe'],
      ['EN', 'English'],
    ]) {
      const link = screen.getByRole('link', { name: `${code} ${label}` });
      expect(link.getAttribute('aria-label')?.startsWith(link.textContent ?? '')).toBe(true);
      expect(link.getAttribute('aria-label')).toContain(code);
    }
  });

  it('links to the given address of each language', () => {
    renderSwitch();
    expect(screen.getByRole('link', { name: 'TR Türkçe' }).getAttribute('href')).toBe(
      '/tr/results',
    );
    expect(screen.getByRole('link', { name: 'EN English' }).getAttribute('href')).toBe(
      '/en/results',
    );
  });

  it('gives every link its own lang and hreflang, so each name is read in its own language', () => {
    renderSwitch('en');
    const turkish = screen.getByRole('link', { name: 'TR Türkçe' });
    expect(turkish.getAttribute('lang')).toBe('tr');
    expect(turkish.getAttribute('hreflang')).toBe('tr');
    const english = screen.getByRole('link', { name: 'EN English' });
    expect(english.getAttribute('lang')).toBe('en');
    expect(english.getAttribute('hreflang')).toBe('en');
  });

  it('marks only the current language', () => {
    renderSwitch('tr');
    expect(screen.getByRole('link', { name: 'TR Türkçe' }).getAttribute('aria-current')).toBe(
      'true',
    );
    expect(screen.getByRole('link', { name: 'EN English' }).hasAttribute('aria-current')).toBe(
      false,
    );
  });

  it('shows the current language without relying on colour: bold and underlined', () => {
    renderSwitch('tr');
    const current = screen.getByRole('link', { name: 'TR Türkçe' }).className.split(/\s+/);
    expect(current).toEqual(expect.arrayContaining(['font-bold', 'underline']));
    const other = screen.getByRole('link', { name: 'EN English' }).className.split(/\s+/);
    expect(other).not.toContain('underline');
  });

  it('draws no boxes or borders around the links', () => {
    renderSwitch();
    for (const link of screen.getAllByRole('link')) {
      expect(link.className).not.toMatch(/(^|\s)(border|bg-)/);
    }
  });

  it('gives both links the same compact 32 px size', () => {
    renderSwitch();
    for (const link of screen.getAllByRole('link')) {
      expect(link.className.split(/\s+/)).toEqual(expect.arrayContaining(['h-8', 'w-8']));
    }
  });

  it('keeps a 44 px hit area by extending each link 6 px on every side', () => {
    renderSwitch();
    for (const link of screen.getAllByRole('link')) {
      expect(link.className.split(/\s+/)).toEqual(
        expect.arrayContaining([
          'relative',
          'before:absolute',
          'before:-inset-1.5',
          "before:content-['']",
        ]),
      );
    }
  });

  it('spaces the links 12 px apart, so the hit areas touch without overlapping', () => {
    renderSwitch();
    const list = screen.getAllByRole('link')[0]?.closest('ul');
    expect(list?.className.split(/\s+/)).toEqual(expect.arrayContaining(['flex', 'gap-3']));
  });

  it('keeps both links reachable by keyboard, in order', async () => {
    renderSwitch('tr');
    const user = userEvent.setup();
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'TR Türkçe' }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole('link', { name: 'EN English' }));
  });
});
