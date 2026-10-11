import { Button, ResultsTable } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '../../i18n/routing';
import { sampleResults } from '../../sample-results';

interface HomeProps {
  params: Promise<{ locale: string }>;
}

export default async function HomePage({ params }: HomeProps) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations();

  return (
    <>
      <div className="bg-surface-inverse text-fg-inverse">
        <div className="mx-auto max-w-5xl px-4 py-12 sm:py-16">
          <p className="text-accent-on-dark text-lg font-bold tracking-widest uppercase">
            {t('home.eyebrow')}
          </p>
          <h1 className="text-display mt-2 font-bold uppercase">{t('site.name')}</h1>
        </div>
        <div aria-hidden="true" className="bg-accent h-2" />
      </div>
      <div className="mx-auto max-w-5xl space-y-10 px-4 py-10">
        <div className="space-y-4">
          <p>{t('home.intro')}</p>
          <p className="bg-surface-subtle border-border-strong text-fg-muted rounded-(--lg-radius) border p-4">
            {t('site.demoNotice')}
          </p>
        </div>
        <section className="space-y-4">
          <h2 className="text-xl">{t('components.heading')}</h2>
          <div className="flex flex-wrap gap-4">
            <Button>{t('components.primaryButton')}</Button>
            <Button variant="secondary">{t('components.secondaryButton')}</Button>
          </div>
        </section>
        <ResultsTable
          lang={locale}
          caption={t('results.caption')}
          headers={{
            rank: t('results.rank'),
            bib: t('results.bib'),
            name: t('results.name'),
            ageGroup: t('results.ageGroup'),
            time: t('results.time'),
            timeBehind: t('results.timeBehind'),
          }}
          statusLabels={{
            DNF: t('results.status.DNF'),
            DNS: t('results.status.DNS'),
            DSQ: t('results.status.DSQ'),
            OTL: t('results.status.OTL'),
          }}
          emptyLabel={t('results.empty')}
          rows={sampleResults}
        />
      </div>
    </>
  );
}
