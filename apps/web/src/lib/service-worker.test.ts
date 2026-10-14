import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const workerPath = resolve(__dirname, '../../public/sw.js');
const source = readFileSync(workerPath, 'utf8');
const origin = 'http://localhost:3000';

type Listener = (event: Record<string, unknown>) => void;

class FakeCache {
  readonly entries = new Map<string, Response>();

  async match(key: string | { url: string }) {
    const response = this.entries.get(typeof key === 'string' ? key : key.url);
    return response?.clone();
  }

  async put(key: string | { url: string }, response: Response) {
    this.entries.set(typeof key === 'string' ? key : key.url, response);
  }
}

class FakeCacheStorage {
  readonly stores = new Map<string, FakeCache>();

  async open(name: string) {
    const existing = this.stores.get(name);
    if (existing) return existing;
    const created = new FakeCache();
    this.stores.set(name, created);
    return created;
  }

  async keys() {
    return [...this.stores.keys()];
  }

  async delete(name: string) {
    return this.stores.delete(name);
  }
}

interface RequestOptions {
  method?: string;
  mode?: string;
  headers?: Record<string, string>;
}

function request(path: string, options: RequestOptions = {}) {
  return {
    url: path.startsWith('http') || path.startsWith('ws') ? path : `${origin}${path}`,
    method: options.method ?? 'GET',
    mode: options.mode ?? 'cors',
    headers: new Headers(options.headers),
  };
}

const page = (path: string) => request(path, { mode: 'navigate' });

function body(text: string, init: ResponseInit = {}) {
  return new Response(text, init);
}

function load(fetchImpl: (input: unknown) => Promise<Response>, storage = new FakeCacheStorage()) {
  const listeners: Record<string, Listener> = {};
  const self = {
    location: { origin },
    addEventListener: (type: string, listener: Listener) => {
      listeners[type] = listener;
    },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn() },
  };
  runInNewContext(
    source,
    {
      self,
      caches: storage,
      fetch: fetchImpl,
      Response,
      URL,
      Promise,
      setTimeout: (...args: Parameters<typeof setTimeout>) => globalThis.setTimeout(...args),
      clearTimeout: (id: Parameters<typeof clearTimeout>[0]) => globalThis.clearTimeout(id),
    },
    { filename: workerPath },
  );

  function dispatch(type: string, extra: Record<string, unknown> = {}) {
    const pending: Promise<unknown>[] = [];
    let response: Promise<Response> | undefined;
    listeners[type]?.({
      ...extra,
      waitUntil: (promise: Promise<unknown>) => pending.push(promise),
      respondWith: (promise: Promise<Response>) => {
        response = promise;
      },
    });
    return {
      response,
      settled: () => Promise.all(pending),
    };
  }

  return { self, storage, dispatch, fetchImpl };
}

const pagesCache = (storage: FakeCacheStorage) => storage.open('pages-v1');
const staticCache = (storage: FakeCacheStorage) => storage.open('static-v1');

let fetchMock: ReturnType<typeof vi.fn<(input: unknown) => Promise<Response>>>;

