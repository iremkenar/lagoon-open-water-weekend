import { describe, expect, it } from 'vitest';
import { violatesCsrfRule } from './csrf';

const allowed = ['http://localhost:3001'];
const cookie = 'lagoon_access=abc';

function request(method: string, headers: Record<string, string>) {
  return { method, headers };
}

describe('violatesCsrfRule', () => {
  it.each(['GET', 'HEAD', 'OPTIONS'])('lets a %s through whatever the origin', (method) => {
    expect(violatesCsrfRule(request(method, { cookie, origin: 'http://evil.test' }), allowed)).toBe(
      false,
    );
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'lets a %s from an allowed origin through',
    (method) => {
      expect(
        violatesCsrfRule(request(method, { cookie, origin: 'http://localhost:3001' }), allowed),
      ).toBe(false);
    },
  );

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])(
    'stops a %s with a session cookie from another origin',
    (method) => {
      expect(
        violatesCsrfRule(request(method, { cookie, origin: 'http://evil.test' }), allowed),
      ).toBe(true);
    },
  );

  it.each([
    'null',
    'http://localhost:3001.evil.test',
    'http://localhost:3001/',
    'HTTP://LOCALHOST:3001',
  ])('stops an origin that only looks like an allowed one (%s)', (origin) => {
    expect(violatesCsrfRule(request('POST', { cookie, origin }), allowed)).toBe(true);
  });

  it('stops a session cookie request with no origin', () => {
    expect(violatesCsrfRule(request('POST', { cookie }), allowed)).toBe(true);
  });

  it('stops every cookie request when no origin is allowed', () => {
    expect(violatesCsrfRule(request('POST', { cookie, origin: 'http://localhost:3001' }), [])).toBe(
      true,
    );
  });

  it('lets a request without a session cookie through', () => {
    expect(violatesCsrfRule(request('POST', { cookie: 'theme=dark' }), allowed)).toBe(false);
    expect(violatesCsrfRule(request('POST', {}), allowed)).toBe(false);
  });

  it('lets a request with an authorization header through, as a script sends no ambient cookie', () => {
    expect(
      violatesCsrfRule(
        request('POST', { cookie, authorization: 'Bearer x', origin: 'http://evil.test' }),
        allowed,
      ),
    ).toBe(false);
  });

  it.each(['lagoon.session_token', '__Secure-lagoon.session_token'])(
    'also guards the %s cookie',
    (name) => {
      expect(violatesCsrfRule(request('POST', { cookie: `${name}=abc` }), allowed)).toBe(true);
    },
  );
});
