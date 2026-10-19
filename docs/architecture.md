# Architecture

## Overview

Lagoon Open Water Weekend is a demonstration of an open-water swim race weekend, organised as an npm workspaces monorepo. A public site and a CMS, both Next.js apps, read schedule and result data through one typed tRPC API. A small Node server hosts the API and owns the data. All data is synthetic, and the project is not a timing or safety system.

## Components

| Component | Responsibility | Technology |
| --- | --- | --- |
| `packages/shared` | Holds the domain logic, schemas, store types, live message types and the tRPC routers: procedures (`event`, `courses`, `schedule`, `results`, `startList`, and `editor` for organizers), input and output validation, shared types, result status and course status helpers, bilingual text and zoned-time rules. Owns no data. | tRPC 11, Zod 4, TypeScript |
| `packages/ui` | Design tokens, themes, fonts and shared components (button, cards, badges, key dates, schedule day, skeleton, error panel, results and entrant tables, a site footer, an icon theme switch, a text language switch, skip link) used by both apps. Takes only types from the router. | Tailwind CSS 4, React 19, TypeScript source |
| `apps/api` | Hosts the router over HTTP (port 4000), the sign-in endpoints (Better Auth, plus an access token endpoint) the listen-only WebSocket for the demo race, a `GET /healthz` health check and, only when `FAKE_OAUTH_LOGINS` is set, the fake sign-in provider under `/demo-oauth/`, and owns the SQLite database behind the store (event, courses, sessions, entrants, results, untimed finishers, and the Better Auth users, accounts, sessions and verifications; [database](database.md)). Reads `DATABASE_PATH`, and `NOW` and `TEST_API_DELAY_MS` only when `TEST_CONTROLS=1`. | Node, tRPC standalone adapter, `tsx`, Drizzle, `better-sqlite3`, Better Auth, `jose` |
| `apps/web` | Public site: locale-prefixed routes (`/tr`, `/en`) with a home page, a schedule, a course list, course pages with a schematic map, start lists, results and a photo credits page that stream real data from the API, error pages with retry, titles, canonical addresses, structured data, a sitemap and `robots.txt` (port 3000). | Next.js 16 (App Router), React 19, next-intl |
| `apps/cms` | CMS: organizer sign-in and an editor for entrants and results, with the shared design foundation, a content security policy and a typed API client (port 3001) | Next.js 16 (App Router), React 19, TanStack Query, Zustand |

Browser tests (Playwright) run against production builds of both apps, started together with the API; see the [UI foundation](ui-foundation.md) and the [public pages](public-pages.md). A listen-only WebSocket server plays a simulated demo race on the results page; see the [realtime demo race](realtime.md). The site can be installed and shows saved pages offline; see [offline use](pwa.md). The demo is hosted on Vercel and Render ([hosting](hosting.md)). Not built: team results for the relay.

## Data flow

A browser requests a page from a Next.js app. The Server Components on the Next.js server call `apps/api` with a client typed by `AppRouter`; helpers wrap the calls in React `cache()` so one request makes one call per procedure. The API creates a per-request context holding the store and a clock, runs the procedure, validates the input and the output with Zod, and returns JSON. Procedures that return names (`startList.byCourse`, `results.standings`, `results.list`) decide from the request clock whether the data may be shown yet, and send none before then ([results and start lists](results-and-start-lists.md)). The Next.js server sends the page shell first and streams each data section behind a loading skeleton; an unknown course answers 404 before anything is sent, and a failing call shows an error page with retry. The browser never calls `apps/api` directly, so the API has no CORS configuration. The live race and the sign-in provider pages are the exceptions: the browser reaches the API directly for them ([realtime](realtime.md), [hosting](hosting.md)).

What runs on the server and what runs in the browser is listed in [server rendering](server-rendering.md). See [the request flow diagram](diagrams/three-tier-request-flow.md), [the public pages data flow](diagrams/public-pages-data-flow.md), [the public pages SEO flow](diagrams/public-pages-seo-flow.md) and [trpc.md](trpc.md).

## Key decisions

The decision records, 0001 to 0034, are listed by topic in the [decision index](decisions/README.md).
