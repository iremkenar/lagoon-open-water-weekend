import { expect, test } from '@playwright/test';

const themes = ['light', 'dark', 'high-contrast'] as const;
const locales = ['en', 'tr'] as const;

test.describe('at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const locale of locales) {
    for (const theme of themes) {
      test(`/${locale} in the ${theme} theme has no horizontal scroll`, async ({
        page,
        context,
        baseURL,
      }) => {
        await context.addCookies([{ name: 'lagoon-theme', value: theme, url: baseURL ?? '' }]);
        await page.goto(`/${locale}`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

        const widths = await page.evaluate(() => ({
          page: [document.documentElement.scrollWidth, document.documentElement.clientWidth],
          table: (() => {
            const region = document.querySelector('[role="region"]');
            return region ? [region.scrollWidth, region.clientWidth] : null;
          })(),
        }));
        expect(widths.page[0]).toBeLessThanOrEqual(widths.page[1] ?? 0);
        expect(widths.table?.[0]).toBeGreaterThan(widths.table?.[1] ?? Infinity);
      });
    }
  }
});

test('requests nothing from a third-party host, fonts included', async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? '').origin;
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));

  for (const locale of locales) {
    await page.goto(`/${locale}`, { waitUntil: 'networkidle' });
    await page.evaluate(() => document.fonts.ready);
  }

  const foreign = requested.filter((url) => !url.startsWith(origin) && !/^(data|blob):/.test(url));
  expect(foreign).toEqual([]);
  expect(
    requested.some(
      (url) => url.startsWith(`${origin}/_next/static/media/`) && url.endsWith('.woff2'),
    ),
  ).toBe(true);
});

test('shows headings in Oswald and text in Roboto, loaded from this site', async ({ page }) => {
  await page.goto('/tr', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const fonts = await page.evaluate(() => ({
    heading: getComputedStyle(document.querySelector('h1') as Element).fontFamily,
    body: getComputedStyle(document.body).fontFamily,
    loaded: [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family),
  }));
  expect(fonts.heading).toMatch(/^Oswald/);
  expect(fonts.body).toMatch(/^Roboto/);
  expect(fonts.loaded).toEqual(expect.arrayContaining(['Oswald', 'Roboto']));
});

test('the skip link appears on the first Tab without moving the page, and jumps to the main content', async ({
  page,
}) => {
  await page.goto('/en');
  const main = page.locator('main#main-content');
  const before = await main.boundingBox();

  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  expect(await skip.evaluate((el) => getComputedStyle(el).position)).toBe('fixed');
  const box = await skip.boundingBox();
  expect(box?.x).toBeGreaterThanOrEqual(0);
  expect(box?.y).toBeGreaterThanOrEqual(0);
  expect(box?.height).toBeGreaterThanOrEqual(44);
  expect((await main.boundingBox())?.y).toBe(before?.y);

  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main-content$/);
  await expect(main).toBeFocused();
});

test('the results table is a labelled region that scrolls by keyboard and keeps its header', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/en');
  const region = page.getByRole('region', { name: 'Sample results (synthetic data)' });
  await region.focus();
  await expect(region).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(
    await region
      .getByRole('columnheader')
      .first()
      .evaluate((el) => getComputedStyle(el).position),
  ).toBe('sticky');
});
