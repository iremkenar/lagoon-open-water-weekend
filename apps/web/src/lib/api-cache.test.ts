import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

vi.mock('react', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react')>();
  return {
    ...actual,
    cache: <Args extends unknown[], Result>(fn: (...args: Args) => Result) => {
      const memo = new Map<string, Result>();
      return (...args: Args) => {
        const key = JSON.stringify(args);
        if (!memo.has(key)) memo.set(key, fn(...args));
        return memo.get(key) as Result;
      };
    },
  };
});

const calls = { event: vi.fn(), list: vi.fn(), byId: vi.fn(), schedule: vi.fn() };
vi.mock('./trpc', () => ({
  trpc: {
    event: { get: { query: (...a: unknown[]) => calls.event(...a) } },
    courses: {
      list: { query: (...a: unknown[]) => calls.list(...a) },
      byId: { query: (...a: unknown[]) => calls.byId(...a) },
    },
    schedule: { list: { query: (...a: unknown[]) => calls.schedule(...a) } },
  },
}));
vi.mock('next/navigation', () => ({ notFound: () => undefined }));

beforeEach(() => {
  vi.resetModules();
  for (const call of Object.values(calls)) call.mockReset().mockResolvedValue({});
});

async function load() {
  return import('./api');
}

describe('API helpers within one request', () => {
  it('ask the API for the event once, however many sections need it', async () => {
    const { getEvent } = await load();
    await Promise.all([getEvent(), getEvent(), getEvent()]);
    expect(calls.event).toHaveBeenCalledTimes(1);
  });

  it('ask for the course list and the schedule once each', async () => {
    const { getCourses, getSessions } = await load();
    await Promise.all([getCourses(), getCourses(), getSessions(), getSessions()]);
    expect(calls.list).toHaveBeenCalledTimes(1);
    expect(calls.schedule).toHaveBeenCalledTimes(1);
  });

  it('ask for the same course once and for different courses separately', async () => {
    const { getCourse } = await load();
    await Promise.all([getCourse('3km'), getCourse('3km'), getCourse('6km')]);
    expect(calls.byId).toHaveBeenCalledTimes(2);
  });
});
