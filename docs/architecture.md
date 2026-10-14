# Architecture

## Overview

Lagoon Open Water Weekend is a demonstration of an open-water swim race weekend, organised as an npm workspaces monorepo. A public site and a CMS, both Next.js apps, read schedule and result data through one typed tRPC API. A small Node server hosts the API and owns the data. All data is synthetic, and the project is not a timing or safety system.

## Components

| Component | Responsibility | Technology |
| --- | --- | --- |
| `packages/router` | Procedures (`event`, `courses`, `schedule`, `results`, `startList`), input and output validation, shared types, result status and course status helpers, bilingual text and zoned-time rules. Owns no data. | tRPC 11, Zod 4, TypeScript |
| `packages/ui` | Design tokens, themes, fonts and shared components (button, cards, badges, key dates, schedule day, skeleton, error panel, results and entrant tables, a site footer, an icon theme switch, a text language switch, skip link) used by both apps. Takes only types from the router. | Tailwind CSS 4, React 19, TypeScript source |
| `apps/api` | Hosts the router over HTTP (port 4000) and owns the in-memory store (event, courses, sessions, entrants, results, untimed finishers). Reads `NOW` and `TEST_API_DELAY_MS` only when `TEST_CONTROLS=1`. | Node, tRPC standalone adapter, `tsx` |
| `apps/web` | Public site: locale-prefixed routes (`/tr`, `/en`) with a home page, a schedule, a course list, course pages with a schematic map, start lists, results and a photo credits page that stream real data from the API, error pages with retry, titles, canonical addresses, structured data, a sitemap and `robots.txt` (port 3000). | Next.js 16 (App Router), React 19, next-intl |
| `apps/cms` | CMS: placeholder home page with the shared design foundation; the typed API client is in place, and there is no schedule editor yet (port 3001) | Next.js 16 (App Router), React 19 |

Browser tests (Playwright) run against production builds of both apps, started together with the API; see the [UI foundation](ui-foundation.md) and the [public pages](public-pages.md). A listen-only WebSocket server plays a simulated demo race on the results page; see the [realtime demo race](realtime.md). The site can be installed and shows saved pages offline; see [offline use](pwa.md). Not built: team results for the relay and a database.

## Data flow

A browser requests a page from a Next.js app. The Server Components on the Next.js server call `apps/api` with a client typed by `AppRouter`; helpers wrap the calls in React `cache()` so one request makes one call per procedure. The API creates a per-request context holding the store and a clock, runs the procedure, validates the input and the output with Zod, and returns JSON. Procedures that return names (`startList.byCourse`, `results.standings`, `results.list`) decide from the request clock whether the data may be shown yet, and send none before then ([results and start lists](results-and-start-lists.md)). The Next.js server sends the page shell first and streams each data section behind a loading skeleton; an unknown course answers 404 before anything is sent, and a failing call shows an error page with retry. The browser never calls `apps/api` directly, so the API has no CORS configuration.

What runs on the server and what runs in the browser is listed in [server rendering](server-rendering.md). See [the request flow diagram](diagrams/three-tier-request-flow.md), [the public pages data flow](diagrams/public-pages-data-flow.md), [the public pages SEO flow](diagrams/public-pages-seo-flow.md) and [trpc.md](trpc.md).

## Key decisions

- [0001 Test runner](decisions/0001-test-runner.md)
- [0002 Formatter and linter](decisions/0002-formatter-and-linter.md)
- [0003 How apps consume the router](decisions/0003-router-consumption.md)
- [0004 A separate API app that owns the data](decisions/0004-api-app-topology.md)
- [0005 API style for the browser-facing API](decisions/0005-api-style.md), with the comparison in [api-styles.md](api-styles.md)
- [0006 CI checks and action pinning](decisions/0006-ci-checks-and-action-pinning.md)
- [0007 Entrants, statuses and ranking](decisions/0007-domain-model-entrants-statuses-and-ranking.md)
- [0008 Locale routing with next-intl](decisions/0008-locale-routing-with-next-intl.md)
- [0009 Theme cookie and dynamic rendering](decisions/0009-theme-preference-cookie-and-dynamic-rendering.md)
- [0010 The experimental global not-found page](decisions/0010-experimental-global-not-found.md)
- [0011 Self-hosted fonts](decisions/0011-self-hosted-fonts.md)
- [0012 Tailwind with CSS variable tokens](decisions/0012-tailwind-with-css-variable-tokens.md)
- [0013 Playwright and the end-to-end job](decisions/0013-playwright-and-the-end-to-end-ci-job.md)
- [0014 Theme icon toggles without a system option](decisions/0014-theme-icon-toggles-without-a-system-option.md)
- [0015 Bilingual content as a { tr, en } object](decisions/0015-bilingual-content-as-a-tr-en-object.md)
- [0016 The event record, key dates and zoned times](decisions/0016-event-record-with-key-dates-and-zoned-times.md)
- [0017 Test controls behind TEST_CONTROLS=1](decisions/0017-test-controls-behind-test-controls-1.md)
- [0018 The indexing flag and SITE_URL](decisions/0018-indexing-flag-and-site-url.md)
- [0019 Escaping in structured data](decisions/0019-structured-data-escaping.md)
- [0020 One API call per request](decisions/0020-one-api-call-per-request.md)
- [0021 Course status from a server-side clock](decisions/0021-course-status-from-a-server-side-clock.md)
- [0022 The untimed finisher list as a separate type](decisions/0022-untimed-finisher-list-as-a-separate-type.md)
- [0023 Start lists and results follow the server clock](decisions/0023-start-lists-and-results-follow-the-server-clock.md)
- [0024 No legend; status codes explained in place](decisions/0024-no-legend-status-codes-explained-in-place.md)
- [0025 Photo backdrops and a measured 60 percent scrim](decisions/0025-photo-backdrops-and-a-measured-60-percent-scrim.md)
- [0026 Photo-backed course maps with one shared backdrop](decisions/0026-photo-backed-course-maps-with-one-shared-backdrop.md)
- [0027 Weight budgets for banners and the map backdrop](decisions/0027-image-weight-budgets.md)
- [0028 Clear the image cache when a photo is replaced](decisions/0028-stale-optimised-images-after-a-replacement.md)
