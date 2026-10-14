import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import AxeBuilder from '@axe-core/playwright';
import { spawn } from 'node:child_process';
import { eventClock, fakeJwtSecret, ports } from './constants';
import { expect, type BrowserContext, type Locator, type Page } from '@playwright/test';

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
  return requested.filter(
    (url) => !/^(data|blob):/.test(url) && new URL(url).origin !== new URL(origin).origin,
  );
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
  stop: () => Promise<void>;
}

const apiUrl = `http://127.0.0.1:${ports.apiOnDemand}/event.get`;

async function answers(): Promise<boolean> {
  try {
    await fetch(apiUrl, { signal: AbortSignal.timeout(5000) });
    return true;
  } catch {
    return false;
  }
}

async function waitFor(condition: () => Promise<boolean>, what: string, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Timed out waiting for ${what}`);
}

export async function startApi(
  options: { delayMs?: number; now?: string } = {},
): Promise<RunningApi> {
  if (await answers()) {
    throw new Error(`Port ${ports.apiOnDemand} already answers: a leftover API is running`);
  }
  const child = spawn('npm', ['run', 'start', '-w', '@lagoon/api'], {
    cwd: join(import.meta.dirname, '..'),
    env: {
      ...process.env,
      PORT: String(ports.apiOnDemand),
      TEST_CONTROLS: '1',
      JWT_SECRET: fakeJwtSecret,
      NOW: options.now ?? eventClock,
      ...(options.delayMs === undefined ? {} : { TEST_API_DELAY_MS: String(options.delayMs) }),
    },
    detached: true,
    stdio: 'ignore',
  });
  let failure: Error | undefined;
  child.on('error', (error) => {
    failure = error;
  });
  const stop = async () => {
    if (child.pid !== undefined) {
      try {
        process.kill(-child.pid);
      } catch {
        return;
      }
    }
    await waitFor(async () => !(await answers()), 'the API to stop', 10_000);
  };
  try {
    await waitFor(
      async () => failure !== undefined || (await answers()),
      'the API to start',
      15_000,
    );
    if (failure) throw failure;
  } catch (error) {
    await stop();
    throw error;
  }
  return { stop };
}

export interface TargetGeometry {
  visual: { width: number; height: number; centreX: number; centreY: number };
  hit: { left: number; right: number; top: number; bottom: number; width: number; height: number };
  cornersHitTheControl: boolean;
  justOutsideHitsSomethingElse: boolean;
}

export async function targetGeometry(locator: Locator): Promise<TargetGeometry> {
  await locator.scrollIntoViewIfNeeded();
  return locator.evaluate((element) => {
    const rect = element.getBoundingClientRect();
    const extension = getComputedStyle(element, '::before');
    const hasExtension = extension.content !== 'none' && extension.position === 'absolute';
    const left = hasExtension
      ? rect.left + element.clientLeft + parseFloat(extension.left)
      : rect.left;
    const top = hasExtension ? rect.top + element.clientTop + parseFloat(extension.top) : rect.top;
    const width = hasExtension ? parseFloat(extension.width) : rect.width;
    const height = hasExtension ? parseFloat(extension.height) : rect.height;
    const hits = (x: number, y: number) => {
      const found = document.elementFromPoint(x, y);
      return found !== null && element.contains(found);
    };
    const inset = 1;
    const cornersHitTheControl = [
      [left + inset, top + inset],
      [left + width - inset, top + inset],
      [left + inset, top + height - inset],
      [left + width - inset, top + height - inset],
    ].every(([x, y]) => hits(x as number, y as number));
    const outside = 1;
    const justOutsideHitsSomethingElse = [
      [left - outside, top + height / 2],
      [left + width + outside, top + height / 2],
    ].every(([x, y]) => !hits(x as number, y as number));
    return {
      visual: {
        width: rect.width,
        height: rect.height,
        centreX: rect.left + rect.width / 2,
        centreY: rect.top + rect.height / 2,
      },
      hit: { left, right: left + width, top, bottom: top + height, width, height },
      cornersHitTheControl,
      justOutsideHitsSomethingElse,
    };
  });
}
