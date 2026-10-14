import { describe, expect, it, vi } from 'vitest';
import { forwardToApi } from './api-proxy';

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
        cookie: 'session=abc',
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
