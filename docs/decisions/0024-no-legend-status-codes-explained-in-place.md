# 0024: No legend; status codes are explained in place

- Status: accepted
- Date: 2026-10-12

## Context
The first version of the results pages had a legend that explained every column, medal, plaque and status code. The audience for results already knows these terms, and the legend pushed the tables down the page.

## Options considered
1. Keep the legend above the tables. Rejected: it costs a screen of scrolling for a reader who does not need it.
2. Move the legend below the tables. Rejected: the same text, only harder to find.
3. Remove it, use plain-word column headers and explain each status code where it appears. Chosen.

## Decision
Column headers are plain words. A status code is shown as an `abbr` with a hover title. The visible code is hidden from assistive technology (`aria-hidden`), and a visually hidden text in the page language gives the expansion, so a screen reader reads the expansion once and never the code. Empty cells show a dash that is also hidden from assistive technology. The demo notice and the note that all people are synthetic move to the footer, so they appear on every page and not only on the results pages. Age groups show K and E (Kadın, Erkek) in Turkish and W and M in English, taken from the message files; the codes in the API stay W and M.

## Consequences
- Good: the tables come first, and screen reader users hear one expansion for each status.
- Good: the notices are on every page.
- Bad: a touch user gets no visible expansion of a status code, because a hover title does not show on touch.
- Bad: a non-finisher row has no spoken value for rank and time behind, because the dashes are hidden. The status in the time column carries the meaning.

## Links
- [`StatusAbbr.tsx`](../../packages/ui/src/components/StatusAbbr.tsx), [`ResultsTable.tsx`](../../packages/ui/src/components/ResultsTable.tsx), [`SiteFooter.tsx`](../../packages/ui/src/components/SiteFooter.tsx), [`age-group.ts`](../../apps/web/src/lib/age-group.ts)
