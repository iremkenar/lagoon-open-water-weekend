# Offline use and installation

## Overview

The public site can be installed as an app and keeps working without a connection for the pages a visitor has opened and for the list pages that are saved when the worker installs. The goal is that a visitor on a beach with a weak signal can still read the schedule, the courses, the start lists and the last results they saw. This is a demo of the technique, not a promise that every page is current: an offline page is a saved copy.

## What it is made of

| Part | File | Job |
| --- | --- | --- |
| Manifest | [`manifest.ts`](../apps/web/src/app/manifest.ts) | Name, start URL (`/en`), standalone display, theme colours and two icons. Next serves it at `/manifest.webmanifest` and links it from every page |
| Icons | [`public/icons/`](../apps/web/public/icons) | 192 and 512 pixel PNGs. There is no maskable icon |
| Service worker | [`public/sw.js`](../apps/web/public/sw.js) | Two caching strategies, pre-caching on install, cleanup of old caches. One plain script of about 100 lines, no dependency |
| Registration | [`ServiceWorkerRegistration.tsx`](../apps/web/src/components/ServiceWorkerRegistration.tsx), [`register-worker.ts`](../apps/web/src/lib/register-worker.ts) | Registers `/sw.js` for the whole site in production only |
| Offline banner | [`OfflineBanner.tsx`](../apps/web/src/components/OfflineBanner.tsx), [`online-status.ts`](../apps/web/src/lib/online-status.ts) | Shows a line while the browser reports no connection |

## What is cached, and how

| Request | Strategy | Notes |
| --- | --- | --- |
| `/_next/static/*`, `/_next/image*`, `/images/*`, `/icons/*` | Cache-first | Hashed build files, which change name when their content changes, plus the photos and icons, which keep their names. Fetched once, then served from the cache until the cache version is raised by hand; old build files are not removed within a version. Only responses with status 200 are stored |
| Page navigations under `/en` and `/tr` | Network-first | The network answer is used and saved. If the network fails, or takes longer than 3 seconds and a saved copy exists, the saved copy is served. A response with an error status is returned as it is, even if a saved copy exists. Pages are saved without delaying the response. With no copy the worker answers with a small bilingual notice and status 503 |
| Anything else | Not handled | Non-GET requests, `Range` requests, requests to another origin (the API and the WebSocket server), requests that are not navigations (the data requests of in-page navigation) and `ws:` or `wss:` addresses |

On install the worker saves the five list pages of each locale (home, courses, schedule, start lists, results), ten pages in all, so their HTML is available offline after a first visit even if they were never opened. Their scripts, styles and images are saved only once a page controlled by the worker loads them, so a second page load is needed before they show fully styled offline. Course pages and any other page are saved when visited. The saved key is the full address, so a query string creates its own entry. Error responses and redirects are never saved. Cache names carry a version (`static-v1`, `pages-v1`); a worker with a new version deletes the caches of the old one when it activates.

Network-first was chosen for pages instead of stale-while-revalidate. With stale-while-revalidate the visitor would see the previous copy first even when online, and the start lists and results change at fixed moments, so an old answer would be wrong while a correct one is available.

The browser never calls the API. The pages are rendered on the server, which calls the API, so what is saved offline is the rendered page, in the language of its address.

## Locales and the language switch

The language is part of the address (`/en/schedule`, `/tr/schedule`) and there is no language cookie. Each address is saved separately, so two languages never mix. The language switch is an ordinary link to the same page under the other prefix, so offline it works for a page that was saved in that language (the list pages of both languages are saved on install) and shows the offline notice for one that was not.

## The publish gate and saved copies

Start lists and results depend on the API clock: before the publish moment a page says that a list "will be published on" a date. Online, network-first always asks the server, so the gate is correct. Offline, the visitor gets the last copy that was saved, which may still say "will be published" after that moment has passed, or may show results from before an update. The worker never decides anything about publication; it replays what the server rendered earlier. The banner says so in both languages: the pages are saved copies and may be out of date, and a start list may still say it will be published when it already has been.

## In-page links offline

A link inside the site is followed by Next as an in-page navigation, which fetches data rather than a page. The worker does not handle those requests. Measured in Chromium with the connection switched off after the worker took control: following the Courses and Start lists links from the home page worked, following Schedule showed the route error panel and following Results showed Next's own error page. A link to a course page that was never opened ended in the offline notice, because Next fell back to a full page load. The reliable way offline is a full page load (typing the address or reloading), and that is what the browser test uses. Caching the data requests of in-page navigation is left for later.

