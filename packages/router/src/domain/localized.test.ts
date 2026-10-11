import { describe, expect, it } from 'vitest';
import { localizedTextSchema, pickLocalized } from './localized';

const text = { tr: 'Merhaba', en: 'Hello' };

describe('localizedTextSchema', () => {
  it('accepts text in both languages', () => {
    expect(localizedTextSchema.safeParse(text).success).toBe(true);
  });

  it.each([
    ['a missing Turkish text', { en: 'Hello' }],
    ['a missing English text', { tr: 'Merhaba' }],
    ['an empty Turkish text', { tr: '', en: 'Hello' }],
    ['a blank English text', { tr: 'Merhaba', en: '   ' }],
  ])('rejects %s', (_label, value) => {
    expect(localizedTextSchema.safeParse(value).success).toBe(false);
  });
});

describe('pickLocalized', () => {
  it('returns the text for the requested language', () => {
    expect(pickLocalized(text, 'tr')).toBe('Merhaba');
    expect(pickLocalized(text, 'en')).toBe('Hello');
  });
});