beforeEach(() => {
  fetchMock = vi.fn<(input: unknown) => Promise<Response>>();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('requests the worker leaves alone', () => {
  const ignored: [string, ReturnType<typeof request>][] = [
    ['a POST', request('/en/results', { method: 'POST', mode: 'navigate' })],
    ['a Range request', request('/images/home.webp', { headers: { Range: 'bytes=0-10' } })],
    ['a cross-origin request', request('http://localhost:4000/event.get')],
    ['a WebSocket address', request('ws://localhost:4000/live/demo')],
    ['a secure WebSocket address', request('wss://localhost:4000/live/demo')],
    ['a same-origin data request that is not a navigation', request('/en/results?_rsc=1')],
    ['a navigation outside the locales', page('/')],
  ];

  it.each(ignored)('does not respond to %s', (_name, incoming) => {
    const { dispatch } = load(fetchMock);
    const { response } = dispatch('fetch', { request: incoming });
    expect(response).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('cache-first for static files', () => {
  it.each([
    '/_next/static/chunks/app.js',
    '/_next/image?url=%2Fa.webp&w=640',
    '/images/home.webp',
    '/icons/icon-192.png',
  ])('fetches %s once and then serves it from the cache', async (path) => {
    fetchMock.mockImplementation(async () => body('file'));
    const { dispatch, storage } = load(fetchMock);

    const first = dispatch('fetch', { request: request(path) });
    expect(await (await first.response)?.text()).toBe('file');
    const second = dispatch('fetch', { request: request(path) });
    expect(await (await second.response)?.text()).toBe('file');

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((await staticCache(storage)).entries.size).toBe(1);
  });

  it('does not store a failed response', async () => {
    fetchMock.mockImplementation(async () => body('missing', { status: 404 }));
    const { dispatch, storage } = load(fetchMock);

    const result = dispatch('fetch', { request: request('/images/gone.webp') });
    expect((await result.response)?.status).toBe(404);

    expect((await staticCache(storage)).entries.size).toBe(0);
  });
});

describe('network-first for pages', () => {
  const url = `${origin}/en/schedule`;

  it('serves the network response and keeps a copy', async () => {
    fetchMock.mockImplementation(async () => body('fresh'));
    const { dispatch, storage } = load(fetchMock);

    const result = dispatch('fetch', { request: page('/en/schedule') });

    expect(await (await result.response)?.text()).toBe('fresh');
    await result.settled();
    expect(await (await (await pagesCache(storage)).match(url))?.text()).toBe('fresh');
  });

  it('serves the saved copy when the network fails', async () => {
    const storage = new FakeCacheStorage();
    await (await pagesCache(storage)).put(url, body('saved'));
    fetchMock.mockRejectedValue(new TypeError('offline'));
    const { dispatch } = load(fetchMock, storage);

    const result = dispatch('fetch', { request: page('/en/schedule') });

    expect(await (await result.response)?.text()).toBe('saved');
  });

  it('serves an offline notice with status 503 when nothing was saved', async () => {
    fetchMock.mockRejectedValue(new TypeError('offline'));
    const { dispatch } = load(fetchMock);

    const result = dispatch('fetch', { request: page('/tr/results') });
    const response = await result.response;

    expect(response?.status).toBe(503);
    expect(response?.headers.get('content-type')).toContain('text/html');
    expect(await response?.text()).toContain('offline');
  });

  it('falls back to the saved copy when the network is slower than the timeout', async () => {
    vi.useFakeTimers();
    const storage = new FakeCacheStorage();
    await (await pagesCache(storage)).put(url, body('saved'));
    fetchMock.mockImplementation(() => new Promise(() => undefined));
    const { dispatch } = load(fetchMock, storage);

    const result = dispatch('fetch', { request: page('/en/schedule') });
    await vi.advanceTimersByTimeAsync(3000);

    expect(await (await result.response)?.text()).toBe('saved');
  });

  it('keeps waiting for a slow network when nothing was saved', async () => {
    vi.useFakeTimers();
    let release: (response: Response) => void = () => undefined;
    fetchMock.mockImplementation(() => new Promise((resolveFetch) => (release = resolveFetch)));
    const { dispatch } = load(fetchMock);

    const result = dispatch('fetch', { request: page('/en/schedule') });
    await vi.advanceTimersByTimeAsync(3000);
    release(body('late'));

    expect(await (await result.response)?.text()).toBe('late');
  });

  it('does not save an error page', async () => {
    fetchMock.mockImplementation(async () => body('broken', { status: 500 }));
    const { dispatch, storage } = load(fetchMock);

    const result = dispatch('fetch', { request: page('/en/schedule') });
    expect((await result.response)?.status).toBe(500);

    expect((await pagesCache(storage)).entries.size).toBe(0);
  });

  it('does not save a redirected response', async () => {
    const redirected = body('moved');
    Object.defineProperty(redirected, 'redirected', { value: true });
    fetchMock.mockImplementation(async () => redirected);
    const { dispatch, storage } = load(fetchMock);

    await dispatch('fetch', { request: page('/en/schedule') }).response;

    expect((await pagesCache(storage)).entries.size).toBe(0);
  });

  it('still serves the network response when saving it fails', async () => {
    fetchMock.mockImplementation(async () => body('fresh'));
    const storage = new FakeCacheStorage();
    const cache = await pagesCache(storage);
    cache.put = async () => {
      throw new Error('quota');
    };
    const { dispatch } = load(fetchMock, storage);

    const result = dispatch('fetch', { request: page('/en/schedule') });

    expect(await (await result.response)?.text()).toBe('fresh');
  });

  it('does not save a partial response', async () => {
    fetchMock.mockImplementation(async () => body('part', { status: 206 }));
    const { dispatch, storage } = load(fetchMock);

    await dispatch('fetch', { request: request('/images/home.webp') }).response;

    expect((await staticCache(storage)).entries.size).toBe(0);
  });

  it('keeps the two locales apart', async () => {
    fetchMock.mockImplementation(async (input) => body(String((input as { url: string }).url)));
    const { dispatch, storage } = load(fetchMock);

    for (const path of ['/en/schedule', '/tr/schedule']) {
      const result = dispatch('fetch', { request: page(path) });
      await result.response;
      await result.settled();
    }

    expect([...(await pagesCache(storage)).entries.keys()].sort()).toEqual([
      `${origin}/en/schedule`,
      `${origin}/tr/schedule`,
    ]);
  });
});

describe('install', () => {
  const listPaths = ['', '/courses', '/schedule', '/start-lists', '/results'];
  const expected = ['en', 'tr'].flatMap((locale) =>
    listPaths.map((path) => `${origin}/${locale}${path}`),
  );

  it('saves the list pages of both locales', async () => {
    fetchMock.mockImplementation(async (input) =>
      body(String((input as { url?: string }).url ?? input)),
    );
    const { dispatch, storage } = load(fetchMock);

    await dispatch('install').settled();

    expect([...(await pagesCache(storage)).entries.keys()].sort()).toEqual([...expected].sort());
  });

  it('still installs when some pages cannot be fetched', async () => {
    fetchMock.mockImplementation(async (input) => {
      const address = String((input as { url?: string }).url ?? input);
      if (address.includes('/tr/')) throw new TypeError('offline');
      return body('page');
    });
    const { dispatch, storage } = load(fetchMock);

    await expect(dispatch('install').settled()).resolves.toBeDefined();

    expect((await pagesCache(storage)).entries.size).toBeGreaterThan(0);
  });

  it('activates without waiting for old tabs to close', () => {
    const { dispatch, self } = load(fetchMock);

    dispatch('install');

    expect(self.skipWaiting).toHaveBeenCalledTimes(1);
  });
});

describe('activate', () => {
  it('removes caches from other versions and keeps the current ones', async () => {
    const storage = new FakeCacheStorage();
    await storage.open('pages-v0');
    await storage.open('static-v0');
    await storage.open('pages-v1');
    await storage.open('static-v1');
    const { dispatch } = load(fetchMock, storage);

    await dispatch('activate').settled();

    expect(await storage.keys()).toEqual(['pages-v1', 'static-v1']);
  });

  it('takes control of open pages', async () => {
    const { dispatch, self } = load(fetchMock);

    await dispatch('activate').settled();

    expect(self.clients.claim).toHaveBeenCalledTimes(1);
  });
});
