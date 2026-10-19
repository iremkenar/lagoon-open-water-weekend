# Public data pages

## Overview

The public site now shows real data from the API: a home page, a schedule, a course list and one page per course, in Turkish and English. The pages are rendered on the server, call the API through the typed tRPC client, stream their data behind loading skeletons, and show a localized error page with a retry button when the API fails. They also carry per-page titles, canonical and alternate addresses, text-only Open Graph tags, structured data, a sitemap and a `robots.txt`. The project needs them to show the typed API, server-side rendering, bilingual content and the event's key dates in one place that visitors can read. Start lists, results, the course maps and the photo credits page are described in [results and start lists](results-and-start-lists.md), [course maps](course-maps.md) and [photos](images.md), and what runs on the server and in the browser in [server rendering](server-rendering.md).

Course names, descriptions and places exist in both languages in the API data, key dates and session times are shown in the event's local time with the zone named, and every course shows a status (upcoming, in progress or finished) that the API derives from a server-side clock.

![Home page at 1280 px in the default theme](media/home-1280-default.png)

## How it works

| Area | Files |
| --- | --- |
| Routes | [`app/[locale]/`](../apps/web/src/app/%5Blocale%5D): `page.tsx`, `schedule/`, `courses/`, `courses/[courseId]/`, `start-lists/`, `results/`, `photo-credits/`, `error.tsx` in each, `not-found.tsx`, `layout.tsx` |
| Data sections | [`components/`](../apps/web/src/components): `CourseCards`, `KeyDatesSection`, `ScheduleSection`, `CourseDetails`, `CourseSessions`, `EventStructuredData` |
| API access | [`lib/api.ts`](../apps/web/src/lib/api.ts), [`lib/trpc.ts`](../apps/web/src/lib/trpc.ts) |
| Formatting | [`lib/format.ts`](../apps/web/src/lib/format.ts), [`lib/zone-label.ts`](../apps/web/src/lib/zone-label.ts), [`lib/zone-text.ts`](../apps/web/src/lib/zone-text.ts) |
| SEO | [`lib/site.ts`](../apps/web/src/lib/site.ts), [`metadata.ts`](../apps/web/src/lib/metadata.ts), [`structured-data.ts`](../apps/web/src/lib/structured-data.ts), [`json-ld.ts`](../apps/web/src/lib/json-ld.ts), [`app/robots.ts`](../apps/web/src/app/robots.ts), [`app/sitemap.ts`](../apps/web/src/app/sitemap.ts) |
| API | [`event.ts`](../packages/shared/src/routers/event.ts), [`courses.ts`](../packages/shared/src/routers/courses.ts), [`schedule.ts`](../packages/shared/src/routers/schedule.ts), the domain in [`packages/shared/src/domain/`](../packages/shared/src/domain), the seed in [`apps/api/src/`](../apps/api/src) |

### What the API provides

The procedures are public and validated with Zod. Three of them serve the data pages:

- `event.get` returns the name, the time zone (`Europe/Istanbul`), the Friday to Sunday dates (28 to 30 May 2027), the key dates `registrationCloses` (24 May 2027, 17:00 +03:00) and `startListsPublished` (26 May 2027, 12:00 +03:00), and a derived `raceWeekend` ([decision 0016](decisions/0016-event-record-with-key-dates-and-zoned-times.md)).
- `courses.list` and `courses.byId` return a course with its text in both languages, its start instant and its status. An unknown id answers `NOT_FOUND`.
- `schedule.list` now returns each session with both languages, an optional `courseId` and a `startsAt` instant with its offset.

Course text and session text are `{ tr, en }` objects, and the page chooses a language with `pickLocalized` ([decision 0015](decisions/0015-bilingual-content-as-a-tr-en-object.md)). The status comes from `courseStatus`, which compares the clock in the request context with the course start and time limit ([decision 0021](decisions/0021-course-status-from-a-server-side-clock.md)). The store checks every session time against the event zone when it is built, so a time that does not exist (`25:61`, or a gap at a clock change) stops the API from starting.

