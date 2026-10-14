import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

const cases = [
  { locale: 'en', path: '' },
  { locale: 'tr', path: '' },
  { locale: 'en', path: '/courses/6km' },
  { locale: 'en', path: '/courses/kids' },
  { locale: 'en', path: '/schedule' },
  { locale: 'en', path: '/start-lists' },
  { locale: 'en', path: '/results' },
  { locale: 'en', path: '/photo-credits' },
];

for (const { locale, path } of cases) {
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
