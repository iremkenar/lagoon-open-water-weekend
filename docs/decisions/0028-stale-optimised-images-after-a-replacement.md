# 0028: Clear the image cache when a photo is replaced

- Status: accepted
- Date: 2026-10-12

## Context
Banner and footer photos go through `next/image`. A production server keeps the optimised copies in `.next/cache/images`, keyed by the image address and the requested size. After a photo was recropped under the same file name, the site kept serving the old crop. Screenshots and a browser run showed the old pictures, and the tests, which compare addresses and weights of the committed files, passed.

## Options considered
1. Rename the file for every change. Works, but each change touches the manifest and the credits.
2. Add a version to the image address. Not tried: a local address with a query needs `images.localPatterns`, and this was not checked.
3. Delete `apps/web/.next` before a build when a photo has changed, and say so in the docs. Chosen.

## Decision
Whenever a committed photo is replaced, delete `apps/web/.next` (or at least `.next/cache/images`) before building and running the browser tests. `docs/images.md` states this. The weight and metadata tests read the committed files, so they cannot see a stale served copy.

## Consequences
- Good: no change to the code or the manifest, and the rule is short.
- Bad: nothing detects a stale copy automatically. A reviewer or the author has to look at the rendered banner after a recrop.
- Bad: continuous integration builds from a clean checkout, so it is not affected, and the problem only shows on a machine that built before.

## Links
- [`docs/images.md`](../images.md), [`prepare-images.mjs`](../../scripts/prepare-images.mjs), [`next.config.ts`](../../apps/web/next.config.ts)
