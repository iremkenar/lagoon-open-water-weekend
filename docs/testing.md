# Testing

## Overview

The tests form a pyramid: many fast tests in Node at the bottom, fewer component tests in jsdom in the middle, and a smaller set of browser tests against production builds at the top. A lower layer finds a problem sooner and more cheaply, so a rule is tested at the lowest layer that can show it. A higher layer is used only for what the lower ones cannot see: a real browser, real HTTP, real pixels.

[Diagram](diagrams/test-pyramid.md).

## The layers

| Layer | Runs with | Count | What it is for in this repository |
| --- | --- | --- | --- |
| Type tests | `tsc`, started by Vitest | 3 files | The API contract that the web app and the CMS depend on. A change to a procedure's input or output that breaks a caller fails to compile ([tRPC](trpc.md)) |
| Unit, procedure, settings and workflow tests | Vitest, Node | 1123 tests in 82 files | The domain rules (ranking, statuses, age groups, zoned times, course status), the router procedures called through `createCaller` with a fixed clock, the API settings, the live message format, resume rules and race simulator, the WebSocket server against a real `ws` client, the database schema, migrations, seeding and store against in-memory SQLite databases ([database](database.md)), and the Better Auth sign-in, the access endpoint and sign-out against the fake provider and an in-memory database, the metadata, sitemap and structured data builders, the manifest, the service worker file loaded into a `vm` context, the online status and registration rules, the message files, and tests that parse the CI workflow and check the architecture rules |
| Component and page tests | Vitest, jsdom, Testing Library | 497 tests in 43 files | What a component or a page renders for given data, in both languages: tables, notes, headings, the error panel, focus handling and metadata. Server components are called as functions with a stubbed API |
| Browser tests | Playwright, Chromium, against `next build` output | 180 tests in 18 files | What only a browser shows: redirects, cookies, response status and headers, the head of the served page, computed styles, a sample of measured text contrast and map pixels, the demo race (the board moves, a cut connection resumes, the page without `WebSocket` keeps the server-rendered results), offline use with the service worker (a visited page and a page saved on install open offline, the banner appears and goes away, the live socket is untouched; [offline use](pwa.md)), keyboard focus, 360 px overflow on a sample of pages, console errors on the main pages and one axe scan for each page template plus one in a high-contrast run, and the CMS editor's sign-in through Better Auth and a local fake provider (the two cookies and their flags), saving, refused sign-ins, a cross-origin mutation, a hostile name with per-request nonces and an axe scan |

The browser tests run as five Playwright projects against four servers (the `pwa` project, which allows service workers, shares the site server; the other projects block them): the site with a fixed API clock (146 tests, and 3 more in the `pwa` project), the site with no API behind it (16), the site with an early API clock (4) and the CMS (11, which includes the editor, served by its own API instance so that saving an edit does not change the data the read-only tests use). Each API instance has its own in-memory database (`DATABASE_PATH=:memory:`), so the instances and the runs never share data. The split lets one test run with indexing on and the API stopped, and another before the start lists are published, without changing the same server.

## How a rule is tested

A change starts with a test at the lowest layer that can fail for the right reason. The ranking logic was written test-first, with failing commits before passing ones. Other changes follow the same order where a test can fail first, and a change that a unit test cannot show gets a browser test as well. For example, the robots tag on error pages is covered twice: a unit test checks what the metadata builder returns, and a browser test counts the tags in the served page, because Next.js adds its own tag outside the metadata.

Two practices keep the browser layer honest:

- A test that measures something has a negative control, which breaks the thing on purpose and expects the measurement to fail. The map pixel test has two controls, a hidden backdrop in the dark theme and a removed outline, which prove that the photo brightness check and the outline width check can fail. The other checks (route contrast, marker contrast) have no control yet ([`map-pixels.spec.ts`](../e2e/map-pixels.spec.ts)).
- Waits are conditions, not fixed delays, and retries are off, so a flaky test shows up as a failure.

The suites were trimmed once after they grew. Tests were removed when they policed source text (stylesheet order, colour class names, file weights, workflow lines) or when they repeated one check across every page, language and theme without covering new behaviour. A sample of pages, widths and themes now stands for the rest, and the rules themselves stay tested at the lowest layer: ranking, classification, eligibility, status handling, the clock gate, the schemas, date formatting and the colour contrast pairs. A second trim removed tests that repeated a constant (the list of locales), the Tailwind class names of single components, most of the CI workflow steps and the robots and sitemap cases that the builders already cover; the aria, role and keyboard assertions stayed.

## Commands

