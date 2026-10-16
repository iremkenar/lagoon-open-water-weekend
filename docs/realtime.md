# Realtime demo race

A server plays a simulated race to anyone who presses "Watch the demo race" on the results page. The browser only listens. This is a replay of the seeded 1.5 km results and not a timing system: there is no path for a timing record to reach the board.

## What it does

- The race is the seeded 1.5 km course. The 13 swimmers who finished are replayed at 60 times real speed, one update per second, and the race ends at tick 42 (the slowest finish time is 2500 s).
- The board for a tick is computed by a pure function, `boardAt(results, seq)` ([`simulator.ts`](../packages/shared/src/live/simulator.ts)). Finishers are ranked with the same `rankFinishers` that ranks the published results, so ties share a rank. Swimmers still in the water follow, ordered by progress and then by bib number.
- There are no random numbers. The seed is the seed data, so every viewer sees the same race.
- The race is not tied to the API clock (`NOW`) or to the course start gate.
- Without WebSocket support, or before the button is pressed, the page shows only the server-rendered results. They stay on the page in every case.

## Messages

Every message is JSON, from the server to the browser ([`protocol.ts`](../packages/shared/src/live/protocol.ts)). The same Zod schema validates messages on both sides.

| `type` | Fields | Meaning |
| --- | --- | --- |
| `hello` | `runId` | Sent first on a new run. The browser keeps the id to resume. |
| `update` | `seq`, `board` | The full board for tick `seq`. Each entry has `bib`, `name`, `rank`, `progress` (0 to 1) and `finishSeconds` (null until the swimmer finishes). |
| `done` | `seq` | The last tick was sent. The server then closes normally (code 1000). |
| `expired` | none | The run cannot be resumed. The server then closes with code 4001. |

Because every `update` is a complete board, a missed message never leaves the browser with a wrong picture.

## Resume

1. A new connection to `/live/demo` starts a new run. The server stores the run's start time under a random `runId`.
2. The tick number is not stored. It is `floor((now - startedAt) / tickMs)`, so the server can rebuild any tick and keeps no buffer of past messages.
3. If the connection drops, the browser reconnects to `/live/demo?run=<runId>&after=<last seq>`. It sends nothing as a message.
4. The server sends the ticks after `after` up to the current tick in order, then carries on once a second.
5. If the browser receives a `seq` that is not the previous one plus one, it ignores the message, closes the socket and reconnects from its last good `seq`. A repeated `seq` is ignored.
6. An unknown run, a run that was away longer than 30 seconds, an `after` that is missing, not a whole number, too large or ahead of the race all get `expired`. The page then shows "Demo ended, start again".
7. If the drop happens before the first update, the browser starts a new run instead of resuming.

The browser waits 0.5, 1, 2, 4 and 8 seconds before its attempts and then gives up with a message. The count starts again after any good update ([`useLiveRace.ts`](../apps/web/src/components/useLiveRace.ts)).

## Listen-only and request checks

The server is [`live.ts`](../apps/api/src/live.ts), using `ws` 8.22.0 in `noServer` mode on the same `node:http` server that serves `/auth` and the tRPC procedures. Only upgrade requests for `/live/demo` are handled.

- There is no sign-in, role check or operator control, because nothing is published. Whatever a browser sends is not read: any message closes the connection with code 1008, and a frame over 256 bytes is refused by the library.
- The `Origin` header must be one of `ALLOWED_ORIGINS`. A missing or unlisted origin gets 403, so with no allowed origins every upgrade is refused.
- Upgrade attempts count against their own fixed-window rate limit per client (30 a minute), using the same client address rules as the other limits (`TRUST_PROXY`). Over the limit: 429 with `Retry-After`.

| Limit | Default | Setting | Answer when exceeded |
| --- | --- | --- | --- |
| Open connections in total | 50 | `LIVE_MAX_CONNECTIONS` | 503 |
| Open connections per client | 3 | `LIVE_MAX_PER_CLIENT` | 429 |
| Stored runs | 100 | none | 503 for a new run |
| Time a run is kept after its last connection closes | 30 s | none | the run expires |

Runs that are past their 30 seconds are dropped each time a connection is upgraded.

## Setup

| Where | Setting | Purpose |
| --- | --- | --- |
| API | `ALLOWED_ORIGINS` | Must include the site's origin, for example `http://localhost:3000`. `npm run demo` lists both the site and the CMS. |
| API | `LIVE_MAX_CONNECTIONS`, `LIVE_MAX_PER_CLIENT` | The limits above. Whole numbers from 1 to 10000. |
| Site | `LIVE_URL` | The API's address as the browser reaches it, read at request time. Defaults to `http://localhost:4000`. |

The browser opens `ws://` for an `http` page and `wss://` when the page, or `LIVE_URL`, is `https`. The browser connects to the API directly. Whether Next.js rewrites can carry a WebSocket upgrade was not checked, so the site does not rely on it.

## TLS

The API speaks plain HTTP and WebSocket. TLS is ended by a reverse proxy in front of it, which must pass the `Upgrade` and `Connection` headers and, with `TRUST_PROXY=1`, set `x-client-address` itself, replacing any value the browser sent. The running demo uses `ws://localhost`. Behind a proxy, `TRUST_PROXY=1` is needed for the per-client limits to tell visitors apart: without it every visitor shares the proxy's address and one set of limits (3 open connections and 30 upgrades a minute).

An example for a local setup with Caddy, **not run or tested here**:

```
live.localhost {
	tls internal
	reverse_proxy 127.0.0.1:4000 {
		header_up x-client-address {remote_host}
	}
}
```

With this, `LIVE_URL=https://live.localhost` and `ALLOWED_ORIGINS` set to the site's origin. A local certificate authority has to be trusted by the browser.

## Content security policy

The public site sends no content security policy yet ([security](security.md)). When one is added, `connect-src` must include the WebSocket origin, written as `ws://` or `wss://`.

## Tests

- Node: the message schema, the resume rules, the simulator, the settings, and the server against a real `ws` client over a real socket (first connection, resume with replay, expired and bad resume requests, wrong or missing origin, limits, the rate limit, listen-only).
- jsdom: the hook (backoff, resume, gaps, expiry, unmount) and the component, with a fake socket.
- Playwright: pressing the button moves the board, a connection cut by the test resumes with `run` and `after` in the address, and the page without `WebSocket` keeps the server-rendered results ([testing](testing.md)).

## Limitations

- Not met from the original plan: a timing record reaching the leaderboard in about a second, wss in the running demo, two instances kept in step through Redis ([decision 0033](decisions/0033-redis-only-as-a-scaling-decision.md)), and a load test with measured latency.
- Runs and counters live in the memory of one process. A second process would answer `expired` to a resume that lands on it.
- The race snapshot is read from the store when a connection opens. An edit made through the editor during a race can make a resumed connection differ from the first.
- There is no heartbeat, so a half-open connection holds its slot until the race ends.
- Expired runs are pruned only when a new connection arrives.
- Only Chromium was used in the browser tests, and the TLS example was not run.
