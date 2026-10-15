# Most tests are fast and run in Node, and few run in a browser

```mermaid
flowchart TB
  browser["Browser tests<br/>Playwright, Chromium, production builds<br/>180 tests in 18 files"]
  component["Component and page tests<br/>Vitest with jsdom<br/>505 tests in 43 files"]
  unit["Unit, procedure, settings and workflow tests<br/>Vitest in Node<br/>1068 tests in 78 files"]
  types["Type tests<br/>tsc through Vitest<br/>3 files"]
  browser --> component --> unit --> types
```

Each layer sits on the ones below it and answers a question the lower layers cannot. The counts were measured on 2026-10-15 with `npx vitest run --project node`, `npx vitest run --project dom` and `npx playwright test --list`. The Node figure includes the type test files.

[Test pyramid](../testing.md) explains what each layer is for.