## The WebSocket

A service worker's fetch handler does not receive WebSocket connections, and the worker also ignores any other origin and any non-GET request, so the live demo race on the results page is not intercepted or saved. Offline, the demo race cannot connect because its data is never saved; the saved results table is unaffected. What the page shows in that case was not checked. A browser test starts the race with the worker in control, checks that frames arrive and that nothing under `/live/` is in any cache.

## Development and production

The worker is registered only when `NODE_ENV` is `production`. In `next dev` the chunks change on every edit and a cache-first worker would serve stale code; the development stylesheet also arrives through script, so an offline page would be unstyled. `npm run demo` therefore builds the site once and runs it with `next start`, while the API and the CMS stay in development mode. The first start takes longer because of the build. The Playwright tests also run against `next start`; the existing projects block service workers so that saved pages cannot affect them, and one `pwa` project allows them.

## Try it

1. Run `npm run demo` and open http://localhost:3000/en. Browsers treat `localhost` as a secure origin, so no hosting is needed.
2. Open the schedule, a course and the results once.
3. In DevTools, Application, Manifest shows the name and icons and the install check; Service Workers shows the worker as activated; Cache Storage lists `static-v1` and `pages-v1`. The address bar offers installation.
4. Switch the Network panel to Offline. The banner appears. Reload a page you opened: it renders from the cache.
5. Switch back to online. The banner disappears.

![The browser's manifest panel for the site, showing the app name, start URL, display mode and the two icons](media/pwa-manifest.png)

The manifest panel in the browser's developer tools.

## Header check

Measured on 2026-10-14 against `next start` on port 3000, with `curl -D -` and no redirect following:

| Address | Status | `Content-Type` | `Cache-Control` |
| --- | --- | --- | --- |
| `/sw.js` | 200 | `application/javascript; charset=UTF-8` | `public, max-age=0` (with an `ETag`) |
| `/manifest.webmanifest` | 200 | `application/manifest+json` | `public, max-age=0, must-revalidate` |
| `/icons/icon-192.png` | 200 | `image/png` | `public, max-age=0` (with an `ETag`) |

Neither the worker nor the manifest is redirected by the locale proxy, and the page head contains `<link rel="manifest" href="/manifest.webmanifest">`. A zero `max-age` means the browser revalidates the worker on each load; registration also sets `updateViaCache: 'none'`. No header or proxy change was needed. The public site sends no content security policy; the CMS does, and is not part of this piece.

## Background sync

Not included. The public site only reads data, so there is nothing to upload when the connection returns. Background sync would fit a marshal's offline checkpoint entries, which belong to the CMS. It would need a write path with a queue in IndexedDB, a `sync` handler in the worker, an API endpoint that accepts late entries and a fallback for browsers without the Background Sync API (not verified here which browsers lack it). It is left out of this piece.

## Library choice

The worker is written by hand ([decision 0034](decisions/0034-hand-written-service-worker-registered-in-production-only.md)). Serwist is the alternative that was not chosen: it was not used because its support for Next 16 and Turbopack was not verified, and for two strategies and a version constant a build plugin would add more to explain than it removes.

## Tests

- Node: the manifest and its icon files; the worker file itself, loaded into a Node `vm` context with a fake cache and a fake `fetch` (request classification, both strategies, the timeout, install, activate); the online status subscription; the registration rules.
- jsdom: the banner appears on the `offline` event and goes away on `online`.
- Playwright (`pwa` project, three tests): a visited page opens offline with the banner, which goes away when the connection returns; a fresh visit works and, after a second load, a page that was never opened is available offline; the live race socket is untouched ([testing](testing.md)).
- The worker file is part of the coverage measure.

## Limitations

- Chromium only. Safari and Firefox, and the install prompt in each, were not tried.
- Offline mode was simulated with the browser's network switch in the tests, not on a real device without a signal.
- In-page links are unreliable offline (see above).
- A page is available offline only if it was opened, or is one of the ten list pages.
- The banner follows the browser's online flag, which does not detect a weak or captive connection. On such a connection the 3 second fallback serves a saved copy with no banner.
- The manifest starts the installed app at `/en`, so a Turkish visitor opens the English site first.
- The banner has no styling of its own; its contrast in the dark and high-contrast themes was not checked.
- The saved copy of a page can be out of date, including the publish gate.
- The static cache is not pruned within a version: files that were saved stay until the cache name changes with a new version.
- No maskable icon, no push notifications and no background sync.
