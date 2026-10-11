import { describe, expect, it } from 'vitest';
import { defaultLocale, isLocale, localeLabels, locales } from './locales';

describe('locales', () => {
  it('supports Turkish and English with English as the default', () => {
    expect(locales).toEqual(['tr', 'en']);
    expect(defaultLocale).toBe('en');
  });

  it('accepts only exact supported locale codes', () => {
    expect(isLocale('tr')).toBe(true);
    expect(isLocale('en')).toBe(true);
    expect(isLocale('de')).toBe(false);
    expect(isLocale('EN')).toBe(false);
    expect(isLocale('tr-TR')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });

  it('labels each language in its own language so the label never needs translating', () => {
    expect(localeLabels).toEqual({ tr: 'Türkçe', en: 'English' });
  });
});
