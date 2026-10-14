# lagoon-open-water-weekend

A demonstration of a fictional open-water swim race weekend at Ölüdeniz, built as an npm workspaces monorepo. It shows how a public site and a CMS can share one end-to-end typed API. Everything in it is synthetic, and it is a demo, not a timing or safety system.

## Features

- A shared tRPC router whose input and output types are inferred, with no hand-written API types
- Result status as a typed union (`finished`, `DNF`, `DNS`, `DSQ`, `OTL`) that every consumer handles exhaustively, and course formats (`timed`, `untimed`, `teams`) that do the same ([domain model](docs/domain-model.md))
- Course rules, age groups for women and men, ranking with shared ranks, and procedures for results and start lists that hold names back until the event clock allows them ([results and start lists](docs/results-and-start-lists.md))
- A Node API server that owns the in-memory data, called by both Next.js apps from the server side
- A UI foundation shared by both apps: Tailwind CSS with design tokens, light, dark and high-contrast themes, self-hosted Oswald and Roboto, Turkish and English routes with the locale in the URL, and a component package ([UI foundation](docs/ui-foundation.md))
- Public pages in Turkish and English: a home page, a schedule, a course list, a page for each course with a schematic map, start lists, results and a photo credits page, with data from the API, streaming with loading skeletons, a bilingual error page with retry, per-page titles, canonical and alternate addresses, structured data, a sitemap and a `robots.txt` that disallows everything unless indexing is switched on ([public pages](docs/public-pages.md), [server rendering](docs/server-rendering.md))
- Five original course maps drawn as inline SVG over one shared aerial photograph, each with a numbered legend and a text alternative ([course maps](docs/course-maps.md))
- Decorative photos in the banners and the footer, with a measured text contrast over every photo and fixed weight budgets ([photos](docs/images.md))
- Tests for the router, the server, the types, the app structure, the contrast of every colour pair, the components, and browser tests that include an accessibility scan of every page, a measured text contrast over the photos and a pixel measurement of the map routes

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
- [Results and start lists](docs/results-and-start-lists.md)
- [Course maps](docs/course-maps.md)
- [Photos](docs/images.md)
- [Server rendering and what runs in the browser](docs/server-rendering.md)
- [Continuous integration](docs/ci.md)
- [Testing and the test pyramid](docs/testing.md)
- [Diagrams](docs/diagrams/README.md) and [decision records](docs/decisions)

## Getting started

```bash
# install dependencies
npm install

# start the API (4000), the public site (3000) and the CMS (3001),
# with a local fake sign-in provider and demonstration-only values (see Demo);
# the first start builds the site, so it takes longer, and the site runs as a
# production build so that the offline mode works
npm run demo

# run the tests, and the tests with coverage
npm test
npm run test:coverage

# build both apps and run the browser tests
npm run test:e2e:full
```

Open http://localhost:3000 for the public site (it redirects to `/tr` or `/en` from the browser language) and http://localhost:3001 for the CMS. The API listens on `127.0.0.1` by default. `npm run demo` sets fake values for `JWT_SECRET` and the sign-in settings for its own processes only; they are for demonstration and must never be used in production. `npm run dev` on its own needs `JWT_SECRET` (at least 32 characters) in the environment, and so does every other command that starts the API ([docs/security.md](docs/security.md)). Set `HOST` to change that and `PORT` to change its port (see [docs/trpc.md](docs/trpc.md#configuring-the-api)). If another process already uses one of the three ports, `npm run dev` stops; free the port first. To see the course status in each state, start the API with a fixed clock (see [docs/public-pages.md](docs/public-pages.md#how-to-run-and-try-it)). Two settings exist only for demos and tests: `TEST_CONTROLS=1` allows them, and `NOW=<date and time with a UTC offset>` fixes the API clock, which decides course status, whether start lists are published and whether results are shown (see [docs/trpc.md](docs/trpc.md#configuring-the-api)).

## Demo

`npm run demo` starts the site, the editor and a local sign-in provider with two test logins, and pins the clock to the event weekend so every list is visible; the normal server keeps the real publication dates.

![The live race board on the results page: a Watch the demo race button, the status Live, 8 of 13 finished, and a table of swimmers with rank, progress and time](docs/media/live-race.png)

The live race board during a replay of the seeded 1.5 km results, at 60 times real speed.

![The start list page for the 1.5 km swim: a table of entrants with bib, name and age group](docs/media/start-list.png)

A filled start list.

![The organizer editor, signed in as demo-organizer, with a course selector and one editable row per entrant](docs/media/editor.png)

The editor, signed in as the organizer.

![The editor page for a visitor login, with the message that the account is not on the organizer list and a Sign in button](docs/media/visitor-refused.png)

A visitor login is refused.

![The schedule page opened offline: a line at the top says the pages are saved copies and may be out of date, above the site navigation and the Friday and Saturday sessions](docs/media/offline-banner.png)

The schedule page opened offline, with the saved-copies banner at the top.

