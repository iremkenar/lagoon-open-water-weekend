# Accessibility for screen-reader users

This note lists what the markup of the public site provides for people who use a screen reader. Each point names the file that produces it. It describes the code, not an observed experience: no real screen reader was used (see [Not tested](#not-tested)).

## Navigation and structure

- **Skip link.** `SkipLink` is the first element in the body ([`layout.tsx`](../apps/web/src/app/[locale]/layout.tsx)). It targets `main#main-content`, which has `tabIndex={-1}`. The link text comes from `a11y.skipToContent` in the message files (`Skip to main content` and `Ana içeriğe geç`). Browser tests check that the link is first in the tab order and moves focus to the main content ([`layout.spec.ts`](../e2e/layout.spec.ts), [`header.spec.ts`](../e2e/header.spec.ts)).
- **Landmarks.** Every localized page has one `header`, one `main` and one `footer`; the page for an unknown address has only a `main` (`layout.tsx`, [`SiteFooter.tsx`](../packages/ui/src/components/SiteFooter.tsx)). Each `nav` has its own label: the main menu ([`SiteNav.tsx`](../apps/web/src/components/SiteNav.tsx)), the language switch ([`LanguageSwitch.tsx`](../packages/ui/src/components/LanguageSwitch.tsx)), the breadcrumbs ([`Breadcrumbs.tsx`](../packages/ui/src/components/Breadcrumbs.tsx)) and the footer links.
- **Current page.** `aria-current` marks the current link in the menu and the language switch, and `aria-current="page"` marks the last breadcrumb.
- **Headings.** [`Hero`](../packages/ui/src/components/Hero.tsx) renders the `h1` of a page. Sections below it use `h2` and are named with `aria-labelledby` ([`CourseSections.tsx`](../apps/web/src/components/CourseSections.tsx), [`ScheduleDay.tsx`](../packages/ui/src/components/ScheduleDay.tsx), [`CourseMap.tsx`](../apps/web/src/components/maps/CourseMap.tsx)). The error panel and the not-found page have their own `h1`.
- **Theme switch.** A `fieldset` with a visually hidden `legend`, and buttons with an `aria-label` and `aria-pressed` ([`ThemeSwitch.tsx`](../packages/ui/src/components/ThemeSwitch.tsx)).

## Language

`<html lang>` is set to the page locale, `tr` or `en` (`layout.tsx`). The language links carry `lang` and `hrefLang` for their own language ([`LanguageSwitch.tsx`](../packages/ui/src/components/LanguageSwitch.tsx)). Error panels set `lang` on their container ([`ErrorPanel.tsx`](../packages/ui/src/components/ErrorPanel.tsx), [`RouteError.tsx`](../apps/web/src/components/RouteError.tsx)). The page that is shown for an unknown address in either language has one section per language, each with its own `lang` ([`global-not-found.tsx`](../apps/web/src/app/global-not-found.tsx)).

## Tables

- Start lists, results and the demo race board sit in a `TableRegion`: a scrollable `region` named by the table's `caption` ([`TableRegion.tsx`](../packages/ui/src/components/TableRegion.tsx)). The captions name the course ([`CourseStartList.tsx`](../apps/web/src/components/CourseStartList.tsx), [`CourseResults.tsx`](../apps/web/src/components/CourseResults.tsx)).
- Column headers are `th scope="col"`, and the entrant name is a `th scope="row"` ([`EntrantTable.tsx`](../packages/ui/src/components/EntrantTable.tsx), [`ResultsTable.tsx`](../packages/ui/src/components/ResultsTable.tsx)).
- Status codes (`DNF`, `DNS`, `DSQ`, `OTL`) are hidden from assistive technology and replaced by a visually hidden expansion in the page language ([`StatusAbbr.tsx`](../packages/ui/src/components/StatusAbbr.tsx)). Empty cells show a dash that is hidden from assistive technology (`ResultsTable.tsx`).

## Course maps

Each map is an SVG with `role="img"` named by a `title` and a `desc` ([`CourseMap.tsx`](../apps/web/src/components/maps/CourseMap.tsx)). The aerial photograph inside it is `aria-hidden`. A numbered list with an `aria-label` beside the map gives the same information as text ([course maps](course-maps.md)).

## Live regions

| Where                                                                                | Markup                                   | What changes                                                                                          |
| ------------------------------------------------------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| Demo race ([`LiveRace.tsx`](../apps/web/src/components/LiveRace.tsx))                | `role="status"`                          | The connection state, for example Live, Connection lost. Reconnecting, and Race finished.             |
| Demo race                                                                            | `aria-live="polite"`                     | The text "n of m finished". It is empty until the board has rows.                                     |
| Offline banner ([`OfflineBanner.tsx`](../apps/web/src/components/OfflineBanner.tsx)) | `role="status"`                          | The container is always present and holds the saved-copies message only while the browser is offline. |
| Loading skeletons ([`Skeleton.tsx`](../packages/ui/src/components/Skeleton.tsx))     | `role="status"`, lines `aria-hidden`     | The loading text for a section.                                                                       |
| Error panel (`ErrorPanel.tsx`)                                                       | `role="alert"`, heading focused on mount | The error message.                                                                                    |

The board's rows are not in a live region, so only the finished count and the connection state are announced.

## Automated checks

The browser tests scan pages with axe-core and its default rule set ([`helpers.ts`](../e2e/helpers.ts)). [`pages.spec.ts`](../e2e/pages.spec.ts) scans the home page, the course list, the schedule and a course page in English, the not-found page for an unknown course in both languages, and a course page in the high-contrast theme. [`images.spec.ts`](../e2e/images.spec.ts) scans the photo credits page, and [`results.spec.ts`](../e2e/results.spec.ts) scans the start-list and results pages in English in the light theme. A separate check confirms that the accessible name of the language links contains their visible text ([`header.spec.ts`](../e2e/header.spec.ts)). Text contrast is checked in the unit and browser tests ([UI foundation](ui-foundation.md)). These scans find part of the possible problems. This note makes no claim of conformance with a WCAG level.

## Not tested

No real screen reader was used: not NVDA, JAWS, VoiceOver or TalkBack. So these points were not heard or checked by hand:

- Whether and when the live regions are announced, and whether the finished count is too frequent during the demo race.
- How Turkish text is pronounced under the `lang` attributes.
- The reading order of each page, and how the tables, the map description and the hidden status expansions read aloud.
- Whether a focused error heading or the skip link behaves the same in each screen reader and browser pairing.

The browser tests run in Chromium only.
