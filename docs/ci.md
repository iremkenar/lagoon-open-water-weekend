# Continuous integration

## Overview

Every pull request runs the same checks a contributor runs locally: formatting, linting, type checking, and the test suite with coverage. The goal is that a change cannot reach `main` with a style, type or test failure going unnoticed. The workflow is a single GitHub Actions file, and every step is an existing npm script, so a contributor can reproduce a CI run with the same commands.

## How it works

The workflow is [`.github/workflows/ci.yml`](../.github/workflows/ci.yml).

- **Triggers.** It runs on every `pull_request` and on every push to `main`. The push run gives a baseline for the default branch.
- **One job, two Node versions.** The `checks` job is a matrix over Node 22 and Node 24, with `fail-fast: false` so a failure on one version does not hide the result on the other. The repository requires Node 22.13 or newer (`engines` in [`package.json`](../package.json)), and Node 24 is the version used for local development.
- **Steps, in order.** Each step stops the job if it fails:
  1. `npm ci` installs the exact versions in `package-lock.json`. `actions/setup-node` caches the npm download cache.
  2. `npm run format:check` verifies Prettier formatting.
  3. `npm run lint` runs ESLint.
  4. `npm run typecheck` runs the TypeScript compiler without emitting files.
  5. `npm run test:coverage` runs the Vitest runtime tests and type tests with `v8` coverage, configured in [`vitest.config.ts`](../vitest.config.ts) over every `src` file in `apps` and `packages`.
  6. `npm run build` runs `npm run build --workspaces --if-present`, which runs `next build` in `apps/web` and `apps/cms`. `apps/api` has no build script and is skipped. The build runs after the tests, so a failing test is reported first. Both pages are rendered on demand, so the build does not need the API to be running.
- **Coverage report.** The `coverage` folder (text and HTML reporters) is uploaded as an artifact named `coverage-node-<version>` and kept for 7 days. The upload step uses `if: ${{ !cancelled() }}`, so it also runs when an earlier step failed. `reportOnFailure: true` in [`vitest.config.ts`](../vitest.config.ts) makes Vitest write the report even when tests fail, because its default is `false`. If a step before the tests fails, no report exists and the upload is skipped without an error.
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

  The versions were the latest releases when the workflow was written; the commit SHAs were read from each action's tag in its repository.

## How to run and try it

Run the same checks locally:

```bash
npm ci
npm run format:check
npm run lint
npm run typecheck
npm run test:coverage
npm run build
```

To see the workflow run, open a pull request against `main`. The checks appear as `Checks (Node 22)` and `Checks (Node 24)` on the pull request, and the coverage reports are listed as artifacts on the run summary page.

Requiring the checks before merging is a repository setting, not part of the workflow file. To enable it, add a branch protection rule (or a ruleset) for `main` in the repository settings and select both `Checks` jobs as required status checks.

## How it is tested and what the measured results are

A workflow file cannot be unit tested, so it is verified by running it.

- **Local run of the same commands.** On Node 24, from a clean `npm ci`, all four commands (`format:check`, `lint`, `typecheck`, `test:coverage`) exited with status 0 on 2026-10-11.
- **Coverage from that run.** Statements 54.02% (47/87), branches 62.85% (22/35), functions 47.22% (17/36), lines 50.61% (41/81). These are the totals Vitest prints for the 18 `src` files matched by the `coverage.include` patterns, including files no test imports. The figures are the same ones listed in the [README](../README.md#testing).
- **Not measured locally.** The Node 22 leg was not run locally; it first runs on GitHub.

## Limitations and known gaps

- The build step only confirms that the two Next.js apps compile. It does not start them, and the API has no build step because it runs from source with `tsx`.
- Both pages are rendered on demand today. A page that fetched from the API at build time would make the build depend on a running API.
- It does not audit dependencies, run accessibility checks or run browser tests. These are planned with later parts of the project.
- No coverage threshold is enforced, and overall coverage is low because the Next.js pages and the API entry point are not exercised in a way the coverage counters see (see the README).
- No workflow linter is configured, so the workflow's syntax is first validated by GitHub when a run starts.
- Required status checks depend on a repository setting that is not stored in the repository.
- Pinned commit SHAs do not update themselves; the actions must be bumped by hand.

## Related diagrams and decisions

- [0006: CI checks, Node versions and action pinning](decisions/0006-ci-checks-and-action-pinning.md), and the other tooling decisions in [decision records](decisions).
- No diagram covers the CI workflow.
