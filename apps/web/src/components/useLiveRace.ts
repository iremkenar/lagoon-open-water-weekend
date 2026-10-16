'use client';

import {
  classifyIncoming,
  expiredCloseCode,
  parseLiveMessage,
  type BoardEntry,
} from '@lagoon/shared/live';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ResumePoint } from '../lib/live-url';

export type RaceStatus =
  'idle' | 'connecting' | 'live' | 'reconnecting' | 'done' | 'expired' | 'failed';

export interface RaceSocket {
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: ((event: { code: number }) => void) | null;
  close(): void;
}

export interface UseLiveRaceOptions {
  buildUrl: (resume: ResumePoint | null) => string;
  createSocket?: (url: string) => RaceSocket;
  delaysMs?: readonly number[];
}

export interface LiveRace {
  status: RaceStatus;
  board: BoardEntry[];
  start: () => void;
}

export const defaultDelaysMs = [500, 1000, 2000, 4000, 8000] as const;

interface Connection {
  runId: string | null;
  last: number | null;
  attempt: number;
  ended: boolean;
  socket: RaceSocket | null;
  timer: ReturnType<typeof setTimeout> | undefined;
}

function openSocket(url: string): RaceSocket {
  return new WebSocket(url) as unknown as RaceSocket;
}

export function useLiveRace(options: UseLiveRaceOptions): LiveRace {
  const { buildUrl, createSocket = openSocket, delaysMs = defaultDelaysMs } = options;
  const [status, setStatus] = useState<RaceStatus>('idle');
  const [board, setBoard] = useState<BoardEntry[]>([]);
  const session = useRef<Connection | null>(null);
  const latest = useRef({ buildUrl, createSocket, delaysMs });
  latest.current = { buildUrl, createSocket, delaysMs };

  const stop = useCallback(() => {
    const current = session.current;
    if (current === null) return;
    current.ended = true;
    clearTimeout(current.timer);
    if (current.socket !== null) {
      current.socket.onmessage = null;
      current.socket.onclose = null;
      current.socket.close();
    }
  }, []);

  const connect = useCallback((current: Connection) => {
    const resume =
      current.runId !== null && current.last !== null
        ? { runId: current.runId, after: current.last }
        : null;
    if (resume === null) current.runId = null;
    let socket: RaceSocket;
    try {
      socket = latest.current.createSocket(latest.current.buildUrl(resume));
    } catch {
      current.ended = true;
      setStatus('failed');
      return;
    }
    current.socket = socket;

    socket.onmessage = (event) => {
      if (current.ended || typeof event.data !== 'string') return;
      const message = parseLiveMessage(event.data);
      if (message === null) return;
      if (message.type === 'hello') {
        current.runId = message.runId;
      } else if (message.type === 'update') {
        const arrival = classifyIncoming(current.last, message.seq);
        if (arrival === 'gap') {
          socket.close();
        } else if (arrival === 'next') {
          current.last = message.seq;
          current.attempt = 0;
          setBoard(message.board);
          setStatus('live');
        }
      } else if (message.type === 'done') {
        current.ended = true;
        setStatus('done');
      } else {
        current.ended = true;
        setStatus('expired');
      }
    };

    socket.onclose = (event) => {
      if (current.ended) return;
      if (event.code === expiredCloseCode) {
        current.ended = true;
        setStatus('expired');
        return;
      }
      const delay = latest.current.delaysMs[current.attempt];
      if (delay === undefined) {
        current.ended = true;
        setStatus('failed');
        return;
      }
      current.attempt += 1;
      setStatus('reconnecting');
      current.timer = setTimeout(() => {
        setStatus(current.last === null ? 'connecting' : 'reconnecting');
        connect(current);
      }, delay);
    };
  }, []);

  const start = useCallback(() => {
    stop();
    const current: Connection = {
      runId: null,
      last: null,
      attempt: 0,
      ended: false,
      socket: null,
      timer: undefined,
    };
    session.current = current;
    setBoard([]);
    setStatus('connecting');
    connect(current);
  }, [connect, stop]);

  useEffect(() => stop, [stop]);

  return { status, board, start };
}
