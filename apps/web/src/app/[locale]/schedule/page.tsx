import { Hero, Skeleton } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { ScheduleSection } from '../../../components/ScheduleSection';
import { routing } from '../../../i18n/routing';

interface ScheduleProps {
  params: Promise<{ locale: string }>;
}

export default async function SchedulePage({ params }: ScheduleProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });

  return (
    <>
      <Hero compact title={t('schedule.title')} />
      <div className="mx-auto max-w-5xl px-4 py-10">
        <Suspense fallback={<Skeleton label={t('schedule.loading')} lines={6} />}>
          <ScheduleSection locale={locale} />
        </Suspense>
      </div>
    </>
  );
}
