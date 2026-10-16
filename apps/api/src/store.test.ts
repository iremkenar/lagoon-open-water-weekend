import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  courseSchema,
  eventSchema,
  raceWeekend,
  resultSchema,
  resultStatusSchema,
  type Result,
  sessionSchema,
} from '@lagoon/shared';
import { describe, expect, it } from 'vitest';
import { closeDatabase, openDatabase } from './db/open';
import { seedDatabase } from './db/seed-database';
import { createTestDatabase } from './db/test-database.test-helper';
import { courses, entrants, event, results, sessions, untimedFinishers } from './seed';
import { createStore } from './store';

describe('createStore', () => {
  const store = createStore(createTestDatabase());

  it('returns sessions that match the shared schema', () => {
    const sessions = store.listSessions();
    expect(sessions.length).toBeGreaterThan(0);
    for (const s of sessions) expect(sessionSchema.safeParse(s).success).toBe(true);
  });

  it('returns results that match the shared schema', () => {
    for (const r of store.listResults()) expect(resultSchema.safeParse(r).success).toBe(true);
  });

  it('covers every result status so every branch can be shown', () => {
    const present = new Set(store.listResults().map((r) => r.status));
    expect([...present].sort()).toEqual([...resultStatusSchema.options].sort());
  });

  it('gives only finished swimmers a finish time', () => {
    for (const r of store.listResults()) {
      expect(r.status === 'finished' ? r.finishSeconds !== null : r.finishSeconds === null).toBe(
        true,
      );
    }
  });

  it('describes the event in the Istanbul zone with the agreed weekend and key dates', () => {
    const event = store.getEvent();
    expect(eventSchema.safeParse(event).success).toBe(true);
    expect(event.timeZone).toBe('Europe/Istanbul');
    expect(raceWeekend(event)).toEqual({ first: '2027-05-28', last: '2027-05-30' });
    expect(event.keyDates.registrationCloses.slice(0, 10)).toBe('2027-05-24');
    expect(event.keyDates.startListsPublished.slice(0, 10)).toBe('2027-05-26');
  });

  it('returns courses that match the shared schema, in both languages', () => {
    const courses = store.listCourses();
    expect(courses.map((c) => c.id)).toEqual(['1500m', '3km', '6km', 'relay', 'kids']);
    for (const c of courses) expect(courseSchema.safeParse(c).success).toBe(true);
  });

  it('translates every course description and keeps no text empty', () => {
    for (const c of store.listCourses()) expect(c.description.tr).not.toBe(c.description.en);
    const texts = [
      ...store.listCourses().flatMap((c) => [c.title, c.startLocation, c.finishLocation]),
      ...store.listSessions().flatMap((s) => [s.title, s.location]),
    ];
    for (const text of texts) {
      expect(text.tr.trim()).not.toBe('');
      expect(text.en.trim()).not.toBe('');
    }
  });

  it('links every race session to a course and every course to a session', () => {
    const courseIds = new Set(store.listCourses().map((c) => c.id));
    const linked = store.listSessions().flatMap((s) => (s.courseId === null ? [] : [s.courseId]));
    for (const id of linked) expect(courseIds.has(id), id).toBe(true);
    for (const id of courseIds) expect(linked.includes(id), id).toBe(true);
  });

  it('starts the 6 km at Kelebekler Vadisi and finishes it at the beach', () => {
    const sixKm = store.listCourses().find((c) => c.id === '6km');
    expect(sixKm?.startLocation.en).toBe('Kelebekler Vadisi');
    expect(sixKm?.finishLocation.en).toBe('Beach No.\u00a01');
  });
});

describe('English texts with a numbered place', () => {
  const store = createStore(createTestDatabase());
  const englishTexts = [
    ...store
      .listCourses()
      .flatMap((c) => [c.title, c.description, c.startLocation, c.finishLocation]),
    ...store.listSessions().flatMap((s) => [s.title, s.location]),
  ].map((text) => text.en);

  it('joins "No." and the number with a non-breaking space, so they never split across lines', () => {
    expect(englishTexts.filter((text) => /No\. \d/.test(text))).toEqual([]);
    expect(englishTexts.filter((text) => /No\.\u00a0\d/.test(text)).length).toBeGreaterThan(0);
  });
});

