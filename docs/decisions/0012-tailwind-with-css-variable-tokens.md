# 0012: Tailwind CSS with CSS variable tokens and three themes

- Status: accepted
- Date: 2026-10-11

## Context

Both apps share one visual design: an anthracite base (about `#1C1F23`), a warm yellow accent (about `#F2B705`), white and light grey neutrals, and light, dark and high-contrast themes, responsive from 360 px. Yellow is a fill behind anthracite text, or text on dark surfaces, and never text on a light surface. Text and interface colours must meet WCAG contrast ratios, and the high-contrast theme must meet AAA.

## Options considered

1. Tailwind CSS 4.3.3 through `@tailwindcss/postcss`, with the colours defined as CSS variables per theme and mapped with `@theme inline`. Chosen: themes switch at runtime by changing the variables, and one file is the source of truth for the values.
2. Tailwind with its default palette and `dark:` variants. Rejected: it does not express three themes, and contrast could not be checked against a single set of values.
3. Plain CSS modules. Rejected: the project requirements call for Tailwind.

## Decision

Define 13 colour tokens (`--lg-color-*`) in `packages/ui/src/tokens.css` for each theme, selected by `data-theme`, with the same values repeated under `prefers-color-scheme: dark` and `prefers-contrast: more` for visitors without a stored choice. `theme.css` removes Tailwind's default colours and text sizes and maps the tokens, so only token-based classes exist. A manifest lists every text and background pair in use. Tests require 4.5:1 for text and 3:1 for interface parts, 7:1 for everything in high contrast, and a 2 px gap around the focus ring, because no ring reaches 3:1 against both yellow and anthracite with a safe margin.

## Consequences

- Good: a contrast failure fails the build, yellow text on a light surface fails a source scan, and raw colours fail a scan of both apps.
- Good: the Button border uses its own token, so the yellow fill has a visible boundary in every theme.
- Bad: the dark and high-contrast values appear twice in `tokens.css`. A test requires the copies to match, and that high contrast wins over dark.
- Bad: `bg-white` or `text-red-500` produce nothing, which is intended but surprising.
- Bad: the scans read class names in source, so a colour passed in as a prop is not tied to its surface.

## Links

- [`packages/ui/src/tokens.css`](../../packages/ui/src/tokens.css), [`theme.css`](../../packages/ui/src/theme.css), [`tokens/contrast-pairs.ts`](../../packages/ui/src/tokens/contrast-pairs.ts)
- Commits `5c00aec`, `ac3a81c`, `fa90a99`, `dc1869c`, `f458cdb`
