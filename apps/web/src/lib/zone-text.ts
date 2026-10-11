import { zoneLabel, type ZoneNames } from './zone-label';

export type MomentTranslator = (
  key: 'time.withZone',
  values: { moment: string; zone: string },
) => string;

export function withZoneLabel(
  t: MomentTranslator,
  zoneNames: ZoneNames,
  moment: string,
  timeZone: string,
  instant: string,
): string {
  return t('time.withZone', { moment, zone: zoneLabel(zoneNames, timeZone, instant) });
}
