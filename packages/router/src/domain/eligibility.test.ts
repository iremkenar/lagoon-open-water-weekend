import { describe, expect, it } from 'vitest';
import type { Course } from './courses';
import { isEligible } from './eligibility';
import type { Entrant } from './entrants';

const course: Course = {
  id: 'c1',
  title: { tr: 'Deneme parkuru', en: 'Test course' },
  description: { tr: 'Açıklama', en: 'Description' },
  startLocation: { tr: 'Plaj', en: 'Beach' },
  finishLocation: { tr: 'Plaj', en: 'Beach' },
  distanceMeters: 3000,
  timeLimitSeconds: 9000,
  minimumAge: 16,
  maximumAge: null,
  mandatoryBuoy: true,
  timed: true,
  teams: false,
};

const entrantAged = (age: number): Entrant => ({
  bib: 1,
  name: 'Test One',
  courseId: 'c1',
  sex: 'men',
  age,
});

describe('isEligible', () => {
  it('rejects an entrant one year below the minimum age', () => {
    expect(isEligible(entrantAged(15), course)).toBe(false);
  });

  it('accepts an entrant exactly at the minimum age', () => {
    expect(isEligible(entrantAged(16), course)).toBe(true);
  });

  it('has no upper limit when the maximum age is null', () => {
    expect(isEligible(entrantAged(90), course)).toBe(true);
  });

  it('accepts an entrant exactly at the maximum age', () => {
    expect(isEligible(entrantAged(12), { ...course, minimumAge: 6, maximumAge: 12 })).toBe(true);
  });

  it('rejects an entrant one year above the maximum age', () => {
    expect(isEligible(entrantAged(13), { ...course, minimumAge: 6, maximumAge: 12 })).toBe(false);
  });
});
