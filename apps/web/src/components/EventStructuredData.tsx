import { getTranslations } from 'next-intl/server';
import { getCourses, getEvent } from '../lib/api';
import type { SiteLocale } from '../lib/format';
import { siteUrl } from '../lib/site';
import { eventJsonLd } from '../lib/structured-data';
import { JsonLd } from './JsonLd';

export async function EventStructuredData({ locale }: { locale: SiteLocale }) {
  const t = await getTranslations({ locale });
  const [event, courses] = await Promise.all([getEvent(), getCourses()]);
  return (
    <JsonLd
      data={eventJsonLd({
        event,
        courses,
        locale,
        base: siteUrl(),
        description: t('home.description'),
      })}
    />
  );
}
