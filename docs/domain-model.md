# Domain model

## Overview

Results, rankings and age-group standings are the core of a race weekend, so the project keeps their rules in one place: pure TypeScript functions in [`packages/router/src/domain`](../packages/router/src/domain), with no I/O. The functions cover the result statuses (including OTL, over the time limit), the rules of each course, age groups for women and men, ranking with shared ranks for equal times, and the classification that adds medals and plaques. The API exposes them through `results.standings` and `startList.byCourse`, which also decide from the request clock whether names may be shown ([results and start lists](results-and-start-lists.md)). All data is synthetic, and this is a demo, not a timing or safety system.

## How it works

- **Result status.** [`status.ts`](../packages/router/src/status.ts) defines the five statuses `finished`, `DNF`, `DNS`, `DSQ` and `OTL` from one Zod enum. `matchResultStatus` and `isRanked` handle every status, so adding one is a compile error until each consumer handles it. Adding OTL was done that way; see [decision 0007](decisions/0007-domain-model-entrants-statuses-and-ranking.md). Only `finished` results carry a finish time ([`schemas.ts`](../packages/router/src/domain/schemas.ts)).
- **Course rules.** [`courses.ts`](../packages/router/src/domain/courses.ts) defines a course with a distance, a time limit (or none), a minimum age, an optional maximum age, a mandatory-buoy flag and whether it is timed. `statusForFinish(seconds, course)` returns `OTL` for a time over the limit and `finished` otherwise, including exactly at the limit. [`eligibility.ts`](../packages/router/src/domain/eligibility.ts) has `isEligible(entrant, course)` for the age range.
- **Entrants.** [`entrants.ts`](../packages/router/src/domain/entrants.ts) holds bib, name, sex (`women` or `men`) and age. A `Result` does not carry age or sex and refers to its entrant by bib.
- **Age groups.** [`age-groups.ts`](../packages/router/src/domain/age-groups.ts): `U14`, `14-15`, `16-17`, `18-24`, five-year bands from 25 to `65-69`, and `70+`, labelled `W` or `M`, for example `W 25-29`. A negative or fractional age throws a `RangeError`.
- **Ranking.** [`ranking.ts`](../packages/router/src/domain/ranking.ts): `rankFinishers` keeps only finished results, sorts by time then bib, gives equal times the same rank and skips the next rank (1, 2, 2, 4) using [`shared-ranks.ts`](../packages/router/src/domain/shared-ranks.ts), and adds the seconds behind the winner. [`non-finishers.ts`](../packages/router/src/domain/non-finishers.ts) orders the others as DNF, OTL, DSQ, DNS, then by bib.
- **Classification.** [`classification.ts`](../packages/router/src/domain/classification.ts): `classifyStandings(entrants, results)` adds the age group, the rank within it, a medal for an age-group rank of 3 or better and a plaque for an overall rank of 3 or better. A finisher without an entrant, or a repeated bib among the entrants or the results, throws an error.
- **API.** `results.standings({ courseId })` in [`results.ts`](../packages/router/src/routers/results.ts) returns a union tagged by `kind` (`notStarted`, `timed`, `untimed` or `teams`), with output validated by Zod; the `{ finishers, nonFinishers }` shape is the `timed` kind. `results.list` also accepts `OTL`, and both return nothing until the course has started.
- **Seed data.** [`seed.ts`](../apps/api/src/seed.ts) defines five courses and 58 entrants: 50 with results on the 1.5 km, 3 km and 6 km courses, and 8 children for the kids' swim: 12 to 13 finishers each, plus DNF, DNS, DSQ and OTL, one tie on the 1.5 km, and every age group from `14-15` upwards for both sexes. The kids' swim has entrants and an untimed finisher list (7 of the 8 finished), and the relay exists as a course only.

Diagrams: [result statuses](diagrams/result-statuses.md) and [classification flow](diagrams/classification-flow.md).

## How to run and try it

```bash
npm install
JWT_SECRET=fake-local-secret-fake-local-secret TEST_CONTROLS=1 NOW=2027-05-30T11:00:00+03:00 npm run start -w @lagoon/api
curl 'http://localhost:4000/results.standings?input=%7B%22courseId%22%3A%223km%22%7D'
```

