# Results and start lists

## Overview

The public site has a start lists page (`/start-lists`) and a results page (`/results`) in Turkish and English. Each page has one section for each course, with a table per course. The tables are built from the typed API, shown only when the event clock allows it, and written for readers who already know the terms: plain column headers, and status codes that are explained where they appear.

![Results page at 1280 px](media/results-1280-default.png)

## How the data flows

```
browser -> apps/web (server components) -> apps/api (tRPC) -> store
```

- [`CourseSections`](../apps/web/src/components/CourseSections.tsx) lists the courses and renders one section for each, with a heading and a loading skeleton, so every course streams in on its own.
- [`CourseResults`](../apps/web/src/components/CourseResults.tsx) and [`CourseStartList`](../apps/web/src/components/CourseStartList.tsx) call `getStandings` and `getStartList` in [`lib/api.ts`](../apps/web/src/lib/api.ts), which wrap the typed client in React `cache()`.
- The API procedures are `results.standings` and `startList.byCourse` ([`results.ts`](../packages/shared/src/routers/results.ts), [`start-list.ts`](../packages/shared/src/routers/start-list.ts)). `results.list` returns raw result rows.
- Each procedure answers with a union tagged by `kind`, and every consumer handles the union with an exhaustive `switch` that ends in `assertNever`, so a new kind fails the build until it is handled.

| Procedure | Kinds | Meaning |
| --- | --- | --- |
| `results.standings` | `notStarted`, `timed`, `untimed`, `teams` | Results of a course, or the reason there are none yet |
| `startList.byCourse` | `unpublished`, `published`, `teams` | Entrants of a course, or the time they will be published; the relay is always `teams`, before and after the publication time |

An unknown course answers `NOT_FOUND` from both procedures.

## The clock gate

Names must not reach a page before their time, not even in the page source, so the API decides and sends no names before then ([decision 0023](decisions/0023-start-lists-and-results-follow-the-server-clock.md)). The clock is the request context clock that also drives the course status ([decision 0021](decisions/0021-course-status-from-a-server-side-clock.md)).

- **Start lists** open at the `startListsPublished` key date (26 May 2027, 12:00 +03:00) for the whole event. Before it, each course says "The start list will be published on <date and time, with the zone>."
- **Results** of a course open at the start of its first session. Before it, the course says when the results will appear. A course with no scheduled start never opens.
- Both comparisons are inclusive, so the exact instant of the start or the publication shows the data. `results.list` follows the same rule for results and returns an empty list, not `NOT_FOUND`, for an unknown course or before the start.
- A deployed demo that should show data needs a documented demo clock; `NOW` works only with `TEST_CONTROLS=1`, which is meant for tests.

## What a course shows

- **Timed courses** (1.5 km, 3 km, 6 km): a table with rank, bib, name, age group, time and time behind. Finishers come first, then the others in the order DNF, OTL, DSQ, DNS. Times read `m:ss` or `h:mm:ss`, and the time behind reads `+m:ss`; the winner has no time behind. Equal times share a rank, and the next rank is skipped.
- **Medals and plaques.** The top three of each age group carry the word "Medal", and the top three overall carry "Plaque", next to the name, as the classification logic computes them ([classification flow](diagrams/classification-flow.md)). With equal times at third place, more than three can be marked.
- **The kids' fun swim** is untimed. It has its own finisher list with bib, name and age group in bib order, and no time, rank or status ([decision 0022](decisions/0022-untimed-finisher-list-as-a-separate-type.md)). The finished-needs-a-time rule of timed results is unchanged.
- **The relay** has no table. Each page says "Team results for the relay are not part of this demo." (and the same for start lists, whether or not the start lists have been published yet).
- **Age groups** are stored as `W 25-29` or `M 25-29`; the pages show `W` and `M` in English and `K` and `E` (Kadın, Erkek) in Turkish.

## Status codes

