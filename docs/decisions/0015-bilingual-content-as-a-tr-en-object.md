# 0015: Bilingual content as a { tr, en } object returned by the API

- Status: accepted
- Date: 2026-10-11

## Context
The public site is in Turkish and English, and course names, course descriptions, places and schedule titles are content that organizers will edit, not interface text. The pages needed both languages for each of these fields from the typed API.

## Options considered
1. A `{ tr, en }` object on each text field, both languages required and non-empty. Chosen: it is one shape, typed end to end, and a missing translation cannot exist.
2. A separate translations table keyed by locale. Rejected: it adds joins and a "missing translation" state, for two fixed languages.
3. The API takes a locale and returns one string. Rejected: responses differ per locale, and the CMS needs both languages to edit.
4. Domain content in the message files. Rejected: organizers edit this content in the CMS, and message files are code.

## Decision
`localizedTextSchema` requires `tr` and `en`, trimmed and non-empty. It is used for the course `title`, `description`, `startLocation` and `finishLocation`, and for the session `title` and `location`. The API returns both languages, and the page picks one with `pickLocalized`. Interface text (buttons, labels, status words, time-zone names) stays in `apps/web/messages/`.

## Consequences
- Good: the type is inferred from the router, so a page cannot read a field in a language that does not exist.
- Good: one response serves both locales and the CMS.
- Bad: every response carries both languages, so it is larger than needed for one page.
- Bad: a third language needs a schema change and a data change for every field.
- Bad: nothing checks the quality of a translation, only that the text is not empty. Tests check that the course descriptions differ between languages.

## Links
- [`localized.ts`](../../packages/router/src/domain/localized.ts), [`courses.ts`](../../packages/router/src/domain/courses.ts), [`schemas.ts`](../../packages/router/src/domain/schemas.ts)
- Commits `f08bf6e`, `7117af1`, `15e0fc8`
