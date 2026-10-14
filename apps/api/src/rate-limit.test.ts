import { describe, expect, it } from 'vitest';
import { clientKey, createRateLimiter } from './rate-limit';

function limiterAt(clock: { value: number }, limit = 3, windowMs = 60_000) {
  return createRateLimiter({ limit, windowMs, now: () => clock.value });
}

describe('createRateLimiter', () => {
  it('allows up to the limit and then refuses', () => {
    const limiter = limiterAt({ value: 0 });
    expect([1, 2, 3].map(() => limiter.take('a').allowed)).toEqual([true, true, true]);
    expect(limiter.take('a').allowed).toBe(false);
  });

  it('tells how many whole seconds remain in the window', () => {
    const clock = { value: 0 };
    const limiter = limiterAt(clock, 1);
    limiter.take('a');
    clock.value = 20_500;
    expect(limiter.take('a')).toEqual({ allowed: false, retryAfterSeconds: 40 });
  });

  it('starts a new window once the old one is over', () => {
    const clock = { value: 0 };
    const limiter = limiterAt(clock, 1);
    limiter.take('a');
    expect(limiter.take('a').allowed).toBe(false);
    clock.value = 60_000;
    expect(limiter.take('a').allowed).toBe(true);
  });

  it('starts a new window for a key whose old window is over even before any sweep', () => {
    const clock = { value: 0 };
    const limiter = limiterAt(clock, 1);
    limiter.take('a');
    clock.value = 30_000;
    limiter.take('b');
    clock.value = 61_000;
    expect(limiter.take('a').allowed).toBe(true);
  });

  it('counts each key on its own', () => {
    const limiter = limiterAt({ value: 0 }, 1);
    limiter.take('a');
    expect(limiter.take('b').allowed).toBe(true);
  });

  it('forgets keys whose window is over', () => {
    const clock = { value: 0 };
    const limiter = limiterAt(clock, 1);
    limiter.take('a');
    limiter.take('b');
    clock.value = 120_000;
    limiter.take('c');
    expect(limiter.size()).toBe(1);
  });
});

describe('clientKey', () => {
  const socket = { remoteAddress: '203.0.113.9' };

  it('uses the socket address unless the proxy is trusted', () => {
    const request = { headers: { 'x-client-address': '198.51.100.7' }, socket };
    expect(clientKey(request, false)).toBe('203.0.113.9');
  });

  it('uses the address the proxy forwarded when it is trusted', () => {
    const request = { headers: { 'x-client-address': '198.51.100.7' }, socket };
    expect(clientKey(request, true)).toBe('198.51.100.7');
  });

  it('falls back to the socket address when a trusted proxy sent none', () => {
    expect(clientKey({ headers: {}, socket }, true)).toBe('203.0.113.9');
  });

  it('has a key even without a socket address', () => {
    expect(clientKey({ headers: {}, socket: {} }, false)).toBe('unknown');
  });
});
