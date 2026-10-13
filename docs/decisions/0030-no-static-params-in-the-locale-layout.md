# 0030: No generateStaticParams in the locale layout

- Status: accepted
- Date: 2026-10-13

## Context
The locale layout exported `generateStaticParams` for the two languages, which suggests that the pages are built ahead of time. Since the layout reads the theme cookie ([0009](0009-theme-preference-cookie-and-dynamic-rendering.md)), every page is rendered on demand. The question was whether the function still did anything.

## Options considered
1. Keep it as a hint that the languages are a closed set. Rejected: the languages are already a closed set in `routing.ts` and in the `hasLocale` check, and the function suggested prerendering that does not happen.
2. Remove it. Chosen.

## Decision
Remove `generateStaticParams` from the layout. The check was a production build of `apps/web` with Next.js 16.4.0, before and after the removal: the route table was identical, with every page marked as rendered on demand and only `/_not-found` static. No `.html` file of a page was written, and the prerender manifest listed only the framework's own shells. `setRequestLocale` stays, because it is a documented part of next-intl's server setup and costs nothing in a dynamic page.

## Consequences
- Good: the code no longer suggests static rendering, and [server rendering](../server-rendering.md) records the build check.
- Bad: if the theme cookie is replaced by a script and static rendering returns, the function has to be written again.
- Not verified: behaviour on a host with an edge cache. The check covers the local production build only.

## Links
- [`layout.tsx`](../../apps/web/src/app/[locale]/layout.tsx), [`server-rendering.md`](../server-rendering.md)
