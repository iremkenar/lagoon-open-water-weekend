import { assertNever, type RouterInputs } from '@lagoon/shared';
import { EntrantTable } from '@lagoon/ui';
import { getMessages, getTranslations } from 'next-intl/server';
import { getEvent, getStartList } from '../lib/api';
import { formatAgeGroup } from '../lib/age-group';
import type { SiteLocale } from '../lib/format';
import { momentText } from '../lib/moment-text';

export interface CourseStartListProps {
  courseId: RouterInputs['startList']['byCourse']['courseId'];
  courseTitle: string;
  locale: SiteLocale;
}

export async function CourseStartList({ courseId, courseTitle, locale }: CourseStartListProps) {
  const t = await getTranslations({ locale });
  const { timeZones } = await getMessages({ locale });
  const [event, startList] = await Promise.all([getEvent(), getStartList(courseId)]);
  const sexLabels = { women: t('ageGroup.women'), men: t('ageGroup.men') };

  switch (startList.kind) {
    case 'unpublished':
      return (
        <p>
          {t('startLists.unpublished', {
            moment: momentText(t, timeZones, startList.publishesAt, event, locale),
          })}
        </p>
      );
    case 'teams':
      return <p>{t('startLists.teams')}</p>;
    case 'published':
      return (
        <EntrantTable
          caption={t('startLists.caption', { course: courseTitle })}
          headers={{ bib: t('table.bib'), name: t('table.name'), ageGroup: t('table.ageGroup') }}
          emptyMessage={t('startLists.empty')}
          rows={startList.entrants.map((e) => ({
            ...e,
            ageGroup: formatAgeGroup(e.ageGroup, sexLabels),
          }))}
        />
      );
    default:
      return assertNever(startList);
  }
}
