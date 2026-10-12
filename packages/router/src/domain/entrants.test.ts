import { describe, expect, it } from 'vitest';
import { entrantSchema, type Entrant } from './entrants';

const entrant: Entrant = {
  bib: 101,
  name: 'Swimmer 101',
  courseId: '1500m',
  sex: 'women',
  age: 31,
};

describe('entrantSchema', () => {
  it('accepts a valid entrant', () => {
    expect(entrantSchema.safeParse(entrant).success).toBe(true);
  });

  it.each([
    ['a non-positive bib', { bib: 0 }],
    ['a fractional bib', { bib: 1.5 }],
    ['an empty name', { name: '' }],
    ['an empty course id', { courseId: '' }],
    ['an unknown sex', { sex: 'other' }],
    ['a negative age', { age: -1 }],
    ['a fractional age', { age: 30.5 }],
    ['an age over 120', { age: 121 }],
  ])('rejects %s', (_label, change) => {
    expect(entrantSchema.safeParse({ ...entrant, ...change }).success).toBe(false);
  });
});
