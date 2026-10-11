# 0020: One getEvent call per request

- Status: accepted
- Date: 2026-10-11

## Context
Each page is made of sections that stream in behind their own Suspense boundary, and several need the event: the course cards, the key dates, the schedule, the course details, the sessions and the structured data. Fetching it in each one made several identical API calls per request, and gave each section its own view of the data.

## Options considered
1. Wrap each API helper in React `cache()`, and let every section call it. Chosen: sections stay independent and the calls are shared within one request.
2. Fetch once in the page and pass the data down. Rejected: the page would wait for the API before sending the shell, which removes streaming.
3. A module-level cache. Rejected: it would be shared between requests and go stale.
4. Rely on the batching of the tRPC client. Rejected: it only joins calls made in the same tick, not calls from separate boundaries.

## Decision
`getEvent`, `getCourses`, `getSessions` and `getCourse(id)` in `lib/api.ts` are wrapped in `cache()`. The cache lasts for one server render. A failed call is remembered only within that request, and a retry from the error page is a new request.

## Consequences
- Good: one `getEvent` call per request, and every section sees the same event.
- Good: the course page's metadata and its body share one `getCourse` call.
- Bad: `cache()` does nothing in route handlers, so the sitemap makes its own call.
- Bad: outside server rendering `cache()` passes calls through, so a unit test replaces it with a memo to check the wiring.
- Bad: the clock-dependent course status is also read once, so a long request shows one moment.

## Links
- [`api.ts`](../../apps/web/src/lib/api.ts), [`api-cache.test.ts`](../../apps/web/src/lib/api-cache.test.ts)
- Commit `6ad28e7`
