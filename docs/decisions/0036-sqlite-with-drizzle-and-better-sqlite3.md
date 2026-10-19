# 0036: SQLite with Drizzle and better-sqlite3

- Status: accepted
- Date: 2026-10-16

## Context
The API held its data in arrays that were copied from the seed when the store was created. Edits from the editor were lost on every restart, and the data model was a set of TypeScript objects with no constraints of its own. The `Store` interface in `packages/shared` has eight synchronous methods, and the routers, the live race and the types that the apps import depend on that shape. A sign-in library will need a database later, and its tables should be able to sit next to these.

## Options considered
1. Keep the arrays. Not chosen: edits do not survive a restart and nothing enforces the rules of the data (one finish time per finished result, known courses, unique bibs).
2. SQLite through `better-sqlite3` and Drizzle. Chosen: the driver is synchronous, so the `Store` interface stays as it is, and Drizzle gives typed queries and generated SQL migrations.
3. SQLite through `node:sqlite` without Drizzle. Not chosen: the module is built in and synchronous, but it is marked "Stability 1.1 - Active development" in the Node 22 documentation and became a release candidate only in Node 24.15, while this repository supports 22.13 and newer. Drizzle 0.45.3 has no driver for it (the package has no such folder); using it would mean hand-written SQL or moving to the Drizzle 1.0 release candidates.
4. A server database such as PostgreSQL. Not chosen: it needs a service next to a demonstration that runs from one command.

## Decision
Use `better-sqlite3` 13.0.3, `drizzle-orm` 0.45.3 and, for generating migrations, `drizzle-kit` 0.31.11, with `@types/better-sqlite3` 9.6.0. All are pinned to an exact version at least two weeks old. The newer `drizzle-orm` 0.45.4 was eight days old when this was decided.

- **Driver check.** `better-sqlite3` 13.0.3 ships compiled binaries for Linux, macOS and Windows inside its npm package, with no install script and no download. On the development machine (Node 24.13.0, macOS) an in-memory database opened and a Drizzle query returned the SQLite version 3.53.4. Checks on Node 22 and Node 24 passed in CI with `better-sqlite3` on the SQLite pull request.
- **Migrations.** The SQL is generated from the schema and committed. The API applies missing files when it opens a database. `drizzle-kit push` is not used: it leaves no history and cannot run at start.
- **Seeding.** The seed is inserted only into a database without an event, in one transaction, after the session times are checked.
- **Environments.** `DATABASE_PATH` names the file (default `data/lagoon.db`). The demo deletes its file on every start, and the browser tests and unit tests use `:memory:`.
- **Names.** The schedule table is `schedule_sessions`, and no table uses `user`, `session`, `account` or `verification`, so sign-in tables can be added in the same schema and migrations.
- **Journal mode.** The default is kept. Write-ahead logging helps concurrent readers and writers, and one process with a handful of rows has neither.

## Consequences
- Good: edits survive a restart in a normal start, and the database refuses data that breaks the rules the code assumed.
- Good: the `Store` interface, the routers and the apps did not change. Every read returns new objects, so no caller shares memory with the stored data.
- Good: a failing first load shows up at start with one readable line.
- Bad: queries are synchronous and block the event loop while they run. At 58 entrants this is not visible, and it has not been measured under load.
- Bad: `drizzle-kit` 0.31.11 depends on an `esbuild` version that `npm audit` reports as moderate (four findings in the dependency chain). It only generates files and the repository has no audit step in CI.
- Bad: the value lists in the schema repeat the Zod enums, because the migration tool loads the schema on its own. A test compares them.
- Bad: nothing checks conflicting edits, and a file that already has an event is not reseeded.
- Open: whether the sign-in library works with a synchronous Drizzle database was not checked.

## Links
- [Database](../database.md), [`schema.ts`](../../apps/api/src/db/schema.ts), [`apps/api/drizzle`](../../apps/api/drizzle)
- [0004 API app topology](0004-api-app-topology.md)
- [0033 Redis only as a scaling decision](0033-redis-only-as-a-scaling-decision.md)
- [0035 Rename the router package to shared](0035-shared-package-name.md)
