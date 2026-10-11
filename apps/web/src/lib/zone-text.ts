import { zoneLabel, type ZoneNames } from './zone-label';

interface ZoneTranslator {
  (key: 'time.withZone', values: { moment: string; zone: string }): string;
  raw(key: 'timeZones'): unknown;
}

export function withZoneLabel(
  t: ZoneTranslator,
  moment: string,
  timeZone: string,
  instant: string,
): string {
  const zone = zoneLabel(t.raw('timeZones') as ZoneNames, timeZone, instant);
  return t('time.withZone', { moment, zone });
}
