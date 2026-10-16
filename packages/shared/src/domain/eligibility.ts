import type { Course } from './courses';
import type { Entrant } from './entrants';

export function isEligible(entrant: Entrant, course: Course): boolean {
  const belowMinimum = entrant.age < course.minimumAge;
  const aboveMaximum = course.maximumAge !== null && entrant.age > course.maximumAge;
  return !belowMinimum && !aboveMaximum;
}
