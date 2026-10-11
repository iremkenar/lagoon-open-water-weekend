# Architecture

## Overview

Lagoon Open Water Weekend is a demonstration of an open-water swim race weekend, organised as an npm workspaces monorepo. A public site and a CMS, both Next.js apps, read schedule and result data through one typed tRPC API. A small Node server hosts the API and owns the data. All data is synthetic, and the project is not a timing or safety system.

## Components

| Component         | Responsibility                                                                                                                                                                     | Technology                                   |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `packages/router` | Procedures, input and output validation, shared types, result status helpers. Owns no data.                                                                                        | tRPC 11, Zod 4, TypeScript                   |
| `packages/ui`     | Design tokens, themes, fonts and shared components (button, results table, theme and language switches, skip link) used by both apps. Takes only types from the router.            | Tailwind CSS 4, React 19, TypeScript source  |
| `apps/api`        | Hosts the router over HTTP (port 4000) and owns the in-memory store                                                                                                                | Node, tRPC standalone adapter, `tsx`         |
| `apps/web`        | Public site: locale-prefixed routes (`/tr`, `/en`) and a placeholder home page; the typed API client is in place, and schedule and results pages come in a later slice (port 3000) | Next.js 16 (App Router), React 19, next-intl |
| `apps/cms`        | CMS: placeholder home page with the shared design foundation; the typed API client is in place, and the schedule editor comes in a later slice (port 3001)                         | Next.js 16 (App Router), React 19            |

Browser tests (Playwright) run against production builds of both apps; see the [UI foundation](ui-foundation.md). Not built yet: a WebSocket server for live updates, a race simulator, authentication and roles, and a database. Offline support and the other features of the public site are also still to come.

## Data flow

A browser requests a page from a Next.js app. The Server Component on the Next.js server calls `apps/api` with a client typed by `AppRouter`. The API creates a per-request context holding the store, runs the procedure, validates the input and the output with Zod, and returns JSON. The Next.js server renders HTML from the result. The browser never calls `apps/api` directly, so the API has no CORS configuration.

See [the request flow diagram](diagrams/three-tier-request-flow.md) and [trpc.md](trpc.md).

## Key decisions

- [0001 Test runner](decisions/0001-test-runner.md)
- [0002 Formatter and linter](decisions/0002-formatter-and-linter.md)
- [0003 How apps consume the router](decisions/0003-router-consumption.md)
- [0004 A separate API app that owns the data](decisions/0004-api-app-topology.md)
- [0005 API style for the browser-facing API](decisions/0005-api-style.md), with the comparison in [api-styles.md](api-styles.md)
