import { getTranslations } from 'next-intl/server';
import type { SiteLocale } from '../lib/format';

export async function ResultsLegend({ locale }: { locale: SiteLocale }) {
  const t = await getTranslations({ locale });
  const columns = [
    { id: 'rank', term: t('table.rank'), text: t('legend.rank') },
    { id: 'bib', term: t('table.bib'), text: t('legend.bib') },
    { id: 'ageGroup', term: t('table.ageGroup'), text: t('legend.ageGroup') },
    { id: 'time', term: t('table.time'), text: t('legend.time') },
    { id: 'behind', term: t('table.behind'), text: t('legend.behind') },
    { id: 'medal', term: t('awards.medal'), text: t('legend.medal') },
    { id: 'plaque', term: t('awards.plaque'), text: t('legend.plaque') },
  ];
  const codes = [
    { id: 'DNF', text: t('legend.DNF') },
    { id: 'DNS', text: t('legend.DNS') },
    { id: 'DSQ', text: t('legend.DSQ') },
    { id: 'OTL', text: t('legend.OTL') },
  ];
  return (
    <section aria-labelledby="results-legend-heading" className="space-y-4">
      <h2 id="results-legend-heading" className="font-heading text-2xl font-bold uppercase">
        {t('legend.heading')}
      </h2>
      <dl className="grid gap-3 sm:grid-cols-2">
        {columns.map((item) => (
          <div key={item.id} className="border-border-strong border-b pb-2">
            <dt className="font-bold">{item.term}</dt>
            <dd>{item.text}</dd>
          </div>
        ))}
      </dl>
      <h3 className="text-xl font-bold">{t('legend.codesHeading')}</h3>
      <dl className="grid gap-3 sm:grid-cols-2">
        {codes.map((code) => (
          <div key={code.id} className="border-border-strong border-b pb-2">
            <dt className="font-bold" lang="en">
              {code.id}
            </dt>
            <dd>{code.text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
