import type { Session } from '@lagoon/shared';
import { describe, expect, it } from 'vitest';
import { openDatabase } from './open';
import { seedData, seedDatabase } from './seed-database';

const countOf = (db: ReturnType<typeof openDatabase>, table: string): number =>
  (db.$client.prepare(`select count(*) as n from ${table}`).get() as { n: number }).n;

describe('seedDatabase', () => {
  it('fills an empty database and says so', () => {
    const db = openDatabase(':memory:');
    expect(seedDatabase(db)).toBe(true);
    expect(countOf(db, 'event')).toBe(1);
    expect(countOf(db, 'courses')).toBe(seedData.courses.length);
    expect(countOf(db, 'schedule_sessions')).toBe(seedData.sessions.length);
    expect(countOf(db, 'entrants')).toBe(seedData.entrants.length);
    expect(countOf(db, 'results')).toBe(seedData.results.length);
    expect(countOf(db, 'untimed_finishers')).toBe(seedData.untimedFinishers.length);
  });

  it('does nothing on a database that already has an event', () => {
    const db = openDatabase(':memory:');
    seedDatabase(db);
    expect(seedDatabase(db)).toBe(false);
    expect(countOf(db, 'entrants')).toBe(seedData.entrants.length);
  });

  it('keeps edits when it runs again', () => {
    const db = openDatabase(':memory:');
    seedDatabase(db);
    db.$client.prepare("update entrants set name = 'Edited' where bib = 101").run();
    seedDatabase(db);
    const row = db.$client.prepare('select name from entrants where bib = 101').get();
    expect(row).toEqual({ name: 'Edited' });
  });
});

describe('seedDatabase with data that does not fit', () => {
  const [first] = seedData.sessions;
  const withTime = (time: string): Session[] => [{ ...(first as Session), time }];

  it.each(['25:61', '24:00', '12:60'])(
    'refuses a session time of %s and writes nothing',
    (time) => {
      const db = openDatabase(':memory:');
      expect(() => seedDatabase(db, { ...seedData, sessions: withTime(time) })).toThrow(
        `Session ${first?.id}: "${time}" is not a time between 00:00 and 23:59`,
      );
      expect(countOf(db, 'event')).toBe(0);
    },
  );

  it('refuses a session time that does not exist in the event zone', () => {
    const event = {
      ...seedData.event,
      timeZone: 'Europe/Berlin',
      days: { friday: '2027-03-26', saturday: '2027-03-27', sunday: '2027-03-28' },
    };
    const sunday = { ...(first as Session), day: 'sunday' as const, time: '02:30' };
    const db = openDatabase(':memory:');
    expect(() => seedDatabase(db, { ...seedData, event, sessions: [sunday] })).toThrow(
      'does not exist',
    );
  });

  it('writes nothing when a later row breaks a constraint', () => {
    const db = openDatabase(':memory:');
    const orphan = {
      bib: 99999,
      name: 'Orphan',
      courseId: '1500m',
      status: 'DNF' as const,
      finishSeconds: null,
    };
    expect(() => seedDatabase(db, { ...seedData, results: [orphan] })).toThrow(/FOREIGN KEY/);
    expect(countOf(db, 'event')).toBe(0);
    expect(countOf(db, 'courses')).toBe(0);
  });

  it('seeds a smaller valid set', () => {
    const db = openDatabase(':memory:');
    seedDatabase(db, { ...seedData, sessions: withTime('09:15') });
    expect(countOf(db, 'schedule_sessions')).toBe(1);
  });
});