![The browser's manifest panel for the site, showing the app name, start URL, display mode and the two icons](docs/media/pwa-manifest.png)

The manifest panel in the browser's developer tools.

The service worker is active when the site runs with `npm run demo`, because it is registered in production builds only ([offline use](docs/pwa.md)).

Open http://localhost:3000/en/results, http://localhost:3000/en/start-lists and http://localhost:3001/editor.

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
| `npm run capture:screenshots` | Rebuilds the web app, starts the API and the site, and saves screenshots of the home page, a course page and the results page, in the default and the high-contrast theme, to `docs/media/` |

Latest measured results, on 2026-10-14 on Node 24.13.0, from one run of the final tree:

- `npm run test:coverage` (Vitest 5.0.3, `v8` coverage over every `src` file in `apps` and `packages` and over `apps/web/public/sw.js`, 169 files): 122 test files and 1591 tests pass with no type errors (the Node project has 79 files and 1086 tests, the jsdom project 43 files and 505 tests). Statements 94.35% (1971/2089), branches 89.66% (1145/1277), functions 94.75% (578/610), lines 95.11% (1754/1844). The file counts and the list below come from the `json-summary` reporter (`npx vitest run --coverage --coverage.reporter=json-summary`).
- Sixteen files with executable lines have none covered: `apps/api/src/main.ts` (started by tests in a child process, which the coverage counters do not see), `apps/api/src/fake-oauth-provider-main.ts`, `apps/cms/src/lib/trpc.ts`, `apps/cms/src/app/page.tsx`, `apps/cms/src/app/editor/page.tsx`, `apps/cms/src/app/trpc/[...path]/route.ts`, `apps/cms/src/app/auth/[action]/route.ts`, `apps/web/src/i18n/request.ts`, `EventStructuredData.tsx` and the seven `error.tsx` files. Only the browser tests exercise them.
- `npm run test:e2e:full`: 180 Playwright tests pass in Chromium against production builds, in 56.7 seconds of test time after the builds (146 for the site, 3 for offline use with the service worker, 16 against a site instance with no API behind it, 4 against a site instance whose API clock is before the start lists are published, 11 for the CMS).
- `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` pass.
- The measured text contrast over the photos, the pixel measurement of the map routes and the image weights have their numbers in [photos](docs/images.md) and [course maps](docs/course-maps.md).

## Screenshots

The home page, the 6 km course page with its map and the results page, in English, with the API running on a fixed clock (Sunday 30 May 2027, 09:30), in the default theme and in high contrast. The high-contrast theme shows no photo.

| | 360 px | 1280 px |
| --- | --- | --- |
| Home, default | ![Home page at 360 px in the default theme, with a photo banner, two entry tiles and course cards](docs/media/home-360-default.png) | ![Home page at 1280 px in the default theme](docs/media/home-1280-default.png) |
| Home, high contrast | ![Home page at 360 px in the high-contrast theme, white text on black with yellow accents](docs/media/home-360-high-contrast.png) | ![Home page at 1280 px in the high-contrast theme](docs/media/home-1280-high-contrast.png) |
| 6 km course, default | ![The 6 km course page at 360 px with its map over an aerial photograph and the legend](docs/media/course-6km-360-default.png) | ![The 6 km course page at 1280 px with its map over an aerial photograph and the legend](docs/media/course-6km-1280-default.png) |
| 6 km course, high contrast | ![The 6 km course page at 360 px in high contrast, with the map as a plain diagram](docs/media/course-6km-360-high-contrast.png) | ![The 6 km course page at 1280 px in high contrast](docs/media/course-6km-1280-high-contrast.png) |
| Results, default | ![The results page at 360 px with a table for each course](docs/media/results-360-default.png) | ![The results page at 1280 px with a table for each course](docs/media/results-1280-default.png) |
| Results, high contrast | ![The results page at 360 px in high contrast](docs/media/results-360-high-contrast.png) | ![The results page at 1280 px in high contrast](docs/media/results-1280-high-contrast.png) |

Run `npm run capture:screenshots` to capture them again. Each image is cut at 1800 px of page height.

## Project structure

```
apps/
  api/        Node server hosting the router, owns the in-memory store
  web/        Next.js public site (Turkish and English routes, data pages, course maps, photos, SEO)
  cms/        Next.js CMS (placeholder home)
packages/
  router/     tRPC router, validation, shared types
  ui/         Design tokens, themes, fonts and shared components used by both apps
e2e/          Playwright browser tests
scripts/      Screenshot capture and image preparation scripts
tests/        Checks on the structure of the apps and of the CI workflow
docs/         Architecture, tRPC notes, public pages, results, maps, photos, server rendering, API style comparison, diagrams, decisions
```

## Limitations

- The API has read procedures only (`event.get`, `courses.list`, `courses.byId`, `schedule.list`, `results.list`, `results.standings`, `startList.byCourse`). There are no mutations, authentication or roles.
- The data is in memory and resets when the API restarts.
- The pages need the API. If it is down, each page shows a bilingual error page with a retry button; the course page answers 500 and the other pages keep status 200 because their shell is already sent.
- The API has no authentication. It listens on `127.0.0.1` only by default; set `HOST` (for example `HOST=0.0.0.0`) to listen on other interfaces, which makes it reachable from other machines.
- Real-time updates, offline support, a database, team results for the relay and a race simulator are not built. See [results and start lists](docs/results-and-start-lists.md#limitations-and-known-gaps), [course maps](docs/course-maps.md#limitations-and-known-gaps), [photos](docs/images.md#limitations) and [public pages](docs/public-pages.md#limitations-and-known-gaps) for the gaps of the pages.
- The browser tests cover Chromium only, and there is no manual screen-reader pass.
