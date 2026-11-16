import { describe, expect, it } from 'vitest';
import { securityHeaders } from './security-headers';

describe('securityHeaders', () => {
  const byKey = Object.fromEntries(securityHeaders.map(({ key, value }) => [key, value]));

  it('stops content type sniffing', () => {
    expect(byKey['X-Content-Type-Options']).toBe('nosniff');
  });

  it('sends the full address only within the same origin and the origin alone across sites', () => {
    expect(byKey['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
  });

  it('turns off camera, microphone and location', () => {
    expect(byKey['Permissions-Policy']).toBe('camera=(), microphone=(), geolocation=()');
  });

  it('sets exactly these three headers', () => {
    expect(Object.keys(byKey).sort()).toEqual([
      'Permissions-Policy',
      'Referrer-Policy',
      'X-Content-Type-Options',
    ]);
  });
});
