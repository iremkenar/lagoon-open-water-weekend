import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { NotFoundMarker } from '../../components/NavState';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = await getTranslations({ locale });
  return { title: t('notFound.title') };
}

export default async function LocaleNotFound() {
  const locale = await getLocale();
  const t = await getTranslations({ locale });

  return (
    <div className="mx-auto max-w-5xl space-y-4 px-4 py-12">
      <NotFoundMarker />
      <h1 className="text-display font-bold uppercase">{t('notFound.title')}</h1>
      <p className="max-w-prose text-lg">{t('notFound.body')}</p>
      <a
        href={`/${locale}`}
        className="bg-accent text-on-accent border-button-border inline-flex min-h-(--lg-space-touch) items-center rounded-(--lg-radius) border-2 px-5 py-2 font-bold"
      >
        {t('notFound.home')}
      </a>
    </div>
  );
}
