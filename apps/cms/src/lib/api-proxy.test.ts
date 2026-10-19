import { describe, expect, it, vi } from 'vitest';
import { forwardAuthToApi, forwardToApi } from './api-proxy';

const apiUrl = 'http://api.test:4000';

function upstream(status = 200, body = '{"result":{"data":1}}') {
  return vi.fn<typeof fetch>(
    async () => new Response(body, { status, headers: { 'content-type': 'application/json' } }),
  );
}

describe('forwardToApi', () => {
  it('forwards the method, body, content type and authorization header to the API and returns its answer', async () => {
    const send = upstream(201, '{"saved":true}');
    const request = new Request('http://cms.test/trpc/editor.updateEntrant?batch=1', {
      method: 'POST',
      body: '{"0":{"bib":1}}',
      headers: {
        'content-type': 'application/json',
        authorization: 'Bearer test-operator-token',
        cookie: 'lagoon_access=abc',
        origin: 'http://cms.test',
        'x-client-address': 'spoofed',
        'x-forwarded-for': '198.51.100.7, 10.0.0.1',
        'x-forwarded-proto': 'https',
        'x-forwarded-host': 'elsewhere.test',
      },
    });

    const response = await forwardToApi(request, ['editor.updateEntrant'], apiUrl, send);

    expect(send).toHaveBeenCalledTimes(1);
    const [url, init] = send.mock.calls[0] ?? [];
    expect(url).toBe('http://api.test:4000/editor.updateEntrant?batch=1');
    expect(init?.method).toBe('POST');
    expect(init?.body).toBe('{"0":{"bib":1}}');
    expect(Object.fromEntries(new Headers(init?.headers))).toEqual({
      'content-type': 'application/json',
      authorization: 'Bearer test-operator-token',
      cookie: 'lagoon_access=abc',
      origin: 'http://cms.test',
      'x-client-address': '198.51.100.7',
      'x-forwarded-proto': 'https',
    });
    expect(response.status).toBe(201);
    expect(await response.text()).toBe('{"saved":true}');
  });

  it('answers 502 when the API cannot be reached', async () => {
    const send = vi.fn<typeof fetch>(async () => {
      throw new TypeError('fetch failed');
    });
    const response = await forwardToApi(
      new Request('http://cms.test/trpc/editor.entrants'),
      ['editor.entrants'],
      apiUrl,
      send,
    );
    expect(response.status).toBe(502);
  });

  it('only ever calls the configured API host and refuses paths that could change it', async () => {
    const send = upstream();
    const request = new Request('http://cms.test/trpc/x');

    const refused = [
      [],
      ['..'],
      ['.'],
      ['a/b'],
      ['..', 'x'],
      ['editor.entrants', 'extra'],
      ['@evil.test'],
      ['//evil.test'],
      ['evil.test:80'],
      ['a\\b'],
      ['a b'],
    ];
    for (const segments of refused) {
      const response = await forwardToApi(request, segments, apiUrl, send);
      expect({ segments, status: response.status }).toEqual({ segments, status: 400 });
    }
    expect(send).not.toHaveBeenCalled();

    await forwardToApi(request, ['editor.entrants,editor.results'], apiUrl, send);
    const target = new URL(String(send.mock.calls[0]?.[0]));
    expect(target.origin).toBe(apiUrl);
    expect(target.pathname).toBe('/editor.entrants,editor.results');
  });
});

describe('forwardToApi sessions', () => {
  it('returns every set-cookie and the location, and does not follow a redirect', async () => {
    const send = vi.fn<typeof fetch>(async () => {
      const headers = new Headers({
        'content-type': 'text/plain',
        location: 'https://idp.test/go',
      });
      headers.append('set-cookie', 'lagoon_access=a; Path=/; HttpOnly');
      headers.append('set-cookie', 'lagoon.session_token=b; Path=/; HttpOnly');
      return new Response('', { status: 302, headers });
    });
    const response = await forwardAuthToApi(
      new Request('http://cms.test/auth/callback/provider?code=c&state=s'),
      ['callback', 'provider'],
      apiUrl,
      send,
    );
    expect(send.mock.calls[0]?.[1]?.redirect).toBe('manual');
    expect(response.status).toBe(302);
    expect(response.headers.get('location')).toBe('https://idp.test/go');
    expect(response.headers.getSetCookie()).toEqual([
      'lagoon_access=a; Path=/; HttpOnly',
      'lagoon.session_token=b; Path=/; HttpOnly',
    ]);
  });

  it('passes a 204 answer on without a body', async () => {
    const send = vi.fn<typeof fetch>(async () => new Response(null, { status: 204 }));
    const response = await forwardAuthToApi(
      new Request('http://cms.test/auth/logout', { method: 'POST' }),
      ['logout'],
      apiUrl,
      send,
    );
    expect(response.status).toBe(204);
  });

  it('sends no client address when the request names none', async () => {
    const send = upstream();
    await forwardToApi(new Request('http://cms.test/trpc/event.get'), ['event.get'], apiUrl, send);
    expect(new Headers(send.mock.calls[0]?.[1]?.headers).has('x-client-address')).toBe(false);
  });

  it('still calls only the configured API host when cookies and an origin are sent', async () => {
    const send = upstream();
    const request = new Request('http://cms.test/auth/access', {
      method: 'POST',
      headers: {
        cookie: 'lagoon.session_token=abc',
        origin: 'http://cms.test',
        host: 'evil.test',
        'x-forwarded-host': 'evil.test',
      },
    });
    await forwardAuthToApi(request, ['access'], apiUrl, send);
    const target = new URL(String(send.mock.calls[0]?.[0]));
    expect(target.origin).toBe(apiUrl);
    expect(target.pathname).toBe('/auth/access');
    const sent = new Headers(send.mock.calls[0]?.[1]?.headers);
    expect(sent.has('host')).toBe(false);
    expect(sent.has('x-forwarded-host')).toBe(false);
  });

  it('forwards the nested Better Auth paths to the same paths on the API', async () => {
    for (const path of [
      ['access'],
      ['logout'],
      ['sign-in', 'social'],
      ['callback', 'provider'],
      ['error'],
    ]) {
      const send = upstream();
      await forwardAuthToApi(new Request('http://cms.test/auth/x'), path, apiUrl, send);
      expect(new URL(String(send.mock.calls[0]?.[0])).pathname).toBe(`/auth/${path.join('/')}`);
    }
  });

  it('refuses any auth path that is not one of the known routes', async () => {
    const send = upstream();
    const request = new Request('http://cms.test/auth/x');
    const refused = [
      ['..'],
      ['a', 'b'],
      ['@evil.test'],
      ['//evil.test'],
      ['get-session'],
      ['session'],
      ['sign-out'],
      ['login'],
      ['callback'],
      ['refresh'],
      ['callback', 'other'],
      ['sign-in', 'social', 'extra'],
      [],
    ];
    for (const path of refused) {
      const response = await forwardAuthToApi(request, path, apiUrl, send);
      expect({ path, status: response.status }).toEqual({ path, status: 400 });
    }
    expect(send).not.toHaveBeenCalled();
  });
});
