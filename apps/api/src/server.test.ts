import type { AddressInfo } from 'node:net';
import type { AppRouter } from '@lagoon/router';
import { createTRPCClient, httpBatchLink } from '@trpc/client';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { defaultHost } from './config';
import { createApiServer } from './server';
import { createStore } from './store';

// Starts the real server with the real store on an ephemeral port (0), so it can never
// collide with `npm run dev` on port 4000, then talks to it with the typed client.
const server = createApiServer(createStore());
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
    expect(dns.map((r) => r.bib)).toEqual([202]);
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
