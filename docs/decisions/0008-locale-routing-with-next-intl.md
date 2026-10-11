# 0008: Locale routing with next-intl and no locale cookie

- Status: accepted
- Date: 2026-10-11

## Context
The public site must be available in Turkish and English, with the locale in the URL, the `lang` attribute set on every page and visitor-facing text in message files. A locale that depends on stored state would make a URL show different languages to different visitors, and would require a cookie before the visitor has chosen anything. The project uses Next.js 16.4.0, where the `middleware` file convention is renamed `proxy`.

## Options considered
1. `next-intl` 4.14.9 with prefixed routes. Chosen: it supplies locale negotiation, redirects, typed messages and a server API for the App Router, its peer range includes Next.js 16 and React 19, and the Next.js documentation describes the same sub-path approach.
2. A hand-written proxy and a small `t()` over JSON files. Rejected: negotiation by quality value, redirects and message typing would have to be rebuilt and tested here.
3. No prefix, with the locale kept in a cookie. Rejected: one URL would serve two languages, and a cookie would be needed before any choice.
4. Domain-based routing. Rejected: the demo runs on one host.

## Decision
Use `next-intl` with `localePrefix: 'always'`, the locales `tr` and `en`, and `en` as the default. A request to `/` is redirected once from the `Accept-Language` header: Turkish when the visitor prefers it, English otherwise. The library's `NEXT_LOCALE` cookie is turned off with `localeCookie: false`, so the URL is the only source of truth and a stale `NEXT_LOCALE` cookie is ignored. Messages live in `apps/web/messages/en.json` and `tr.json`, and the English file types the keys at compile time.

## Consequences
- Good: every page has one language per URL, `<html lang>` follows the route, and no cookie exists for language.
- Good: tests require identical keys in both files, no empty or untranslated values, every used key to exist and every key to be used.
- Bad: one more runtime dependency, and tests need `next-intl` inlined by Vitest because it imports `next/server` without an extension.
- Bad: `/de` is treated as a path under the default locale, so it redirects to `/en/de` and answers 404.
- Bad: the language switch links to each locale's home page until a current-path helper exists. *(Superseded on 2026-10-11: the switch now keeps the current page; see the note below.)*

## Update, 2026-10-11
The language switch now keeps the visitor on the same page: `PathLanguageSwitch` swaps the locale prefix of the current path, so `/en/courses/3km` links to `/tr/courses/3km`. It is a client component that reads the pathname, and a path without a locale prefix links to the home page of each language. The text above is left as written at the time.

## Links
- [`apps/web/src/i18n/`](../../apps/web/src/i18n), [`apps/web/src/proxy.ts`](../../apps/web/src/proxy.ts), [`apps/web/messages/`](../../apps/web/messages)
- Commits `4a121d7`, `9042008`, `85bdacd`, `6f8f5a7`
