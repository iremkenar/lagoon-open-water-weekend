# Decision records

One line for each record, grouped by topic. [0000](0000-template.md) is the template.

## Tooling and CI

- [0001 Test runner](0001-test-runner.md)
- [0002 Formatter and linter](0002-formatter-and-linter.md)
- [0006 CI checks, Node versions and action pinning](0006-ci-checks-and-action-pinning.md)
- [0013 Playwright and a separate end-to-end CI job](0013-playwright-and-the-end-to-end-ci-job.md)
- [0017 Test controls behind TEST_CONTROLS=1](0017-test-controls-behind-test-controls-1.md)

## API and architecture

- [0003 How apps consume the router](0003-router-consumption.md)
- [0004 A separate API app that owns the data](0004-api-app-topology.md) (amended by 0036: the data is in SQLite, not in memory)
- [0005 API style for the browser-facing API](0005-api-style.md)
- [0020 One getEvent call per request](0020-one-api-call-per-request.md)

## Domain model

- [0007 Entrants, the OTL status and tie ranking](0007-domain-model-entrants-statuses-and-ranking.md)
- [0015 Bilingual content as a { tr, en } object returned by the API](0015-bilingual-content-as-a-tr-en-object.md)
- [0016 The event record, key dates and zoned times](0016-event-record-with-key-dates-and-zoned-times.md)
- [0021 Course status derived from a server-side clock](0021-course-status-from-a-server-side-clock.md)
- [0022 The untimed course has its own finisher list type](0022-untimed-finisher-list-as-a-separate-type.md)
- [0023 Start lists and results follow the server-side clock](0023-start-lists-and-results-follow-the-server-clock.md)
- [0024 No legend; status codes are explained in place](0024-no-legend-status-codes-explained-in-place.md)

## Site, routing and rendering

- [0008 Locale routing with next-intl and no locale cookie](0008-locale-routing-with-next-intl.md)
- [0009 Theme preference cookie and dynamic rendering](0009-theme-preference-cookie-and-dynamic-rendering.md)
- [0010 The experimental global not-found page](0010-experimental-global-not-found.md)
- [0018 The indexing flag and SITE_URL](0018-indexing-flag-and-site-url.md)
- [0019 Escaping in structured data](0019-structured-data-escaping.md)
- [0029 Open Graph tags without an image](0029-text-only-open-graph.md)
- [0030 No generateStaticParams in the locale layout](0030-no-static-params-in-the-locale-layout.md)

## Design system and images

- [0011 Self-hosted fonts](0011-self-hosted-fonts.md)
- [0012 Tailwind CSS with CSS variable tokens and three themes](0012-tailwind-with-css-variable-tokens.md)
- [0014 Theme icon toggles without a system option](0014-theme-icon-toggles-without-a-system-option.md)
- [0025 Photo backdrops with a 60 percent scrim, checked from real pixels](0025-photo-backdrops-and-a-measured-60-percent-scrim.md)
- [0026 Photo-backed course maps with one shared backdrop](0026-photo-backed-course-maps-with-one-shared-backdrop.md)
- [0027 Weight budgets for banners and the map backdrop](0027-image-weight-budgets.md)
- [0028 Clear the image cache when a photo is replaced](0028-stale-optimised-images-after-a-replacement.md)

## Security, real time and offline

- [0031 Hand-built sessions with jose and a local demonstration provider](0031-hand-built-sessions-and-a-local-demo-provider.md) (superseded by 0037)
- [0032 A listen-only WebSocket with ws and hand-written resume](0032-listen-only-websocket-with-ws-and-hand-written-resume.md)
- [0033 Redis only as a scaling decision](0033-redis-only-as-a-scaling-decision.md)
- [0034 Hand-written service worker, registered in production only](0034-hand-written-service-worker-registered-in-production-only.md)
- [0035 Rename the router package to shared](0035-shared-package-name.md)
- [0036 SQLite with Drizzle and better-sqlite3](0036-sqlite-with-drizzle-and-better-sqlite3.md)
- [0037 Better Auth sessions with a short-lived access JWT](0037-better-auth-sessions-with-a-short-lived-access-jwt.md)
- [0038 Hosting the demo on Vercel and Render's free tiers](0038-hosting-the-demo-on-vercel-and-render-free-tiers.md)
- [0039 A body limit with two mechanisms and a blocking dependency audit step](0039-body-limit-with-two-mechanisms-and-a-blocking-audit-step.md)
