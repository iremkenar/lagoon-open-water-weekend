import { expect, test } from '@playwright/test';

const locales = ['en', 'tr'] as const;
const paths = [
  '',
  '/courses',
  '/courses/1500m',
  '/courses/3km',
  '/courses/6km',
  '/courses/relay',
  '/courses/kids',
  '/schedule',
  '/start-lists',
  '/results',
  '/photo-credits',
];

for (const locale of locales) {
  for (const path of paths) {
    test(`/${locale}${path} logs no console error, warning or hydration message`, async ({
      page,
    }) => {
      const messages: string[] = [];
      page.on('console', (message) => {
        if (['error', 'warning'].includes(message.type())) {
          messages.push(`${message.type()}: ${message.text()}`);
        }
      });
      page.on('pageerror', (error) => messages.push(`pageerror: ${error.message}`));
      page.on('requestfailed', (request) => {
        if (request.failure()?.errorText !== 'net::ERR_ABORTED') {
          messages.push(`requestfailed: ${request.url()}`);
        }
      });

      const response = await page.goto(`/${locale}${path}`);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await page.waitForFunction(() => document.readyState === 'complete');
      expect(messages.filter((text) => /hydrat/i.test(text))).toEqual([]);
      expect(messages).toEqual([]);
    });
  }
}
