# 0014: Theme icon toggles without a system option

- Status: accepted
- Date: 2026-10-11

## Context

The first theme switch was a group of four radio buttons with a visible "Theme" legend: System, Light, Dark and High contrast. It took up a row of the header and put a label and four boxes next to a language switch of the same size. The header needs one row from 640 px up, with the theme switch small enough to share it with the navigation and the language switch.

## Options considered

1. Keep the radio group and shrink it. Rejected: four labelled radios cannot get small enough without losing the 44 px target or the readable text.
2. A select element or a menu button. Rejected: it hides the choices behind a click, needs a popup pattern built by hand, and shows the current theme only as text.
3. Three icon-only toggle buttons (sun, moon, contrast) with `aria-pressed`, no visible label, and no "System" button. Chosen.
4. Four icon buttons, including a "System" one. Rejected: there is no widely understood icon for it, and it would make the row wider again.

## Decision

`ThemeSwitch` renders a native `fieldset` with a visually hidden legend and three buttons, each with an inline SVG icon, an `aria-label` with the theme name in the page language, `aria-pressed`, a 44 px target and the shared 2 px focus ring with a 2 px gap. No pressed button means the page follows the device setting (`prefers-color-scheme` and `prefers-contrast`). Pressing the pressed button again clears the choice: the `data-theme` attribute is removed and the cookie is expired. The `lagoon-theme` cookie is still written only in the click handler.

## Consequences

- Good: the switch is three 44 px squares, so it fits on the header row beside the navigation and the language switch.
- Good: the pressed state is exposed to assistive technology, and the icons are decorative because the names carry the meaning.
- Good: the contrast of the unpressed, pressed and focused states is listed in `iconButtonStates` and checked in every theme, at 3:1 and at 7:1 in high contrast.
- Bad: a visitor cannot choose "system" explicitly. The only way back to the device setting is to press the pressed button again, which is less discoverable than a labelled option.
- Bad: with no choice stored, no button is pressed, so the page gives no sign of which theme the device setting selected.
- Bad: icon-only buttons rely on the icons being recognised. The names are available to screen readers and as the accessible name, but there is no tooltip.

## Links

- [`ThemeSwitch.tsx`](../../packages/ui/src/components/ThemeSwitch.tsx), [`theme-preference.ts`](../../packages/ui/src/theme-preference.ts), [`contrast-pairs.ts`](../../packages/ui/src/tokens/contrast-pairs.ts)
- Builds on [0009](0009-theme-preference-cookie-and-dynamic-rendering.md), which keeps the cookie and the server-rendered theme.
