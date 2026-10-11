# lagoon-open-water-weekend

A demonstration of a fictional open-water swim race weekend at Ölüdeniz, built as an npm workspaces monorepo. It shows how a public site and a CMS can share one end-to-end typed API. Everything in it is synthetic, and it is a demo, not a timing or safety system.

## Features

- A shared tRPC router whose input and output types are inferred, with no hand-written API types
- Result status as a typed union (`finished`, `DNF`, `DNS`, `DSQ`, `OTL`) with helpers that turn an unhandled status into a compile error. Neither placeholder home page calls the API or shows statuses; the data pages return in later slices.
- Course rules, age groups for women and men, ranking with shared ranks, and a `results.standings` procedure with medals and plaques ([domain model](docs/domain-model.md))
- A Node API server that owns the in-memory data, called by both Next.js apps from the server side
- A UI foundation shared by both apps: Tailwind CSS with design tokens, light, dark and high-contrast themes, self-hosted Oswald and Roboto, Turkish and English routes with the locale in the URL, and a small component package (Button, results table, theme switch, language switch, skip link) ([UI foundation](docs/ui-foundation.md))
- Placeholder home pages for the public site (Turkish and English) and the CMS (English) that show the foundation. Each app keeps its typed API client (`src/lib/trpc.ts`), but no page calls it yet; the data pages return in later slices.
- Tests for the router, the server, the types, the app structure, the contrast of every colour pair, the components, and 39 browser tests

## Tech stack

- TypeScript 6.0 with npm workspaces (Node 22.13 or newer)
- tRPC 11 and Zod 4
- Next.js 16 and React 19, with Tailwind CSS 4 and next-intl 4
- Vitest 5 and Testing Library for unit and component tests, Playwright 1.64 for browser tests; Prettier and ESLint for style

## Architecture

See [docs/architecture.md](docs/architecture.md). More documentation:

- [tRPC in this project](docs/trpc.md)
- [Domain model](docs/domain-model.md)
- [Comparison of tRPC, GraphQL and gRPC](docs/api-styles.md)
- [UI foundation](docs/ui-foundation.md)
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

# build both apps and run the browser tests
npm run test:e2e:full
```

Open http://localhost:3000 for the public site (it redirects to `/tr` or `/en` from the browser language) and http://localhost:3001 for the CMS. The API listens on `127.0.0.1` by default because it has no authentication. Set `HOST` to change that and `PORT` to change its port (see [docs/trpc.md](docs/trpc.md#configuring-the-api)). If another process already uses one of the three ports, `npm run dev` stops; free the port first.

## Testing

| Command | What it does |
| --- | --- |
| `npm test` | Runtime tests and type tests |
| `npm run test:coverage` | The same, with coverage |
| `npm run typecheck` | Type-checks all apps and packages |
| `npm run lint` | Runs ESLint |
| `npm run format:check` | Checks formatting of code and config files |
| `npm run build` | Builds both Next.js apps |
| `npm run test:e2e:full` | Builds both apps, then runs the Playwright tests against the builds |
| `npm run test:e2e` | Runs the Playwright tests against existing builds (run `npm run build` first) |
| `npm run capture:home` | Rebuilds the web app and saves the home page screenshots to `docs/media/` |

Latest measured results, on 2026-10-11 on Node 24:

- `npm run test:coverage` (Vitest 5.0.3, `v8` coverage over every `src` file in `apps` and `packages`, 45 files): 44 test files and 465 tests pass, with no type errors. Statements 86.97% (227/261), branches 87.96% (117/133), functions 91.3% (84/92), lines 87.01% (201/231).
- Seven files are at 0%: `apps/api/src/main.ts` (started by tests in a child process, which the coverage counters do not see), the `lib/trpc.ts` file of each app (no page calls the API yet), the two home pages, `apps/web/src/sample-results.ts` and `apps/web/src/i18n/request.ts`. Only the browser tests render the pages.
- `npm run test:e2e:full`: 39 Playwright tests pass in Chromium against production builds (29 for the web app, 10 for the CMS), 8.5 s after the builds in the last run (7.5 to 10.4 s across runs).
- `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` pass.

## Screenshots

The home page of the web app, in English, in the light, dark and high-contrast themes.

| | 360 px | 1280 px |
| --- | --- | --- |
| Light | ![Home page at 360 px in the light theme, with the navigation, the TR and EN language links, three theme buttons, a hero, two entry tiles, course cards and key dates](docs/media/home-360-light.png) | ![Home page at 1280 px in the light theme, with one header row, a hero, two entry tiles, course cards and key dates](docs/media/home-1280-light.png) |
| Dark | ![Home page at 360 px in the dark theme](docs/media/home-360-dark.png) | ![Home page at 1280 px in the dark theme](docs/media/home-1280-dark.png) |
| High contrast | ![Home page at 360 px in the high-contrast theme, white text on black with yellow accents](docs/media/home-360-high-contrast.png) | ![Home page at 1280 px in the high-contrast theme, white text on black with yellow accents](docs/media/home-1280-high-contrast.png) |

Run `npm run capture:home` to capture them again.

## Project structure

```
apps/
  api/        Node server hosting the router, owns the in-memory store
  web/        Next.js public site (Turkish and English routes, placeholder home)
  cms/        Next.js CMS (placeholder home)
packages/
  router/     tRPC router, validation, shared types
  ui/         Design tokens, themes, fonts and shared components used by both apps
e2e/          Playwright browser tests
scripts/      Screenshot capture script
tests/        Checks on the structure of the apps and of the CI workflow
docs/         Architecture, tRPC notes, API style comparison, diagrams, decisions
```

## Limitations

- Only three read procedures exist. There are no mutations, authentication or roles.
- The data is in memory and resets when the API restarts.
- The placeholder home pages do not call the API, so they work without it. A page that called it would fail with the default Next.js error page if the API were down.
- The API has no authentication. It listens on `127.0.0.1` only by default; set `HOST` (for example `HOST=0.0.0.0`) to listen on other interfaces, which makes it reachable from other machines.
- The pages are covered by browser tests, which the coverage counters do not see, so the page files show 0% (see above).
- Real-time updates, offline support, a database and a race simulator are not built yet.
