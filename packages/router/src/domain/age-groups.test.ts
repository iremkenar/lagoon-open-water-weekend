import { describe, expect, it } from 'vitest';
import { ageBands, ageGroupFor } from './age-groups';

describe('ageBands', () => {
  it('lists youth bands, then five-year bands from 25, ending open at 70', () => {
    expect(ageBands).toEqual([
      'U14',
      '14-15',
      '16-17',
      '18-24',
      '25-29',
      '30-34',
      '35-39',
      '40-44',
      '45-49',
      '50-54',
      '55-59',
      '60-64',
      '65-69',
      '70+',
    ]);
  });
});

describe('ageGroupFor', () => {
  it.each([
    [0, 'U14'],
    [13, 'U14'],
    [14, '14-15'],
    [15, '14-15'],
    [16, '16-17'],
    [17, '16-17'],
    [18, '18-24'],
    [24, '18-24'],
    [25, '25-29'],
    [29, '25-29'],
    [30, '30-34'],
    [64, '60-64'],
    [65, '65-69'],
    [69, '65-69'],
    [70, '70+'],
    [101, '70+'],
  ])('puts age %i in band %s', (age, band) => {
    expect(ageGroupFor(age, 'women')).toBe(`W ${band}`);
    expect(ageGroupFor(age, 'men')).toBe(`M ${band}`);
  });

  it.each([-1, 25.5, Number.NaN])('rejects the age %s', (age) => {
    expect(() => ageGroupFor(age, 'men')).toThrow(RangeError);
  });
});
