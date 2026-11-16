# 0039: A body limit with two mechanisms and a blocking dependency audit step

- Status: accepted
- Date: 2026-11-16

## Context
The API had no limit on the size of a request body, and the dependency audit was not part of CI. `npm audit --audit-level=high --omit=dev` failed on `next` 16.4.0 (critical) and `zod` 4.6.5 (high) until both were updated. Two controls were needed: a body limit that covers the tRPC procedures and the `/auth` routes, and a check in CI that keeps a high advisory from returning unnoticed.

## Options considered
Body limit:
1. `maxBodySize` of the tRPC standalone adapter only (available in @trpc/server 11.19.0, answers 413). Rejected alone: it does not cover `/auth`, which Better Auth handles outside tRPC, and tRPC checks the session before it reads a body, so an unauthenticated body is never counted.
2. A `Content-Length` check only. Rejected alone: a chunked body declares no length and passes.
3. A stream counter on every route. Not built: it would also cover chunked `/auth` bodies, but it is more code than this slice allows.
4. Both of the first two. Chosen.

Audit step:
1. A blocking step in the `checks` job, run for each Node version. Chosen.
2. The same step with `continue-on-error`. Rejected: an advisory would be reported and then ignored.
3. One separate audit job. Not chosen: it needs its own checkout, Node setup and install, and the audit takes seconds.
4. Include development dependencies. Rejected: `--omit=dev` limits the check to what is installed to run the apps. Four moderate advisories in the `drizzle-kit` tooling remain below the `high` level.

## Decision
The limit is 102,400 bytes (100 KiB). A `Content-Length` over it gets 413 with `Connection: close` before the rate limiter and the handlers, for tRPC and `/auth`, and `maxBodySize` stops a chunked tRPC body at the same size. CI runs `npm audit --audit-level=high --omit=dev` as a step named "Audit dependencies" right after `npm ci`, with no `continue-on-error`, and `tests/ci-workflow.test.ts` checks that it exists.

## Consequences
- Good: an oversized declared body is refused before the handler reads it, on both route families, and the 413 is tested over HTTP for a declared and a chunked body.
- Good: closing the connection stops a client that declares a large body and then sends it slowly from holding the socket open.
- Bad: a client that is still sending may see the connection reset before it reads the 413. Repeated runs of the tests did not show this, but it was not tested for larger bodies.
- Good: a high or critical advisory in a production dependency fails the job before the slower checks run.
- Bad: a chunked body on `/auth` is not size-checked.
- Bad: a request refused for size does not count against the rate limit.
- Bad: the audit reads the live advisory database, so a new advisory can fail a pull request that changed nothing, and the step needs network access. It runs once for each Node version.
- A non-numeric `Content-Length` is not treated as oversized here; Node's parser rejects it first.

## Links
- [`server.ts`](../../apps/api/src/server.ts), [`server.test.ts`](../../apps/api/src/server.test.ts)
- [`ci.yml`](../../.github/workflows/ci.yml), [`ci-workflow.test.ts`](../../tests/ci-workflow.test.ts)
- Commits `e8c8acc` (dependency updates), `f39ac53` (audit step), `7600a98` (body limit)
- [security](../security.md), [continuous integration](../ci.md)
