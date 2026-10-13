# 0013: Playwright and a separate end-to-end CI job

- Status: accepted
- Date: 2026-10-11

## Context
Unit and component tests run in Node and jsdom and cannot prove what a browser does: redirects, cookies, computed styles, font requests, keyboard focus and horizontal overflow. These were found only in a real browser, for example hidden table text that widened the page at 360 px. The pull request workflow already runs a `checks` job on Node 22 and 24, and every action is pinned to a commit SHA.

## Options considered
1. `@playwright/test` 1.64.0 against production builds (`next build`, then `next start`), in its own job. Chosen: it tests what is deployed, and a browser download and system packages stay out of the `checks` matrix.
2. An end-to-end step inside the Node 22 and 24 matrix. Rejected: it would run twice and install a browser twice, and the second run adds no information.
3. Running against `next dev`. Rejected: development rendering differs from production.
4. Retries on failure. Rejected: they hide flaky tests.

## Decision
Run Chromium only, with `retries: 0` and `forbidOnly` in CI. Playwright starts the web app (port 3200) and the CMS (port 3201) from their builds, as two projects. The `e2e` job runs on Node 24 only: `npm ci`, a build of both apps, a browser download cached under `~/.cache/ms-playwright` and keyed by the Playwright version, then the tests. A cache miss runs `playwright install --with-deps chromium`, and a hit runs `playwright install-deps chromium`. The HTML report is uploaded only on failure. A test parses the workflow and checks these steps, their order and conditions.

## Consequences
- Good: the 39 end-to-end tests cover locale redirects, language and theme switches, cookies, 360 px layout, fonts, third-party requests, the skip link and the 404 page. Reintroducing two real bugs made eight of them fail.
- Good: the new `actions/cache` pin and the three existing pins were compared with their release tags using `git ls-remote`.
- Bad: one more job per pull request, and a Playwright version bump invalidates the browser cache.
- Bad: Chromium only, so no cross-browser coverage.
- Bad: local timings are 9 s for `npm ci`, 3.9 s for a web build and 7.5 to 10.4 s for the 39 browser tests; the job has not yet run on GitHub.

## Note, 2026-10-13
The count of 39 end-to-end tests and the timings above were true when this record was written. The suite has grown since: it was last measured at 572 tests before the current change ([continuous integration](../ci.md) has the current count and timing). The decision itself is unchanged.

## Links
- [`playwright.config.ts`](../../playwright.config.ts), [`e2e/`](../../e2e), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml), [`tests/ci-workflow.test.ts`](../../tests/ci-workflow.test.ts)
- Commits `357a206`, `b664376`, `e6ecba9`, `7c10ce8`, `8347875`
