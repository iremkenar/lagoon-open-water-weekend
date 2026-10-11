import type { Metadata } from 'next';
import './globals.css';
import en from '../../messages/en.json';
import tr from '../../messages/tr.json';
import { localeLabels } from '../i18n/locales';

export const metadata: Metadata = {
  title: `${en.notFound.title} / ${tr.notFound.title}`,
};

const versions = [
  { lang: 'en', messages: en.notFound },
  { lang: 'tr', messages: tr.notFound },
] as const;

export default function GlobalNotFound() {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <main className="mx-auto max-w-3xl space-y-8 px-4 py-10">
          {versions.map(({ lang, messages }, index) => {
            const Heading = index === 0 ? 'h1' : 'h2';
            return (
              <section key={lang} lang={lang}>
                <Heading>{messages.title}</Heading>
                <p>{messages.body}</p>
                <a href={`/${lang}`}>
                  {messages.home} ({localeLabels[lang]})
                </a>
              </section>
            );
          })}
        </main>
      </body>
    </html>
  );
}
