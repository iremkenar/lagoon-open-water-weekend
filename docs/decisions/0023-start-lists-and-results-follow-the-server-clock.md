# 0023: Start lists and results follow the server-side clock

- Status: accepted
- Date: 2026-10-12

## Context
The event has a key date when start lists are published. Results should only appear once a course has started. Names must not reach the page before then, even in the page source.

## Options considered
1. Hide the data in the page. Rejected: the names would still be sent to the browser.
2. The API decides from `ctx.now()` and returns no names before the time. Chosen.
3. A flag edited by organizers. Rejected for now: it needs the CMS, which is a later topic.

## Decision
`startList.byCourse` returns `unpublished` with the publication time before `keyDates.startListsPublished`, and the entrants from that moment. `results.standings` returns `notStarted` with the course start until the course has started, and also for a course without a scheduled start. The clock is the same `ctx.now()` as for course status ([0021](0021-course-status-from-a-server-side-clock.md)). `results.list` follows the same rule and returns an empty list before the course has started. The start-list gate is one key date for the whole event, not one per course. Team courses return `teams` and no people.

A result or finisher whose bib has no entrant is a data error and fails the call, instead of showing a row without an age group.

## Consequences
- Good: nothing is sent to a visitor before its time, and tests fix the clock in one place.
- Bad: a deployed demo runs on the real clock, so with the event in May 2027 the lists would be unpublished until then. A deployed demo needs a documented demo clock (the `NOW` control already exists, but it is for tests only). It is not built now.
- Bad: a page held open does not change when the time passes.

## Links
- [`start-list.ts`](../../packages/shared/src/routers/start-list.ts), [`results.ts`](../../packages/shared/src/routers/results.ts)
