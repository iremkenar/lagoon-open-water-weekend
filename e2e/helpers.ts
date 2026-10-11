import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { eventClock, ports } from './constants';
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

export async function expectNoAccessibilityViolations(page: Page) {
  const results = await new AxeBuilder({ page }).analyze();
  const summary = results.violations.map((violation) => ({
    rule: violation.id,
    impact: violation.impact,
    targets: violation.nodes.map((node) => node.target.join(' ')),
  }));
  expect(summary).toEqual([]);
}

export interface RunningApi {
  stop: () => void;
}

export async function startApi(options: { delayMs?: number } = {}): Promise<RunningApi> {
  const child = spawn('npm', ['run', 'start', '-w', '@lagoon/api'], {
    cwd: join(import.meta.dirname, '..'),
    env: {
      ...process.env,
      PORT: String(ports.apiOnDemand),
      TEST_CONTROLS: '1',
      NOW: eventClock,
      ...(options.delayMs === undefined ? {} : { TEST_API_DELAY_MS: String(options.delayMs) }),
    },
    detached: true,
    stdio: 'ignore',
  });
  const stop = () => {
    if (child.pid !== undefined) {
      try {
        process.kill(-child.pid);
      } catch {
        return;
      }
    }
  };
  const url = `http://127.0.0.1:${ports.apiOnDemand}/event.get`;
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    try {
      if ((await fetch(url)).ok) return { stop };
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 200));
    }
  }
  stop();
  throw new Error('The API did not start in time');
}
