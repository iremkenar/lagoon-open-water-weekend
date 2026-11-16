# Continuous integration

## Overview

Every pull request runs the same checks a contributor runs locally: an audit of the production dependencies, formatting, linting, type checking, the test suite with coverage, and the browser tests against production builds. The goal is that a change cannot reach `main` with a vulnerable dependency or a style, type, test or browser failure going unnoticed. The workflow is a single GitHub Actions file with two jobs, and every step is an existing npm script, an npm command or a Playwright command, so a contributor can reproduce a CI run with the same commands.

## How it works

The workflow is [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).

- **Triggers.** It runs on every `pull_request` and on every push to `main`. The push run gives a baseline for the default branch.
- **Two jobs, run in parallel.** `checks` runs on Node 22 and 24, and `e2e` runs the browser tests on Node 24 only. The `checks` job is a matrix over Node 22 and Node 24, with `fail-fast: false` so a failure on one version does not hide the result on the other. The repository requires Node 22.23.5 or newer on 22, or 24.22.3 or newer on 24 (`engines` in [`package.json`](../package.json)), and Node 24 is the version used for local development.
- **Steps, in order.** Each step stops the job if it fails:
  1. `npm ci` installs the exact versions in `package-lock.json`. `actions/setup-node` caches the npm download cache.
  2. `Audit dependencies` runs `npm audit --audit-level=high --omit=dev`. It fails the job on a high or critical advisory in a production dependency and is not marked `continue-on-error` ([decision 0039](decisions/0039-body-limit-with-two-mechanisms-and-a-blocking-audit-step.md)). It runs once for each Node version in the matrix.
  3. `npm run format:check` verifies Prettier formatting.
  4. `npm run lint` runs ESLint.
  5. `npm run typecheck` runs the TypeScript compiler without emitting files.
  6. `npm run test:coverage` runs the Vitest runtime tests and type tests with `v8` coverage, configured in [`vitest.config.ts`](../vitest.config.ts) over every `src` file in `apps` and `packages`.
  7. `npm run build` runs `npm run build --workspaces --if-present`, which runs `next build` in `apps/web` and `apps/cms`. `apps/api` has no build script and is skipped. The build runs after the tests, so a failing test is reported first. Both pages are rendered on demand, so the build does not need the API to be running.
- **Coverage report.** The `coverage` folder (text and HTML reporters) is uploaded as an artifact named `coverage-node-<version>` and kept for 7 days. The upload step uses `if: ${{ !cancelled() }}`, so it also runs when an earlier step failed. `reportOnFailure: true` in [`vitest.config.ts`](../vitest.config.ts) makes Vitest write the report even when tests fail, because its default is `false`. If a step before the tests fails, no report exists and the upload is skipped without an error.
- **The end-to-end job.** The `e2e` job ([decision 0013](decisions/0013-playwright-and-the-end-to-end-ci-job.md)) runs in this order:
  1. `npm ci`, then `npm run build -w @lagoon/web -w @lagoon/cms`, because the tests run against production builds.
  2. A step reads the installed Playwright version, and `actions/cache` restores `~/.cache/ms-playwright` under the key `playwright-<os>-<version>`.
  3. On a cache miss, `npx playwright install --with-deps chromium` downloads the browser and its system packages. On a hit, `npx playwright install-deps chromium` installs only the system packages, which the cache does not hold.
  4. `npx playwright test` starts six servers from the config: the API with a fixed clock (port 3202, `TEST_CONTROLS=1`), the web app (3200), a second web app instance with no API behind it for the error-page tests (3203), an API with an early clock before the start lists are published (3204) with its own web app (3205), the CMS (3201). The tests also start and stop an extra API (3299) on demand, with a clock of their choice. Retries are off and `forbidOnly` is set, and it runs Chromium. The step sets `TEST_CONTROLS=1`.
  5. If any step failed, the HTML report in `playwright-report` is uploaded as an artifact for 7 days.
  The job has its own 15-minute limit and the same read-only permissions. [`tests/ci-workflow.test.ts`](../tests/ci-workflow.test.ts) parses the workflow and checks that every action is pinned to a commit, that the permissions are read-only, that the checks job runs on Node 22 and 24 and that the audit step exists, runs the production audit command after the install and is not marked `continue-on-error`.
- **No coverage threshold.** Coverage is reported, not enforced.
- **Least privilege.** The workflow requests `contents: read` only, and the checkout step does not keep the token in the git configuration.
- **Concurrency.** A newer run for the same branch or pull request cancels an older one still in progress. Runs on `main` are never cancelled, so each push keeps its own baseline result.
- **Timeout.** The job is limited to 15 minutes.
- **Pinned actions.** Each third-party action is referenced by full commit SHA, with the release version in a trailing comment:

  | Action | Version |
  | --- | --- |
  | `actions/checkout` | v7.0.1 |
  | `actions/setup-node` | v7.1.0 |
  | `actions/upload-artifact` | v7.0.2 |
  | `actions/cache` | v6.1.0 |

  The versions were the latest releases when the workflow was written; the commit SHAs were read from each action's tag in its repository, and on 2026-10-11 all four were compared with the tags again using `git ls-remote`.

