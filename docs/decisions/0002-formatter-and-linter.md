# 0002: Formatter and linter

- Status: accepted
- Date: 2026-10-09

## Context

The repository needs one consistent code style and a lint step for TypeScript, and the two Next.js apps need to work with whatever is chosen. Formatting and linting should not fight each other.

## Options considered

1. Prettier for formatting, ESLint for linting, with `eslint-config-prettier` turning off the ESLint rules that overlap with formatting. Chosen: both tools are widely used and documented, and Next.js projects commonly use them.
2. Biome (formatter and linter in one tool): fewer dependencies and faster. It was not evaluated in this repository, so its rule coverage for Next.js code is unverified here.
3. ESLint only, with formatting rules: mixes style and correctness rules in one tool and makes formatting differences show up as lint errors.

## Decision

Use Prettier 3.9.9 for formatting only, and ESLint 10.12.0 (flat config) with `typescript-eslint` 8.71.1 for linting. Prettier options are in `.prettierrc.json`: single quotes, trailing commas, 100 columns.

## Consequences

- Good: formatting and correctness checks are separate, and `npm run format:check` and `npm run lint` can run independently.
- Bad: `typescript-eslint` 8.71.1 declares a TypeScript peer range of `>=4.8.4 <6.1.0`. The repository therefore pins TypeScript to 6.0.3, although a newer major version (7.0.2) was available when this was decided. The pin should be revisited when `typescript-eslint` widens its range.
- Bad: the format scripts cover code and configuration files only (`apps/`, `packages/`, root `*.json`, `*.mjs`, `*.ts`), not Markdown. Documentation is not formatted by the tool.
- Bad: the ESLint configuration does not include Next.js-specific rules yet.

## Links

- [`eslint.config.mjs`](../../eslint.config.mjs), [`.prettierrc.json`](../../.prettierrc.json), [`package.json`](../../package.json)
- Commit `6725013`