describe('createStore reads', () => {
  const store = createStore(createTestDatabase());

  it('returns exactly the seed data, in seed order', () => {
    expect(store.getEvent()).toEqual(event);
    expect(store.listCourses()).toEqual(courses);
    expect(store.listSessions()).toEqual(sessions);
    expect(store.listEntrants()).toEqual(entrants);
    expect(store.listResults()).toEqual(results);
    expect(store.listUntimedFinishers()).toEqual(untimedFinishers);
  });

  it('returns new objects on every call, so a caller cannot change the stored data', () => {
    store.listCourses().pop();
    store.listEntrants().length = 0;
    expect(store.listCourses()).toEqual(courses);
    expect(store.listEntrants()).toEqual(entrants);
  });

  it('says so when the database has no event', () => {
    const empty = createStore(openDatabase(':memory:'));
    expect(() => empty.getEvent()).toThrow('The database has no event');
    expect(empty.listCourses()).toEqual([]);
  });
});

describe('createStore updates', () => {
  const entrant = {
    bib: 101,
    name: 'Edited Name',
    courseId: '1500m',
    sex: 'men' as const,
    age: 33,
  };

  it('replaces an entrant by bib and reports whether the bib exists', () => {
    const store = createStore(createTestDatabase());
    expect(store.updateEntrant(entrant)).toBe(true);
    expect(store.listEntrants().find((e) => e.bib === entrant.bib)).toEqual(entrant);
    expect(store.listEntrants()).toHaveLength(entrants.length);
    expect(store.updateEntrant({ ...entrant, bib: 99999 })).toBe(false);
    expect(store.listEntrants()).toHaveLength(entrants.length);
  });

  it('replaces a result by bib and reports whether the bib exists', () => {
    const store = createStore(createTestDatabase());
    const target = store.listResults()[0];
    expect(target).toBeDefined();
    const changed = { ...(target as Result), status: 'DNF' as const, finishSeconds: null };
    expect(store.updateResult(changed)).toBe(true);
    expect(store.listResults().find((r) => r.bib === changed.bib)).toEqual(changed);
    expect(store.updateResult({ ...changed, bib: 99999 })).toBe(false);
    expect(store.listResults()).toHaveLength(results.length);
  });

  it('keeps the list order after an update', () => {
    const store = createStore(createTestDatabase());
    store.updateEntrant({ ...entrant, bib: 110 });
    expect(store.listEntrants().map((e) => e.bib)).toEqual(entrants.map((e) => e.bib));
  });

  it('refuses an entrant on a course that does not exist', () => {
    const store = createStore(createTestDatabase());
    expect(() => store.updateEntrant({ ...entrant, courseId: 'nope' })).toThrow(/FOREIGN KEY/);
    expect(store.listEntrants().find((e) => e.bib === entrant.bib)?.courseId).toBe('1500m');
  });

  it('keeps each database independent so an edit never changes the seed', () => {
    const edited = createStore(createTestDatabase());
    edited.updateEntrant(entrant);
    const fresh = createStore(createTestDatabase());
    expect(fresh.listEntrants().find((e) => e.bib === entrant.bib)?.name).not.toBe('Edited Name');
  });

  it('keeps an edit after the database is closed and opened again', () => {
    const folder = mkdtempSync(join(tmpdir(), 'lagoon-store-'));
    try {
      const path = join(folder, 'lagoon.db');
      const first = openDatabase(path);
      seedDatabase(first);
      createStore(first).updateEntrant(entrant);
      closeDatabase(first);
      const second = openDatabase(path);
      seedDatabase(second);
      expect(
        createStore(second)
          .listEntrants()
          .find((e) => e.bib === entrant.bib),
      ).toEqual(entrant);
      closeDatabase(second);
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
