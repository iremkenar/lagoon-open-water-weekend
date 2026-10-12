# lagoon-open-water-weekend

A demonstration of a fictional open-water swim race weekend at Ölüdeniz, built as an npm workspaces monorepo. It shows how a public site and a CMS can share one end-to-end typed API. Everything in it is synthetic, and it is a demo, not a timing or safety system.

## Features

- A shared tRPC router whose input and output types are inferred, with no hand-written API types
- Result status as a typed union (`finished`, `DNF`, `DNS`, `DSQ`, `OTL`) with helpers that turn an unhandled status into a compile error. The results pages that will show statuses come in the next slice.
- Course rules, age groups for women and men, ranking with shared ranks, and a `results.standings` procedure with medals and plaques ([domain model](docs/domain-model.md))
- A Node API server that owns the in-memory data, called by both Next.js apps from the server side
- A UI foundation shared by both apps: Tailwind CSS with design tokens, light, dark and high-contrast themes, self-hosted Oswald and Roboto, Turkish and English routes with the locale in the URL, and a component package (button, cards, badges, key dates, schedule day, skeleton, error panel, an icon theme switch, a text language switch, skip link and a results table) ([UI foundation](docs/ui-foundation.md))
- Public data pages in Turkish and English: a home page, a schedule, a course list and a page for each course, with data from the API, streaming with loading skeletons, a bilingual error page with retry, per-page titles, canonical and alternate addresses, structured data, a sitemap and a `robots.txt` that disallows everything unless indexing is switched on ([public pages](docs/public-pages.md)). The CMS shows a placeholder home page, and both apps keep a typed API client.
- Tests for the router, the server, the types, the app structure, the contrast of every colour pair, the components, and 141 browser tests that include an accessibility scan of every page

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
- [Public data pages](docs/public-pages.md)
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

Open http://localhost:3000 for the public site (it redirects to `/tr` or `/en` from the browser language) and http://localhost:3001 for the CMS. The API listens on `127.0.0.1` by default because it has no authentication. Set `HOST` to change that and `PORT` to change its port (see [docs/trpc.md](docs/trpc.md#configuring-the-api)). If another process already uses one of the three ports, `npm run dev` stops; free the port first. To see the course status in each state, start the API with a fixed clock (see [docs/public-pages.md](docs/public-pages.md#how-to-run-and-try-it)). Two settings exist only for demos and tests: `TEST_CONTROLS=1` allows them, and `NOW=<date and time with a UTC offset>` fixes the API clock, which decides course status, whether start lists are published and whether results are shown (see [docs/trpc.md](docs/trpc.md#configuring-the-api)).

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
| `npm run capture:home` | Rebuilds the web app, starts the API and the site, and saves the home page screenshots in three themes to `docs/media/` |

Latest measured results, on 2026-10-11 on Node 24, from one run of the final tree:

- `npm run test:coverage` (Vitest 5.0.3, `v8` coverage over every `src` file in `apps` and `packages`, 99 files): 84 test files and 974 tests pass with no type errors, in 11.7 s. Statements 95.07% (675/710), branches 92.23% (392/425), functions 96.69% (234/242), lines 95.58% (606/634).
- Ten files have no covered lines: `apps/api/src/main.ts` (started by tests in a child process, which the coverage counters do not see), the two `lib/trpc.ts` files, `apps/cms/src/app/page.tsx`, `apps/web/src/i18n/request.ts`, `EventStructuredData.tsx` and the four `error.tsx` files. Only the browser tests exercise them.
- `npm run test:e2e:full`: 141 Playwright tests pass in Chromium against production builds (115 for the site, 16 against a site instance with no API behind it, 10 for the CMS). Two runs took 37.7 s and 36.9 s after the builds.
- `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` pass.

## Screenshots

The home page of the web app, in English, in the light, dark and high-contrast themes, with the API running on a fixed clock.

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
  web/        Next.js public site (Turkish and English routes, data pages, SEO)
  cms/        Next.js CMS (placeholder home)
packages/
  router/     tRPC router, validation, shared types
  ui/         Design tokens, themes, fonts and shared components used by both apps
e2e/          Playwright browser tests
scripts/      Screenshot capture script
tests/        Checks on the structure of the apps and of the CI workflow
docs/         Architecture, tRPC notes, public pages, API style comparison, diagrams, decisions
```

## Limitations

- The API has read procedures only (`event.get`, `courses.list`, `courses.byId`, `schedule.list`, `results.list`, `results.standings`). There are no mutations, authentication or roles.
- The data is in memory and resets when the API restarts.
- The pages need the API. If it is down, each page shows a bilingual error page with a retry button; the course page answers 500 and the other pages keep status 200 because their shell is already sent.
- The API has no authentication. It listens on `127.0.0.1` only by default; set `HOST` (for example `HOST=0.0.0.0`) to listen on other interfaces, which makes it reachable from other machines.
- Results, start lists, course maps, real-time updates, offline support, a database and a race simulator are not built yet. See [docs/public-pages.md](docs/public-pages.md#limitations-and-known-gaps) for the gaps of the data pages.
- The CI workflow has not yet run for the public pages slice on GitHub, and the browser tests cover Chromium only.