### How the pages get their data

Pages are server components. `lib/api.ts` wraps the typed client in React `cache()`, so one request makes one `getEvent` call however many sections need it ([decision 0020](decisions/0020-one-api-call-per-request.md)). Each data section is an async server component inside a `Suspense` boundary with a `Skeleton` fallback, so the shell (header, title, text) is sent at once and the data streams in:

- The home page streams the course cards, the key dates and the structured data separately.
- The schedule and course list pages stream one section each.
- The course page awaits the course itself before sending anything, because an unknown course must answer 404 before the first byte, and streams the sessions behind a skeleton.

Times are shown in the event's local time. `formatTime` and `formatMoment` use the event zone, and the zone label (for example "Türkiye time, UTC+3") comes from the message files, with the offset read from the instant. Date ranges are not left to `Intl.DateTimeFormat.formatRange`, whose patterns depend on the locale data inside each Node build (the same range came out as "28–30 May 2027" on one machine and "28 – 30 May 2027" on a CI runner). `formatDateRange` asks Intl only for single parts (the day, the month name and the year) and joins them with its own rules: an en dash with no spaces inside one month ("28–30 May 2027", "28–30 Mayıs 2027"), and a spaced en dash across months or years ("28 May – 2 June 2027", "28 December 2027 – 2 January 2028"). A single date is shown once, and the two dates must be given in order. The day-month-year order is written into the function for the two supported languages. Distances use the locale's decimal separator, and time limits read "1 h 15 min" or "1 sa 15 dk" with the unit words from the message files.

### Loading, errors and not found

- **Loading.** A `Skeleton` shows a hidden status message and animated placeholder lines that stop under reduced motion. A test-only delay in the API makes it observable.
- **Not found.** An unknown course or an unsupported locale calls `notFound()`. The localized [`not-found.tsx`](../apps/web/src/app/%5Blocale%5D/not-found.tsx) answers 404 in the page language, with the site header. Paths outside the locale routes still use the two-language [`global-not-found.tsx`](../apps/web/src/app/global-not-found.tsx) ([decision 0010](decisions/0010-experimental-global-not-found.md)).
- **Errors.** Each route has an `error.tsx` that shows [`RouteError`](../apps/web/src/components/RouteError.tsx), a bilingual page with a retry button, a reference code when Next.js gives one, and never the technical message. The layout passes client code only the `error` messages. "Try again" calls the `retry` function that Next.js passes to the error component, which refreshes the route and resets the boundary in one transition, so it is a new request. Focus moves to the error heading when the panel appears, and to the main content only after a retry.
- **Status codes.** The course page answers 500 on an API failure, because nothing was sent yet. On the other pages the shell has already been sent, so the error page replaces the page content under the layout (the header stays) and the status stays 200 ([data flow](diagrams/public-pages-data-flow.md)). Browser tests check both status codes.

### Metadata, sitemap, robots and structured data

