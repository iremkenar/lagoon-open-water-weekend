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
  it('holds the event data and the authentication tables', () => {
    expect(tablesOf(createTestDatabase())).toEqual([
      'account',
      'courses',
      'entrants',
      'event',
      'results',
      'schedule_sessions',
      'session',
      'untimed_finishers',
      'user',
      'verification',
    ]);
  });

  it('keeps one account per provider identity and one session per token', () => {
    const db = createTestDatabase();
    const run = (sql: string, ...values: unknown[]) => db.$client.prepare(sql).run(...values);
    run(
      'insert into user (id, name, email, email_verified, created_at, updated_at) values (?, ?, ?, 0, 0, 0)',
      'u1',
      'one',
      'one@users.invalid',
    );
    run(
      'insert into session (id, expires_at, token, created_at, updated_at, user_id) values (?, 1, ?, 0, 0, ?)',
      's1',
      'token',
      'u1',
    );
    expect(() =>
      run(
        'insert into session (id, expires_at, token, created_at, updated_at, user_id) values (?, 1, ?, 0, 0, ?)',
        's2',
        'token',
        'u1',
      ),
    ).toThrow(/UNIQUE constraint failed/);
    expect(() =>
      run(
        'insert into user (id, name, email, email_verified, created_at, updated_at) values (?, ?, ?, 0, 0, 0)',
        'u2',
        'two',
        'one@users.invalid',
      ),
    ).toThrow(/UNIQUE constraint failed/);
  });

  it('removes sessions and accounts with their user', () => {
    const db = createTestDatabase();
    const run = (sql: string, ...values: unknown[]) => db.$client.prepare(sql).run(...values);
    run(
      'insert into user (id, name, email, email_verified, created_at, updated_at) values (?, ?, ?, 0, 0, 0)',
      'u1',
      'one',
      'one@users.invalid',
    );
    run(
      'insert into session (id, expires_at, token, created_at, updated_at, user_id) values (?, 1, ?, 0, 0, ?)',
      's1',
      'token',
      'u1',
    );
    run(
      'insert into account (id, account_id, provider_id, user_id, created_at, updated_at) values (?, ?, ?, ?, 0, 0)',
      'a1',
      'one',
      'fake',
      'u1',
    );
    run('delete from user where id = ?', 'u1');
    const left = (table: string) =>
      (db.$client.prepare(`select count(*) as n from ${table}`).get() as { n: number }).n;
    expect(left('session') + left('account')).toBe(0);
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
