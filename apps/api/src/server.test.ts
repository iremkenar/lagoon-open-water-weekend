import type { AddressInfo } from 'node:net';
import type { AppRouter } from '@lagoon/shared';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { defaultHost } from './config';
import { createFakeOAuthHandler, demoProviderPath } from './fake-oauth-provider';
import { createApiServer } from './server';
import { createTestDatabase } from './db/test-database.test-helper';
import { createStore } from './store';
import { createTokenService } from './tokens';

const server = createApiServer(createStore(createTestDatabase()), {
  now: new Date('2027-05-31T00:00:00+03:00'),
});
let baseUrl = '';

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, defaultHost, resolve));
  baseUrl = `http://${defaultHost}:${(server.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) =>
    server.close((err) => (err ? reject(err) : resolve())),
  );
});

describe('api server', () => {
  it('listens on the loopback address by default', () => {
    expect((server.address() as AddressInfo).address).toBe('127.0.0.1');
  });

  it('serves typed calls over HTTP from the single store', async () => {
    const trpc = createTRPCClient<AppRouter>({ links: [httpBatchLink({ url: baseUrl })] });

    const sunday = await trpc.schedule.list.query({ day: 'sunday' });
    expect(sunday.map((s) => s.id)).toContain('sun-6km');

    const dns = await trpc.results.list.query({ courseId: '3km', status: 'DNS' });
    expect(dns.map((r) => r.bib)).toEqual([214]);
  });

  it('answers concurrent calls in one batched request', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    try {
      const trpc = createTRPCClient<AppRouter>({ links: [httpBatchLink({ url: baseUrl })] });
      await Promise.all([
        trpc.schedule.list.query({}),
        trpc.results.list.query({ courseId: '1500m' }),
        trpc.results.list.query({ courseId: '6km' }),
      ]);
      expect(spy).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
    }
  });

  it('rejects invalid input with HTTP 400', async () => {
    const input = encodeURIComponent(JSON.stringify({ courseId: '3km', status: 'LOST' }));
    const response = await fetch(`${baseUrl}/results.list?input=${input}`);
    expect(response.status).toBe(400);
  });

  it('returns 404 for a procedure that does not exist', async () => {
    const response = await fetch(`${baseUrl}/nope.list`);
    expect(response.status).toBe(404);
  });

  it('answers the health check with 200 and no body to parse', async () => {
    const response = await fetch(`${baseUrl}/healthz`);
    expect(response.status).toBe(200);
    expect(await response.text()).toBe('ok');
  });

  it('answers a HEAD health check with 200', async () => {
    const response = await fetch(`${baseUrl}/healthz`, { method: 'HEAD' });
    expect(response.status).toBe(200);
  });

  it('does not treat other methods or longer paths as the health check', async () => {
    const post = await fetch(`${baseUrl}/healthz`, { method: 'POST' });
    expect(post.status).not.toBe(200);
    const longer = await fetch(`${baseUrl}/healthz/extra`);
    expect(longer.status).toBe(404);
  });
});

describe('api server clock and delay', () => {
  async function withServer<T>(
    options: Parameters<typeof createApiServer>[1],
    run: (url: string) => Promise<T>,
  ): Promise<T> {
    const instance = createApiServer(createStore(createTestDatabase()), options);
    await new Promise<void>((resolve) => instance.listen(0, defaultHost, resolve));
    try {
      return await run(`http://${defaultHost}:${(instance.address() as AddressInfo).port}`);
    } finally {
      await new Promise<void>((resolve) => instance.close(() => resolve()));
    }
  }

  const statusAt = (now: string) =>
    withServer({ now: new Date(now) }, async (url) => {
      const trpc = createTRPCClient<AppRouter>({ links: [httpBatchLink({ url })] });
      return (await trpc.courses.byId.query({ courseId: '1500m' })).status;
    });

  it('computes the course status from the configured clock in all three states', async () => {
    expect(await statusAt('2027-05-29T08:00:00+03:00')).toBe('upcoming');
    expect(await statusAt('2027-05-29T09:00:00+03:00')).toBe('in-progress');
    expect(await statusAt('2027-05-29T12:00:00+03:00')).toBe('finished');
  });

  it('ignores a clock sent by the caller', async () => {
    const status = await withServer({ now: new Date('2027-05-29T08:00:00+03:00') }, async (url) => {
      const input = encodeURIComponent(
        JSON.stringify({ courseId: '1500m', now: '2027-05-30T00:00:00Z' }),
      );
      const response = await fetch(`${url}/courses.byId?input=${input}`, {
        headers: { 'x-now': '2027-05-30T00:00:00Z' },
      });
      return ((await response.json()) as { result: { data: { status: string } } }).result.data
        .status;
    });
    expect(status).toBe('upcoming');
  });

  it('answers the health check without the configured delay', async () => {
    const elapsed = await withServer({ delayMs: 500 }, async (url) => {
      const started = performance.now();
      await fetch(`${url}/healthz`);
      return performance.now() - started;
    });
    expect(elapsed).toBeLessThan(400);
  });

  it('holds each response for the configured delay', async () => {
    const elapsed = await withServer({ delayMs: 300 }, async (url) => {
      const started = performance.now();
      await fetch(`${url}/event.get`);
      return performance.now() - started;
    });
    expect(elapsed).toBeGreaterThanOrEqual(290);
  });
});

