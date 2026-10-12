import { describe, expect, it } from 'vitest';
import { formatAgeGroup } from './age-group';

const english = { women: 'W', men: 'M' };
const turkish = { women: 'K', men: 'E' };

describe('formatAgeGroup', () => {
  it.each([
    ['W 25-29', 'W 25-29', 'K 25-29'],
    ['M 25-29', 'M 25-29', 'E 25-29'],
    ['W U14', 'W U14', 'K U14'],
    ['M 70+', 'M 70+', 'E 70+'],
  ])('shows %s as %s in English and %s in Turkish', (code, en, tr) => {
    expect(formatAgeGroup(code, english)).toBe(en);
    expect(formatAgeGroup(code, turkish)).toBe(tr);
  });

  it('leaves the band untouched', () => {
    expect(formatAgeGroup('W 14-15', turkish)).toBe('K 14-15');
  });

  it.each(['X 25-29', '25-29', '', 'WM 25-29'])('rejects the code "%s"', (code) => {
    expect(() => formatAgeGroup(code, turkish)).toThrow(RangeError);
  });
});
