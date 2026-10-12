import { describe, expect, it } from 'vitest';
import { classifyStandings } from './classification';
import type { Entrant } from './entrants';
import type { Result } from './schemas';

const entrant = (bib: number, sex: Entrant['sex'], age: number): Entrant => ({
  bib,
  name: `Test ${bib}`,
  courseId: 'c1',
  sex,
  age,
});

const finished = (bib: number, finishSeconds: number): Result => ({
  bib,
  name: `Test ${bib}`,
  courseId: 'c1',
  status: 'finished',
  finishSeconds,
});

describe('classifyStandings', () => {
  it('adds the age group of the entrant to each finisher', () => {
    const standings = classifyStandings(
      [entrant(1, 'women', 31), entrant(2, 'men', 13)],
      [finished(1, 1800), finished(2, 1900)],
    );
    expect(standings.map((s) => [s.bib, s.ageGroup])).toEqual([
      [1, 'W 30-34'],
      [2, 'M U14'],
    ]);
  });

  it('keeps the overall rank and time behind from the ranking', () => {
    const standings = classifyStandings(
      [entrant(1, 'women', 31), entrant(2, 'men', 31)],
      [finished(1, 1900), finished(2, 1800)],
    );
    expect(standings.map((s) => [s.bib, s.rank, s.secondsBehind])).toEqual([
      [2, 1, 0],
      [1, 2, 100],
    ]);
  });

  it('ranks within each age group separately, women and men apart', () => {
    const standings = classifyStandings(
      [entrant(1, 'men', 31), entrant(2, 'women', 31), entrant(3, 'men', 32)],
      [finished(1, 1700), finished(2, 1800), finished(3, 1900)],
    );
    expect(standings.map((s) => [s.bib, s.ageGroupRank])).toEqual([
      [1, 1],
      [2, 1],
      [3, 2],
    ]);
  });

  it('gives equal times in an age group the same rank and skips the next', () => {
    const standings = classifyStandings(
      [entrant(1, 'men', 30), entrant(2, 'men', 31), entrant(3, 'men', 32), entrant(4, 'men', 33)],
      [finished(1, 1700), finished(2, 1800), finished(3, 1800), finished(4, 1900)],
    );
    expect(standings.map((s) => s.ageGroupRank)).toEqual([1, 2, 2, 4]);
  });

  it('awards a medal to the top three of each age group only', () => {
    const entrants = [1, 2, 3, 4].map((bib) => entrant(bib, 'women', 40));
    const standings = classifyStandings(entrants, [
      finished(1, 1700),
      finished(2, 1800),
      finished(3, 1900),
      finished(4, 2000),
    ]);
    expect(standings.map((s) => s.medal)).toEqual([true, true, true, false]);
  });

  it('awards a plaque to the top three overall across age groups', () => {
    const entrants = [
      entrant(1, 'men', 20),
      entrant(2, 'women', 45),
      entrant(3, 'men', 60),
      entrant(4, 'women', 20),
    ];
    const standings = classifyStandings(entrants, [
      finished(1, 1700),
      finished(2, 1800),
      finished(3, 1900),
      finished(4, 2000),
    ]);
    expect(standings.map((s) => s.plaque)).toEqual([true, true, true, false]);
  });

  it('leaves out results that did not finish', () => {
    const dnf: Result = { ...finished(2, 0), status: 'DNF', finishSeconds: null };
    const standings = classifyStandings(
      [entrant(1, 'men', 30), entrant(2, 'men', 30)],
      [finished(1, 1800), dnf],
    );
    expect(standings.map((s) => s.bib)).toEqual([1]);
  });

  it('throws when a finisher has no entrant', () => {
    expect(() => classifyStandings([], [finished(5, 1800)])).toThrow('No entrant with bib 5');
  });

  it('throws when two entrants share a bib', () => {
    expect(() =>
      classifyStandings([entrant(3, 'men', 30), entrant(3, 'women', 40)], [finished(3, 1800)]),
    ).toThrow('Duplicate entrant bib 3');
  });

  it('throws when two results share a bib', () => {
    expect(() =>
      classifyStandings([entrant(3, 'men', 30)], [finished(3, 1800), finished(3, 1900)]),
    ).toThrow('Duplicate result bib 3');
  });

  it('gives the same standings for any input order', () => {
    const entrants = [1, 2, 3, 4, 5].map((bib) =>
      entrant(bib, bib % 2 ? 'men' : 'women', 30 + bib),
    );
    const results = [finished(1, 1900), finished(2, 1700), finished(3, 1800), finished(4, 1800)];
    const expected = classifyStandings(entrants, results);
    expect(classifyStandings([...entrants].reverse(), [...results].reverse())).toEqual(expected);
  });

  it('awards more than three medals when a tie shares third place in an age group', () => {
    const entrants = [1, 2, 3, 4, 5].map((bib) => entrant(bib, 'men', 40));
    const standings = classifyStandings(entrants, [
      finished(1, 1700),
      finished(2, 1800),
      finished(3, 1900),
      finished(4, 1900),
      finished(5, 2000),
    ]);
    expect(standings.map((s) => [s.ageGroupRank, s.medal])).toEqual([
      [1, true],
      [2, true],
      [3, true],
      [3, true],
      [5, false],
    ]);
  });

  it('awards more than three plaques when a tie shares third place overall', () => {
    const entrants = [
      entrant(1, 'men', 20),
      entrant(2, 'women', 30),
      entrant(3, 'men', 40),
      entrant(4, 'women', 50),
      entrant(5, 'men', 60),
    ];
    const standings = classifyStandings(entrants, [
      finished(1, 1700),
      finished(2, 1800),
      finished(3, 1900),
      finished(4, 1900),
      finished(5, 2000),
    ]);
    expect(standings.map((s) => s.plaque)).toEqual([true, true, true, true, false]);
  });
});
