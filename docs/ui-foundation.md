# UI foundation

This document describes the shared design foundation of the public site and the CMS. It grows with the slice; the sections below cover what exists so far.

## Design tokens and themes

Colours are CSS variables defined in `packages/ui/src/tokens.css` for three themes: light, dark and high contrast. Without a stored choice, the browser's `prefers-color-scheme` and `prefers-contrast` settings select the theme.

Every text and background pair in use is listed in `packages/ui/src/tokens/contrast-pairs.ts` and checked by tests against WCAG contrast ratios: 4.5:1 for text and 3:1 for interface parts in light and dark, and 7:1 for everything in high contrast. Yellow is used as a fill behind anthracite text, or as text on dark surfaces only.

The focus ring is checked at 3:1 against every surface it can sit on. A ring cannot be checked against a yellow fill reliably: a mid grey reaches 3:1 against both anthracite and yellow with almost no margin. Focus styles therefore leave a gap of surface colour between the ring and the element.

## Locale routing

The site is available in Turkish (`/tr`) and English (`/en`). The URL is the source of truth for the language of a page.

- A request to `/` is redirected once, using the browser's `Accept-Language` header and its quality values: Turkish if the visitor prefers it, English otherwise.
- Paths that already carry a locale are never redirected, whatever the browser prefers.
- The `lang` attribute of `<html>` is set from the locale of the route.
- Visitor-facing text lives in `apps/web/messages/en.json` and `tr.json`. A test requires identical keys, no empty values and no untranslated copy, and the English file types the message keys at compile time.
- The routing library's own locale cookie is switched off, so language never depends on stored state.

## Preference cookies

The site sets a cookie only after a visitor makes a choice, and only to remember that choice.

| Cookie | Set when | Holds | Purpose |
| --- | --- | --- | --- |
| Theme cookie | The visitor uses the theme switch | `light`, `dark` or `high-contrast` | Render the chosen theme on the server without a flash |
| Locale cookie | Never | Nothing | The language is read from the URL only |

Choosing the system setting again removes the theme cookie. No tracking or analytics cookies are used, so no consent banner is needed.
