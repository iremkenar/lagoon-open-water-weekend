# Database

The API keeps its data in a SQLite database. The data is synthetic, and this is a demonstration of the structure, not a timing or safety system.

The database sits behind the `Store` interface in [`context.ts`](../packages/shared/src/context.ts), which has eight synchronous methods and has not changed. The routers, the live race and the types that the apps import do not know that a database exists.

## What it is made of

| Part | File | Role |
| --- | --- | --- |
| Driver | `better-sqlite3` 13.0.3 | Synchronous SQLite binding. The npm package contains the compiled binaries for Linux, macOS and Windows, so installing it downloads nothing else. |
| Query layer | `drizzle-orm` 0.45.3 | Typed queries that run synchronously through the driver. Values are sent as bound parameters. |
| Migration tool | `drizzle-kit` 0.31.11 (development only) | Generates the SQL files from the schema. |
| Schema | [`schema.ts`](../apps/api/src/db/schema.ts) | The six tables and their constraints. |
| Opening | [`open.ts`](../apps/api/src/db/open.ts) | Creates the folder, opens the file, turns foreign keys on and applies the migrations. |
| Seeding | [`seed-database.ts`](../apps/api/src/db/seed-database.ts) | Checks the data and inserts it in one transaction, only into an empty database. |
| Store | [`store.ts`](../apps/api/src/store.ts) | Maps rows to the shared types and runs the two updates. |

## Schema

```mermaid
erDiagram
  event
  courses ||--o{ schedule_sessions : "course_id"
  courses ||--o{ entrants : "course_id"
  courses ||--o{ results : "course_id"
  courses ||--o{ untimed_finishers : "course_id"
  entrants ||--o| results : "bib"
  entrants ||--o| untimed_finishers : "bib"
```

| Table | Holds | Notes |
| --- | --- | --- |
| `event` | Name, time zone, the three race days and the two key dates | One row, enforced by a check on `id`. |
| `courses` | The five courses | Each text has a `_tr` and an `_en` column. `position` keeps the order of the list. |
| `schedule_sessions` | The nine schedule items | `course_id` is empty for items that are not races. `position` keeps the order. The name leaves `session` free for an authentication library. |
| `entrants` | Bib, name, course, sex and age | Sex is one of two values and age is from 0 to 120. |
| `results` | One row per timed swimmer | Status is one of the five values. A finish time exists if and only if the status is `finished`. |
| `untimed_finishers` | The children who finished the untimed swim | |

- **Order.** Courses and sessions are read in `position` order, and entrants, results and finishers in bib order. A test compares every list with the seed data.
- **Repeated columns.** `results` repeats the name and course of the entrant, as the `Result` type does. The editor changes them separately, so they are stored separately.
- **Value lists.** The status, sex and day lists in `schema.ts` are written out, because `drizzle-kit` loads the schema without the workspace packages. A test compares them with the Zod enums, so a new status fails the test until the schema and a migration follow.

## Where the file lives

| Situation | `DATABASE_PATH` | What happens |
| --- | --- | --- |
| Normal start (`npm run start -w @lagoon/api`) | unset: `data/lagoon.db`, relative to the working directory (the API folder when started with the npm script) | The folder is created. Edits stay across restarts. The seed is inserted only when the database has no event. |
| Normal start with a path | any file path | The same, at that path. |
| `npm run demo` | `apps/api/data/demo.db` | The script deletes the file and any `-wal` and `-shm` files first, so every start begins from the seed. The journal mode is the default, so the `-wal` and `-shm` files normally do not exist and their deletion is a precaution. |
| Browser tests | `:memory:` for each of the three API servers | Each server has its own empty database that is seeded at start, and nothing is left on disk. |
| Unit tests | `:memory:` from `createTestDatabase()` | A migrated and seeded database. Suites that change data create their own. |

`data/` is listed in `.gitignore`. A path that cannot be opened makes the API print one line, of the form `api: Cannot open the database at "<path>": <reason>`, and exit with code 1. A path of only spaces is refused as `Invalid DATABASE_PATH`.

## Migrations

The migrations are SQL files generated from the schema and committed in [`apps/api/drizzle`](../apps/api/drizzle). The API applies the ones that are missing every time it opens a database, so a new file and an old database need no extra step. To change the schema:

1. Edit `schema.ts`.
2. Run `npm run db:generate -w @lagoon/api -- --name <what changed>`.
3. Read the new SQL file and commit it with the schema change.

Foreign keys are on while the migrations run. A future migration that rebuilds a table by dropping and recreating it would have to account for that.

The alternative, `drizzle-kit push`, compares the schema with a live database and changes it directly. It leaves no history to review and cannot run when the API starts, so it is not used.

## Tests

- [`schema.test.ts`](../apps/api/src/db/schema.test.ts): the table names, the value lists against the Zod enums, and each check and foreign key refusing a bad row.
- [`open.test.ts`](../apps/api/src/db/open.test.ts): in-memory databases are independent, a missing folder is created, a file is migrated again without losing rows.
- [`seed-database.test.ts`](../apps/api/src/db/seed-database.test.ts): seeding once, never twice, never over an edit, nothing written when the data is invalid.
- [`store.test.ts`](../apps/api/src/store.test.ts): the lists equal the seed data in order, updates report unknown bibs, an edit survives closing and reopening the file.
- [`live.test.ts`](../apps/api/src/live.test.ts): the demo race reads the results again for each connection.

## Limitations

- One process uses the file. There is no connection pool and no check for conflicting edits by two operators.
- Calls are synchronous and block the event loop while they run. With 58 entrants this is not measurable here, and it has not been measured under load.
- A file that already has an event is not reseeded. After the seed data changes, delete the file or edit the rows.
- There is no backup, no encryption and no cleanup of the file.
- Refresh tokens and rate-limit counters stay in memory ([security](security.md#limitations)). Tables for sign-in would be added in the same schema folder and the same migrations.
- `npm audit` reports four moderate findings, all from the `esbuild` that `drizzle-kit` 0.31.11 depends on. `drizzle-kit` is a development dependency that only generates files, and the repository has no audit step in CI, so nothing gates these findings.
