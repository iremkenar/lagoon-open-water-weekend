# 0009: Theme preference cookie and dynamic rendering

- Status: accepted
- Date: 2026-10-11

## Context

The apps have light, dark and high-contrast themes, and a visitor can choose one. The choice should survive a reload and be applied on the first paint without a flash. Without a choice, the browser's `prefers-color-scheme` and `prefers-contrast` settings decide. No tracking is used, so the site should set a cookie only to remember something the visitor chose.

## Options considered

1. A cookie written on user action, read on the server and rendered as `data-theme` on `<html>`. Chosen: the first response already has the right theme, and the cookie holds one allow-listed word.
2. `localStorage` with an inline script before first paint. Rejected: the inline script would conflict with the CSP nonces planned for the security slice, and the server would render the wrong theme first.
3. Applying the stored theme after hydration. Rejected: the page flashes the default theme.
4. System setting only. Rejected: the high-contrast theme and a visible choice are requirements.

## Decision

The `ThemeSwitch` component writes the `lagoon-theme` cookie and the `data-theme` attribute only inside its change handler. The cookie holds `light`, `dark` or `high-contrast`, with `Path=/`, a one-year `Max-Age`, `SameSite=Lax` and `Secure` on https. Choosing the system setting removes the attribute and expires the cookie. The root layouts read the cookie with `cookies()` and accept only values on the allow-list.

## Consequences

- Good: no flash, no cookie before a choice, and a tampered value is ignored. End-to-end tests cover all three.
- Bad: reading `cookies()` makes the routes dynamic. The web build lists `/[locale]` as server-rendered on demand instead of static, so every page is rendered per request.
- Bad: the cookie cannot be `HttpOnly`, because client code writes it. It holds no personal data.
- Bad: cookies are not scoped by port, so the web app and the CMS share the cookie on `localhost`.
- Revisit: static rendering could return with an inline script once CSP nonces exist.

## Links

- [`packages/ui/src/theme-preference.ts`](../../packages/ui/src/theme-preference.ts), [`ThemeSwitch.tsx`](../../packages/ui/src/components/ThemeSwitch.tsx)
- [`apps/web/src/app/[locale]/layout.tsx`](../../apps/web/src/app/%5Blocale%5D/layout.tsx), [`apps/cms/src/app/layout.tsx`](../../apps/cms/src/app/layout.tsx)
- Commits `36147dc`, `2a4919d`, `d60209a`, `c519ce3`, `b0e47b3`
