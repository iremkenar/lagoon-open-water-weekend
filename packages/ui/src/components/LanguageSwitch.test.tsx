import { render, screen, within } from '@testing-library/react';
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

  it('links to the given address of each language', () => {
    renderSwitch();
    expect(screen.getByRole('link', { name: 'Türkçe' }).getAttribute('href')).toBe('/tr/results');
    expect(screen.getByRole('link', { name: 'English' }).getAttribute('href')).toBe('/en/results');
  });

  it('gives every link its own lang and hreflang, so each name is read in its own language', () => {
    renderSwitch('en');
    const turkish = screen.getByRole('link', { name: 'Türkçe' });
    expect(turkish.getAttribute('lang')).toBe('tr');
    expect(turkish.getAttribute('hreflang')).toBe('tr');
    const english = screen.getByRole('link', { name: 'English' });
    expect(english.getAttribute('lang')).toBe('en');
    expect(english.getAttribute('hreflang')).toBe('en');
  });

  it('marks only the current language', () => {
    renderSwitch('tr');
    expect(screen.getByRole('link', { name: 'Türkçe' }).getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('link', { name: 'English' }).hasAttribute('aria-current')).toBe(false);
  });

  it('keeps the current language reachable by keyboard', () => {
    renderSwitch('tr');
    for (const link of screen.getAllByRole('link')) {
      expect(link.getAttribute('tabindex')).not.toBe('-1');
    }
  });
});
