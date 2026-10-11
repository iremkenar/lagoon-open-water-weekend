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

`ThemeSwitch` renders a native `fieldset` with a visually hidden legend and three buttons, each with an inline SVG icon, an `aria-label` with the theme name in the page language, `aria-pressed`, and the shared 2 px focus ring with a 2 px gap. No pressed button means the page follows the device setting (`prefers-color-scheme` and `prefers-contrast`). Pressing the pressed button again clears the choice: the `data-theme` attribute is removed and the cookie is expired. The `lagoon-theme` cookie is still written only in the click handler.

### Size and target size

Each button is drawn 32 px square with a 1 px border and an 18 px icon. The language links ("TR" and "EN", no boxes) use the same 32 px box. The five controls sit 12 px apart, so the distance from one centre to the next is 44 px.

The 44 px target is kept without drawing 44 px boxes. Every control has an invisible `::before` element, positioned absolutely, that extends its clickable area by 6 px on each side beyond its drawn edge: 6 px for the links, and 7 px from the padding box for the buttons, because the 1 px border sits outside the padding box that the offset is measured from. A clickable area is then 32 + 6 + 6 = 44 px square. With a 12 px gap the neighbouring areas meet at the middle of the gap and do not overlap. The 32 px drawn size is above the 24 px minimum of WCAG 2.2 success criterion 2.5.8 (Target Size, Minimum, level AA), and the 44 px area provides the 44 px of criterion 2.5.5 (Target Size, Enhanced, level AAA). Browser tests measure the area from the computed box of the pseudo-element, require it to be 44 px and no more, check that hit tests just inside its four corners reach the control and a point just outside does not, check that neighbouring areas do not overlap, and check that on the wrapped 360 px layout the areas stay clear of the navigation links above them (the rows are 8 px apart, which clears the 6 px extension).

## Consequences

- Good: the switch is three 32 px squares on a 44 px pitch, so it fits on the header row beside the navigation and the language switch.
- Good: the pressed state is exposed to assistive technology, and the icons are decorative because the names carry the meaning.
- Good: the contrast of the unpressed, pressed and focused states is listed in `iconButtonStates` and checked in every theme, at 3:1 and at 7:1 in high contrast.
- Bad: a visitor cannot choose "system" explicitly. The only way back to the device setting is to press the pressed button again, which is less discoverable than a labelled option.
- Bad: with no choice stored, no button is pressed, so the page gives no sign of which theme the device setting selected.
- Bad: icon-only buttons rely on the icons being recognised. The names reach screen readers as the accessible name, but sighted mouse users get no visible text and no tooltip.
- Bad: the pressed state is shown by the fill colour alone, plus `aria-pressed` for assistive technology. There is no shape change such as a check mark. In the light theme the yellow fill is only about 1.7:1 against the white page, so the dark border is what makes a pressed button visible there; `iconButtonStates` checks that border, not the fill.
- Good: with 12 px between buttons the 2 px focus ring and its 2 px gap reach 4 px from the button, leaving 8 px of free space to the neighbour.
- Bad: the 44 px area is a pseudo-element, so it has no visible edge, and tools that measure the element itself report 32 px. A click just outside the drawn square still presses the button, which a sighted user cannot see in advance.
- Bad: the buttons use the colours of the page, so under forced colours (Windows high-contrast mode) the yellow fill is replaced by system colours and a pressed button differs from an unpressed one only by `aria-pressed`. The border is now 1 px, where the earlier radio design drew 2 px. This is not handled and has not been checked in a browser.
- Bad: the 7 px extension on the buttons is in pixels, while the size and the gap are in `rem`. At a root font size below 16 px the area shrinks below 44 px; at larger sizes it stays above.
- Bad: the contrast manifest lists the tokens of each state but is not tied to the class names of the component. A class change is caught by the component test, not by the contrast test.

## Links

- [`ThemeSwitch.tsx`](../../packages/ui/src/components/ThemeSwitch.tsx), [`theme-preference.ts`](../../packages/ui/src/theme-preference.ts), [`contrast-pairs.ts`](../../packages/ui/src/tokens/contrast-pairs.ts)
- Builds on [0009](0009-theme-preference-cookie-and-dynamic-rendering.md), which keeps the cookie and the server-rendered theme.
