import { describe, expect, it } from 'vitest';
import { defaultLocale, localeLabels, locales } from './locales';

describe('locales', () => {
  it('supports Turkish and English with English as the default', () => {
    expect(locales).toEqual(['tr', 'en']);
    expect(defaultLocale).toBe('en');
  });

  it('labels each language in its own language so the label never needs translating', () => {
    expect(localeLabels).toEqual({ tr: 'Türkçe', en: 'English' });
  });
});
