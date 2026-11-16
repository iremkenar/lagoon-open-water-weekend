# lagoon-open-water-weekend

A demonstration of a fictional open-water swim race weekend at Ölüdeniz, built as an npm workspaces monorepo. A public site in Turkish and English and an organizer editor share one end-to-end typed tRPC API. A listen-only WebSocket server replays a simulated race on the results page, and the site can be installed and opened offline. Everything in it is synthetic, and it is a demo, not a timing or safety system.

![The home page of the public site](docs/media/home.png)

- Website: https://lagoon-open-water-weekend.vercel.app/en
- CMS: https://lagoon-cms.vercel.app/editor (sign in as `demo-organizer`)
- API: https://lagoon-api-rtc1.onrender.com

The hosted copy is the demo setup: a fake sign-in provider, a pinned clock, a database that is reseeded on every start, and editing open to anyone. The API runs on a free plan and sleeps after about 15 idle minutes, so the first load after idle time can take about a minute ([hosting](docs/hosting.md#limitations)).

More screenshots of the app, including the default, dark and high-contrast themes at 360 and 1280 px, and the demo screens, are in [docs/media](docs/media).

## Technologies

- TypeScript 6.0 with npm workspaces (Node 22.23.5 or newer on 22, or 24.22.3 or newer on 24)
- tRPC 11 and Zod 4, with a Node API server that keeps its data in SQLite through Drizzle ORM 0.45 and `better-sqlite3`
- Next.js 16 and React 19, Tailwind CSS 4 and next-intl 4
- Zustand 5 and TanStack Query 5 for the editor state
- `ws` for the WebSocket server, Better Auth 1.7 for organizer sign-in (the OAuth 2.0 authorization code flow with `state` and PKCE) and sessions, `jose` for the short-lived access token
- PWA: web app manifest, hand-written service worker, offline banner
- `@lagoon/shared` (`packages/shared`): the domain logic and schemas, store types, live message types and tRPC routers that the API and both apps use
- Vercel (the two Next.js apps) and Render (the API), both on free tiers
- Vitest 5 and Testing Library, Playwright 1.64; Prettier and ESLint

## Tests

1620 Vitest tests in 125 files pass, and 180 Playwright tests cover the browser. Commands, coverage and the files with no covered lines are in [testing](docs/testing.md#measured-results). CI also runs `npm audit --audit-level=high --omit=dev` as a blocking step, which exited 0 on 2026-11-16 ([continuous integration](docs/ci.md)).

A single Lighthouse run of the English home page on a production build scored 96 for Performance and 100 for Accessibility, Best Practices and SEO ([details and setup](docs/testing.md#lighthouse-run)).

![Lighthouse scores for the English home page: Performance 96, Accessibility 100, Best Practices 100, SEO 100](docs/media/lighthouse.png)

![Lighthouse scores of the hosted site with the default setup: Performance 99, Accessibility 100, Best Practices 100, SEO 66](docs/media/lighthouse-hosted-default.png)

Hosted site, default setup (indexing off): SEO 66 because pages carry noindex.

![Lighthouse scores of the hosted site with indexing temporarily enabled: 100 on all four](docs/media/lighthouse-hosted.png)

Hosted site, indexing temporarily enabled for the run: 100 on all four.

Setup and results of the hosted runs are in [testing](docs/testing.md#hosted-lighthouse-runs).

## Documentation

- [Architecture](docs/architecture.md), [diagrams](docs/diagrams/README.md) and [decision records](docs/decisions/README.md)
- [tRPC](docs/trpc.md), [database](docs/database.md), [API styles compared](docs/api-styles.md) and [domain model](docs/domain-model.md)
- [UI foundation](docs/ui-foundation.md), [accessibility](docs/accessibility.md) and [photos](docs/images.md)
- [Public pages](docs/public-pages.md), [server rendering](docs/server-rendering.md), [results and start lists](docs/results-and-start-lists.md) and [course maps](docs/course-maps.md)
- [Realtime demo race](docs/realtime.md), [offline use](docs/pwa.md), [state management](docs/state-management.md) and [security](docs/security.md)
- [Testing](docs/testing.md), [continuous integration](docs/ci.md) and [hosting](docs/hosting.md)
- [How this was built](docs/how-this-was-built.md)

## How this was built

This project's process can be defined as "human-orchestrated, AI-implemented development". It started with my idea and theme: an open-water swimming weekend with a CMS side, drawn from being a swimmer myself. I set the technology brief, the list of technologies I wanted to demonstrate (listed under [Technologies](#technologies) in this README), and also defined the goals, the acceptance criteria and the architecture, product, design and risk decisions, and approved every plan before any code was written. Claude chats worked as planner and drafted the prompts for Claude Code, which wrote the code and tests, test-first, in small slices.

In order to keep this process repeatable and well documented, I specified a custom toolkit: commands for planning each slice, writing decision records, diagrams and docs, keeping a short development log and checking for private material before every push, plus a skill, subagents, hooks and rules for what stays private and how code is written. It lives outside this repository so it can be reused on other projects.

Each slice was covered by a reviewer subagent and the test suite, followed by manual checks: running the tests and checking the whole site by hand. I also set up the hosted demo on Vercel and Render by hand, from the dashboard steps to the logs.

The full story and details of the toolkit can be found in [docs/how-this-was-built.md](docs/how-this-was-built.md), and decisions are in [docs/decisions/](docs/decisions/).

## Demo

```bash
npm install
npm run demo
```

`npm run demo` starts the API (4000), which also serves a local sign-in provider with two test logins, the public site (3000) and the editor (3001). It pins the clock to the event weekend so every list is visible, and it deletes the demo database file on each start so the data always begins from the seed. The first start builds the site, so it takes longer, and the site runs as a production build so that the offline mode works.

Open http://localhost:3000 (it redirects to `/tr` or `/en`), http://localhost:3000/en/results for the demo race and http://localhost:3001/editor for the editor. The demo sets fake values for `JWT_SECRET`, `BETTER_AUTH_SECRET` and the sign-in settings for its own processes only. They must never be used in production ([security](docs/security.md)). Other settings are in [tRPC](docs/trpc.md#configuring-the-api).

![The live race board on the results page: a Watch the demo race button, the status Live, 8 of 13 finished, and a table of swimmers with rank, progress and time](docs/media/live-race.png)

The demo race, replayed at 60 times real speed.

![The start list page for the 1.5 km swim: a table of entrants with bib, name and age group](docs/media/start-list.png)

A start list.

![The organizer editor, signed in as demo-organizer, with a course selector and one editable row per entrant](docs/media/editor.png)

The editor, signed in as the organizer.

![The schedule page opened offline: a line at the top says the pages are saved copies and may be out of date, above the site navigation and the Friday and Saturday sessions](docs/media/offline-banner.png)

The schedule page opened offline. More images are in [UI foundation](docs/ui-foundation.md) and [photos](docs/images.md#screenshots).

## Limitations

- The data is in a local SQLite file. A normal start keeps edits between restarts, and `npm run demo` rebuilds the file from the seed on every start. There is no backup and no conflict check between two editors ([database](docs/database.md#limitations)).
- An access token stays valid for up to 10 minutes after sign-out ([security](docs/security.md#limitations)). The rate limiter is in memory and covers one API instance only.
- Team results for the relay are not built. The demo race is a replay, not live timing.
- The development API returns error stack traces ([security](docs/security.md#limitations)).
- The public site has no content security policy, only three static headers. The API refuses request bodies over 100 KiB, but a chunked body on an `/auth` route is not size-checked ([security](docs/security.md#limitations)).
- The browser tests cover Chromium only, and no real screen reader was used ([accessibility](docs/accessibility.md#not-tested)).

The gaps of each area are listed in its own document.
