# 0021: Course status derived from a server-side clock

- Status: accepted
- Date: 2026-10-11

## Context
Course cards and pages show whether a course is upcoming, in progress or finished. The label depends on the current time, and tests must be able to show all three states.

## Options considered
1. The API derives the status from a clock in its request context. Chosen.
2. The page computes it from the time of the request. Rejected: the page and the API would hold two clocks, and tests could not fix one of them in one place.
3. The browser computes it. Rejected: the server-rendered HTML would differ from the client.
4. A clock sent by the caller. Rejected: a caller could change what visitors see.

## Decision
`courseStatus` returns `upcoming` before the start, `in-progress` from the start (inclusive) and `finished` at the end (exclusive). The end is the start plus the course time limit, or one hour (`untimedWindowSeconds`) for a course without a limit. A course without a timed session has no start, so its status is `null`. `ctx.now()` supplies the clock: the real time, or the fixed `NOW` when test controls are on ([0017](0017-test-controls-behind-test-controls-1.md)). The input never carries a clock.

## Consequences
- Good: all three states are tested with a fixed clock, over HTTP and in the router, and a request cannot change it.
- Good: the web app only shows a label and holds the status as a typed union.
- Bad: the one-hour window for the relay and the kids' swim is a convention, not a rule from the specification.
- Bad: "finished" means the window has passed, not that results are published.
- Bad: a page held open does not update its label.

## Links
- [`course-status.ts`](../../packages/router/src/domain/course-status.ts), [`course-view.ts`](../../packages/router/src/domain/course-view.ts), [`courses.ts`](../../packages/router/src/routers/courses.ts)
- Commits `f08bf6e`, `7117af1`, `a8831ba`
