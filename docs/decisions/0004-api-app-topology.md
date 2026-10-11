# 0004: A separate API app that owns the data

- Status: accepted
- Date: 2026-10-09

## Context

The CMS and the public site must read the same data through one router. The router needs a place to run, and the data must have a single owner so that the two sites never disagree.

## Options considered

1. A small Node server (`apps/api`) that hosts the router over HTTP with tRPC's standalone adapter and owns the in-memory store. Both Next.js apps call it with a typed client. Chosen.
2. Host the router inside one of the Next.js apps as a route handler and have the other app call it: fewer processes, but one app becomes the API for the other and the two apps are no longer symmetric.
3. Host the router inside each Next.js app: no extra process, but each app would need its own copy of the data or its own connection to it, with no single owner.

## Decision

Run `apps/api` as its own process on port 4000. The public site (port 3000) and the CMS (port 3001) call it only from Server Components, so the browser never contacts the API and the API sets no CORS headers. A root `npm run dev` starts all three.

## Consequences

- Good: one owner of the data, and the router package stays free of data and I/O (the store arrives through the request context).
- Good: tests can start the real server on an ephemeral port.
- Good: the API listens on `127.0.0.1` by default (override with `HOST`), because it has no authentication.
- Bad: one more process and one more network hop for each page render.
- Bad: the store is in memory, so data resets when the API restarts. There is no persistence yet.
- Bad: if a Client Component ever needs to call the API from the browser, CORS and the exposed URL must be designed first.

## Links

- [`apps/api/src/server.ts`](../../apps/api/src/server.ts), [`apps/api/src/store.ts`](../../apps/api/src/store.ts), [diagram](../diagrams/three-tier-request-flow.md)
- Commits `74cf1ab`, `716eb67`, `1a896a2`
