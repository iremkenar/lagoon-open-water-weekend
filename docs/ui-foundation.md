# UI foundation

## Overview

The public site and the CMS share one visual and accessibility foundation, so later pages can be built from tested parts instead of each page deciding its own colours, fonts and language handling. The foundation provides:

- Design tokens as CSS variables, with light, dark and high-contrast themes, used through Tailwind CSS and responsive from 360 px.
- Oswald Bold for headings and Roboto for text, served from the app's own origin.
- Turkish and English routes on the public site, with the locale in the URL, `lang` set on every page and visitor-facing text in message files.
- A small shared package, [`packages/ui`](../packages/ui/src), with a Button, a results table, an icon theme switch, a text language switch, a skip link and the building blocks of the data pages (cards, badges, key dates, a schedule day, a skeleton and an error panel).
- Contrast and accessibility rules that are checked by tests, and browser tests that run against production builds.

The CMS still shows a placeholder home page that proves the foundation. The public site builds its data pages on it ([public pages](public-pages.md)).

![Home page at 1280 px in the light theme](media/home-1280-light.png)

## How it works

| Area | Files |
| --- | --- |
| Tokens and themes | [`tokens.css`](../packages/ui/src/tokens.css), [`theme.css`](../packages/ui/src/theme.css), [`tokens/`](../packages/ui/src/tokens) |
| Fonts | [`fonts.css`](../packages/ui/src/fonts.css) |
| Components | [`components/`](../packages/ui/src/components), [`theme-preference.ts`](../packages/ui/src/theme-preference.ts) |
| Locale routing | [`proxy.ts`](../apps/web/src/proxy.ts), [`i18n/`](../apps/web/src/i18n), [`messages/`](../apps/web/messages) |
| Layouts and pages | [`apps/web/src/app/`](../apps/web/src/app), [`apps/cms/src/app/`](../apps/cms/src/app) |

### Tokens and themes

[`tokens.css`](../packages/ui/src/tokens.css) defines 13 colour tokens (`--lg-color-*`) for each theme, selected by the `data-theme` attribute on `<html>`. The base is anthracite (`#1C1F23`), the accent is warm yellow (`#F2B705`), and the neutrals are white and light grey. Without a `data-theme` attribute, `prefers-color-scheme: dark` and `prefers-contrast: more` select the dark and high-contrast values, and high contrast wins when both apply. The same file defines the type scale (never below 1rem), the touch target size (44 px) and the radius.

[`theme.css`](../packages/ui/src/theme.css) removes Tailwind's default colours and text sizes and maps the tokens with `@theme inline`, so classes such as `bg-surface`, `text-fg` and `text-display` follow the active theme, and `bg-white` produces nothing. It also sets the base styles, a 2 px focus ring with a 2 px gap (a yellow ring cannot be told apart from a yellow fill), and removes animation and smooth scrolling under `prefers-reduced-motion`. Yellow is used as a fill behind anthracite text, or as text on dark surfaces only: the Button and skip link are yellow fills with a border, and `text-accent-on-dark` is the only yellow text class. Every app imports Tailwind, then the tokens, the theme and the fonts in [`globals.css`](../apps/web/src/app/globals.css), with an `@source` entry for `packages/ui`.

### Fonts

[`fonts.css`](../packages/ui/src/fonts.css) imports Oswald 700 and Roboto 400 and 700 from the `@fontsource` packages. Their stylesheets declare a `unicode-range` per subset, so a page downloads only the subsets it needs, and the Turkish letters Ç, Ö, Ü, Ğ, ğ, İ, ı, Ş and ş are covered. The files are bundled and served under `/_next/static/media/`.

### Locale routing

The locales are `tr` and `en` ([`locales.ts`](../apps/web/src/i18n/locales.ts)), with `en` as the default. [`routing.ts`](../apps/web/src/i18n/routing.ts) configures `next-intl` with prefixed routes and its locale cookie turned off. [`proxy.ts`](../apps/web/src/proxy.ts) redirects `/` once, from `Accept-Language` and its quality values: Turkish if preferred, English otherwise. A path that already has a locale is never redirected, and no cookie is set. [`request.ts`](../apps/web/src/i18n/request.ts) loads the messages, and [`global.d.ts`](../apps/web/src/global.d.ts) types the keys from `en.json`.

The layout in [`app/[locale]/layout.tsx`](../apps/web/src/app/%5Blocale%5D/layout.tsx) sets `<html lang>` from the route and renders the skip link, a one-row header with the navigation on the left and the language switch and the theme switch at the right end (wrapping to a second row below 640 px), and the `main` landmark. Unknown paths use [`global-not-found.tsx`](../apps/web/src/app/global-not-found.tsx): a 404 document with `lang="en"`, a title and one `h1`, showing both languages, each in a section with its own `lang`. This uses the experimental `globalNotFound` setting ([decision 0010](decisions/0010-experimental-global-not-found.md)).

