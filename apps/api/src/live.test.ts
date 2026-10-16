import type { Server } from 'node:http';
import { connect, type AddressInfo } from 'node:net';
import { demoPath, lastSeq, parseLiveMessage, type LiveMessage } from '@lagoon/shared';
import { afterEach, describe, expect, it } from 'vitest';
import { WebSocket } from 'ws';
import type { LiveSettings } from './live';
import { createApiServer } from './server';
import { createTestDatabase } from './db/test-database.test-helper';
import { createStore } from './store';

const allowedOrigin = 'http://localhost:3000';
const store = createStore(createTestDatabase());
const finalSeq = lastSeq(store.listResults());

interface Probe {
  socket: WebSocket;
  messages: LiveMessage[];
  closed: Promise<number>;
}

const servers: Server[] = [];
const probes: Probe[] = [];

async function start(live: Partial<LiveSettings> = {}): Promise<string> {
  const server = createApiServer(store, { allowedOrigins: [allowedOrigin], live });
  servers.push(server);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  return `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

function open(base: string, path = demoPath, origin: string | undefined = allowedOrigin): Probe {
  const socket = new WebSocket(`${base}${path}`, origin === undefined ? {} : { origin });
  const messages: LiveMessage[] = [];
  socket.on('message', (data) => {
    const message = parseLiveMessage(data.toString());
    if (message !== null) messages.push(message);
  });
  const closed = new Promise<number>((resolve) => socket.on('close', (code) => resolve(code)));
  socket.on('error', () => undefined);
  const probe = { socket, messages, closed };
  probes.push(probe);
  return probe;
}

async function until(condition: () => boolean, timeoutMs = 4000): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error('Timed out waiting for a condition');
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function refusal(base: string, path = demoPath, origin?: string) {
  return new Promise<{ status: number; retryAfter: string | undefined }>((resolve, reject) => {
    const socket = new WebSocket(`${base}${path}`, origin === undefined ? {} : { origin });
    socket.on('unexpected-response', (_request, response) => {
      resolve({ status: response.statusCode ?? 0, retryAfter: response.headers['retry-after'] });
      response.resume();
    });
    socket.on('open', () => reject(new Error('The upgrade was accepted')));
    socket.on('error', () => undefined);
  });
}

function runIdOf(probe: Probe): string {
  const hello = probe.messages.find((message) => message.type === 'hello');
  if (hello?.type !== 'hello') throw new Error('No hello message');
  return hello.runId;
}

function seqsOf(probe: Probe): number[] {
  return probe.messages.flatMap((message) => (message.type === 'update' ? [message.seq] : []));
}

afterEach(async () => {
  for (const probe of probes.splice(0)) probe.socket.terminate();
  await Promise.all(
    servers.splice(0).map(
      (server) =>
        new Promise<void>((resolve) => {
          server.close(() => resolve());
          server.closeAllConnections();
        }),
    ),
  );
});

describe('first connection', () => {
  it('sends hello and then one numbered update per tick from zero', async () => {
    const base = await start({ tickMs: 20 });
    const probe = open(base);
    await until(() => seqsOf(probe).length >= 3);
    expect(probe.messages[0]?.type).toBe('hello');
    expect(seqsOf(probe).slice(0, 3)).toEqual([0, 1, 2]);
    expect(runIdOf(probe)).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });

  it('sends a ranked board that starts with everyone at zero progress', async () => {
    const base = await start({ tickMs: 20 });
    const probe = open(base);
    await until(() => seqsOf(probe).length >= 1);
    const first = probe.messages.find((message) => message.type === 'update');
    if (first?.type !== 'update') throw new Error('No update');
    expect(first.board).toHaveLength(13);
    expect(first.board.every((entry) => entry.progress === 0)).toBe(true);
    expect(first.board.map((entry) => entry.rank)).toEqual(
      first.board.map((_, index) => index + 1),
    );
  });

  it('ends with done and a normal close after the last tick', async () => {
    const base = await start({ tickMs: 5 });
    const probe = open(base);
    expect(await probe.closed).toBe(1000);
    expect(seqsOf(probe)).toEqual(Array.from({ length: finalSeq + 1 }, (_, seq) => seq));
    expect(probe.messages.at(-1)).toEqual({ type: 'done', seq: finalSeq });
    const last = probe.messages.at(-2);
    if (last?.type !== 'update') throw new Error('No final update');
    expect(last.board.every((entry) => entry.finishSeconds !== null)).toBe(true);
  });

  it('gives every viewer the same race', async () => {
    const base = await start({ tickMs: 5 });
    const [one, two] = [open(base), open(base)];
    await Promise.all([one.closed, two.closed]);
    const boards = (probe: Probe) =>
      probe.messages.flatMap((message) => (message.type === 'update' ? [message.board] : []));
    expect(boards(one)).toEqual(boards(two));
  });
});

describe('resume', () => {
  it('replays the missed updates in order and continues without a new hello', async () => {
    const base = await start({ tickMs: 40 });
    const first = open(base);
    await until(() => seqsOf(first).length >= 3);
    const runId = runIdOf(first);
    first.socket.terminate();
    await first.closed;
    await sleep(200);

    const second = open(base, `${demoPath}?run=${runId}&after=2`);
    await until(() => seqsOf(second).length >= 6);
    const seqs = seqsOf(second);
    expect(seqs[0]).toBe(3);
    expect(seqs).toEqual(seqs.map((_, index) => 3 + index));
    expect(second.messages.some((message) => message.type === 'hello')).toBe(false);
  });

  it('finishes a run that ended while the client was away', async () => {
    const base = await start({ tickMs: 5, graceMs: 5000 });
    const first = open(base);
    await until(() => seqsOf(first).length >= 2);
    const runId = runIdOf(first);
    first.socket.terminate();
    await first.closed;
    await sleep(finalSeq * 5 + 100);

    const second = open(base, `${demoPath}?run=${runId}&after=1`);
    expect(await second.closed).toBe(1000);
    expect(seqsOf(second)[0]).toBe(2);
    expect(seqsOf(second).at(-1)).toBe(finalSeq);
    expect(second.messages.at(-1)).toEqual({ type: 'done', seq: finalSeq });
  });

  it('answers expired and closes with 4001 for a run it does not know', async () => {
    const base = await start({ tickMs: 20 });
    const probe = open(base, `${demoPath}?run=unknownrun123&after=2`);
    expect(await probe.closed).toBe(4001);
    expect(probe.messages).toEqual([{ type: 'expired' }]);
  });

  it('forgets a run that has been away longer than the grace period', async () => {
    const base = await start({ tickMs: 20, graceMs: 50 });
    const first = open(base);
    await until(() => seqsOf(first).length >= 2);
    const runId = runIdOf(first);
    first.socket.terminate();
    await first.closed;
    await sleep(150);

    const second = open(base, `${demoPath}?run=${runId}&after=1`);
    expect(await second.closed).toBe(4001);
    expect(second.messages).toEqual([{ type: 'expired' }]);
  });

  it.each(['after=abc', 'after=-1', 'after=1.5', 'after=', ''])(
    'answers expired for a bad resume request (%s)',
    async (after) => {
      const base = await start({ tickMs: 20 });
      const first = open(base);
      await until(() => seqsOf(first).length >= 1);
      const runId = runIdOf(first);
      const probe = open(base, `${demoPath}?run=${runId}&${after}`);
      expect(await probe.closed).toBe(4001);
      expect(probe.messages).toEqual([{ type: 'expired' }]);
    },
  );

  it('answers expired when the client claims to be ahead of the race', async () => {
    const base = await start({ tickMs: 50 });
    const first = open(base);
    await until(() => seqsOf(first).length >= 1);
    const probe = open(base, `${demoPath}?run=${runIdOf(first)}&after=900`);
    expect(await probe.closed).toBe(4001);
    expect(probe.messages).toEqual([{ type: 'expired' }]);
  });
});

describe('refused upgrades', () => {
  it('refuses an origin that is not allowed', async () => {
    const base = await start();
    expect((await refusal(base, demoPath, 'http://evil.example')).status).toBe(403);
  });

  it('refuses a request with no origin', async () => {
    const base = await start();
    expect((await refusal(base)).status).toBe(403);
  });

  it('refuses every origin when none are allowed', async () => {
    const server = createApiServer(store, {});
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
    expect((await refusal(base, demoPath, allowedOrigin)).status).toBe(403);
  });

  it('refuses any other path', async () => {
    const base = await start();
    expect((await refusal(base, '/live/other', allowedOrigin)).status).toBe(404);
  });

  it('refuses a new connection over the total limit and accepts one again after a close', async () => {
    const base = await start({ tickMs: 50, maxConnections: 1, maxPerClient: 5 });
    const first = open(base);
    await until(() => seqsOf(first).length >= 1);
    expect((await refusal(base, demoPath, allowedOrigin)).status).toBe(503);
    first.socket.close();
    await first.closed;
    await sleep(20);
    const again = open(base);
    await until(() => seqsOf(again).length >= 1);
  });

  it('refuses a client that already has its share of connections', async () => {
    const base = await start({ tickMs: 50, maxConnections: 10, maxPerClient: 1 });
    const first = open(base);
    await until(() => seqsOf(first).length >= 1);
    expect((await refusal(base, demoPath, allowedOrigin)).status).toBe(429);
  });

  it('refuses a new run when the stored runs are full', async () => {
    const base = await start({ tickMs: 50, maxRuns: 1 });
    const first = open(base);
    await until(() => seqsOf(first).length >= 1);
    expect((await refusal(base, demoPath, allowedOrigin)).status).toBe(503);
  });

  it('limits upgrade attempts and says when to retry', async () => {
    const base = await start({ upgradeLimit: { limit: 2, windowMs: 60_000 } });
    await refusal(base, '/live/other', allowedOrigin);
    await refusal(base, '/live/other', allowedOrigin);
    const third = await refusal(base, demoPath, allowedOrigin);
    expect(third.status).toBe(429);
    expect(Number(third.retryAfter)).toBeGreaterThan(0);
  });
});

describe('malformed upgrade requests', () => {
  it('answers 400 for a request target that cannot be parsed and keeps serving', async () => {
    const base = await start({ tickMs: 20 });
    const port = Number(new URL(base.replace('ws:', 'http:')).port);
    const reply = await new Promise<string>((resolve) => {
      const socket = connect(port, '127.0.0.1', () => {
        socket.write(
          'GET //[ HTTP/1.1\r\nHost: x\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nOrigin: http://localhost:3000\r\n\r\n',
        );
      });
      let text = '';
      socket.on('data', (chunk) => (text += chunk.toString()));
      socket.on('close', () => resolve(text));
      socket.on('error', () => resolve(text));
    });
    expect(reply === '' || reply.startsWith('HTTP/1.1 400')).toBe(true);
    const probe = open(base);
    await until(() => seqsOf(probe).length >= 1);
  });
});

describe('listen-only', () => {
  it('closes the connection with 1008 when the client sends a message', async () => {
    const base = await start({ tickMs: 50 });
    const probe = open(base);
    await until(() => seqsOf(probe).length >= 1);
    probe.socket.send('{"type":"publish"}');
    expect(await probe.closed).toBe(1008);
  });

  it('closes the connection when the client sends an oversized message', async () => {
    const base = await start({ tickMs: 50 });
    const probe = open(base);
    await until(() => seqsOf(probe).length >= 1);
    probe.socket.send('x'.repeat(5000));
    expect(await probe.closed).toBeGreaterThanOrEqual(1008);
  });
});

describe('data from the database', () => {
  it('reads the results again for each connection, so an edit shows in the next race', async () => {
    const edited = createStore(createTestDatabase());
    const target = edited.listResults().find((result) => result.bib === 101);
    if (target === undefined) throw new Error('Missing seed result');
    const server = createApiServer(edited, {
      allowedOrigins: [allowedOrigin],
      live: { tickMs: 20 },
    });
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    const base = `ws://127.0.0.1:${(server.address() as AddressInfo).port}`;
    const boardSize = async (): Promise<number> => {
      const probe = open(base);
      await until(() => seqsOf(probe).length >= 1);
      const first = probe.messages.find((message) => message.type === 'update');
      if (first?.type !== 'update') throw new Error('No update');
      return first.board.length;
    };
    expect(await boardSize()).toBe(13);
    edited.updateResult({ ...target, status: 'DNF', finishSeconds: null });
    expect(await boardSize()).toBe(12);
  });
});
