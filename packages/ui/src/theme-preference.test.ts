import { describe, expect, it } from 'vitest';
import { parseThemeCookie, themeChoices, themeCookie, themeCookieString } from './theme-preference';

describe('themeChoices', () => {
  it('offers the three themes and no explicit system option', () => {
    expect(themeChoices).toEqual(['light', 'dark', 'high-contrast']);
  });
});

describe('parseThemeCookie', () => {
  it.each(['light', 'dark', 'high-contrast'])('accepts %s', (value) => {
    expect(parseThemeCookie(value)).toBe(value);
  });

  it.each([undefined, null, '', 'system', 'DARK', 'dark; Path=/', 'purple', '<script>'])(
    'rejects %j and falls back to the system setting',
    (value) => {
      expect(parseThemeCookie(value)).toBeNull();
    },
  );
});

describe('themeCookieString', () => {
  it('stores an explicit choice for a year, for the whole site, without cross-site sending', () => {
    expect(themeCookieString('dark', { secure: false })).toBe(
      `${themeCookie.name}=dark; Path=/; Max-Age=31536000; SameSite=Lax`,
    );
  });

  it('adds Secure on https', () => {
    expect(themeCookieString('high-contrast', { secure: true })).toBe(
      `${themeCookie.name}=high-contrast; Path=/; Max-Age=31536000; SameSite=Lax; Secure`,
    );
  });

  it('removes the cookie when the visitor clears the choice', () => {
    expect(themeCookieString(null, { secure: false })).toBe(
      `${themeCookie.name}=; Path=/; Max-Age=0; SameSite=Lax`,
    );
  });

  it('keeps Secure on the removal so https cookies are really replaced', () => {
    expect(themeCookieString(null, { secure: true })).toBe(
      `${themeCookie.name}=; Path=/; Max-Age=0; SameSite=Lax; Secure`,
    );
  });
});
