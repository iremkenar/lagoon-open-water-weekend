# Titles, addresses, structured data, the sitemap and robots.txt are built from the same settings and API data

```mermaid
flowchart LR
    env["SITE_URL and ALLOW_INDEXING"] --> site["readSite (lib/site.ts)"]
    msgs["Message files: titles and descriptions"] --> meta
    api["API: event.get, courses.list, courses.byId"] -->|"course title and description (courses.byId)"| meta
    api -->|"course ids (courses.list)"| sitemap
    api -->|"event and courses"| ld["Structured data builders"]
    site --> meta["pageMetadata: title, canonical, hreflang, Open Graph, robots meta"]
    site --> robots["robots.txt"]
    site --> sitemap["sitemap.xml"]
    site --> ld
    meta --> head["generateMetadata: page head"]
    ld --> esc["serializeJsonLd escapes the character <"]
    esc --> script["script of type application/ld+json in the page body"]
    robots --> rules["Disallow everything unless ALLOW_INDEXING is 1"]
```

Every address comes from `SITE_URL`, never from the request, and indexing stays off unless `ALLOW_INDEXING` is `1`: `robots.txt` then disallows everything and the head of each page carries `noindex, nofollow`. With indexing on, a page carries no robots tag, and a not-found or error page carries a single `noindex`. Course titles and descriptions come from the API, page titles from the message files, and the structured data is escaped before it is written into the page.

Source files:

- [`apps/web/src/lib/site.ts`](../../apps/web/src/lib/site.ts), [`metadata.ts`](../../apps/web/src/lib/metadata.ts), [`page-metadata.ts`](../../apps/web/src/lib/page-metadata.ts): settings and page metadata
- [`apps/web/src/app/robots.ts`](../../apps/web/src/app/robots.ts), [`sitemap.ts`](../../apps/web/src/app/sitemap.ts), with the builders in [`lib/robots.ts`](../../apps/web/src/lib/robots.ts) and [`lib/sitemap.ts`](../../apps/web/src/lib/sitemap.ts)
- [`apps/web/src/lib/structured-data.ts`](../../apps/web/src/lib/structured-data.ts), [`json-ld.ts`](../../apps/web/src/lib/json-ld.ts), [`components/JsonLd.tsx`](../../apps/web/src/components/JsonLd.tsx): structured data and its escaping
