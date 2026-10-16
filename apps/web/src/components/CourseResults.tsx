import { assertNever, type RouterInputs } from '@lagoon/shared';
import { EntrantTable, ResultsTable, type ResultsTableRow } from '@lagoon/ui';
import { getMessages, getTranslations } from 'next-intl/server';
import { getEvent, getStandings } from '../lib/api';
import { formatAgeGroup } from '../lib/age-group';
import { formatBehind, formatFinishTime, type SiteLocale } from '../lib/format';
import { momentText } from '../lib/moment-text';

export interface CourseResultsProps {
  courseId: RouterInputs['results']['standings']['courseId'];
  courseTitle: string;
  locale: SiteLocale;
}

export async function CourseResults({ courseId, courseTitle, locale }: CourseResultsProps) {
  const t = await getTranslations({ locale });
  const { timeZones } = await getMessages({ locale });
  const [event, standings] = await Promise.all([getEvent(), getStandings(courseId)]);
  const sexLabels = { women: t('ageGroup.women'), men: t('ageGroup.men') };
  const ageGroup = (code: string) => formatAgeGroup(code, sexLabels);

  switch (standings.kind) {
    case 'notStarted':
      return (
        <p>
          {standings.startsAt === null
            ? t('results.notScheduled')
            : t('results.notStarted', {
                moment: momentText(t, timeZones, standings.startsAt, event, locale),
              })}
        </p>
      );
    case 'teams':
      return <p>{t('results.teams')}</p>;
    case 'untimed':
      return (
        <div className="space-y-3">
          <p>{t('results.untimedNote')}</p>
          <EntrantTable
            caption={t('results.untimedCaption', { course: courseTitle })}
            headers={{ bib: t('table.bib'), name: t('table.name'), ageGroup: t('table.ageGroup') }}
            emptyMessage={t('results.empty')}
            rows={standings.finishers.map((f) => ({ ...f, ageGroup: ageGroup(f.ageGroup) }))}
          />
        </div>
      );
    case 'timed': {
      const rows: ResultsTableRow[] = [
        ...standings.finishers.map((finisher) => ({
          id: String(finisher.bib),
          rank: finisher.rank,
          bib: finisher.bib,
          name: finisher.name,
          ageGroup: ageGroup(finisher.ageGroup),
          status: 'finished' as const,
          time: formatFinishTime(finisher.finishSeconds),
          timeBehind: formatBehind(finisher.secondsBehind),
          medal: finisher.medal,
          plaque: finisher.plaque,
        })),
        ...standings.nonFinishers.map((swimmer) => ({
          id: String(swimmer.bib),
          rank: null,
          bib: swimmer.bib,
          name: swimmer.name,
          ageGroup: ageGroup(swimmer.ageGroup),
          status: swimmer.status,
          time: null,
          timeBehind: null,
          medal: false,
          plaque: false,
        })),
      ];
      if (rows.length === 0) return <p>{t('results.empty')}</p>;
      return (
        <ResultsTable
          caption={t('results.caption', { course: courseTitle })}
          headers={{
            rank: t('table.rank'),
            bib: t('table.bib'),
            name: t('table.name'),
            ageGroup: t('table.ageGroup'),
            time: t('table.time'),
            timeBehind: t('table.behind'),
          }}
          statusLabels={{
            DNF: t('status.DNF'),
            DNS: t('status.DNS'),
            DSQ: t('status.DSQ'),
            OTL: t('status.OTL'),
          }}
          awardLabels={{ medal: t('awards.medal'), plaque: t('awards.plaque') }}
          rows={rows}
        />
      );
    }
    default:
      return assertNever(standings);
  }
}