A status is shown as a code (`DNF`, `DNS`, `DSQ`, `OTL`) in the time column. The code has a hover title. It is hidden from assistive technology, and a visually hidden text in the page language is the only thing a screen reader reads, so nothing is announced twice. Empty cells show a dash that is also hidden from screen readers. The page has no legend, because the readers know the terms ([decision 0024](decisions/0024-no-legend-status-codes-explained-in-place.md)); the known limit is that a touch user gets no visible expansion. The table maps every `ResultStatus` with a typed record, so adding a status is a compile error here ([`ResultsTable.tsx`](../packages/ui/src/components/ResultsTable.tsx), [`StatusAbbr.tsx`](../packages/ui/src/components/StatusAbbr.tsx)).

## The footer notices

Every page ends with a footer that holds the demo notice ("Demo only. This is not a timing or safety system."), the note that all people are synthetic ("All people on this site are synthetic. No real swimmer, name or result is shown."), and a sentence that links to the [photo credits](images.md). All people in the data are synthetic (`Swimmer 101`, and so on).

## How to run and try it

```bash
npm run build -w @lagoon/web
JWT_SECRET=fake-local-secret-fake-local-secret TEST_CONTROLS=1 NOW=2027-05-30T11:00:00+03:00 npm run start -w @lagoon/api   # port 4000
(cd apps/web && SITE_URL=https://lagoon.example npx next start -p 3000)
```

- `NOW=2027-05-30T11:00:00+03:00`: every course has started, so `/en/results` shows the three tables, the kids' finisher list and the relay note, and `/en/start-lists` shows every entrant list.
- `NOW=2027-05-30T09:30:00+03:00` (the default of the browser tests): the kids' swim has not started, and its section says when the results will appear.
- `NOW=2027-05-20T12:00:00+03:00`: before the key date, so every start list says when it will be published, and the page source has no names.
- Open the same paths under `/tr`.

## How it is tested

- The router tests ([`standings.test.ts`](../packages/shared/src/standings.test.ts), [`start-list.test.ts`](../packages/shared/src/start-list.test.ts)) cover each kind, the clock boundary one second either side, an unscheduled course and an unknown course. The seed tests check kids entrants and finishers and the relay.
- Component tests render each kind in both languages ([`CourseResults.test.tsx`](../apps/web/src/components/CourseResults.test.tsx), [`CourseStartList.test.tsx`](../apps/web/src/components/CourseStartList.test.tsx), [`ResultsTable.test.tsx`](../packages/ui/src/components/ResultsTable.test.tsx)).
- Browser tests ([`results.spec.ts`](../e2e/results.spec.ts), [`early-clock.spec.ts`](../e2e/early-clock.spec.ts), [`without-api.spec.ts`](../e2e/without-api.spec.ts)) check the tables, the shared ranks, the awards in words, the hidden status codes, the footer notices, the unpublished state with a second API running an early clock, the kids' list with a later clock, axe scans in three themes and two languages, 360 px with no horizontal scroll, the table region scrolling by keyboard, the sticky header, the single outer border, and the error page with the API stopped. [`console.spec.ts`](../e2e/console.spec.ts) checks that no page logs a console error or a hydration warning.

Measured numbers are in [testing](testing.md#measured-results).

## Limitations and known gaps

- The start list gate is one key date for the whole event, not one for each course.
- Nothing checks that an entrant's course exists, that the entrant's age fits the course, or that untimed finishers belong to an untimed course. Only the seed tests check them. A bib without an entrant makes the call fail, which shows as the error page.
- The name of a non-finisher comes from the result row and the age group from the entrant row; they can disagree if the data does.
- There are no team results or team start lists for the relay.
- A touch user gets no visible expansion of a status code, and the 6 km table shows an in-progress course with its data as it stands at the time of the request. Pages do not update while open.
- Times and rows come from a synthetic seed. There is no manual screen-reader pass.

## Related

[Public data pages](public-pages.md), [domain model](domain-model.md), [course maps](course-maps.md), decisions [0021](decisions/0021-course-status-from-a-server-side-clock.md), [0022](decisions/0022-untimed-finisher-list-as-a-separate-type.md), [0023](decisions/0023-start-lists-and-results-follow-the-server-clock.md), [0024](decisions/0024-no-legend-status-codes-explained-in-place.md).
