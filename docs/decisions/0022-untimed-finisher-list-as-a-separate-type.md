# 0022: The untimed course has its own finisher list type

- Status: accepted
- Date: 2026-10-12

## Context
The kids' fun swim is untimed and publishes a list of finishers only. The result type states that a finished result has a finish time, and ranking, time behind and medals all rely on it.

## Options considered
1. Allow a finished result without a time when the course is untimed. Rejected: every consumer would have to check the course before trusting the time, and the rule "finished means a finish time" would stop holding.
2. Give untimed finishers a placeholder time. Rejected: a made-up number can leak into ranking or display.
3. A separate finisher type with a bib and a course, and a list entry with bib, name and age group. Chosen.

## Decision
Timed results keep their schema. An untimed finisher is `{ bib, courseId }`, and the list entry that visitors see carries bib, name and age group, ordered by bib, with no time, rank or status. `results.standings` returns a union tagged by `kind` (`notStarted`, `timed`, `untimed`, `teams`), and a course format (`timed`, `untimed`, `teams`) is derived from the course. Every consumer handles the union with an exhaustive `switch` that ends in `assertNever`, so adding a format fails the build until it is handled.

## Consequences
- Good: ranking and the result schema are unchanged, and an untimed list cannot show a time by accident.
- Good: a new format cannot be forgotten by a consumer.
- Bad: the API has one more type, and a store method (`listUntimedFinishers`).
- Bad: an untimed course has no status codes, so a child who did not finish is only absent from the list.

## Links
- [`untimed-finishers.ts`](../../packages/shared/src/domain/untimed-finishers.ts), [`results.ts`](../../packages/shared/src/routers/results.ts), [`courses.ts`](../../packages/shared/src/domain/courses.ts)
