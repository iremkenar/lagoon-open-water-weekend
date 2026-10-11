import { TRPCClientError } from '@trpc/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const calls = {
  event: vi.fn(),
  list: vi.fn(),
  byId: vi.fn(),
  schedule: vi.fn(),
};

vi.mock('./trpc', () => ({
  trpc: {
    event: { get: { query: (...args: unknown[]) => calls.event(...args) } },
    courses: {
      list: { query: (...args: unknown[]) => calls.list(...args) },
      byId: { query: (...args: unknown[]) => calls.byId(...args) },
    },
    schedule: { list: { query: (...args: unknown[]) => calls.schedule(...args) } },
  },
}));

const notFoundSignal = new Error('NEXT_NOT_FOUND');
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw notFoundSignal;
  },
}));

import { getCourse, getCourses, getEvent, getSessions } from './api';

function trpcError(code: string): TRPCClientError<never> {
  return TRPCClientError.from({
    error: {
      message: code,
      code: -32000,
      data: { code, httpStatus: code === 'NOT_FOUND' ? 404 : 500 },
    },
  } as never);
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('api helpers', () => {
  it('fetch the event, the courses and the whole schedule through the typed client', async () => {
    calls.event.mockResolvedValue('event');
    calls.list.mockResolvedValue('courses');
    calls.schedule.mockResolvedValue('sessions');
    expect(await getEvent()).toBe('event');
    expect(await getCourses()).toBe('courses');
    expect(await getSessions()).toBe('sessions');
    expect(calls.schedule).toHaveBeenCalledWith({});
  });

  it('fetch one course by its id', async () => {
    calls.byId.mockResolvedValue({ id: '3km' });
    expect(await getCourse('3km')).toEqual({ id: '3km' });
    expect(calls.byId).toHaveBeenCalledWith({ courseId: '3km' });
  });

  it('turn an unknown course into a 404', async () => {
    calls.byId.mockRejectedValue(trpcError('NOT_FOUND'));
    await expect(getCourse('nope')).rejects.toBe(notFoundSignal);
  });

  it('let every other failure reach the error page', async () => {
    const failure = trpcError('INTERNAL_SERVER_ERROR');
    calls.byId.mockRejectedValue(failure);
    await expect(getCourse('3km')).rejects.toBe(failure);
  });

  it('let a network failure reach the error page', async () => {
    const failure = new TypeError('fetch failed');
    calls.byId.mockRejectedValue(failure);
    await expect(getCourse('3km')).rejects.toBe(failure);
  });

  it('let a failing list reach the error page', async () => {
    const failure = new TypeError('fetch failed');
    calls.list.mockRejectedValue(failure);
    await expect(getCourses()).rejects.toBe(failure);
  });
});
