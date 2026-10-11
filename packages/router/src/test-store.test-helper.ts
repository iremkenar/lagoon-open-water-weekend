import type { Store } from './context';
import type { Entrant, Result, Session } from './domain';

export const testSessions: Session[] = [
  { id: 's1', day: 'saturday', time: '08:30', title: 'Test swim A', location: 'Test beach' },
  { id: 's2', day: 'sunday', time: null, title: 'Test awards', location: 'Test beach' },
  { id: 's3', day: 'sunday', time: '10:00', title: 'Test swim B', location: 'Test beach' },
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
  { bib: 1, name: 'Test One', sex: 'women', age: 30 },
  { bib: 2, name: 'Test Two', sex: 'men', age: 41 },
  { bib: 3, name: 'Test Three', sex: 'men', age: 52 },
  { bib: 4, name: 'Test Four', sex: 'women', age: 19 },
  { bib: 11, name: 'Test Eleven', sex: 'men', age: 27 },
  { bib: 12, name: 'Test Twelve', sex: 'women', age: 27 },
  { bib: 13, name: 'Test Thirteen', sex: 'men', age: 28 },
  { bib: 14, name: 'Test Fourteen', sex: 'men', age: 44 },
  { bib: 15, name: 'Test Fifteen', sex: 'women', age: 16 },
];

export function createTestStore(overrides: Partial<Store> = {}): Store {
  return {
    listSessions: () => testSessions,
    listResults: () => testResults,
    listEntrants: () => testEntrants,
    ...overrides,
  };
}
