# 0027: Weight budgets for banners and the map backdrop

- Status: accepted
- Date: 2026-10-12

## Context
Banners must stay full width, and each page loads a banner, the footer image and, on a course page, the map backdrop. A single total limit says nothing about what one page costs, and shrinking a photo's width to meet a limit would change the layout.

## Options considered
1. One total of 2 MB for all files. Replaced: it hides a heavy single page.
2. Reduce the width of a file that is too heavy. Rejected: banners are 1920 pixels wide on purpose.
3. Per-file and per-page limits, met by lowering the WebP quality, with a failure when quality alone cannot meet a limit. Chosen.

## Decision
- Home banner at most 250 KB, map backdrop at most 140 KB, every other file at most 150 KB.
- Banner plus footer image of a page at most 400 KB. A course page also loads the backdrop, so banner, footer image and backdrop together may be at most 540 KB.
- All files together at most 3 MB.
- `scripts/prepare-images.mjs` lowers the quality in steps and exits with an error if a limit still fails at full width. Unit tests read the committed files and check every limit.

## Consequences
- Good: the largest course page carries at most 148,288 + 87,926 + 128,546 bytes of images, below the limit. All files together are 1,492,842 bytes.
- Good: two photos (schedule and start lists) needed quality 46, and the script reports it instead of failing silently.
- Bad: the limits are measured on the committed files, and only the home banner is measured as served.
- Bad: lowering quality loses detail in photos with fine water texture.

## Links
- [`images.test.ts`](../../apps/web/src/lib/images.test.ts), [`prepare-images.mjs`](../../scripts/prepare-images.mjs), [`docs/images.md`](../images.md)
