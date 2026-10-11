import { offsetLabel } from './format';

export type ZoneNames = Readonly<Record<string, string>>;

export function zoneLabel(names: ZoneNames, timeZone: string, instant: string): string {
  return `${names[timeZone] ?? timeZone}, ${offsetLabel(instant)}`;
}
