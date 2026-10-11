# 0010: The experimental global not-found page

- Status: accepted, to be revisited when the feature is stable
- Date: 2026-10-11

## Context

The web app's root layout is `app/[locale]/layout.tsx`, which renders `<html lang>`. An unknown path such as `/en/foo` must answer 404 with a document that has a `lang` attribute, a title and one `h1`. On Next.js 16.4.0 with this layout, a `notFound()` response came back as `<html id="__next_error__">` with no `lang`, and the not-found markup was only rendered on the client.

## Options considered

1. A catch-all route `app/[locale]/[...rest]/page.tsx` that calls `notFound()`, with `app/[locale]/not-found.tsx`. Rejected: unit tests passed, but a request against a production build returned the error shell without `lang`.
2. A pass-through `app/layout.tsx` plus `app/not-found.tsx` with its own `<html lang="en">`. Rejected: the dynamic routes still returned the same error shell.
3. `experimental.globalNotFound` with `app/global-not-found.tsx`. Chosen: the Next.js documentation names this case, a root layout in a top-level dynamic segment, and the page renders its own complete document.
4. Accept the default error shell. Rejected: no `lang`, and no server-rendered content.

## Decision

Set `experimental: { globalNotFound: true }` in `apps/web/next.config.ts` and add `app/global-not-found.tsx`. The page is `lang="en"` and shows the message in both languages, each in a section with its own `lang`, because the locale of an unknown path is not available there. It exports a title in both languages, has one `h1` (English) and an `h2` for the Turkish heading, and imports the shared stylesheet.

## Consequences

- Good: `/en/nope`, `/tr/nope` and `/de` (which redirects to `/en/de`) answer 404 with `lang`, a title, one `h1` and one `h2`, checked end to end.
- Bad: the flag is experimental and its behaviour may change in a Next.js release. A configuration test fails if the flag is removed.
- Bad: visitors on `/tr/foo` see English first, and the page cannot read the locale.
- Bad: paths excluded by the proxy matcher, such as `/xx.png`, still get the default error shell.

## Links

- [`apps/web/next.config.ts`](../../apps/web/next.config.ts), [`apps/web/src/app/global-not-found.tsx`](../../apps/web/src/app/global-not-found.tsx)
- Commits `8518efb`, `0204007`, `9c1218a`, `f458cdb`
