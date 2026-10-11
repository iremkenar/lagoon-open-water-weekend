import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex, relativeLuminance } from './contrast';

describe('parseHex', () => {
  it('reads six-digit hex', () => {
    expect(parseHex('#1C1F23')).toEqual([28, 31, 35]);
  });

  it('reads three-digit hex', () => {
    expect(parseHex('#fff')).toEqual([255, 255, 255]);
  });

  it('rejects anything that is not hex', () => {
    expect(() => parseHex('rgb(0,0,0)')).toThrow('Not a hex colour');
  });
});

describe('relativeLuminance', () => {
  it('is 1 for white and 0 for black', () => {
    expect(relativeLuminance('#ffffff')).toBeCloseTo(1, 5);
    expect(relativeLuminance('#000000')).toBeCloseTo(0, 5);
  });
});

describe('contrastRatio', () => {
  it('is 21 for black on white in either order', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#ffffff', '#000000')).toBeCloseTo(21, 5);
  });

  it('is 1 for identical colours', () => {
    expect(contrastRatio('#F2B705', '#F2B705')).toBeCloseTo(1, 5);
  });

  it('matches the WCAG reference value for grey #777 on white', () => {
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2);
  });
});