| Command                       | What it does                                                                                                                |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `npm test`                    | Runtime tests and type tests                                                                                                |
| `npm run test:coverage`       | The same with `v8` coverage over every `src` file in `apps` and `packages`, including files no test imports                 |
| `npm run typecheck`           | Type-checks all apps and packages                                                                                           |
| `npm run lint`                | Runs ESLint                                                                                                                 |
| `npm run format:check`        | Checks formatting of code and config files                                                                                  |
| `npm run build`               | Builds both Next.js apps                                                                                                    |
| `npm run test:e2e:full`       | Builds both apps, then runs the Playwright tests against the builds                                                         |
| `npm run test:e2e`            | Runs the Playwright tests against existing builds (run `npm run build` first)                                               |
| `npm run capture:screenshots` | Rebuilds the web app, starts the API and the site, and saves screenshots to `docs/media/` ([photos](images.md#screenshots)) |

## Measured results

Measured on 2026-11-16 on Node 24.13.0 with Vitest 5.0.3:

- `npm run test:coverage`: 125 test files and 1620 tests pass with no type errors (1123 tests in 82 files in the Node project, 497 in 43 files in the jsdom project). Coverage is over 174 files, every `src` file in `apps` and `packages` and `apps/web/public/sw.js`: statements 94.01% (2011/2139), branches 89.89% (1157/1287), functions 93.04% (589/633), lines 94.50% (1789/1893). The file count and the list below come from the `json-summary` reporter (`npx vitest run --coverage --coverage.reporter=json-summary`).
- Sixteen files with executable lines have none covered: `apps/api/src/main.ts` (started by tests in a child process, which the coverage counters do not see), `apps/api/src/fake-oauth-provider-main.ts`, `apps/cms/src/app/page.tsx`, `apps/cms/src/app/editor/page.tsx`, `apps/cms/src/app/trpc/[...path]/route.ts`, `apps/cms/src/app/auth/[...path]/route.ts`, `apps/cms/src/editor/navigate.ts`, `apps/web/src/i18n/request.ts`, `EventStructuredData.tsx` and the seven `error.tsx` files. Only the browser tests exercise them.
- Playwright: 180 tests in Chromium against production builds (146 for the site, 3 for offline use with the service worker, 16 against a site instance with no API behind it, 4 against a site instance whose API clock is before the start lists are published, 11 for the CMS). In the last full run, on 2026-11-16 on Node 24.13.0 after the dependency updates, all 180 passed in 1.2 minutes. In the run on 2026-10-19, 179 passed and one site test, the swim buoy legend check in `maps.spec.ts`, failed once and passed when run alone.

The CI workflow runs these checks on every pull request ([continuous integration](ci.md)).

## Lighthouse run

![Lighthouse scores for the English home page: Performance 96, Accessibility 100, Best Practices 100, SEO 100](media/lighthouse.png)

Lighthouse was run once by hand against `http://localhost:3000/en`, on a production build, and captured on 2026-10-16.

| Category | Score |
| --- | --- |
| Performance | 96 |
| Accessibility | 100 |
| Best Practices | 100 |
| SEO | 100 |

Setup:

- Lighthouse 13.4.1 in Chrome DevTools, Chromium 155.0.0.0, Mobile (emulated Moto G Power, Slow 4G throttling), a single initial page load in an incognito window.
- The API ran with `TEST_CONTROLS=1` and `NOW=2027-05-30T11:00:00+03:00`, so the pages have content.
- The site ran with `ALLOW_INDEXING=1` and `SITE_URL=http://localhost:3000`.
- The service worker was active.

Only the English home page was measured. Scores can vary between runs and machines, and one run is not a median. The Performance score of 96 is recorded as measured, with no claim about its cause.

With indexing off, which is the default, every page carries `noindex`, so the SEO score is lower by design. An earlier local run scored 69; that figure is not part of this run.

## Hosted Lighthouse runs

![Lighthouse scores of the hosted site with the default setup: Performance 99, Accessibility 100, Best Practices 100, SEO 66](media/lighthouse-hosted-default.png)

![Lighthouse scores of the hosted site with indexing temporarily enabled: 100 on all four](media/lighthouse-hosted.png)

Lighthouse was run by hand against `https://lagoon-open-water-weekend.vercel.app/en` on 2026-10-19.

| Category | Default setup (indexing off) | Indexing temporarily on |
| --- | --- | --- |
| Performance | 99 | 100 |
| Accessibility | 100 | 100 |
| Best Practices | 100 | 100 |
| SEO | 66 | 100 |

Setup:

- Lighthouse 13.4.1 in Chrome DevTools, Chromium 155, Mobile (emulated Moto G Power, Slow 4G throttling), a single initial page load in an incognito window.
- The API was awake, or woken before the run.
- The default setup has neither `ALLOW_INDEXING` nor `SITE_URL`. For the second measurement `ALLOW_INDEXING=1` and `SITE_URL` were set in the web project for production only and the site was redeployed. That run was done twice with the same scores.
- Indexing was switched on only for the measurement. Both variables were removed afterwards and the site was redeployed, so the hosted site is back to the default.

The SEO score is 66 by default because indexing is off on purpose: every page carries `noindex`. Scores can vary between runs, and one run is not a median.

## Limitations and known gaps

- Chromium only, so there is no cross-browser coverage.
- Coverage is a measure of lines run, not of rules checked. Several folders are well below the total, for example `apps/web/src/i18n` and the CMS, and the files at 0% are listed under measured results.
- There is no load test of the API or the WebSocket server and no latency measurement. The realtime piece skipped them by decision ([realtime](realtime.md)).
- The browser tests cannot show how search engines or social platforms treat a page. They check what the server sends.
