# tRPC

## Overview

The project has two Next.js apps (a public site and a CMS) that read the same data. They share one typed API built with [tRPC](https://trpc.io/docs): the procedures are defined once in the `@lagoon/router` package, a small Node server (`apps/api`) hosts them over HTTP, and both apps call that server with a client typed by the router. Input and output types are inferred from the router, so no API types are written by hand, and the result status is a typed union (`finished`, `DNF`, `DNS`, `DSQ`, `OTL`) that the compiler checks wherever the exhaustive helpers are used. No page uses `matchResultStatus` at the moment: both home pages are placeholders that do not call the API.

The data is synthetic and kept in memory. This is a demonstration of the API structure, not a timing or safety system.

## How it works

Three layers, from the data upward ([diagram](diagrams/three-tier-request-flow.md)):

1. **The router package** ([`packages/router`](../packages/router/src)) defines procedures and validation but owns no data.
   - [`trpc.ts`](../packages/router/src/trpc.ts) initialises tRPC with a `Context` type and exports `router`, `publicProcedure` and `createCallerFactory`.
   - [`context.ts`](../packages/router/src/context.ts) declares the `Store` interface the router reads through. Whoever hosts the router supplies the store per request.
   - [`routers/schedule.ts`](../packages/router/src/routers/schedule.ts) and [`routers/results.ts`](../packages/router/src/routers/results.ts) define `schedule.list` and `results.list`. Each has a Zod `.input()` and `.output()`, so bad requests and bad responses are rejected.
   - [`router.ts`](../packages/router/src/router.ts) combines them into `appRouter` and exports `AppRouter`, plus `RouterInputs` and `RouterOutputs` inferred from it.
   - [`status.ts`](../packages/router/src/status.ts) defines `ResultStatus` from one Zod enum, with `assertNever`, `matchResultStatus` and `isRanked`. `matchResultStatus` takes an object with one handler per status, so adding a status is a compile error until it is handled.

2. **The API server** ([`apps/api`](../apps/api/src)) hosts the router and owns the data.
   - [`server.ts`](../apps/api/src/server.ts) wraps `appRouter` in tRPC's standalone HTTP adapter and passes the store in through `createContext`.
   - [`store.ts`](../apps/api/src/store.ts) holds the synthetic schedule and results.
   - [`main.ts`](../apps/api/src/main.ts) starts the server on `PORT` (default 4000).

3. **The apps** ([`apps/web`](../apps/web/src), [`apps/cms`](../apps/cms/src)) call the server with `createTRPCClient<AppRouter>` and `httpBatchLink` in `src/lib/trpc.ts`, and take row types from `RouterOutputs`, for example `RouterOutputs['schedule']['list'][number]`. They import `AppRouter` as a type only, so no router code reaches a browser bundle.

### Where calls to `apps/api` happen

| App                      | Port | Calls `apps/api` from                         | Browser calls the API directly |
| ------------------------ | ---- | --------------------------------------------- | ------------------------------ |
| `apps/web` (public site) | 3000 | Server Components, on the Next.js server      | No                             |
| `apps/cms` (CMS)         | 3001 | Server Components, on the Next.js server      | No                             |
| `apps/api`               | 4000 | Hosts the router; makes no outgoing API calls | Not applicable                 |

Both client files import `server-only`, so importing them from client code fails the build. Because the browser never contacts `apps/api`, the API sets no CORS headers. If a Client Component ever has to call the API, CORS and the exposure of the API URL must be designed first. The server reads the API address from `API_URL` and defaults to `http://localhost:4000`.

## How to run and try it

Requires Node 22.13 or newer. From the repository root:

```bash
npm install
npm run dev
```

This starts the API (4000), the public site (3000) and the CMS (3001) together. The first load of each Next.js page is slower because it compiles on demand. Port 3000, 3001 or 4000 being in use by another process makes `npm run dev` stop, so free it first.

Try the API directly:

```bash
curl 'http://localhost:4000/schedule.list?input=%7B%22day%22%3A%22sunday%22%7D'
curl 'http://localhost:4000/results.list?input=%7B%22courseId%22%3A%223km%22%2C%22status%22%3A%22DNS%22%7D'
```

The first returns the Sunday sessions and the second returns one 3 km result with status `DNS`. An invalid status, for example `"LOST"`, returns HTTP 400.

### Configuring the API

| Variable  | Read by                | Default                 | Meaning                                                                                                                                                                                               |
| --------- | ---------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `HOST`    | `apps/api`             | `127.0.0.1`             | Address to listen on. The API has no authentication, so it accepts connections from the local machine only. `HOST=0.0.0.0` listens on all IPv4 interfaces and makes it reachable from other machines. |
| `PORT`    | `apps/api`             | `4000`                  | Port to listen on. Must be a whole number from 0 to 65535.                                                                                                                                            |
| `API_URL` | `apps/web`, `apps/cms` | `http://localhost:4000` | Where the Next.js servers send their API calls.                                                                                                                                                       |

An invalid `PORT` or `HOST` makes `apps/api` print one line, for example `api: Invalid PORT "abc": expected a whole number`, and exit with code 1. The default `API_URL` uses `localhost`, which resolves to both `::1` and `127.0.0.1`. With the default `HOST`, the Next.js servers reached the API in a manual run (Node 24 on macOS), because the connection falls back to the IPv4 address. If `HOST` is set to a different address, set `API_URL` to match.

## How it is tested and what was measured

Commands, run from the repository root:

| Command                 | What it runs                                      |
| ----------------------- | ------------------------------------------------- |
| `npm test`              | All runtime tests and type tests (`vitest run`)   |
| `npm run test:coverage` | The same, with coverage (`vitest run --coverage`) |
| `npm run typecheck`     | `tsc --noEmit` over apps and packages             |
| `npm run lint`          | ESLint                                            |

What the tests cover:

- **Router integration tests** ([`router.test.ts`](../packages/router/src/router.test.ts)) call the router in process with `createCaller` and a test store: valid input, filters, Zod rejecting an unknown day or status and a missing `courseId` (`BAD_REQUEST`), and a store that returns invalid data, including a finished result without a finish time (`INTERNAL_SERVER_ERROR`). The rule itself is tested in [`schemas.test.ts`](../packages/router/src/domain/schemas.test.ts): a finished result needs a finish time and the other statuses must not have one.
- **Type tests** (`*.test-d.ts`) check the inferred inputs and outputs with `expectTypeOf`, that each app's client signatures equal `RouterInputs` and `RouterOutputs`, and that a handler for the status union fails to compile when a status is missing or another one is added. The added-status case is simulated with a local sixth value, since a test cannot change the real enum. Adding `OTL` to the real enum made `tsc` fail in five files until each handled it (see [decision 0007](decisions/0007-domain-model-entrants-statuses-and-ranking.md)).
- **Server smoke test** ([`server.test.ts`](../apps/api/src/server.test.ts)) starts the real server and store on port 0 (a free port chosen by the operating system) and calls it with the typed client. It also checks HTTP 400 for bad input, 404 for an unknown procedure, and that three concurrent calls make one HTTP request.
- **Configuration tests** ([`config.test.ts`](../apps/api/src/config.test.ts), [`server.test.ts`](../apps/api/src/server.test.ts)) check the defaults (`127.0.0.1`, port 4000), the `HOST` and `PORT` overrides, and that the smoke-test server listens on `127.0.0.1`.
- **Architecture checks** ([`tests/architecture.test.ts`](../tests/architecture.test.ts)) scan the app sources: they must not import `apps/api` or a store, must import `AppRouter` as a type only, and must not declare API-shaped types by hand. The last check is a secondary text scan; the type tests are the main proof. The scanners are text scans, not a parser: they cover static, multi-line, side-effect and dynamic imports and `require` calls, and they are tested on known-bad samples.

Measured results (2026-10-11, `npm run test:coverage`, Vitest 5.0.3, `v8` provider):

- 44 test files, 465 tests, all passing, no type errors.
- Coverage over every file matched by `coverage.include` (all `src` files of apps and packages, 45 files): statements 86.97% (227/261), branches 87.96% (117/133), functions 91.3% (84/92), lines 87.01% (201/231).
- Files at 0%: `apps/api/src/main.ts` (started by tests in a child process, which the coverage counters do not see), the `lib/trpc.ts` file of each app (no page calls the API yet), the two home pages, `apps/web/src/sample-results.ts` and `apps/web/src/i18n/request.ts`. Only the browser tests render the pages. `main.ts` is started in a child process by [`main.test.ts`](../apps/api/src/main.test.ts), which checks that an invalid `PORT` or `HOST` prints one line and exits with code 1.
- The router package, `server.ts`, `seed.ts` and `store.ts` are at 100% except `status.ts` at 85.71% and `domain/non-finishers.ts` at 80%: the uncovered lines are `assertNever` calls that cannot run while the union is complete, and the `finished` case of the priority switch, which is never reached because finished results are filtered out first.

## Limitations and known gaps

- Only three read procedures exist (`schedule.list`, `results.list`, `results.standings`). There are no mutations.
- There is no authentication, role check or rate limiting. Every procedure is public.
- The store is in memory and resets when the API restarts. The data model is a small subset of the planned one.
- The placeholder pages do not call the API, so no test renders a page that uses the typed client. The browser tests cover the pages, but not the API calls, and their coverage is not counted.
- That `httpBatchLink` batches concurrent calls is verified in the smoke test by counting `fetch` calls, not by inspecting browser traffic.
- The router package ships TypeScript source. Production builds of both apps succeeded with Next.js 16.4.0 and its default bundler; other bundler configurations were not tested.
- TypeScript is pinned to 6.0.3 because `typescript-eslint` 8.71.1 does not yet support 7.x (see [decision 0002](decisions/0002-formatter-and-linter.md)).
- The pages depend on `apps/api`. If it is not running, each page request fails with the default Next.js error page. There is no custom error handling yet.
- `apps/api` has no authentication, so it listens on `127.0.0.1` only by default (see [Configuring the API](#configuring-the-api)). Setting `HOST` to another address exposes it to that network. Use it only with the synthetic demo data.
- Real-time updates are not built.

## Related diagrams and decisions

- Diagram: [three-tier request flow](diagrams/three-tier-request-flow.md)
- Comparison with other API styles: [api-styles.md](api-styles.md)
- Decisions: [0001 test runner](decisions/0001-test-runner.md), [0002 formatter and linter](decisions/0002-formatter-and-linter.md), [0003 router consumption](decisions/0003-router-consumption.md), [0004 API app topology](decisions/0004-api-app-topology.md), [0005 API style](decisions/0005-api-style.md)
