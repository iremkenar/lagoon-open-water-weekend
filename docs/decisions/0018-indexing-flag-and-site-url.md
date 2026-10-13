# 0018: The indexing flag and SITE_URL

- Status: accepted
- Date: 2026-10-11

## Context
Pages need canonical addresses, language alternates and a sitemap, and the demo should not be indexed by accident. Addresses must not depend on how a request reached the server.

## Options considered
1. A `SITE_URL` setting for the public address, and an `ALLOW_INDEXING` flag that is off by default. Chosen.
2. Build addresses from the request host. Rejected: the host header can be set by a caller and is often wrong behind a proxy.
3. Allow indexing by default. Rejected: a demo with synthetic data should stay out of search results unless someone chooses otherwise.
4. Decide from `NODE_ENV`. Rejected: production builds run for the tests too.

## Decision
`SITE_URL` must be an `http` or `https` origin with no path, query, fragment or credentials. It defaults to `http://localhost:3000`. `ALLOW_INDEXING` is `1` to allow, empty or `0` to refuse, and anything else is an error. With indexing on and no `SITE_URL`, the app refuses to build addresses. Indexing off gives `Disallow: /` in `robots.txt` with no sitemap line, and `noindex, nofollow` in the page metadata (see the amendment below). Canonical addresses, alternates and the sitemap use `SITE_URL` only.

## Consequences
- Good: indexing is a deliberate act, and a public deployment cannot publish localhost addresses.
- Good: alternates list `tr`, `en` and an `x-default` that points at English.
- Bad: a bad value fails every page at request time, not at start-up.
- Bad: the sitemap alternates have no `x-default`, which the page links have.
- Bad: while indexing is off, `robots.txt` blocks crawlers from reading the `noindex` meta tag, so the two are belt and braces.

## Amendment, 2026-10-13
The robots meta tag no longer comes from the layout. Next.js adds its own `noindex` to every not-found and error response, outside the metadata, so the layout tag produced a second tag on an unknown course. Now each page's metadata (`pageMetadata`) sets `noindex, nofollow` while indexing is off and sets no robots tag while indexing is on, since the default is to index. A not-found page or an error page is never indexable, whatever the flag says: Next.js's `noindex` covers a not-found page, a page that fails before its shell is sent, and the global not-found page, and the error component adds `noindex` itself when indexing is on. Each page therefore carries at most one robots tag. [Server rendering](../server-rendering.md) lists the tag and the status of each case, including a gap for pages that stream.

## Links
- [`site.ts`](../../apps/web/src/lib/site.ts), [`metadata.ts`](../../apps/web/src/lib/metadata.ts), [`robots.ts`](../../apps/web/src/lib/robots.ts), [`sitemap.ts`](../../apps/web/src/lib/sitemap.ts)
- Commits `346e2c2`, `b7b2bfb`, `a12fb7d`
