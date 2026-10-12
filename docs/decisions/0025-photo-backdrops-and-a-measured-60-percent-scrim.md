# 0025: Photo backdrops with a 60 percent scrim, checked from real pixels

- Status: accepted
- Date: 2026-10-12

## Context
Every page banner and the footer carry a decorative photo, with text on top. The scrim between photo and text started at 80 percent opacity, chosen by reasoning from the tokens: the worst case is a white pixel under the scrim. That reasoning is pessimistic, and it hides most of every photo.

## Options considered
1. Keep 0.8 and the token-only proof. Rejected: the photos look flat, and the proof says nothing about the pixels that are really behind the text.
2. Lower the scrim to 0.6 and keep the token-only proof. Rejected: a white pixel under a 0.6 scrim is only about 2.4:1 against the yellow text, so the proof fails although the pages are legible.
3. Lower the scrim to 0.6 and measure the pixels behind each text box. Chosen.
4. A gradient scrim or a per-image override. Not needed: every page passed at 0.6.

## Decision
`--lg-scrim-opacity` is 0.6 for every hero and footer slot. A browser test makes the text transparent, screenshots the banner and the footer, decodes the picture on a canvas and compares the real text colour with the 95th percentile luminance behind each text box. It requires 4.5:1 below 24 px (or below 18.66 px bold) and 3:1 above, reading size and weight from the computed style. It runs for 11 banner pages at 360, 800 and 1280 px, in the light and dark themes, in English and Turkish. A second test removes the scrim and expects the measurement to fail. The high-contrast theme shows no photo.

## Consequences
- Good: the photos stay recognisable, and legibility is proved on the rendered result.
- Good: the lowest margins in English were the home lead text (4.92:1 against 4.5) and the start lists lead text (4.89:1).
- Bad: the margin is thin there, and a different font rendering or a new photo can break it. The test then fails, and a gradient or per-image scrim is the next step.
- Bad: the 95th percentile ignores the brightest 5 percent of pixels behind a text box.

## Links
- [`tokens.css`](../../packages/ui/src/tokens.css), [`Hero.tsx`](../../packages/ui/src/components/Hero.tsx), [`SiteFooter.tsx`](../../packages/ui/src/components/SiteFooter.tsx)
- [`legibility.spec.ts`](../../e2e/legibility.spec.ts), [`docs/images.md`](../images.md)
