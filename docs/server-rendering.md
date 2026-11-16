# Server rendering and what runs in the browser

## Overview

The public site renders its pages on the server and sends HTML, and almost everything on a page is server markup that never runs again in the browser. A small set of client components handles what needs the browser: the theme and language switches, the navigation state and the error pages. This document lists which is which, how pages stream and fail, and how the code keeps the first browser render equal to the server HTML.

## What the server renders

All pages and data sections are server components. They read data from the API through a typed client that exists only on the server ([`lib/trpc.ts`](../apps/web/src/lib/trpc.ts) imports `server-only`), so the browser never calls the API.

| Area | Files |
| --- | --- |
| Pages | [`app/[locale]/`](../apps/web/src/app/%5Blocale%5D): home, schedule, courses, a course, start lists, results, photo credits |
| Data sections | [`CourseCards`](../apps/web/src/components/CourseCards.tsx), [`KeyDatesSection`](../apps/web/src/components/KeyDatesSection.tsx), [`ScheduleSection`](../apps/web/src/components/ScheduleSection.tsx), [`CourseDetails`](../apps/web/src/components/CourseDetails.tsx), [`CourseSessions`](../apps/web/src/components/CourseSessions.tsx), [`CourseSections`](../apps/web/src/components/CourseSections.tsx), [`CourseResults`](../apps/web/src/components/CourseResults.tsx), [`CourseStartList`](../apps/web/src/components/CourseStartList.tsx) |
| Course maps and photos | [`CourseMap`](../apps/web/src/components/maps/CourseMap.tsx), [`PhotoBackground`](../apps/web/src/components/PhotoBackground.tsx), [`PhotoCredits`](../apps/web/src/components/PhotoCredits.tsx) |
| Shared components | [`packages/ui`](../packages/ui/src/components): cards, badges, tables, hero, footer, skeleton |
| Locale routing | [`proxy.ts`](../apps/web/src/proxy.ts) negotiates `/tr` or `/en`, and the layout sets `lang` ([decision 0008](decisions/0008-locale-routing-with-next-intl.md)) |

The maps and photos are plain server markup too: an inline SVG and `<img>` elements, with no script.

## What runs in the browser

These files start with `'use client'`:

| File | Why it needs the browser |
| --- | --- |
| [`ThemeSwitch.tsx`](../packages/ui/src/components/ThemeSwitch.tsx) | Buttons that change `data-theme` and write the theme cookie |
| [`PathLanguageSwitch.tsx`](../apps/web/src/components/PathLanguageSwitch.tsx) | Reads the current path with `usePathname` to link to the same page in the other language |
| [`SiteNav.tsx`](../apps/web/src/components/SiteNav.tsx) | Marks the current page from `usePathname` |
| [`NavState.tsx`](../apps/web/src/components/NavState.tsx) | A small context that clears the current-page mark on the 404 page |
| [`RouteError.tsx`](../apps/web/src/components/RouteError.tsx), the `error.tsx` files, [`ErrorPanel.tsx`](../packages/ui/src/components/ErrorPanel.tsx) | Next.js error boundaries must be client components; the retry button calls the `retry` function that Next.js passes to the error component, which refreshes the route and resets the boundary in one transition |

The layout passes client code only the `error` messages, not the whole message file.

## Streaming and loading states

