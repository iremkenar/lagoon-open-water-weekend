# lagoon-open-water-weekend

A demonstration of a fictional open-water swim race weekend at Ölüdeniz, built as an npm workspaces monorepo. It shows how a public site and a CMS can share one end-to-end typed API. Everything in it is synthetic, and it is a demo, not a timing or safety system.

## Features

- A shared tRPC router whose input and output types are inferred, with no hand-written API types
- Result status as a typed union (`finished`, `DNF`, `DNS`, `DSQ`, `OTL`) with helpers that turn an unhandled status into a compile error. The CMS page does not show statuses yet, and the public site's placeholder home page does not call the API; its data pages return in the public site slice.
- Course rules, age groups for women and men, ranking with shared ranks, and a `results.standings` procedure with medals and plaques ([domain model](docs/domain-model.md))
- A Node API server that owns the in-memory data, called by both Next.js apps from the server side
- A CMS page with the schedule and result counts, and a placeholder public home page in Turkish and English that shows the design foundation. The public site's typed API client (`apps/web/src/lib/trpc.ts`) is kept but no page calls it yet.
- Tests for the router, the server, the types and the app structure

## Tech stack

- TypeScript 6.0 with npm workspaces (Node 22.13 or newer)
- tRPC 11 and Zod 4
- Next.js 16 and React 19
- Vitest 5 for tests and coverage; Prettier and ESLint for style

## Architecture

See [docs/architecture.md](docs/architecture.md). More documentation:

- [tRPC in this project](docs/trpc.md)
- [Domain model](docs/domain-model.md)
- [Comparison of tRPC, GraphQL and gRPC](docs/api-styles.md)
- [Continuous integration](docs/ci.md)
- [Diagrams](docs/diagrams/README.md) and [decision records](docs/decisions)

## Getting started

```bash
# install dependencies
npm install

# start the API (4000), the public site (3000) and the CMS (3001)
npm run dev

# run the tests, and the tests with coverage
npm test
npm run test:coverage
```

Open http://localhost:3000 for the public site and http://localhost:3001 for the CMS. The API listens on `127.0.0.1` by default because it has no authentication. Set `HOST` to change that and `PORT` to change its port (see [docs/trpc.md](docs/trpc.md#configuring-the-api)). If another process already uses one of the three ports, `npm run dev` stops; free the port first.

## Testing

| Command | What it does |
| --- | --- |
| `npm test` | Runtime tests and type tests |
| `npm run test:coverage` | The same, with coverage |
| `npm run typecheck` | Type-checks all apps and packages |
| `npm run lint` | Runs ESLint |
| `npm run format:check` | Checks formatting of code and config files |
| `npm run build` | Builds both Next.js apps |

Latest measured result, from `npm run test:coverage` on 2026-10-11 (Vitest 5.0.3, `v8` coverage over every `src` file in `apps` and `packages`, 28 files):

- 22 test files and 179 tests pass, with no type errors.
- Statements 76.88% (143/186), branches 82.14% (69/84), functions 72.6% (53/73), lines 74.09% (123/166).
- Seven files are at 0%: `apps/api/src/main.ts`, and the `layout.tsx`, `page.tsx` and `lib/trpc.ts` files of both Next.js apps. No test renders the pages. `main.ts` is started by tests in a child process, which the coverage counters do not see.

## Project structure

```
apps/
  api/        Node server hosting the router, owns the in-memory store
  web/        Next.js public site (Turkish and English routes, placeholder home)
  cms/        Next.js CMS
packages/
  router/     tRPC router, validation, shared types
  ui/         Design tokens and themes shared by both apps
tests/        Checks on the structure of the apps
docs/         Architecture, tRPC notes, API style comparison, diagrams, decisions
```

## Limitations

- Only three read procedures exist. There are no mutations, authentication or roles.
- The data is in memory and resets when the API restarts.
- The pages need the API to be running. Without it, a page request fails with the default Next.js error page.
- The API has no authentication. It listens on `127.0.0.1` only by default; set `HOST` (for example `HOST=0.0.0.0`) to listen on other interfaces, which makes it reachable from other machines.
- The pages are not covered by rendering tests, so overall coverage is low (see above).
- Real-time updates, offline support, a database and a race simulator are not built yet.