### Preference cookie

| Cookie | Set when | Holds | Purpose |
| --- | --- | --- | --- |
| `lagoon-theme` | The visitor presses a theme button | `light`, `dark` or `high-contrast` | Render the chosen theme on the server without a flash |
| Locale cookie | Never | Nothing | The language is read from the URL only |

The theme cookie has `Path=/`, a one-year `Max-Age`, `SameSite=Lax`, and `Secure` on https. It is not `HttpOnly`, because client code writes it. Pressing the pressed theme button again removes the attribute and expires the cookie, which returns the page to the device setting ([decision 0014](decisions/0014-theme-icon-toggles-without-a-system-option.md)). The layouts accept only the three allowed values. No tracking or analytics cookies exist. Reading the cookie on the server makes the pages render per request ([decision 0009](decisions/0009-theme-preference-cookie-and-dynamic-rendering.md)).

### Components

- **Button** has a primary variant (yellow fill, anthracite text and a border) and a secondary one (outlined). Both are at least 44 px high and wide, and default to `type="button"`.
- **ResultsTable** has a visible caption, `scope` on every header, names as row headers, tabular numbers, and a sticky header in a labelled scroll region that takes keyboard focus. Status codes are `<abbr>` elements with a hover title, hidden from assistive technology, next to a visually hidden expansion in the page language, so a screen reader reads the expansion once. Empty cells show a dash that is hidden from assistive technology ([decision 0024](decisions/0024-no-legend-status-codes-explained-in-place.md)). The status handling is a mapped type over `ResultStatus`, so adding a status is a compile error here.
- **ThemeSwitch** is a client component: a native fieldset with a visually hidden legend and three icon-only toggle buttons (Lucide sun, moon and contrast, inline SVG). Each has an `aria-label` with the theme name in the page language, `aria-pressed` and a 2 px focus ring with a 2 px gap. Each button is drawn 32 px square with a 1 px border and an 18 px icon, with a 44 px hit area made by an invisible extension and 12 px spacing ([decision 0014](decisions/0014-theme-icon-toggles-without-a-system-option.md)). No button pressed means the page follows the device setting, and pressing the pressed button clears the choice. It writes `data-theme` and the cookie only in its click handler. The icon shapes are from [Lucide](https://lucide.dev) (ISC licence).
- **LanguageSwitch** is a labelled navigation with one text link per language, shown as "TR" and "EN" without boxes. Each link has its own `lang` and `hreflang`, an accessible name that contains the visible text and the language name (for example "TR Türkçe"), `aria-current` on the current one (bold and underlined, with no other underline), the same 32 px drawn size as the theme buttons and a 44 px hit area made the same way.
- **Page building blocks** added for the data pages: `Card` (an article or list item with one stretched link and a card-wide focus ring), `EntryTile`, `Hero`, `WaveDivider`, `KeyDates`, `FactList`, `Breadcrumbs`, `ScheduleDay` (a labelled region with an empty-day message), `Badge`, `CourseStatusBadge` (text and an icon, never colour alone), `StatusAbbr`, `Skeleton` and `ErrorPanel`. Each has component tests.
- **SkipLink** is hidden until it has focus, then fixed at the top left, and targets `#main-content`.

## How to run and try it

```bash
npm install
npm run dev -w @lagoon/web      # http://localhost:3000, no API needed
npm run dev -w @lagoon/cms      # http://localhost:3001
```

Open `/` and the browser's language decides between `/tr` and `/en`. To try it by keyboard, press Tab: the skip link appears first, then the three navigation links, the two language links (TR, EN) and the three theme buttons (press Enter or Space; press the pressed one again to go back to the device setting), then the page content. To switch themes by hand without the switch, run `document.documentElement.dataset.theme = 'dark'` (or `'light'`, `'high-contrast'`) in the browser console, or emulate `prefers-color-scheme` and `prefers-contrast` in the browser's rendering tools with no `data-theme` set.

| | 360 px | 1280 px |
| --- | --- | --- |
| Light | ![Home page at 360 px in the light theme](media/home-360-light.png) | ![Home page at 1280 px in the light theme](media/home-1280-light.png) |
| Dark | ![Home page at 360 px in the dark theme](media/home-360-dark.png) | ![Home page at 1280 px in the dark theme](media/home-1280-dark.png) |
| High contrast | ![Home page at 360 px in the high-contrast theme](media/home-360-high-contrast.png) | ![Home page at 1280 px in the high-contrast theme](media/home-1280-high-contrast.png) |

To capture the images again: `npm run capture:home` (builds the web app, starts the API on port 3302 with a fixed clock and the web app on port 3300, and writes six PNGs to `docs/media/`).

## How it is tested and what the measured results are

All numbers below were measured on 2026-10-11 on a laptop with Node 24.

- **Unit and component tests.** `npm run test:coverage` (Vitest 5.0.3, `v8` coverage over every `src` file in `apps` and `packages`, 99 files) runs two projects: 55 files and 702 tests in Node, and 29 files and 272 tests in jsdom with Testing Library. Total: 84 test files and 974 tests pass with no type errors. Statements 95.07% (675/710), branches 92.23% (392/425), functions 96.69% (234/242), lines 95.58% (606/634). Ten files have no covered lines; they are listed in the [README](../README.md#testing).
- **Contrast.** [`contrast-pairs.ts`](../packages/ui/src/tokens/contrast-pairs.ts) lists each text and background pair. The tests read the real `tokens.css` and require 4.5:1 for text and 3:1 for interface parts, and 7:1 for everything in high contrast, in all three themes. `iconButtonStates` in the same file lists the parts of the theme buttons in their unpressed, pressed and focused states, and the same tests check them. The ratio function is checked against fixed references. Tests also keep yellow text on dark surfaces only, keep the system-preference blocks equal to the theme blocks, and scan the sources for raw colours, default palette classes and yellow misuse.
- **Fonts.** Tests read the installed stylesheets, require local font files and the Turkish letters in the declared ranges, and reject any remote URL or font service.
- **Locale.** Tests cover negotiation (quality values, fallback, a stale locale cookie, no cookie set), the matcher, the layout's `lang`, message parity and message use.
- **Browser tests.** `npm run test:e2e:full` builds both apps and runs 141 Playwright tests in Chromium against production builds: 115 for the site, 16 for a site instance with no API behind it, and 10 for the CMS. For this foundation they cover the locale redirect, the language and theme switches and their sizes, cookies, the one-row header, no horizontal scroll at 360 px in three themes and two languages, fonts, the absence of third-party requests, the skip link, the 404 page and axe scans of every page in three themes. Two runs took 37.7 s and 36.9 s after the builds. The checks of the results table (keyboard scrolling, sticky header, last-row border) were removed with the sample table and return with the results page.
- **Do the tests fail?** Removing `relative` from the table region and hard-coding `lang="en"` made 8 browser tests fail, and swapping the workflow's cache conditions failed the CI structure test; each change was reverted.
- **Other checks.** `npm run typecheck`, `npm run lint`, `npm run format:check` and `npm run build` pass.

## Limitations and known gaps

- The pages render per request because they read the theme cookie. Static rendering is not possible with this design.
- `experimental.globalNotFound` is an experimental Next.js setting. The 404 page cannot know the locale, so it shows both languages, and paths excluded by the proxy matcher, such as `/xx.png`, still get the default error shell.
- A visitor cannot choose the "system" theme explicitly; pressing the pressed theme button again is the only way back to the device setting.
- Hover is the only sighted way to see what a status code means on the results table, so a touch user gets no visible expansion ([decision 0024](decisions/0024-no-legend-status-codes-explained-in-place.md)).
- The high-contrast theme meets 7:1 for the listed pairs, and axe scans of the data pages pass in all three themes, but there is no manual screen-reader pass. Forced-colours mode is not handled for the theme buttons.
- The scans read class names in source, so a colour passed as a prop is not tied to its surface.
- The dark and high-contrast values are repeated in `tokens.css` for the system preference; a test keeps the copies equal.
- The CMS is English only. Dialog, combobox, input, toast and stepper components are not built.
- The CI job has not yet run for this slice on GitHub, and the browser tests cover Chromium only.

## Related diagrams and decisions

- Decisions: [0008 locale routing](decisions/0008-locale-routing-with-next-intl.md), [0009 theme cookie and rendering](decisions/0009-theme-preference-cookie-and-dynamic-rendering.md), [0010 global not-found](decisions/0010-experimental-global-not-found.md), [0011 fonts](decisions/0011-self-hosted-fonts.md), [0012 Tailwind and tokens](decisions/0012-tailwind-with-css-variable-tokens.md), [0013 Playwright and CI](decisions/0013-playwright-and-the-end-to-end-ci-job.md).
- Related: [continuous integration](ci.md), [architecture](architecture.md).
- No diagram covers the UI foundation.