With that clock the 3 km has started, so the response is a `timed` result: the finishers with rank, seconds behind, age group, age-group rank, medal and plaque, then the non-finishers with their status. With the real clock (for example under `npm run dev`) the same call answers `notStarted` with the course start, because the event is in May 2027. Without the servers, the domain functions can be called directly through `createCaller` as the tests do.

## Event, bilingual text and course status

The public pages added three parts to the domain, all in [`packages/router/src/domain`](../packages/router/src/domain):

- **Bilingual text.** [`localized.ts`](../packages/router/src/domain/localized.ts) defines `{ tr, en }` with both languages required. Courses and sessions use it for titles, descriptions and places ([decision 0015](decisions/0015-bilingual-content-as-a-tr-en-object.md)).
- **The event.** [`event.ts`](../packages/router/src/domain/event.ts), [`schedule-time.ts`](../packages/router/src/domain/schedule-time.ts) and [`session-times.ts`](../packages/router/src/domain/session-times.ts) define the event zone, the race days, the two key dates, the conversion of a local date and time into an instant, and the check that every session time exists in the zone ([decision 0016](decisions/0016-event-record-with-key-dates-and-zoned-times.md)).
- **Course status.** [`course-status.ts`](../packages/router/src/domain/course-status.ts) and [`course-view.ts`](../packages/router/src/domain/course-view.ts) derive `upcoming`, `in-progress` or `finished` from the start, the time limit and a clock ([decision 0021](decisions/0021-course-status-from-a-server-side-clock.md)).

## How it is tested and what was measured

Tests are written first: each unit has a commit with failing tests followed by a commit that makes them pass (see `git log`). Measured on 2026-10-12 with `npm run test:coverage` (Vitest 5.0.3, `v8` provider, coverage over every `src` file of `apps` and `packages`, 123 files):

- 100 test files and 1363 tests pass with no type errors.
- Statements 94.30% (928/984), branches 90.62% (522/576), functions 96.99% (323/333), lines 95.18% (830/872).
- Twelve files have no covered lines, none of them domain code (the list is in the [README](../README.md#testing)). Below 100% in the domain code: `status.ts` (the `assertNever` call that cannot run while the union is complete) and `non-finishers.ts` (an `assertNever` call and the `finished` case of the priority switch, which finished results never reach).
- `npm run typecheck`, `npm run lint` and `npm run format:check` pass.

What the tests check:

- Unit tests per module in [`packages/router/src/domain`](../packages/router/src/domain), including age-group boundaries for both sexes, ties, status order and the time-limit boundary.
- Type tests ([`status.test-d.ts`](../packages/router/src/status.test-d.ts)) that a handler object missing OTL does not compile.
- `createCaller` integration tests for `results.standings` ([`standings.test.ts`](../packages/router/src/standings.test.ts)).
- Seed checks ([`seed.test.ts`](../apps/api/src/seed.test.ts)): schemas, unique bibs, every swimmer eligible for the course, finishers within the time limit, and standings for each timed course.

## Limitations and known gaps

- The relay has no results or entrants, and four-leg team results are not modelled. The kids' swim has no timed results; its finishers are a separate list with a bib and a course, and the finished-needs-a-time rule of timed results is unchanged ([decision 0022](decisions/0022-untimed-finisher-list-as-a-separate-type.md)).
- Course rules are returned by `courses.list` and `courses.byId` and shown on the course pages, but `statusForFinish` is not called by the API; stored results already carry their status.
- Relay bands by the sum of ages and finisher certificates are not built.
- Classification throws when a finisher has no entrant or a bib is repeated, and the API reports that as an internal error.
- With equal times at third place, more than three medals can be awarded in an age group and more than three plaques overall.
- Entrants now belong to a course, but nothing checks that the course exists, that the entrant's age fits it, or that untimed finishers belong to an untimed course when data is stored; the seed tests check these.
- A course has a `teams` flag and a derived format (`timed`, `untimed`, `teams`); only the relay is a team course.

## Related diagrams and decisions

- [Result statuses](diagrams/result-statuses.md), [classification flow](diagrams/classification-flow.md)
- [Decision 0007: entrants, the OTL status and tie ranking](decisions/0007-domain-model-entrants-statuses-and-ranking.md)
- [Decisions 0015, 0016 and 0021](decisions/0015-bilingual-content-as-a-tr-en-object.md): bilingual text, the event record and the course status
- [tRPC in this project](trpc.md), [public data pages](public-pages.md)