## How to run and try it

Run the same checks locally:

```bash
npm ci
npm audit --audit-level=high --omit=dev
npm run format:check
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

For the end-to-end job, run `npx playwright install chromium` once, then `npm run test:e2e:full`, which builds both apps and runs the Playwright tests.

To see the workflow run, open a pull request against `main`. The checks appear as `Checks (Node 22)`, `Checks (Node 24)` and `End-to-end (Node 24)` on the pull request, the coverage reports are listed as artifacts on the run summary page, and the Playwright report appears there only if the end-to-end job failed.

Requiring the checks before merging is a repository setting, not part of the workflow file. To enable it, add a branch protection rule (or a ruleset) for `main` in the repository settings and select the two `Checks` jobs and `End-to-end (Node 24)` as required status checks.

## How it is tested and what the measured results are

A workflow file cannot be unit tested, so it is verified by running it.

- **Local run of the same commands.** On Node 24.13.0, on 2026-10-13, `format:check`, `lint`, `typecheck`, `test:coverage`, `build` and `test:e2e:full` exited with status 0.
- **Coverage, re-measured on 2026-11-16.** 125 test files and 1620 tests pass with no type errors. Statements 94.01% (2011/2139), branches 89.89% (1157/1287), functions 93.04% (589/633), lines 94.50% (1789/1893), over the 174 files matched by the `coverage.include` patterns, including files no test imports. The files at 0% are listed in [testing](testing.md#measured-results).
- **Browser tests.** 180 Playwright tests in Chromium (146 for the site, 3 for offline use, 16 with no API behind the site, 4 with an early API clock, 11 for the CMS) against production builds, in 1.2 minutes after the builds. In the last full run, on 2026-11-16 on Node 24.13.0 after the dependency updates, all 180 passed. In the run on 2026-10-19, 179 passed and one site test, the swim buoy legend check in `maps.spec.ts`, failed once and passed when run alone. The text contrast over the photos and the pixel measurement of the map routes run on a sample of pages.
- **Timing of the end-to-end steps.** Measured locally in a clean clone with a warm npm cache: `npm ci` 9 s, the web build 3.9 s, and a cold browser download 35 s. For comparison, the `checks` steps took 1.6 s (format), 6.3 s (lint), 3.0 s (type check), 12.9 s (tests with coverage) and 9.0 s (build). These are laptop numbers, and the duration on a hosted runner is not recorded here. The job runs in parallel with the `checks` jobs.
- **Workflow structure.** The workflow test parses the YAML and checks the pinned actions, the read-only permissions, the Node matrix of the checks job and the audit step. The order and conditions of the end-to-end steps are not tested; the job itself exercises them.
- **Hosted runners.** The `Checks` jobs on Node 22 and Node 24 passed in CI, with `better-sqlite3` loading, on the SQLite pull request.

## Limitations and known gaps

- The build step only confirms that the two Next.js apps compile. It does not start them, and the API has no build step because it runs from source with `tsx`.
- `apps/web` and `apps/cms` declare `typescript` and `@types/node` in their own `devDependencies`, at the versions pinned in the root `package.json`. `next build` resolves both from the app directory, and a hosting platform that installs scoped to one app does not install the root `devDependencies`, so without the declarations the build stops at the type check with a request to install `@types/node`. For the same reason the app `tsconfig.json` files exclude the test files and test helpers, which import `vitest`, so `next build` type-checks production code only; the root `npm run typecheck` includes `apps/*/src` and still covers the tests. The hosted copy is described in [hosting](hosting.md); no workflow deploys it.
- Both apps render their pages on demand, because the layouts read the theme cookie. A page that fetched from the API at build time would make the build depend on a running API.
- The audit covers production dependencies at the `high` level. Four moderate advisories under `drizzle-kit` and its esbuild loader remain and do not fail it. It reads the live advisory database, so a new advisory can fail a pull request that changed nothing, and it has not yet run on a hosted runner. Accessibility scans with axe run as part of the browser tests, which run in Chromium only.
- No coverage threshold is enforced. The page files and the API entry point are exercised by browser tests and a child process, which the coverage counters do not see (see [testing](testing.md#measured-results)).
- No workflow linter is configured, so the workflow's syntax is first validated by GitHub when a run starts.
- Required status checks depend on a repository setting that is not stored in the repository.
- Pinned commit SHAs do not update themselves; the actions must be bumped by hand.
- A Playwright version bump invalidates the browser cache, so the next run downloads the browser again.

## Related diagrams and decisions

- [0006: CI checks, Node versions and action pinning](decisions/0006-ci-checks-and-action-pinning.md), and the other tooling decisions in [decision records](decisions).
- [0013: Playwright and the end-to-end CI job](decisions/0013-playwright-and-the-end-to-end-ci-job.md), and the [UI foundation](ui-foundation.md) document, which describes the browser tests.
- No diagram covers the CI workflow.
