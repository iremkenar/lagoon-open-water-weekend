import { randomBytes } from 'node:crypto';
import { STATUS_CODES, type IncomingMessage, type Server } from 'node:http';
import type { Duplex } from 'node:stream';
import {
  boardAt,
  demoPath,
  expiredCloseCode,
  lastSeq,
  parseResume,
  seqsAfter,
  type LiveMessage,
  type Result,
} from '@lagoon/router';
import { WebSocketServer, type WebSocket } from 'ws';
import { clientKey, createRateLimiter } from './rate-limit';
import type { RateLimitSetting } from './server';

export interface LiveSettings {
  maxConnections: number;
  maxPerClient: number;
  maxRuns: number;
  graceMs: number;
  tickMs: number;
  upgradeLimit: RateLimitSetting;
}

export const defaultLiveSettings: LiveSettings = {
  maxConnections: 50,
  maxPerClient: 3,
  maxRuns: 100,
  graceMs: 30_000,
  tickMs: 1000,
  upgradeLimit: { limit: 30, windowMs: 60_000 },
};

export interface LiveOptions {
  allowedOrigins: readonly string[];
  trustProxy: boolean;
  results: () => Result[];
  settings?: Partial<LiveSettings> | undefined;
  now?: (() => number) | undefined;
}

interface Run {
  startedAt: number;
  open: number;
  lastSeenAt: number;
}

type Plan =
  { kind: 'start' } | { kind: 'resume'; runId: string; after: number } | { kind: 'expired' };

const maxClientMessageBytes = 256;
const listenOnlyCloseCode = 1008;

function refuse(socket: Duplex, status: number, headers: Record<string, string> = {}): void {
  const lines = Object.entries(headers).map(([name, value]) => `${name}: ${value}\r\n`);
  socket.write(
    `HTTP/1.1 ${status} ${STATUS_CODES[status] ?? ''}\r\nConnection: close\r\nContent-Length: 0\r\n${lines.join('')}\r\n`,
  );
  socket.destroy();
}

function parseTarget(target: string | undefined): URL | null {
  try {
    return new URL(target ?? '/', 'http://localhost');
  } catch {
    return null;
  }
}

export function attachLive(server: Server, options: LiveOptions): void {
  const settings = { ...defaultLiveSettings, ...options.settings };
  const now = options.now ?? Date.now;
  const wss = new WebSocketServer({ noServer: true, maxPayload: maxClientMessageBytes });
  const limiter = createRateLimiter({ ...settings.upgradeLimit, now });
  const runs = new Map<string, Run>();
  const perClient = new Map<string, number>();
  let connections = 0;

  function dropExpiredRuns(): void {
    const current = now();
    for (const [runId, run] of runs) {
      if (run.open === 0 && current - run.lastSeenAt > settings.graceMs) runs.delete(runId);
    }
  }

  function currentSeq(run: Run, final: number): number {
    return Math.min(Math.floor((now() - run.startedAt) / settings.tickMs), final);
  }

  function planFor(search: string, final: number): Plan {
    const resume = parseResume(search);
    if (resume.kind === 'fresh') return { kind: 'start' };
    if (resume.kind === 'invalid') return { kind: 'expired' };
    const run = runs.get(resume.runId);
    if (run === undefined || seqsAfter(resume.after, currentSeq(run, final)) === null) {
      return { kind: 'expired' };
    }
    return { kind: 'resume', runId: resume.runId, after: resume.after };
  }

  function serve(ws: WebSocket, key: string, plan: Plan): void {
    connections += 1;
    perClient.set(key, (perClient.get(key) ?? 0) + 1);
    const send = (message: LiveMessage) => ws.send(JSON.stringify(message));
    let timer: NodeJS.Timeout | undefined;
    let run: Run | undefined;

    ws.on('error', () => undefined);
    ws.on('message', () => ws.close(listenOnlyCloseCode, 'Listen only'));
    ws.on('close', () => {
      clearInterval(timer);
      connections -= 1;
      const remaining = (perClient.get(key) ?? 1) - 1;
      if (remaining > 0) perClient.set(key, remaining);
      else perClient.delete(key);
      if (run !== undefined) {
        run.open -= 1;
        run.lastSeenAt = now();
      }
    });

    if (plan.kind === 'expired') {
      send({ type: 'expired' });
      ws.close(expiredCloseCode, 'Expired');
      return;
    }

    const results = options.results();
    const final = lastSeq(results);
    let sent: number | null;
    if (plan.kind === 'resume') {
      run = runs.get(plan.runId);
      sent = plan.after;
    } else {
      const runId = randomBytes(12).toString('base64url');
      run = { startedAt: now(), open: 0, lastSeenAt: now() };
      runs.set(runId, run);
      send({ type: 'hello', runId });
      sent = null;
    }
    if (run === undefined) {
      send({ type: 'expired' });
      ws.close(expiredCloseCode, 'Expired');
      return;
    }
    run.open += 1;
    const active = run;

    function flush(): void {
      const current = currentSeq(active, final);
      for (const seq of seqsAfter(sent, current) ?? []) {
        send({ type: 'update', seq, board: boardAt(results, seq) });
        sent = seq;
      }
      if (current >= final) {
        clearInterval(timer);
        send({ type: 'done', seq: final });
        ws.close(1000, 'Race finished');
      }
    }

    flush();
    if (ws.readyState === ws.OPEN) timer = setInterval(flush, settings.tickMs);
  }

  server.on('upgrade', (request: IncomingMessage, socket: Duplex, head: Buffer) => {
    socket.on('error', () => socket.destroy());
    const key = clientKey(request, options.trustProxy);

    const verdict = limiter.take(key);
    if (!verdict.allowed) {
      refuse(socket, 429, { 'Retry-After': String(verdict.retryAfterSeconds) });
      return;
    }
    const url = parseTarget(request.url);
    if (url === null) {
      refuse(socket, 400);
      return;
    }
    if (url.pathname !== demoPath) {
      refuse(socket, 404);
      return;
    }
    const { origin } = request.headers;
    if (origin === undefined || !options.allowedOrigins.includes(origin)) {
      refuse(socket, 403);
      return;
    }
    if (connections >= settings.maxConnections) {
      refuse(socket, 503);
      return;
    }
    if ((perClient.get(key) ?? 0) >= settings.maxPerClient) {
      refuse(socket, 429);
      return;
    }
    dropExpiredRuns();
    const plan = planFor(url.search, lastSeq(options.results()));
    if (plan.kind === 'start' && runs.size >= settings.maxRuns) {
      refuse(socket, 503);
      return;
    }
    wss.handleUpgrade(request, socket, head, (ws) => serve(ws, key, plan));
  });
}
