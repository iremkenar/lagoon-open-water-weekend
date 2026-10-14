# 0032: A listen-only WebSocket with ws and hand-written resume

- Status: accepted
- Date: 2026-10-14

## Context
The results page needs a live board for a demo race. The browser only has to receive, the race is the same for every viewer, and the connection has to continue after a dropout. The API is a plain `node:http` server that already serves `/auth` and tRPC.

## Options considered
1. Socket.IO. Rejected: it brings its own protocol, rooms, fallbacks and acknowledgements, and it hides the reconnect and resume behaviour that this piece is meant to build and test.
2. Server-Sent Events. Rejected: one-way delivery fits, and `EventSource` resumes with `Last-Event-ID`, but the plan asks for a WebSocket and for reconnect with backoff to be written and tested.
3. `ws` 8.22.0 (exact version, in `apps/api` only) in `noServer` mode on the existing HTTP server. Chosen: one small dependency, no second port, and the origin check, limits and rate limit sit in one visible place.
4. Resume through a message from the browser. Rejected: it would give the socket a client-to-server protocol. The run and last sequence number go in the address instead, so every incoming message can be refused.
5. Keep a buffer of sent messages for replay. Rejected: the tick is a pure function of elapsed time and the board is a pure function of the tick, so a replay is recomputed and nothing needs buffering.

## Decision
Serve one listen-only endpoint, `/live/demo`, with `ws`. Each message is a complete board with a sequence number. A reconnecting browser sends `run` and `after` in the address and the server replays the missed ticks. Any message from the browser closes the connection, and a request from an origin that is not allowed is refused before the upgrade.

## Consequences
- Good: no publish path to protect, no sign-in or role check on the socket, and a replay that needs no buffer.
- Bad: every viewer gets a private run held in memory, bounded by a connection limit and a cap on stored runs. Real timing records would need a publish path with sign-in and roles, which this design does not have.
- Not verified: behaviour behind a TLS proxy, and whether Next.js rewrites can carry an upgrade.

## Links
- [Realtime demo race](../realtime.md), [`live.ts`](../../apps/api/src/live.ts), [`useLiveRace.ts`](../../apps/web/src/components/useLiveRace.ts), [`protocol.ts`](../../packages/router/src/live/protocol.ts)
