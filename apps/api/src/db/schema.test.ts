import { daySchema, resultStatusSchema, sexSchema } from '@lagoon/shared';
import { describe, expect, it } from 'vitest';
import { days, resultStatuses, sexes } from './schema';
import { createTestDatabase } from './test-database.test-helper';

function tablesOf(db: ReturnType<typeof createTestDatabase>): string[] {
  const rows = db.$client
    .prepare(
      "select name from sqlite_master where type = 'table' and name not like 'sqlite_%' and name not like '\\_\\_%' escape '\\' order by name",
    )
    .all() as Array<{ name: string }>;
  return rows.map((row) => row.name);
}

describe('schema tables', () => {
  it('holds the event, courses, schedule, entrants, results and untimed finishers', () => {
    expect(tablesOf(createTestDatabase())).toEqual([
      'courses',
      'entrants',
      'event',
      'results',
      'schedule_sessions',
      'untimed_finishers',
    ]);
  });

  it('leaves the names that an authentication library uses free', () => {
    const names = tablesOf(createTestDatabase());
    for (const reserved of ['user', 'session', 'account', 'verification']) {
      expect(names).not.toContain(reserved);
    }
  });
});

describe('schema value lists', () => {
  it('match the shared schemas', () => {
    expect([...resultStatuses]).toEqual([...resultStatusSchema.options]);
    expect([...sexes]).toEqual([...sexSchema.options]);
    expect([...days]).toEqual([...daySchema.options]);
  });
});

describe('schema constraints', () => {
  const db = createTestDatabase();
  const run = (sql: string, ...values: unknown[]) => db.$client.prepare(sql).run(...values);

  it('refuses a finished result without a finish time', () => {
    expect(() => run('update results set finish_seconds = null where bib = 101')).toThrow(
      /CHECK constraint failed/,
    );
  });

  it('refuses a finish time on a result that did not finish', () => {
    expect(() => run('update results set finish_seconds = 900 where bib = 113')).toThrow(
      /CHECK constraint failed/,
    );
  });

  it('refuses an unknown result status', () => {
    expect(() => run("update results set status = 'LATE' where bib = 113")).toThrow(
      /CHECK constraint failed/,
    );
  });

  it('refuses a second row with the same bib', () => {
    expect(() =>
      run(
        "insert into entrants (bib, name, course_id, sex, age) values (101, 'Copy', '1500m', 'men', 30)",
      ),
    ).toThrow(/UNIQUE constraint failed/);
  });

  it('refuses an entrant on an unknown course', () => {
    expect(() =>
      run(
        "insert into entrants (bib, name, course_id, sex, age) values (999, 'Test', 'nope', 'men', 30)",
      ),
    ).toThrow(/FOREIGN KEY constraint failed/);
  });

  it.each([[-1], [121]])('refuses the entrant age %i', (age) => {
    expect(() => run('update entrants set age = ? where bib = 101', age)).toThrow(
      /CHECK constraint failed/,
    );
  });

  it('refuses an unknown sex', () => {
    expect(() => run("update entrants set sex = 'other' where bib = 101")).toThrow(
      /CHECK constraint failed/,
    );
  });

  it('refuses a result without an entrant', () => {
    expect(() =>
      run(
        "insert into results (bib, name, course_id, status, finish_seconds) values (999, 'Test', '1500m', 'DNF', null)",
      ),
    ).toThrow(/FOREIGN KEY constraint failed/);
  });

  it('refuses a session on an unknown course or day', () => {
    expect(() =>
      run("update schedule_sessions set course_id = 'nope' where id = 'sat-1500m'"),
    ).toThrow(/FOREIGN KEY constraint failed/);
    expect(() => run("update schedule_sessions set day = 'monday' where id = 'sat-1500m'")).toThrow(
      /CHECK constraint failed/,
    );
  });

  it('refuses a second event row', () => {
    expect(() =>
      run(
        "insert into event (id, name, time_zone, friday, saturday, sunday, registration_closes, start_lists_published) values (2, 'x', 'Europe/Istanbul', '2027-05-28', '2027-05-29', '2027-05-30', 'a', 'b')",
      ),
    ).toThrow(/CHECK constraint failed/);
  });
});
