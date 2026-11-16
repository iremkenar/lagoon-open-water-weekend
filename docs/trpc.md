# tRPC

## Overview

The project has two Next.js apps (a public site and a CMS) that read the same data. They share one typed API built with [tRPC](https://trpc.io/docs): the procedures are defined once in the `@lagoon/shared` package, a small Node server (`apps/api`) hosts them over HTTP, and both apps call that server with a client typed by the router. Input and output types are inferred from the router, so no API types are written by hand, and the result status is a typed union (`finished`, `DNF`, `DNS`, `DSQ`, `OTL`) that the compiler checks wherever the exhaustive helpers are used. The public site's pages now call the API ([public pages](public-pages.md)). The results page maps every `ResultStatus` with a typed record in `ResultsTable`, the `standings` and `startList` unions are handled with exhaustive switches, and the course status union is handled by a typed record in `CourseStatusBadge`.

The data is synthetic and kept in a SQLite database ([database](database.md)). This is a demonstration of the API structure, not a timing or safety system.

## How it works

Three layers, from the data upward ([diagram](diagrams/three-tier-request-flow.md)):

1. **The shared package** ([`packages/shared`](../packages/shared/src)) defines procedures and validation but owns no data.
   - [`trpc.ts`](../packages/shared/src/trpc.ts) initialises tRPC with a `Context` type and exports `router`, `publicProcedure`, `roleProcedure` and `createCallerFactory`. `roleProcedure(...roles)` rejects a request with `UNAUTHORIZED` when the context has no session and with `FORBIDDEN` when the session's role is not in the list ([security](security.md)).
   - [`context.ts`](../packages/shared/src/context.ts) declares the `Store` interface the router reads through. Whoever hosts the router supplies the store and a clock (`now`) per request.
   - [`routers/event.ts`](../packages/shared/src/routers/event.ts), [`courses.ts`](../packages/shared/src/routers/courses.ts), [`schedule.ts`](../packages/shared/src/routers/schedule.ts), [`results.ts`](../packages/shared/src/routers/results.ts) and [`start-list.ts`](../packages/shared/src/routers/start-list.ts) define `event.get`, `courses.list`, `courses.byId`, `schedule.list`, `results.list`, `results.standings` and `startList.byCourse`. Each has a Zod `.input()` and `.output()`, so bad requests and bad responses are rejected. An unknown course id answers `NOT_FOUND`.
   - [`routers/editor.ts`](../packages/shared/src/routers/editor.ts) defines the operator-only `editor.entrants`, `editor.results` (both without the clock gate), `editor.updateEntrant` and `editor.updateResult`. The updates validate with the shared entrant and result schemas, so a finished result still needs a finish time and the other statuses must not have one. An unknown bib answers `NOT_FOUND` and an unknown course answers `BAD_REQUEST`. The editor page that uses them is described in [state management](state-management.md).
   - [`router.ts`](../packages/shared/src/router.ts) combines them into `appRouter` and exports `AppRouter`, plus `RouterInputs` and `RouterOutputs` inferred from it.
   - [`status.ts`](../packages/shared/src/status.ts) defines `ResultStatus` from one Zod enum, with `assertNever`, `matchResultStatus` and `isRanked`. `matchResultStatus` takes an object with one handler per status, so adding a status is a compile error until it is handled.

2. **The API server** ([`apps/api`](../apps/api/src)) hosts the router and owns the data.
   - [`server.ts`](../apps/api/src/server.ts) wraps `appRouter` in tRPC's standalone HTTP adapter and passes the store in through `createContext`.
   - [`store.ts`](../apps/api/src/store.ts) implements the `Store` interface on top of the SQLite database. [`seed-database.ts`](../apps/api/src/db/seed-database.ts) inserts the synthetic event, courses, schedule, entrants and results into an empty database, and checks every session time against the event zone first.
   - [`main.ts`](../apps/api/src/main.ts) opens and seeds the database, then starts the server on `PORT` (default 4000). [`config.ts`](../apps/api/src/config.ts) reads the settings.

3. **The apps** ([`apps/web`](../apps/web/src), [`apps/cms`](../apps/cms/src)) call the server with `createTRPCClient<AppRouter>` and `httpBatchLink` in `apps/web/src/lib/trpc.ts` (the CMS editor calls the API through its [proxy](#where-calls-to-appsapi-happen) instead), and take row types from `RouterOutputs`, for example `RouterOutputs['schedule']['list'][number]`. They import `AppRouter` as a type only, so no router code reaches a browser bundle.

### Where calls to `apps/api` happen

| App | Port | Calls `apps/api` from | Browser calls the API directly |
| --- | --- | --- | --- |
| `apps/web` (public site) | 3000 | Server Components, on the Next.js server | No |
| `apps/cms` (CMS) | 3001 | Server Components, and the `/trpc/*` proxy route that forwards the editor's browser calls | No, only through the proxy |
| `apps/api` | 4000 | Hosts the router; makes no outgoing API calls | Not applicable |

The web client file imports `server-only`, so importing it from client code fails the build. Because the browser never contacts `apps/api`, the API sets no CORS headers. The CMS editor is the one Client Component that needs API data. It calls the same-origin route `/trpc/*` of the CMS, and [`api-proxy.ts`](../apps/cms/src/lib/api-proxy.ts) forwards the call to `<API_URL>/<procedures>`, so the API URL stays on the server. The proxy answers 502 when the API cannot be reached, passes on only the method, the body, the content type, the `Cookie` and `Origin` headers and the client address, returns `Set-Cookie` and `Location` and does not follow redirects, also serves the listed `/auth/*` paths for sign-in, the access cookie and sign-out, answers 400 for any path that is not one procedure path or one of those, and cannot change the host it calls. The server reads the API address from `API_URL` and defaults to `http://localhost:4000` (the CMS proxy defaults to `http://127.0.0.1:4000`).

## How to run and try it

Requires Node 22.23.5 or newer on 22, or 24.22.3 or newer on 24. From the repository root:

```bash
npm install
npm run demo
```

This starts the API (4000), the public site (3000) and the CMS (3001) together, with the API serving a local fake sign-in provider and demonstration-only values ([security](security.md)). `npm run dev` alone needs `JWT_SECRET` in the environment. The first load of each Next.js page is slower because it compiles on demand. Port 3000, 3001 or 4000 being in use by another process makes `npm run dev` stop, so free it first.

Try the API directly:

```bash
curl 'http://localhost:4000/schedule.list?input=%7B%22day%22%3A%22sunday%22%7D'
curl 'http://localhost:4000/results.list?input=%7B%22courseId%22%3A%223km%22%2C%22status%22%3A%22DNS%22%7D'
```

The first returns the Sunday sessions. The second returns an empty list with the real clock, because results stay hidden until the course has started; start the API with `TEST_CONTROLS=1 NOW=2027-05-30T11:00:00+03:00` and it returns one 3 km result with status `DNS`. `curl http://localhost:4000/event.get` returns the event with its key dates. `GET /healthz` answers `200 ok` without touching the database, the clock delay or the rate limits, for a platform health check. An invalid status, for example `"LOST"`, returns HTTP 400.

### Configuring the API

| Variable | Read by | Default | Meaning |
| --- | --- | --- | --- |
| `HOST` | `apps/api` | `127.0.0.1` | Address to listen on. The API accepts connections from the local machine only. `HOST=0.0.0.0` listens on all IPv4 interfaces and makes it reachable from other machines. |
| `PORT` | `apps/api` | `4000` | Port to listen on. Must be a whole number from 0 to 65535. |
| `API_URL` | `apps/web`, `apps/cms` | `http://localhost:4000` for server calls, `http://127.0.0.1:4000` for the CMS proxy | Where the Next.js servers send their API calls. |
| `JWT_SECRET` | `apps/api` | none | Signs the access tokens. At least 32 characters. The API refuses to start without it. |
| `ALLOWED_ORIGINS` | `apps/api` | none | Comma-separated origins allowed to send cookie requests that change data, such as the CMS origin. |
| `DATABASE_PATH` | `apps/api` | `data/lagoon.db` | The SQLite file, or `:memory:` for a database that lives as long as the process ([database](database.md#where-the-file-lives)). |
| `TRUST_PROXY` | `apps/api` | unset | Set to `1` to read the client address and the protocol from the CMS proxy headers. A request that does not come through the CMS proxy has no such address and is counted under the address of the connection ([security](security.md#limitations)). |
| `OAUTH_*`, `ORGANIZER_LOGINS`, `BETTER_AUTH_SECRET`, `AUTH_BASE_URL` | `apps/api` | unset | The OAuth provider, the organizer allowlist, the Better Auth secret (at least 32 characters) and the CMS origin, all set together ([security](security.md)).
| `FAKE_OAUTH_LOGINS` | `apps/api` | unset | Comma-separated logins. When set, the API also serves the fake sign-in provider under `/demo-oauth/` (`authorize`, `grant`, `token`, `user`). Needs the `OAUTH_*` settings, whose URLs then point at this path. For demonstrations only ([security](security.md)). |
| `TEST_CONTROLS` | `apps/api` | unset | Set to `1` to allow `NOW` and `TEST_API_DELAY_MS`. Any other value except `0` or empty is an error ([decision 0017](decisions/0017-test-controls-behind-test-controls-1.md)). |
| `NOW` | `apps/api` | the real clock | A date and time with a UTC offset, such as `2027-05-30T09:30:00+03:00`. Fixes the clock that the course status uses. Needs `TEST_CONTROLS=1`. |
| `TEST_API_DELAY_MS` | `apps/api` | `0` | Delays every response by up to 10 000 ms, to see loading states. Needs `TEST_CONTROLS=1`. |
| `SITE_URL` | `apps/web` | `http://localhost:3000` | The public address used for canonical addresses and the sitemap. |
| `ALLOW_INDEXING` | `apps/web` | off | `1` allows search engines and needs `SITE_URL` ([decision 0018](decisions/0018-indexing-flag-and-site-url.md)). |

An invalid `PORT`, `HOST`, `NOW`, `TEST_API_DELAY_MS`, `TEST_CONTROLS` or `DATABASE_PATH`, or `NOW` or the delay without `TEST_CONTROLS=1`, makes `apps/api` print one line, for example `api: Invalid PORT "abc": expected a whole number`, and exit with code 1. The default `API_URL` uses `localhost`, which resolves to both `::1` and `127.0.0.1`. With the default `HOST`, the Next.js servers reached the API in a manual run (Node 24 on macOS), because the connection falls back to the IPv4 address. If `HOST` is set to a different address, set `API_URL` to match.

## How it is tested and what was measured

Commands, run from the repository root:

| Command | What it runs |
| --- | --- |
| `npm test` | All runtime tests and type tests (`vitest run`) |
| `npm run test:coverage` | The same, with coverage (`vitest run --coverage`) |
| `npm run typecheck` | `tsc --noEmit` over apps and packages |
| `npm run lint` | ESLint |

What the tests cover:

- **Router integration tests** ([`router.test.ts`](../packages/shared/src/router.test.ts)) call the router in process with `createCaller` and a test store: valid input, filters, Zod rejecting an unknown day or status and a missing `courseId` (`BAD_REQUEST`), and a store that returns invalid data, including a finished result without a finish time (`INTERNAL_SERVER_ERROR`). The rule itself is tested in [`schemas.test.ts`](../packages/shared/src/domain/schemas.test.ts): a finished result needs a finish time and the other statuses must not have one.
- **Type tests** (`*.test-d.ts`) check the inferred inputs and outputs with `expectTypeOf`, that each app's client signatures equal `RouterInputs` and `RouterOutputs`, and that a handler for the status union fails to compile when a status is missing or another one is added. The added-status case is simulated with a local sixth value, since a test cannot change the real enum. Adding `OTL` to the real enum made `tsc` fail in five files until each handled it (see [decision 0007](decisions/0007-domain-model-entrants-statuses-and-ranking.md)).
- **Server smoke test** ([`server.test.ts`](../apps/api/src/server.test.ts)) starts the real server and a seeded in-memory database on port 0 (a free port chosen by the operating system) and calls it with the typed client. It also checks HTTP 400 for bad input, 404 for an unknown procedure, and that three concurrent calls make one HTTP request.
- **Configuration tests** ([`config.test.ts`](../apps/api/src/config.test.ts), [`server.test.ts`](../apps/api/src/server.test.ts)) check the defaults (`127.0.0.1`, port 4000), the `HOST` and `PORT` overrides, and that the smoke-test server listens on `127.0.0.1`.
- **Editor tests** ([`editor.test.ts`](../packages/shared/src/editor.test.ts), [`server.test.ts`](../apps/api/src/server.test.ts), [`api-proxy.test.ts`](../apps/cms/src/lib/api-proxy.test.ts)) check the role table for every editor procedure, the update validation for each status, HTTP 401 and 403, and the proxy's forwarding, cookie pass-through and host rule. The sign-in, session and request checks have their own tests ([security](security.md)).
- **Architecture checks** ([`tests/architecture.test.ts`](../tests/architecture.test.ts)) scan the app sources: they must not import `apps/api` or a store, must import `AppRouter` as a type only, and must not declare API-shaped types by hand. The last check is a secondary text scan; the type tests are the main proof. The scanners are text scans, not a parser: they cover static, multi-line, side-effect and dynamic imports and `require` calls, and they are tested on known-bad samples.

Further tests added with the public pages: the router tests cover `event.get`, `courses.list` and `courses.byId` (including `NOT_FOUND` and the three course states for a fixed clock), the API tests start the server with a fixed clock and a delay and check that a clock sent by the caller is ignored, and the settings tests check every `NOW`, delay and `TEST_CONTROLS` message.

Measured results (2026-11-16, `npm run test:coverage`, Vitest 5.0.3, `v8` provider):

- 125 test files, 1620 tests, all passing, no type errors.
- Coverage over every file matched by `coverage.include` (all `src` files of apps and packages, 174 files): statements 94.01% (2011/2139), branches 89.89% (1157/1287), functions 93.04% (589/633), lines 94.50% (1789/1893).
- Files with executable lines and none covered: sixteen, listed in [testing](testing.md#measured-results). Only the browser tests, or a child process for `apps/api/src/main.ts`, exercise them. `main.ts` is started in a child process by [`main.test.ts`](../apps/api/src/main.test.ts), which checks the one-line messages and the exit code.
- The remaining gaps in the domain code are `assertNever` calls that cannot run while the union is complete, and the `finished` case of the priority switch in `non-finishers.ts`, which is never reached because finished results are filtered out first.

## Limitations and known gaps

- Seven public read procedures exist (`event.get`, `courses.list`, `courses.byId`, `schedule.list`, `results.list`, `results.standings`, `startList.byCourse`) and four operator-only procedures (`editor.*`), two of them mutations.
- The editor procedures need a signed-in organizer or timing operator (see [security](security.md)); every other procedure is public. Procedures read the login and role from the 10-minute access token only; the session behind it lives in the database. Rate limits apply to the sign-in routes and to requests that change data, in memory. The editor edits are not checked for conflicts between two operators.
- The store is a SQLite file that keeps edits across restarts, and the demo rebuilds it on every start ([database](database.md#limitations)). The data model covers only what the pages show.
- The pages are covered by browser tests that start the API, and by component tests that replace the API helpers. Only the browser tests exercise the page entry files and the typed client files, so the coverage counters show them at 0%.
- That `httpBatchLink` batches concurrent calls is verified in the smoke test by counting `fetch` calls, not by inspecting browser traffic.
- The shared package ships TypeScript source. Production builds of both apps succeeded with Next.js 16.4.6 and its default bundler; other bundler configurations were not tested.
- TypeScript is pinned to 6.0.3 because `typescript-eslint` 8.71.1 does not yet support 7.x (see [decision 0002](decisions/0002-formatter-and-linter.md)).
- The pages depend on `apps/api`. If it is not running, each route shows a bilingual error page with a retry button, and the course page answers 500 (see the [data flow](diagrams/public-pages-data-flow.md)).
- Only the editor procedures and the sign-in routes check a sign-in ([security](security.md)); the read procedures are public, so `apps/api` listens on `127.0.0.1` only by default (see [Configuring the API](#configuring-the-api)). Setting `HOST` to another address exposes it to that network. Use it only with the synthetic demo data.
- The WebSocket is a listen-only replay of a simulated race ([realtime](realtime.md)). Nothing else is pushed to a page while it is open.

## Related diagrams and decisions

- Diagrams: [three-tier request flow](diagrams/three-tier-request-flow.md), [public pages data flow](diagrams/public-pages-data-flow.md)
- [Public data pages](public-pages.md)
- Comparison with other API styles: [api-styles.md](api-styles.md)
- Decisions: [0001 test runner](decisions/0001-test-runner.md), [0002 formatter and linter](decisions/0002-formatter-and-linter.md), [0003 router consumption](decisions/0003-router-consumption.md), [0004 API app topology](decisions/0004-api-app-topology.md), [0005 API style](decisions/0005-api-style.md)
