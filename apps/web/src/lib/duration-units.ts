import type { DurationUnits } from './format';

export function durationUnits(
  t: (key: 'duration.hour' | 'duration.minute' | 'duration.second') => string,
): DurationUnits {
  return { hour: t('duration.hour'), minute: t('duration.minute'), second: t('duration.second') };
}
