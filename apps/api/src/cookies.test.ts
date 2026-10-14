import { describe, expect, it } from 'vitest';
import {
  accessCookie,
  clearedSessionCookies,
  isSecureRequest,
  readCookie,
  refreshCookie,
  sessionCookies,
} from './cookies';

function attributes(cookie: string): string[] {
  return cookie.split('; ').slice(1);
}

describe('sessionCookies', () => {
  const [access, refresh] = sessionCookies({ access: 'a.b.c', refresh: 'd.e.f', secure: false });

  it('sets the access cookie for the whole site for 10 minutes', () => {
    expect(access).toMatch(new RegExp(`^${accessCookie}=a.b.c; `));
    expect(attributes(access ?? '')).toEqual(
      expect.arrayContaining(['Path=/', 'Max-Age=600', 'HttpOnly', 'SameSite=Lax']),
    );
  });

  it('limits the refresh cookie to /auth and sets it for 7 days', () => {
    expect(refresh).toMatch(new RegExp(`^${refreshCookie}=d.e.f; `));
    expect(attributes(refresh ?? '')).toEqual(
      expect.arrayContaining(['Path=/auth', 'Max-Age=604800', 'HttpOnly', 'SameSite=Lax']),
    );
  });

  it('adds Secure only for https', () => {
    expect(attributes(access ?? '')).not.toContain('Secure');
    const secure = sessionCookies({ access: 'a', refresh: 'b', secure: true });
    for (const cookie of secure) expect(attributes(cookie)).toContain('Secure');
  });
});

describe('clearedSessionCookies', () => {
  it('expires both cookies on the paths they were set for', () => {
    const [access, refresh] = clearedSessionCookies(true);
    expect(attributes(access ?? '')).toEqual(
      expect.arrayContaining(['Path=/', 'Max-Age=0', 'HttpOnly', 'SameSite=Lax', 'Secure']),
    );
    expect(attributes(refresh ?? '')).toEqual(
      expect.arrayContaining(['Path=/auth', 'Max-Age=0', 'HttpOnly', 'SameSite=Lax', 'Secure']),
    );
  });
});

describe('readCookie', () => {
  it('finds a cookie among several', () => {
    expect(readCookie('theme=dark; lagoon_access=abc; other=1', 'lagoon_access')).toBe('abc');
  });

  it('returns null when the cookie or the header is missing', () => {
    expect(readCookie('theme=dark', 'lagoon_access')).toBeNull();
    expect(readCookie(undefined, 'lagoon_access')).toBeNull();
  });

  it('refuses a cookie name that appears twice', () => {
    expect(readCookie('lagoon_access=a; lagoon_access=b', 'lagoon_access')).toBeNull();
  });

  it('does not match a cookie whose name only ends the same way', () => {
    expect(readCookie('x_lagoon_access=abc', 'lagoon_access')).toBeNull();
  });
});

describe('isSecureRequest', () => {
  const plain = { headers: {}, socket: {} };

  it('is false for a plain socket', () => {
    expect(isSecureRequest(plain, false)).toBe(false);
  });

  it('is true for a TLS socket', () => {
    expect(isSecureRequest({ headers: {}, socket: { encrypted: true } }, false)).toBe(true);
  });

  it('believes x-forwarded-proto only when the proxy is trusted', () => {
    const forwarded = { headers: { 'x-forwarded-proto': 'https' }, socket: {} };
    expect(isSecureRequest(forwarded, false)).toBe(false);
    expect(isSecureRequest(forwarded, true)).toBe(true);
  });
});
