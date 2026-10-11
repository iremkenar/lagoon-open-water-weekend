import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { expect, type BrowserContext, type Page } from '@playwright/test';

export const themeCookieName = 'lagoon-theme';

export const themes = ['light', 'dark', 'high-contrast'] as const;
export type Theme = (typeof themes)[number];

type Messages = { [key: string]: string | Messages };

export function webMessages(locale: 'en' | 'tr'): Messages {
  const path = join(import.meta.dirname, '..', 'apps', 'web', 'messages', `${locale}.json`);
  return JSON.parse(readFileSync(path, 'utf8')) as Messages;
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

export const eventClock = '2027-05-30T09:30:00+03:00';

export async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const summary = results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    targets: violation.nodes.map((node) => node.target.join(' ')),
  }));
  expect(summary).toEqual([]);
}
