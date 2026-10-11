# 0011: Self-hosted fonts

- Status: accepted
- Date: 2026-10-11

## Context

The design uses Oswald Bold for headings and Roboto for text, and the page language must be set so Turkish capitals render correctly. No font may be loaded from a third-party CDN. Turkish needs letters from the Latin and Latin Extended sets, such as Ç, Ö, Ü, Ğ, İ, ı, Ş and ş.

## Options considered

1. The `@fontsource` packages (5.3.0), importing the full stylesheets `oswald/700.css`, `roboto/400.css` and `roboto/700.css`. Chosen: the font files are bundled and served from the app's own origin, and the stylesheets declare `unicode-range` per subset, so a page downloads only the subsets it uses.
2. The per-subset stylesheets such as `latin-700.css` and `latin-ext-700.css`. Rejected: they have no `unicode-range`, so both subsets would load on every page.
3. A font service stylesheet link. Rejected: a request to a third-party host.
4. `next/font/google`. Rejected: to keep one simple rule, enforced by a test, that no source file refers to a font service.

## Decision

Import the three stylesheets in `packages/ui/src/fonts.css`, which both apps load after the tokens and theme. The heading and body families are the tokens `--lg-font-heading` and `--lg-font-body`, each with a generic fallback.

## Consequences

- Good: no font request leaves the site. A test scans the sources and stylesheets for remote URLs and font services, and an end-to-end test records every request in both apps and expects only same-origin ones, including the `.woff2` files under `/_next/static/media/`.
- Good: a test reads the installed stylesheets and requires the Turkish letters to fall inside the declared ranges of both families.
- Bad: the bundler emits files for every subset, including Cyrillic and Greek, which are not downloaded by visitors but add to the build output.
- Bad: the font versions change only when the package versions are bumped by hand.

## Links

- [`packages/ui/src/fonts.css`](../../packages/ui/src/fonts.css), [`packages/ui/src/fonts.test.ts`](../../packages/ui/src/fonts.test.ts), [`e2e/layout.spec.ts`](../../e2e/layout.spec.ts)
- Commits `17f5bbb`, `610447d`
