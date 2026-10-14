import { SiteFooter, SkipLink, ThemeSwitch, parseThemeCookie, themeCookie } from '@lagoon/ui';
import { NextIntlClientProvider, hasLocale } from 'next-intl';
import { getMessages, getTranslations, setRequestLocale } from 'next-intl/server';
import { cookies } from 'next/headers';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { IndexingProvider } from '../../components/IndexingState';
import { NavStateProvider } from '../../components/NavState';
import { OfflineBanner } from '../../components/OfflineBanner';
import { PathLanguageSwitch } from '../../components/PathLanguageSwitch';
import { PhotoBackground } from '../../components/PhotoBackground';
import { PhotoSourcesNote } from '../../components/PhotoSourcesNote';
import { ServiceWorkerRegistration } from '../../components/ServiceWorkerRegistration';
import { SiteNav } from '../../components/SiteNav';
import { localeLabels } from '../../i18n/locales';
import { routing } from '../../i18n/routing';
import { footerImageId } from '../../lib/images';
import { indexingAllowed, siteUrl } from '../../lib/site';
import '../globals.css';

interface LocaleParams {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: LocaleParams): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale });
  return {
    title: { default: t('site.name'), template: `%s | ${t('site.name')}` },
    description: t('home.description'),
    metadataBase: new URL(siteUrl()),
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
        <NextIntlClientProvider
          locale={locale}
          messages={{ error: messages.error, offline: messages.offline }}
        >
          <IndexingProvider indexing={indexingAllowed()}>
            <NavStateProvider>
              <ServiceWorkerRegistration />
              <OfflineBanner />
              <header className="border-border-strong border-b">
                <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2 sm:flex-nowrap">
                  <SiteNav
                    label={t('nav.label')}
                    links={[
                      { href: `/${locale}`, label: t('nav.home') },
                      { href: `/${locale}/courses`, label: t('nav.courses') },
                      { href: `/${locale}/schedule`, label: t('nav.schedule') },
                      { href: `/${locale}/start-lists`, label: t('nav.startLists') },
                      { href: `/${locale}/results`, label: t('nav.results') },
                    ]}
                  />
                  <div className="ml-auto flex items-center gap-3">
                    <PathLanguageSwitch
                      label={t('language.label')}
                      current={locale}
                      languages={routing.locales.map((code) => ({
                        code,
                        label: localeLabels[code],
                      }))}
                    />
                    <ThemeSwitch
                      legend={t('theme.legend')}
                      initial={theme}
                      labels={{
                        light: t('theme.light'),
                        dark: t('theme.dark'),
                        'high-contrast': t('theme.highContrast'),
                      }}
                    />
                  </div>
                </div>
              </header>
              <main id="main-content" tabIndex={-1}>
                {children}
              </main>
              <SiteFooter
                label={t('footer.label')}
                background={<PhotoBackground imageId={footerImageId} />}
                sourcesNote={<PhotoSourcesNote locale={locale} />}
                notices={[t('site.demoNotice'), t('people.syntheticNote')]}
                links={[
                  { href: `/${locale}`, label: t('nav.home') },
                  { href: `/${locale}/courses`, label: t('nav.courses') },
                  { href: `/${locale}/schedule`, label: t('nav.schedule') },
                  { href: `/${locale}/start-lists`, label: t('nav.startLists') },
                  { href: `/${locale}/results`, label: t('nav.results') },
                ]}
              />
            </NavStateProvider>
          </IndexingProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
