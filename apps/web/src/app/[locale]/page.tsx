import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '../../i18n/routing';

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
          <h1 className="mt-2 text-(length:--lg-text-display) font-bold uppercase">
            {t('site.name')}
          </h1>
        </div>
        <div aria-hidden="true" className="bg-accent h-2" />
      </div>
      <div className="mx-auto max-w-5xl space-y-4 px-4 py-10">
        <p>{t('home.intro')}</p>
        <p className="bg-surface-subtle border-border-strong text-fg-muted rounded-(--lg-radius) border p-4">
          {t('site.demoNotice')}
        </p>
      </div>
    </>
  );
}
