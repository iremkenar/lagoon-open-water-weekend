import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { zoneLabel } from './zone-label';

const instant = '2027-05-29T08:30:00+03:00';

describe('zoneLabel', () => {
  it('names the zone from the message file in each language, with the offset of the instant', () => {
    expect(zoneLabel(en.timeZones, 'Europe/Istanbul', instant)).toBe('Türkiye time, UTC+3');
    expect(zoneLabel(tr.timeZones, 'Europe/Istanbul', instant)).toBe('Türkiye saati, UTC+3');
  });

  it('falls back to the zone identifier when the message file has no name for the zone', () => {
    expect(zoneLabel(en.timeZones, 'Europe/Berlin', '2027-05-29T08:30:00+02:00')).toBe(
      'Europe/Berlin, UTC+2',
    );
  });

  it('never uses the built-in zone names', () => {
    expect(zoneLabel(en.timeZones, 'Europe/Istanbul', instant)).not.toMatch(/GMT|TRT/);
  });

  it('has a name in every language for the event zone', () => {
    expect(en.timeZones['Europe/Istanbul']).not.toBe(tr.timeZones['Europe/Istanbul']);
  });
});
