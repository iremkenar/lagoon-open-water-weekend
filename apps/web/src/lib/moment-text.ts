import type { EventInfo } from '@lagoon/shared';
import { formatMoment, type SiteLocale } from './format';
import { withZoneLabel, type MomentTranslator } from './zone-text';
import type { ZoneNames } from './zone-label';

export function momentText(
  t: MomentTranslator,
  zoneNames: ZoneNames,
  instant: string,
  event: Pick<EventInfo, 'timeZone'>,
  locale: SiteLocale,
): string {
  return withZoneLabel(
    t,
    zoneNames,
    formatMoment(instant, event.timeZone, locale),
    event.timeZone,
    instant,
  );
}