describe('api server with a mounted demo provider', () => {
  const demoProvider = {
    basePath: demoProviderPath,
    handler: createFakeOAuthHandler({
      clientId: 'fake-client-id',
      clientSecret: 'fake-client-secret',
      logins: ['demo-organizer'],
      basePath: demoProviderPath,
    }),
  };

  async function withServer<T>(
    options: Parameters<typeof createApiServer>[1],
    run: (url: string) => Promise<T>,
  ): Promise<T> {
    const instance = createApiServer(createStore(createTestDatabase()), options);
    await new Promise<void>((resolve) => instance.listen(0, defaultHost, resolve));
    try {
      return await run(`http://${defaultHost}:${(instance.address() as AddressInfo).port}`);
    } finally {
      await new Promise<void>((resolve) => instance.close(() => resolve()));
    }
  }

  const authorizeQuery = new URLSearchParams({
    response_type: 'code',
    client_id: 'fake-client-id',
    redirect_uri: 'http://cms.test/auth/callback/provider',
    state: 's',
    code_challenge: 'c'.repeat(43),
    code_challenge_method: 'S256',
  });

  it('serves the provider pages under the prefix', async () => {
    await withServer({ demoProvider }, async (url) => {
      const response = await fetch(`${url}${demoProviderPath}/authorize?${authorizeQuery}`);
      expect(response.status).toBe(200);
      expect(await response.text()).toContain('Sign in as demo-organizer');
    });
  });

  it('keeps serving typed calls beside the provider', async () => {
    await withServer({ demoProvider }, async (url) => {
      const trpc = createTRPCClient<AppRouter>({ links: [httpBatchLink({ url })] });
      expect((await trpc.event.get.query()).name).toBeTruthy();
    });
  });

  it('does not answer under the prefix when no provider is mounted', async () => {
    await withServer({}, async (url) => {
      const response = await fetch(`${url}${demoProviderPath}/authorize?${authorizeQuery}`);
      expect(response.status).toBe(404);
    });
  });

  it('does not count provider requests against the sign-in rate limit', async () => {
    await withServer(
      { demoProvider, rateLimits: { auth: { limit: 1, windowMs: 60_000 } } },
      async (url) => {
        for (let attempt = 0; attempt < 3; attempt += 1) {
          const response = await fetch(`${url}${demoProviderPath}/authorize?${authorizeQuery}`);
          expect(response.status).toBe(200);
        }
      },
    );
  });
});

describe('api server request body limit', () => {
  const limit = 102_400;
  const secret = 'fake-test-secret-fake-test-secret';
  const origin = 'http://localhost:3001';
  const tokens = createTokenService({ secret, now: () => new Date() });
  const instance = createApiServer(createStore(createTestDatabase()), {
    jwtSecret: secret,
    allowedOrigins: [origin],
  });
  let url = '';
  let headers: Record<string, string> = {};

  beforeAll(async () => {
    await new Promise<void>((resolve) => instance.listen(0, defaultHost, resolve));
    url = `http://${defaultHost}:${(instance.address() as AddressInfo).port}`;
    const access = await tokens.issueAccess({ login: 'test-login', role: 'organizer' });
    headers = {
      'content-type': 'application/json',
      cookie: `lagoon_access=${access}`,
      origin,
    };
  });

  afterAll(async () => {
    await new Promise<void>((resolve) => instance.close(() => resolve()));
  });

  function chunkedBody(totalBytes: number): ReadableStream<Uint8Array> {
    const chunk = new Uint8Array(8_192).fill(32);
    let sent = 0;
    return new ReadableStream({
      pull(controller) {
        if (sent >= totalBytes) {
          controller.close();
          return;
        }
        controller.enqueue(chunk);
        sent += chunk.length;
      },
    });
  }

  it('answers 413 to a typed call whose declared body is over 100 KiB', async () => {
    const response = await fetch(`${url}/editor.updateEntrant`, {
      method: 'POST',
      headers,
      body: ' '.repeat(limit + 1),
    });
    expect(response.status).toBe(413);
  });

  it('closes the connection after answering 413', async () => {
    const response = await fetch(`${url}/editor.updateEntrant`, {
      method: 'POST',
      headers,
      body: ' '.repeat(limit + 1),
    });
    expect(response.status).toBe(413);
    expect(response.headers.get('connection')).toBe('close');
  });

  it('answers 413 to an auth route whose declared body is over 100 KiB', async () => {
    const response = await fetch(`${url}/auth/logout`, {
      method: 'POST',
      headers,
      body: ' '.repeat(limit + 1),
    });
    expect(response.status).toBe(413);
  });

  it('lets a body of exactly 100 KiB through to the handlers', async () => {
    const typed = await fetch(`${url}/editor.updateEntrant`, {
      method: 'POST',
      headers,
      body: ' '.repeat(limit),
    });
    expect(typed.status).not.toBe(413);
    const auth = await fetch(`${url}/auth/logout`, {
      method: 'POST',
      headers,
      body: ' '.repeat(limit),
    });
    expect(auth.status).not.toBe(413);
  });

  it('answers 413 to a typed call whose chunked body grows past 100 KiB', async () => {
    const response = await fetch(`${url}/editor.updateEntrant`, {
      method: 'POST',
      headers,
      body: chunkedBody(limit * 2),
      duplex: 'half',
    } as RequestInit);
    expect(response.status).toBe(413);
  });
});
