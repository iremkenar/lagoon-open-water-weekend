import type { Store } from './context';
import type { Course, Entrant, EventInfo, Result, Session } from './domain';

const text = (en: string, tr = `${en} (tr)`) => ({ en, tr });

export const testEvent: EventInfo = {
  name: 'Test weekend',
  timeZone: 'Europe/Istanbul',
  days: { friday: '2027-05-28', saturday: '2027-05-29', sunday: '2027-05-30' },
  keyDates: {
    registrationCloses: '2027-05-24T17:00:00+03:00',
    startListsPublished: '2027-05-26T12:00:00+03:00',
  },
};

export const testSessions: Session[] = [
  {
    id: 's1',
    day: 'saturday',
    time: '08:30',
    title: text('Test swim A'),
    location: text('Test beach'),
    courseId: 'c1',
  },
  {
    id: 's2',
    day: 'sunday',
    time: null,
    title: text('Test awards'),
    location: text('Test beach'),
    courseId: null,
  },
  {
    id: 's3',
    day: 'sunday',
    time: '10:00',
    title: text('Test swim B'),
    location: text('Test beach'),
    courseId: 'c2',
  },
];

const courseDefaults = {
  minimumAge: 14,
  maximumAge: null,
  mandatoryBuoy: false,
  timed: true,
  teams: false,
  description: text('A test course'),
  startLocation: text('Test beach'),
  finishLocation: text('Test beach'),
};

export const testCourses: Course[] = [
  {
    ...courseDefaults,
    id: 'c1',
    title: text('Test course one'),
    distanceMeters: 1500,
    timeLimitSeconds: 4500,
  },
  {
    ...courseDefaults,
    id: 'c2',
    title: text('Test course two'),
    distanceMeters: 3000,
    timeLimitSeconds: 9000,
  },
  {
    ...courseDefaults,
    id: 'c3',
    title: text('Test course without a session'),
    distanceMeters: 500,
    timeLimitSeconds: null,
  },
];

export const testResults: Result[] = [
  { bib: 1, name: 'Test One', courseId: 'c1', status: 'finished', finishSeconds: 1800 },
  { bib: 2, name: 'Test Two', courseId: 'c1', status: 'DNF', finishSeconds: null },
  { bib: 3, name: 'Test Three', courseId: 'c1', status: 'DNS', finishSeconds: null },
  { bib: 4, name: 'Test Four', courseId: 'c2', status: 'DSQ', finishSeconds: null },
  { bib: 11, name: 'Test Eleven', courseId: 'c3', status: 'finished', finishSeconds: 1800 },
  { bib: 12, name: 'Test Twelve', courseId: 'c3', status: 'finished', finishSeconds: 1700 },
  { bib: 13, name: 'Test Thirteen', courseId: 'c3', status: 'finished', finishSeconds: 1800 },
  { bib: 14, name: 'Test Fourteen', courseId: 'c3', status: 'OTL', finishSeconds: null },
  { bib: 15, name: 'Test Fifteen', courseId: 'c3', status: 'DNF', finishSeconds: null },
];

export const testEntrants: Entrant[] = [
  { bib: 1, name: 'Test One', courseId: 'c1', sex: 'women', age: 30 },
  { bib: 2, name: 'Test Two', courseId: 'c1', sex: 'men', age: 41 },
  { bib: 3, name: 'Test Three', courseId: 'c1', sex: 'men', age: 52 },
  { bib: 4, name: 'Test Four', courseId: 'c2', sex: 'women', age: 19 },
  { bib: 11, name: 'Test Eleven', courseId: 'c3', sex: 'men', age: 27 },
  { bib: 12, name: 'Test Twelve', courseId: 'c3', sex: 'women', age: 27 },
  { bib: 13, name: 'Test Thirteen', courseId: 'c3', sex: 'men', age: 28 },
  { bib: 14, name: 'Test Fourteen', courseId: 'c3', sex: 'men', age: 44 },
  { bib: 15, name: 'Test Fifteen', courseId: 'c3', sex: 'women', age: 16 },
];

export function createTestStore(overrides: Partial<Store> = {}): Store {
  const entrants = [...testEntrants];
  const results = [...testResults];
  return {
    getEvent: () => testEvent,
    listSessions: () => testSessions,
    listCourses: () => testCourses,
    listResults: () => results,
    listEntrants: () => entrants,
    listUntimedFinishers: () => [],
    updateEntrant: (entrant) => {
      const index = entrants.findIndex((e) => e.bib === entrant.bib);
      if (index === -1) return false;
      entrants[index] = entrant;
      return true;
    },
    updateResult: (result) => {
      const index = results.findIndex((r) => r.bib === result.bib);
      if (index === -1) return false;
      results[index] = result;
      return true;
    },
    ...overrides,
  };
}
