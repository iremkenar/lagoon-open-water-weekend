# 0034: Hand-written service worker, registered in production only

- Status: accepted
- Date: 2026-10-14

## Context
The public site must be installable and must show the schedule, courses, start lists and the last results offline. Two caching strategies are enough for that. Next 16.4.0 builds a manifest from `app/manifest.ts` but does not build a worker, and a worker that caches static files behaves badly in `next dev`, where chunks change on every edit.

## Options considered
1. A worker library (Serwist or Workbox) with a Next plugin. Not chosen: Next 16 and Turbopack support was not verified for Serwist, and the plugin and its build step would be more to explain than the two strategies it provides.
2. The experimental `useOffline` option in Next. Not chosen: it keeps failed navigations pending and retries them, it does not store pages for later.
3. A hand-written `public/sw.js` registered in every mode. Not chosen: in development it would serve stale code and unstyled pages.
4. A hand-written `public/sw.js`, registered in production only. Chosen.

## Decision
Write the worker by hand as one plain script, test it by loading the real file in a Node `vm` context, and register it only when `NODE_ENV` is `production`. `npm run demo` builds the site and runs it with `next start` so the worker is active in the demo. Pages use network-first, not stale-while-revalidate, so an online visitor never sees an old publish state.

## Consequences
- Good: no dependency, one file to read, and the tests run the shipped file.
- Good: development is unaffected.
- Bad: cache versions are bumped by hand, and the demo needs a build at its first start and has no hot reload for the site.
- Bad: the worker does not handle the data requests of in-page navigation, so in-page links are unreliable offline ([offline use](../pwa.md)).

## Links
- [Offline use and installation](../pwa.md), [`sw.js`](../../apps/web/public/sw.js)
