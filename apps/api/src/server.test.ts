import type { AddressInfo } from 'node:net';
import type { AppRouter } from '@lagoon/router';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { defaultHost } from './config';
import { createApiServer } from './server';
import { createStore } from './store';

const server = createApiServer(createStore(), { now: new Date('2027-05-31T00:00:00+03:00') });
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
});

describe('api server clock and delay', () => {
  async function withServer<T>(
    options: Parameters<typeof createApiServer>[1],
    run: (url: string) => Promise<T>,
  ): Promise<T> {
    const instance = createApiServer(createStore(), options);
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

  it('holds each response for the configured delay', async () => {
    const elapsed = await withServer({ delayMs: 300 }, async (url) => {
      const started = performance.now();
      await fetch(`${url}/event.get`);
      return performance.now() - started;
    });
    expect(elapsed).toBeGreaterThanOrEqual(290);
  });
});

describe('api server operator token', () => {
  const operatorToken = 'test-operator-token';

  async function withEditorServer<T>(
    configured: string | undefined,
    run: (url: string) => Promise<T>,
  ): Promise<T> {
    const instance = createApiServer(createStore(), {
      ...(configured === undefined ? {} : { operatorToken: configured }),
    });
    await new Promise<void>((resolve) => instance.listen(0, defaultHost, resolve));
    try {
      return await run(`http://${defaultHost}:${(instance.address() as AddressInfo).port}`);
    } finally {
      await new Promise<void>((resolve) => instance.close(() => resolve()));
    }
  }

  const clientFor = (url: string, authorization?: string) =>
    createTRPCClient<AppRouter>({
      links: [
        httpBatchLink({
          url,
          headers: () => (authorization === undefined ? {} : { authorization }),
        }),
      ],
    });

  it('serves the editor lists to a bearer token that matches', async () => {
    const entrants = await withEditorServer(operatorToken, (url) =>
      clientFor(url, `Bearer ${operatorToken}`).editor.entrants.query(),
    );
    expect(entrants.length).toBeGreaterThan(0);
  });

  it('answers 401 without a token and with a wrong token', async () => {
    await withEditorServer(operatorToken, async (url) => {
      expect((await fetch(`${url}/editor.entrants`)).status).toBe(401);
      const wrong = await fetch(`${url}/editor.entrants`, {
        headers: { authorization: 'Bearer wrong' },
      });
      expect(wrong.status).toBe(401);
    });
  });

  it('answers 401 for every caller when no operator token is configured', async () => {
    await withEditorServer(undefined, async (url) => {
      const response = await fetch(`${url}/editor.entrants`, {
        headers: { authorization: 'Bearer ' },
      });
      expect(response.status).toBe(401);
    });
  });
});