The page shell (header, title, text) is sent first, and each data section is an async server component inside a `Suspense` boundary with a `Skeleton` fallback. The home page streams the course cards and the key dates separately, and the results and start list pages stream each course on its own. A course page awaits the course itself before sending anything, because an unknown course must answer 404 before the first byte; it streams the sessions behind a skeleton. `TEST_API_DELAY_MS` makes the loading state visible ([public pages](public-pages.md#how-to-run-and-try-it)).

## Errors

If the API fails, the route's `error.tsx` replaces the page content under the layout with a bilingual error page and a retry button, with no technical text. The course page answers 500 because nothing was sent yet; the other pages keep status 200 because their shell was already sent (see the table below for the robots tags) ([data flow](diagrams/public-pages-data-flow.md)). An unknown course or locale shows the localized not-found page.

## Rendering on every request

The layout reads the theme cookie to put `data-theme` on the `<html>` element, which makes every page dynamic, so pages are rendered per request and static rendering is not possible with this design ([decision 0009](decisions/0009-theme-preference-cookie-and-dynamic-rendering.md)). The cost is accepted so that the first paint already has the visitor's theme.

### Build check, 2026-10-13

`npm run build -w @lagoon/web` with Next.js 16.4.6 lists every page, `robots.txt` and `sitemap.xml` as rendered on demand. Only `/_not-found`, the shell for the global not-found page, is static, and no page has a prerendered `.html` file. Removing `generateStaticParams` from the layout left the route table unchanged ([decision 0030](decisions/0030-no-static-params-in-the-locale-layout.md)). This covers the local production build only.

## Status codes and robots tags

Next.js adds its own `<meta name="robots" content="noindex">` to every not-found response and to every response with a status above 400. It does this outside the metadata, so a page that also sets robots in its metadata would carry two tags. For that reason the layout sets no robots tag, and a page sets one only while indexing is off ([decision 0018](decisions/0018-indexing-flag-and-site-url.md)). The table shows the result, measured on a production build on 2026-10-13 and checked by browser tests ([`seo.spec.ts`](../e2e/seo.spec.ts), [`without-api.spec.ts`](../e2e/without-api.spec.ts)).

| Page | Status | Robots tag, indexing on | Robots tag, indexing off |
| --- | --- | --- | --- |
| A page with data | 200 | none, so it is indexable | `noindex, nofollow` |
| Unknown course | 404, because the course is fetched before the first byte | `noindex` from Next.js | `noindex` from Next.js |
| Unknown path under a language | 404 | `noindex` from Next.js | `noindex` from Next.js |
| A path with a dot, and a path with no language (after a redirect to `/en/...`) | 404 | `noindex` from Next.js | `noindex` from Next.js |
| Course page while the API is down | 500, because the course is fetched before the first byte | `noindex` from Next.js | `noindex` from Next.js |
| Any other page while the API is down | 200, because the shell was already sent | `noindex` from the error component, after hydration | `noindex, nofollow` from the page metadata |

The last row is a known gap. Those pages stream, so the status line is sent before the API call fails, and 200 is the only status they can honestly return. With indexing on, the server HTML of such a page is the shell with its loading skeleton and has no robots tag. The error panel and its `noindex` appear only after the browser has run the page, so a crawler that does not run scripts sees an indexable page with a skeleton. The alternative is to fetch each page's data in `generateMetadata`, as the course page does, which gives a real 500 and Next.js's own `noindex` in the HTML, at the cost of sending nothing until the API has answered.

## How a hydration mismatch arises, and how this code avoids it

React hydrates the server HTML by rendering the same tree in the browser and attaching to it. If the first browser render produces different output than the server did, React reports a hydration mismatch. The usual causes are values that differ between server and browser: the current time, a random number, `window` or `localStorage`, and the browser's own language or time zone.

This code avoids them in four ways, and a browser test checks that no page logs a console error or a hydration warning in either language ([`console.spec.ts`](../e2e/console.spec.ts)):

- The theme is read on the server from the cookie and passed to `ThemeSwitch` as its initial state, so the first browser render equals the server render. The document changes only in a click handler.
- Times, dates and numbers are formatted on the server with the event zone and the language from the URL, never with the browser's settings ([`lib/format.ts`](../apps/web/src/lib/format.ts)).
- The course status, the start list gate and the results gate come from the API clock, not from the browser's clock.
- The current-page mark comes from `usePathname`, which is the same on the server and in the browser. The one deliberate difference is the 404 page: `NotFoundMarker` clears the mark in an effect, after hydration, so the server HTML still marks "Courses" there ([public pages](public-pages.md#limitations-and-known-gaps)).

## Limitations

- Every page needs the API at request time. There is no static or cached rendering.
- Pages do not update while open; the status labels and the gates are fixed at the time of the request.
- There is no demonstration page for this; the files above are the reference.

## Related

[Public data pages](public-pages.md), [architecture](architecture.md), decisions [0008](decisions/0008-locale-routing-with-next-intl.md), [0009](decisions/0009-theme-preference-cookie-and-dynamic-rendering.md), [0010](decisions/0010-experimental-global-not-found.md) and [0020](decisions/0020-one-api-call-per-request.md).
