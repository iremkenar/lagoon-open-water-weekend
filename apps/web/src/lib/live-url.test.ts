import { describe, expect, it } from 'vitest';
import { defaultLiveOrigin, liveOriginFrom, liveSocketUrl } from './live-url';

describe('liveSocketUrl', () => {
  it('uses ws for an http page and an http server', () => {
    expect(liveSocketUrl('http://localhost:4000', 'http:', null)).toBe(
      'ws://localhost:4000/live/demo',
    );
  });

  it('uses wss when the page is https', () => {
    expect(liveSocketUrl('http://api.internal:4000', 'https:', null)).toBe(
      'wss://api.internal:4000/live/demo',
    );
  });

  it('uses wss when the server address is https', () => {
    expect(liveSocketUrl('https://live.example', 'http:', null)).toBe(
      'wss://live.example/live/demo',
    );
  });

  it('adds the run and the last sequence number when resuming', () => {
    expect(
      liveSocketUrl('http://localhost:4000', 'http:', { runId: 'abc_DEF-123456', after: 7 }),
    ).toBe('ws://localhost:4000/live/demo?run=abc_DEF-123456&after=7');
  });

  it('ignores a path on the server address', () => {
    expect(liveSocketUrl('http://localhost:4000/api', 'http:', null)).toBe(
      'ws://localhost:4000/live/demo',
    );
  });
});

describe('liveOriginFrom', () => {
  it('uses LIVE_URL when it is set', () => {
    expect(liveOriginFrom({ LIVE_URL: 'https://live.example' })).toBe('https://live.example');
  });

  it('falls back to the local API address', () => {
    expect(liveOriginFrom({})).toBe(defaultLiveOrigin);
    expect(liveOriginFrom({ LIVE_URL: '' })).toBe(defaultLiveOrigin);
  });
});
