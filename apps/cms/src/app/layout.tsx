import { SkipLink, ThemeSwitch, parseThemeCookie, themeCookie } from '@lagoon/ui';
import { cookies } from 'next/headers';
import type { ReactNode } from 'react';
import { copy } from '../copy';
import './globals.css';

export const metadata = { title: copy.siteName };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = parseThemeCookie((await cookies()).get(themeCookie.name)?.value);

  return (
    <html lang="en" data-theme={theme ?? undefined}>
      <body className="min-h-screen antialiased">
        <SkipLink>{copy.skipToContent}</SkipLink>
        <header className="border-border-strong border-b">
          <div className="mx-auto max-w-5xl px-4 py-4">
            <ThemeSwitch
              legend={copy.theme.legend}
              initial={theme ?? 'system'}
              labels={{
                system: copy.theme.system,
                light: copy.theme.light,
                dark: copy.theme.dark,
                'high-contrast': copy.theme.highContrast,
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
