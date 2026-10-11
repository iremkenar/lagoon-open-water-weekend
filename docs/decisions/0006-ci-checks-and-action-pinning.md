# 0006: CI checks, Node versions and action pinning

- Status: accepted
- Date: 2026-10-11

## Context

Pull requests need automatic format, lint, type, test, coverage and build checks. The repository requires Node 22.13 or newer (`engines` in `package.json`), development uses Node 24, and all checks already exist as npm scripts. Third-party actions run with access to the job, so how they are referenced matters. The workflow is described in [ci.md](../ci.md).

## Options considered

1. One sequential job, run as a matrix of Node 22 and Node 24 with `fail-fast: false`. Chosen: one install per Node version, simple status checks, and a failure on one version does not hide the other.
2. Parallel jobs for format, lint, typecheck and tests. Gives faster feedback and one status per check, but every job repeats the install, which is not worth it at the current size.
3. A single Node version. Cheaper, but the supported range starts at 22 while development uses 24, so a version-specific break would go unseen.
4. Actions referenced by version tag. Readable, but a tag can be moved to different code. Rejected.
5. Actions referenced by full commit SHA, with the version in a trailing comment. Chosen: the code that runs cannot change silently.

## Decision

Use one sequential job in a Node 22 and 24 matrix, running `format:check`, `lint`, `typecheck`, `test:coverage` and `build` in that order. Pin every action to a commit SHA with the release version in a comment. Report coverage without a threshold, and upload it as an artifact kept for 7 days, including when tests fail, which needs `reportOnFailure: true` in the Vitest coverage config. Run on pull requests and on pushes to `main`.

## Consequences

- Good: both ends of the supported Node range are checked on every pull request.
- Good: a step failure stops the job early, and the coverage report is still available when tests fail.
- Good: pinned SHAs make the workflow reproducible and reviewable.
- Bad: each Node version installs dependencies separately, so a run uses two jobs.
- Bad: pinned SHAs do not update themselves and must be bumped by hand.
- Bad: with no coverage threshold, coverage can fall without failing a run.
- Bad: requiring the checks before merging is a repository setting and is not enforced by the file.

## Links

- [ci.md](../ci.md), [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml)
- Commits `0f0375c`, `885e918`
