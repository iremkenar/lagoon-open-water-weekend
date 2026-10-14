// @vitest-environment jsdom
import type { BoardEntry, LiveMessage } from '@lagoon/router';
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ResumePoint } from '../lib/live-url';
import { useLiveRace, type RaceSocket } from './useLiveRace';

class FakeSocket implements RaceSocket {
  onmessage: ((event: { data: unknown }) => void) | null = null;
  onclose: ((event: { code: number }) => void) | null = null;
  closed = false;
  constructor(readonly url: string) {}
  close() {
    this.closed = true;
  }
  receive(message: LiveMessage | string) {
    const data = typeof message === 'string' ? message : JSON.stringify(message);
    act(() => this.onmessage?.({ data }));
  }
  drop(code = 1006) {
    act(() => this.onclose?.({ code }));
  }
}

const entry = (bib: number, progress: number): BoardEntry => ({
  bib,
  name: `Swimmer ${bib}`,
  rank: 1,
  progress,
  finishSeconds: null,
});

const update = (seq: number, progress = seq / 10): LiveMessage => ({
  type: 'update',
  seq,
  board: [entry(101, progress)],
});

let sockets: FakeSocket[] = [];

function setup() {
  sockets = [];
  const urls: Array<ResumePoint | null> = [];
  const hook = renderHook(() =>
    useLiveRace({
      buildUrl: (resume) => {
        urls.push(resume);
        return `ws://test/${resume === null ? 'fresh' : `${resume.runId}/${resume.after}`}`;
      },
      createSocket: (url) => {
        const socket = new FakeSocket(url);
        sockets.push(socket);
        return socket;
      },
      delaysMs: [10, 20],
    }),
  );
  return { ...hook, urls };
}

const last = () => sockets[sockets.length - 1] as FakeSocket;
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms));

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useLiveRace', () => {
  it('stays idle until started', () => {
    const { result } = setup();
    expect(result.current.status).toBe('idle');
    expect(sockets).toHaveLength(0);
  });

  it('connects fresh when started and goes live on the first update', () => {
    const { result, urls } = setup();
    act(() => result.current.start());
    expect(result.current.status).toBe('connecting');
    expect(urls).toEqual([null]);
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    expect(result.current.status).toBe('live');
    expect(result.current.board).toEqual([entry(101, 0)]);
  });

  it('shows each new update', () => {
    const { result } = setup();
    act(() => result.current.start());
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    last().receive(update(1));
    expect(result.current.board[0]?.progress).toBe(0.1);
  });

  it('ignores a repeated update and text that is not a message', () => {
    const { result } = setup();
    act(() => result.current.start());
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    last().receive(update(1));
    last().receive(update(1, 0.9));
    last().receive('not json');
    expect(result.current.board[0]?.progress).toBe(0.1);
  });

  it('reconnects after a drop with the run and the last sequence number', () => {
    const { result, urls } = setup();
    act(() => result.current.start());
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    last().receive(update(1));
    last().drop();
    expect(result.current.status).toBe('reconnecting');
    expect(sockets).toHaveLength(1);
    wait(10);
    expect(sockets).toHaveLength(2);
    expect(urls.at(-1)).toEqual({ runId: 'run-12345678', after: 1 });
    last().receive(update(2));
    expect(result.current.status).toBe('live');
    expect(result.current.board[0]?.progress).toBe(0.2);
  });

  it('starts over when the connection drops before any update', () => {
    const { result, urls } = setup();
    act(() => result.current.start());
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().drop();
    wait(10);
    expect(urls.at(-1)).toBeNull();
    expect(result.current.status).toBe('connecting');
  });

  it('reconnects from its last good update when a number is skipped', () => {
    const { result, urls } = setup();
    act(() => result.current.start());
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    const first = last();
    first.receive(update(3));
    expect(first.closed).toBe(true);
    expect(result.current.board[0]?.progress).toBe(0);
    first.drop();
    wait(10);
    expect(urls.at(-1)).toEqual({ runId: 'run-12345678', after: 0 });
  });

  it('waits longer before each attempt and gives up when the delays run out', () => {
    const { result } = setup();
    act(() => result.current.start());
    last().drop();
    wait(10);
    expect(sockets).toHaveLength(2);
    last().drop();
    wait(19);
    expect(sockets).toHaveLength(2);
    wait(1);
    expect(sockets).toHaveLength(3);
    last().drop();
    expect(result.current.status).toBe('failed');
    wait(1000);
    expect(sockets).toHaveLength(3);
  });

  it('counts attempts again after a good update', () => {
    const { result } = setup();
    act(() => result.current.start());
    last().drop();
    wait(10);
    last().drop();
    wait(20);
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    last().drop();
    expect(result.current.status).toBe('reconnecting');
    wait(10);
    expect(sockets).toHaveLength(4);
  });

  it('reports an ended demo when the server answers expired, and does not reconnect', () => {
    const { result } = setup();
    act(() => result.current.start());
    last().receive({ type: 'expired' });
    last().drop(4001);
    expect(result.current.status).toBe('expired');
    wait(1000);
    expect(sockets).toHaveLength(1);
  });

  it('treats the expired close code as an ended demo even without the message', () => {
    const { result } = setup();
    act(() => result.current.start());
    last().drop(4001);
    expect(result.current.status).toBe('expired');
  });

  it('finishes on done and does not reconnect after the normal close', () => {
    const { result } = setup();
    act(() => result.current.start());
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    last().receive({ type: 'done', seq: 0 });
    last().drop(1000);
    expect(result.current.status).toBe('done');
    wait(1000);
    expect(sockets).toHaveLength(1);
  });

  it('starts a new race after the demo ended', () => {
    const { result, urls } = setup();
    act(() => result.current.start());
    last().receive({ type: 'hello', runId: 'run-12345678' });
    last().receive(update(0));
    last().receive({ type: 'expired' });
    act(() => result.current.start());
    expect(urls.at(-1)).toBeNull();
    expect(result.current.board).toEqual([]);
    expect(result.current.status).toBe('connecting');
  });

  it('fails instead of hanging when the socket cannot be created', () => {
    const { result } = renderHook(() =>
      useLiveRace({
        buildUrl: () => 'ws://test/',
        createSocket: () => {
          throw new Error('refused');
        },
      }),
    );
    act(() => result.current.start());
    expect(result.current.status).toBe('failed');
  });

  it('closes the socket and cancels a pending reconnect on unmount', () => {
    const { result, unmount } = setup();
    act(() => result.current.start());
    const first = last();
    first.drop();
    unmount();
    wait(1000);
    expect(sockets).toHaveLength(1);
    const { result: other, unmount: unmountOther } = setup();
    act(() => other.current.start());
    const open = last();
    unmountOther();
    expect(open.closed).toBe(true);
  });
});
