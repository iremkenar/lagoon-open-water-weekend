import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { BrowserContext, Page } from '@playwright/test';

export const themeCookieName = 'lagoon-theme';

export const themes = ['light', 'dark', 'high-contrast'] as const;
export type Theme = (typeof themes)[number];

type Messages = { [key: string]: string | Messages };

export function webMessages(locale: 'en' | 'tr'): Messages {
  const path = join(import.meta.dirname, '..', 'apps', 'web', 'messages', `${locale}.json`);
  return JSON.parse(readFileSync(path, 'utf8')) as Messages;
}

export function resultsCaption(locale: 'en' | 'tr'): string {
  const results = webMessages(locale).results as Messages;
  return results.caption as string;
}

export async function themeCookie(context: BrowserContext) {
  return (await context.cookies()).find((cookie) => cookie.name === themeCookieName);
}

export async function setThemeCookie(context: BrowserContext, theme: Theme, baseURL: string) {
  await context.addCookies([{ name: themeCookieName, value: theme, url: baseURL }]);
}

export async function pageAndTokenColour(page: Page, variable: string) {
  return page.evaluate((name) => {
    const probe = document.createElement('div');
    probe.style.backgroundColor = `var(${name})`;
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return { body: getComputedStyle(document.body).backgroundColor, resolved };
  }, variable);
}

export async function fontsLoaded(page: Page): Promise<string[]> {
  return page.evaluate(() =>
    [...document.fonts].filter((font) => font.status === 'loaded').map((font) => font.family),
  );
}

export function foreignRequests(requested: string[], origin: string): string[] {
  return requested.filter((url) => !url.startsWith(origin) && !/^(data|blob):/.test(url));
}
