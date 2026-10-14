import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy, createNonce } from './csp';

function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy.split(';').map((part) => {
      const [name = '', ...values] = part.trim().split(/\s+/);
      return [name, values];
    }),
  );
}

describe('createNonce', () => {
  it('is different for every call and is base64', () => {
    const nonces = new Set(Array.from({ length: 50 }, () => createNonce()));
    expect(nonces.size).toBe(50);
    for (const nonce of nonces) expect(nonce).toMatch(/^[A-Za-z0-9+/]+=*$/);
  });

  it('has at least 128 bits', () => {
    expect(Buffer.from(createNonce(), 'base64').length).toBeGreaterThanOrEqual(16);
  });
});

describe('buildContentSecurityPolicy', () => {
  const production = directives(buildContentSecurityPolicy('abc123', false));

  it('allows scripts only from the site, with the nonce', () => {
    expect(production.get('script-src')).toEqual(["'self'", "'nonce-abc123'", "'strict-dynamic'"]);
  });

  it('allows styles only from the site, with the nonce', () => {
    expect(production.get('style-src')).toEqual(["'self'", "'nonce-abc123'"]);
  });

  it('never allows unsafe-inline or unsafe-eval in production', () => {
    const policy = buildContentSecurityPolicy('abc123', false);
    expect(policy).not.toContain('unsafe-inline');
    expect(policy).not.toContain('unsafe-eval');
  });

  it('allows unsafe-eval for scripts only in development', () => {
    const development = directives(buildContentSecurityPolicy('abc123', true));
    expect(development.get('script-src')).toContain("'unsafe-eval'");
  });

  it('blocks framing, plugins, other bases and cross-site form posts', () => {
    expect(production.get('default-src')).toEqual(["'self'"]);
    expect(production.get('frame-ancestors')).toEqual(["'none'"]);
    expect(production.get('object-src')).toEqual(["'none'"]);
    expect(production.get('base-uri')).toEqual(["'self'"]);
    expect(production.get('form-action')).toEqual(["'self'"]);
    expect(production.get('connect-src')).toEqual(["'self'"]);
  });
});
