# 0016: The event record, key dates and zoned times

- Status: accepted
- Date: 2026-10-11

## Context
The pages show three key dates (registration closes, start lists published, the race weekend) and session times in the event's local time with the zone named. Sessions were stored as a day name and an `HH:mm` string, with no date and no zone, so no instant could be computed.

## Options considered
1. One `event` record with a time zone, the three race-day dates and two key-date instants, while sessions keep their local `HH:mm`. Chosen.
2. Store every session as an absolute instant. Rejected: organizers think in wall-clock times, and an edit would need the offset.
3. Store the race weekend as a third key date. Rejected: it could disagree with the race days, so it is derived from them.
4. Name the zone with the built-in short zone names. Rejected: the names vary by platform data, and the label must come from the message files.

## Decision
`event.get` returns the name, `timeZone` (`Europe/Istanbul`), the Friday, Saturday and Sunday dates (28 to 30 May 2027), `registrationCloses` (24 May 2027, 17:00 +03:00) and `startListsPublished` (26 May 2027, 12:00 +03:00) as ISO instants with an offset, and a derived `raceWeekend`. `zonedInstant` turns a date, a time and a zone into an instant, and throws for a local time that does not exist (spring forward) or happens twice (clocks back). The store checks every session against the event when it is built. On the site, single dates and times are formatted with `Intl` in the event zone, but a date range is assembled from single-date parts with fixed joining rules (an en dash with no spaces inside one month, a spaced en dash otherwise), because the range patterns in `Intl` differ between Node builds.

## Consequences
- Good: every `startsAt` is an instant with its offset, so machine-readable `<time>` values and structured data are exact.
- Good: schemas reject days that are not consecutive, key dates that are out of order, and key dates after the weekend starts.
- Bad: a zone with clock changes can reject a session time that falls in the gap or the repeated hour. Europe/Istanbul has none.
- Bad: the offset in the zone label is read from the instant string, so it assumes the API sends offsets.
- Bad: there is one event, so the model has no event identifier.
- Bad: the range rules assume day, month, year order, which holds for the two supported languages but not for every locale.

## Links
- [`event.ts`](../../packages/router/src/domain/event.ts), [`schedule-time.ts`](../../packages/router/src/domain/schedule-time.ts), [`session-times.ts`](../../packages/router/src/domain/session-times.ts), [`zone-label.ts`](../../apps/web/src/lib/zone-label.ts)
- Commits `f08bf6e`, `01222a0`, `ea9aa37`
