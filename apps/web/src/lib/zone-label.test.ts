import { createTranslator } from 'use-intl/core';
import { describe, expect, it } from 'vitest';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { withZone, zoneLabel } from './zone-label';

const translators = {
  en: createTranslator({ locale: 'en', messages: en }),
  tr: createTranslator({ locale: 'tr', messages: tr }),
};

const instant = '2027-05-29T08:30:00+03:00';

describe('zoneLabel', () => {
  it('names the zone from the message file in each language, with the offset of the instant', () => {
    expect(zoneLabel(translators.en, 'Europe/Istanbul', instant)).toBe('Türkiye time, UTC+3');
    expect(zoneLabel(translators.tr, 'Europe/Istanbul', instant)).toBe('Türkiye saati, UTC+3');
  });

  it('falls back to the zone identifier when the message file has no name for the zone', () => {
    expect(zoneLabel(translators.en, 'Europe/Berlin', '2027-05-29T08:30:00+02:00')).toBe(
      'Europe/Berlin, UTC+2',
    );
  });

  it('never uses the built-in zone names', () => {
    expect(zoneLabel(translators.en, 'Europe/Istanbul', instant)).not.toMatch(/GMT|TRT/);
  });
});

describe('withZone', () => {
  it('puts the zone label after the moment', () => {
    expect(withZone(translators.en, '08:30', 'Türkiye time, UTC+3')).toBe(
      '08:30 (Türkiye time, UTC+3)',
    );
  });
});
