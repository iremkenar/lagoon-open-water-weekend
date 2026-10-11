import { SkipLink, ThemeSwitch, parseThemeCookie, themeCookie } from '@lagoon/ui';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { NavStateProvider } from '../../components/NavState';
import { PathLanguageSwitch } from '../../components/PathLanguageSwitch';
import { SiteNav } from '../../components/SiteNav';
import { localeLabels } from '../../i18n/locales';
import { routing } from '../../i18n/routing';
import { indexingAllowed, siteUrl } from '../../lib/site';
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
  return {
    title: { default: t('site.name'), template: `%s | ${t('site.name')}` },
    description: t('home.description'),
    metadataBase: new URL(siteUrl()),
    robots: { index: indexingAllowed(), follow: indexingAllowed() },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: LocaleParams & { children: ReactNode }) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale });
  const messages = await getMessages({ locale });
  const theme = parseThemeCookie((await cookies()).get(themeCookie.name)?.value);

  return (
    <html lang={locale} data-theme={theme ?? undefined}>
      <body className="min-h-screen antialiased">
        <SkipLink>{t('a11y.skipToContent')}</SkipLink>
        <NextIntlClientProvider locale={locale} messages={{ error: messages.error }}>
          <NavStateProvider>
            <header className="border-border-strong border-b">
              <div className="mx-auto flex max-w-5xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex flex-col gap-2">
                  <SiteNav
                    label={t('nav.label')}
                    links={[
                      { href: `/${locale}`, label: t('nav.home') },
                      { href: `/${locale}/courses`, label: t('nav.courses') },
                      { href: `/${locale}/schedule`, label: t('nav.schedule') },
                    ]}
                  />
                  <PathLanguageSwitch
                    label={t('language.label')}
                    current={locale}
                    languages={routing.locales.map((code) => ({ code, label: localeLabels[code] }))}
                  />
                </div>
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
          </NavStateProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
