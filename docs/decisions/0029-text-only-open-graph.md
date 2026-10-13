# 0029: Open Graph tags without an image

- Status: accepted
- Date: 2026-10-13

## Context
Pages are shared as links, and link previews read Open Graph tags. The site has photographs, but they are large banners with a dark overlay, they differ in crop from the shapes that previews use, and their credits must be shown wherever they appear. The pages also have no image that stands for the page itself.

## Options considered
1. Text-only tags: type, site name, title, description, address and locale, with no image. Chosen.
2. One shared image for every page. Rejected: it would repeat the same picture for every link and needs a crop that works at preview sizes, and it would need a credit line in the preview, which the tags cannot carry.
3. A generated image for each page (title and course name on a plain background). Rejected for now: it adds an image route to maintain, a font to embed and a size budget to test, for a demo whose pages are not shared in practice.
4. The page's own banner photo. Rejected: the photo is darkened by the overlay for text contrast, and its credit would be lost in the preview.

## Decision
`pageMetadata` sets `openGraph` with `type`, `siteName`, `title`, `description`, `url`, `locale` and `alternateLocale`, and never an image. Tests check that the built metadata contains no image key and that the served page has no `og:image` and no `twitter:image`.

## Consequences
- Good: nothing to keep in step with the photographs, and no preview shows a photo without its credit.
- Good: the tags are built from the same address and language data as the canonical link and the language alternates.
- Bad: platforms that prefer an image show a plainer preview, and some show none.
- Revisit: add a generated image for each page if previews matter, with a weight budget like the other images ([0027](0027-image-weight-budgets.md)).
- Not verified: how any particular platform renders a link without an image. The tests check what the server sends.

## Links
- [`metadata.ts`](../../apps/web/src/lib/metadata.ts), [`metadata.test.ts`](../../apps/web/src/lib/metadata.test.ts), [`seo.spec.ts`](../../e2e/seo.spec.ts)
