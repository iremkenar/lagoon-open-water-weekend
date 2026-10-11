import { LanguageSwitch, SkipLink, ThemeSwitch, parseThemeCookie, themeCookie } from '@lagoon/ui';
import { hasLocale } from 'next-intl';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { localeLabels } from '../../i18n/locales';
import { routing } from '../../i18n/routing';
import '../globals.css';

interface LocaleParams {
  params: Promise<{ locale: string }>;
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale });
  return { title: t('site.name'), description: t('home.description') };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleParams & { children: ReactNode }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const theme = parseThemeCookie((await cookies()).get(themeCookie.name)?.value);

  return (
    <html lang={locale} data-theme={theme ?? undefined}>
      <body className="min-h-screen antialiased">
        <SkipLink>{t('a11y.skipToContent')}</SkipLink>
        <header className="border-border-strong border-b">
          <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
            <LanguageSwitch
              label={t('language.label')}
              current={locale}
              languages={routing.locales.map((code) => ({
                code,
                label: localeLabels[code],
                href: `/${code}`,
              }))}
            />
            <ThemeSwitch
              legend={t('theme.legend')}
              initial={theme ?? 'system'}
              labels={{
                system: t('theme.system'),
                light: t('theme.light'),
                dark: t('theme.dark'),
                'high-contrast': t('theme.highContrast'),
              }}
            />
          </div>
        </header>
        <main id="main-content" tabIndex={-1}>
          {children}
        </main>
      </body>
    </html>
  );
}
