import type { Entrant, Result } from '@lagoon/shared';

export const entrantOne: Entrant = {
  bib: 1,
  name: 'Test One',
  courseId: 'c1',
  sex: 'women',
  age: 30,
};
export const entrantTwo: Entrant = {
  bib: 2,
  name: 'Test Two',
  courseId: 'c2',
  sex: 'men',
  age: 41,
};
export const entrantThree: Entrant = {
  bib: 3,
  name: 'Test Three',
  courseId: 'c1',
  sex: 'men',
  age: 52,
};

export const resultOne: Result = {
  bib: 1,
  name: 'Test One',
  courseId: 'c1',
  status: 'finished',
  finishSeconds: 1800,
};
export const resultTwo: Result = {
  bib: 2,
  name: 'Test Two',
  courseId: 'c2',
  status: 'DNF',
  finishSeconds: null,
};
export const resultThree: Result = {
  bib: 3,
  name: 'Test Three',
  courseId: 'c1',
  status: 'DNS',
  finishSeconds: null,
};

export const entrants = [entrantOne, entrantTwo, entrantThree];
export const results = [resultOne, resultTwo, resultThree];
