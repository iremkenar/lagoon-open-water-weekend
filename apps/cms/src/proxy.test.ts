import { NextRequest } from 'next/server';
import { describe, expect, it } from 'vitest';
import { config, proxy } from './proxy';

function run(path = '/editor') {
  return proxy(new NextRequest(`http://cms.test${path}`));
}

describe('proxy', () => {
  it('puts a content security policy with a nonce on the response', () => {
    const policy = run().headers.get('content-security-policy') ?? '';
    expect(policy).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
  });

  it('uses a different nonce for every request', () => {
    const nonceOf = () =>
      /'nonce-([^']+)'/.exec(run().headers.get('content-security-policy') ?? '')?.[1];
    expect(nonceOf()).toBeDefined();
    expect(nonceOf()).not.toBe(nonceOf());
  });

  it('hands the same nonce to the page on the request headers', () => {
    const response = run();
    const forwarded = response.headers.get('x-middleware-request-x-nonce');
    expect(forwarded).not.toBeNull();
    expect(response.headers.get('content-security-policy')).toContain(`'nonce-${forwarded}'`);
    expect(response.headers.get('x-middleware-request-content-security-policy')).toContain(
      `'nonce-${forwarded}'`,
    );
  });

  it('leaves the proxied API paths and static files alone', () => {
    const [matcher] = config.matcher as { source: string }[];
    const pattern = new RegExp(`^${matcher?.source}$`);
    expect(pattern.test('/editor')).toBe(true);
    expect(pattern.test('/')).toBe(true);
    for (const path of ['/trpc/event.get', '/auth/sign-in/social', '/_next/static/chunk.js']) {
      expect(pattern.test(path)).toBe(false);
    }
  });
});
