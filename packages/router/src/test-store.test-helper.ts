import type { Store } from './context';
import type { Result, Session } from './domain';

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
];

export function createTestStore(overrides: Partial<Store> = {}): Store {
  return {
    listSessions: () => testSessions,
    listResults: () => testResults,
    ...overrides,
  };
}