[Diagram](diagrams/public-pages-seo-flow.md). Titles use a template ("Courses | Lagoon Open Water Weekend"), and each page has a description, a canonical address, `hreflang` alternates for `tr`, `en` and `x-default`, and text-only Open Graph tags with no image. Addresses come from `SITE_URL`, and indexing is off unless `ALLOW_INDEXING=1` ([decision 0018](decisions/0018-indexing-flag-and-site-url.md)). `robots.txt` then disallows everything and the head carries `noindex, nofollow`. With indexing on, pages carry no robots tag, and not-found and error pages carry a single `noindex` ([server rendering](server-rendering.md#status-codes-and-robots-tags)). `sitemap.xml` lists both languages of every page and course with alternates. The home page describes the weekend as a `SportsEvent` with each course as a sub-event, each course page describes the course and its breadcrumb trail, and the schedule and course list have a breadcrumb trail. The script text is escaped so a `<` can never close the element ([decision 0019](decisions/0019-structured-data-escaping.md)).

### What the pages show

- **Home:** a hero with a photo, two entry tiles, course cards (distance, status with an icon and text, start time with the zone, time limit) and a key-dates band. Every page ends with a footer that holds the demo notice.
- **Schedule:** one labelled region for each race day, with local times and the zone, links to courses, and "Time to be announced" for sessions without a time.
- **Courses:** the same cards under a compact hero.
- **Course:** a breadcrumb, the title, status and distance, the description, a facts list (places, start time, time limit, ages, swim buoy, timing), a note explaining `OTL` with the time limit, the course map and the sessions of the course.
- **Start lists, results and photo credits:** see [results and start lists](results-and-start-lists.md) and [photos](images.md).

The header has five links (Home, Courses, Schedule, Start lists, Results), and the links wrap instead of turning into a menu: English fits one row from 800 px, and Turkish wraps to two. At the right end are "TR" and "EN" and three icon theme buttons ([decision 0014](decisions/0014-theme-icon-toggles-without-a-system-option.md)). The language switch keeps the visitor on the same page.

## How to run and try it

```bash
npm install
npm run build -w @lagoon/web
JWT_SECRET=fake-local-secret-fake-local-secret TEST_CONTROLS=1 NOW=2027-05-30T09:30:00+03:00 npm run start -w @lagoon/api     # port 4000
(cd apps/web && SITE_URL=https://lagoon.example npx next start -p 3000)
```

- Open `http://localhost:3000/en` and `/tr`, then `/en/schedule`, `/en/courses`, `/en/courses/6km` and `/tr/courses/3km`. `/en/courses/nope` shows the 404 page.
- With that clock, three courses are finished, the 6 km is in progress and the kids' swim is upcoming. Leave out `TEST_CONTROLS` and `NOW` to use the real time (all courses are then upcoming until the event).
- **Loading skeleton:** add `TEST_API_DELAY_MS=3000` to the API line and open `/en/courses` or `/en/schedule`. The page title and a skeleton appear at once, and the data arrives about 3 s later. A course page shows nothing for about 3 s, because it waits for the course before sending anything, and then streams its sessions behind a skeleton.
- **Error page:** stop the API and reload any page. After you start it again, "Try again" brings the content back.
- **SEO:** open `/robots.txt` and `/sitemap.xml`, and view the source of `/tr/courses/6km`. Start the web app with `ALLOW_INDEXING=1` and `SITE_URL` (indexing needs it) to see the robots rules change.
- `npm run dev` starts the API, the site and the CMS together, with the real clock.

Settings: the API reads `HOST`, `PORT` and, with `TEST_CONTROLS=1`, `NOW` and `TEST_API_DELAY_MS` ([decision 0017](decisions/0017-test-controls-behind-test-controls-1.md)). The site reads `API_URL` (default `http://localhost:4000`), `SITE_URL` and `ALLOW_INDEXING`.

## How it is tested and what the measured results are

The numbers for the whole project (test files, tests, coverage, the browser suite and the commands that produce them) are in [testing](testing.md#measured-results), measured on 2026-10-12 on Node 24.13.0 (ICU 77.1, CLDR 47.0, time zone data 2025b, from `process.versions`).

- **Unit and component tests.** The domain (localized text, event rules, zoned times including clock changes and a 30-minute zone, course status in all three states), the procedures, the API settings (`NOW`, delay, `TEST_CONTROLS`, one-line messages), the formatting, each section component with real messages in both languages, the page trees and their metadata, JSON-LD escaping, the sitemap and robots builders, the focus handling and the contrast of every colour pair.
- **Browser tests.** Each page in both languages, axe scans of every page (also in the light, dark and high-contrast themes, with no violations allowed), titles, canonical and alternate addresses, Open Graph tags, structured data (and that no script text contains `<`), `robots.txt` with indexing off and on, the sitemap, the 404, the error page and retry with the API stopped and started, the loading skeletons, the header with five links at 360, 640, 800 and 1280 px, the language and theme switches, the 32 px controls with their 44 px hit areas (measured from the computed box, with hit tests at its corners), and that no page logs a console error or a hydration warning. The results, start list, course map and photo tests are described in [results and start lists](results-and-start-lists.md#how-it-is-tested), [course maps](course-maps.md#tests) and [photos](images.md#measured-legibility).
- **Do the tests fail?** Real defects were caught while building: the hit area of the theme buttons measured 42 px, not 44 px, until the extension was changed from 6 px to 7 px; a 2 px overlap between the switches and the navigation links at 360 px failed a test before the row spacing was fixed; and an image cache kept serving an old photo crop, which only a look at the page showed ([decision 0028](decisions/0028-stale-optimised-images-after-a-replacement.md)).

## Limitations and known gaps

- There are no Info or News pages and no "Now and next" strip.
- The data is in a SQLite database and the seed is synthetic. The editor has two mutations, one for entrants and one for results. The CMS cannot change a course, a session or a key date.
- On the 404 page for an unknown course the navigation still marks "Courses" as current in the server-sent HTML, and clears it after hydration.
- The theme buttons are not handled for forced-colours mode, where a pressed button differs from an unpressed one only by `aria-pressed`. This was not checked in a browser.
- The 44 px hit area of the theme buttons and language links is an invisible extension measured in pixels, while the size and gap are in `rem`. Below a 16 px root font size the area shrinks under 44 px.
- A visitor cannot choose the "system" theme explicitly, and the first paint of a stored theme depends on the cookie ([decision 0014](decisions/0014-theme-icon-toggles-without-a-system-option.md)).
- The one-hour window that ends the "in progress" state of the relay and the kids' swim is a convention. "Finished" does not mean results are published.
- The sitemap makes its own API call, `cache()` does not share it, and the sitemap fails if the API is down. A bad `SITE_URL` fails every page at request time.
- Turkish unit abbreviations ("sa", "dk") have no expansion for screen readers, and there is no manual screen-reader pass.
- Some visitor-facing text still comes from `Intl` and can differ slightly between Node builds: the weekday and date joiners in `formatMoment` and `formatDay` (for example a comma after the weekday, or "at" before the time), and the space between a number and its unit in `formatDistance`. The tests that read this text check parts of it, or normalize it, and the date ranges no longer use `Intl` range patterns. Time zone offsets and clock changes use the time zone data of the Node build, so a build with older data could disagree for zones that changed recently.
- The pages do not update while open, and the course status label is fixed at the time of the request.
- The browser tests cover Chromium only.

## Related diagrams and decisions

- Diagrams: [public pages data flow](diagrams/public-pages-data-flow.md), [public pages SEO flow](diagrams/public-pages-seo-flow.md), [three-tier request flow](diagrams/three-tier-request-flow.md).
- Decisions: [0014 theme icon toggles](decisions/0014-theme-icon-toggles-without-a-system-option.md), [0015 bilingual content](decisions/0015-bilingual-content-as-a-tr-en-object.md), [0016 event record](decisions/0016-event-record-with-key-dates-and-zoned-times.md), [0017 test controls](decisions/0017-test-controls-behind-test-controls-1.md), [0018 indexing flag and SITE_URL](decisions/0018-indexing-flag-and-site-url.md), [0019 structured data escaping](decisions/0019-structured-data-escaping.md), [0020 one API call per request](decisions/0020-one-api-call-per-request.md), [0021 course status from a server-side clock](decisions/0021-course-status-from-a-server-side-clock.md).
- Related documents: [results and start lists](results-and-start-lists.md), [course maps](course-maps.md), [photos](images.md), [server rendering](server-rendering.md).
- Earlier foundations: [UI foundation](ui-foundation.md), [tRPC in this project](trpc.md), [domain model](domain-model.md).
