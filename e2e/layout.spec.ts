import { expect, test } from '@playwright/test';
import { fontsLoaded, foreignRequests, setThemeCookie } from './helpers';

const locales = ['en', 'tr'] as const;
const keyDatesHeading = { en: 'Key dates', tr: 'Önemli tarihler' } as const;

test.describe('at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const { locale, theme } of [
    { locale: 'en', theme: 'light' },
    { locale: 'tr', theme: 'dark' },
    { locale: 'en', theme: 'high-contrast' },
  ] as const) {
    test(`/${locale} in the ${theme} theme has no horizontal scroll`, async ({
      page,
      context,
      baseURL,
    }) => {
      await setThemeCookie(context, theme, baseURL ?? '');
      await page.goto(`/${locale}`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      await expect(page.getByRole('region', { name: keyDatesHeading[locale] })).toBeVisible();

      const [scrollWidth, clientWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
    });
  }
});

test.describe('the data pages at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of ['/en/schedule', '/tr/courses/6km']) {
    test(`${path} has no horizontal scroll`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('main').getByRole('listitem').first()).toBeVisible();
      await expect(page.locator('main').getByRole('listitem').last()).toBeVisible();
      const [scrollWidth, clientWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
    });
  }
});

test('requests nothing from a third-party host, fonts included', async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? '').origin;
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));

  for (const locale of locales) {
    await page.goto(`/${locale}`);
    await expect
      .poll(() => fontsLoaded(page))
      .toEqual(expect.arrayContaining(['Oswald', 'Roboto']));
  }

  expect(foreignRequests(requested, origin)).toEqual([]);
  expect(
    requested.some(
      (url) => url.startsWith(`${origin}/_next/static/media/`) && url.endsWith('.woff2'),
    ),
  ).toBe(true);
});

test('shows headings in Oswald and text in Roboto', async ({ page }) => {
  await page.goto('/tr');
  await expect.poll(() => fontsLoaded(page)).toEqual(expect.arrayContaining(['Oswald', 'Roboto']));
  const families = await page.evaluate(() => ({
    heading: getComputedStyle(document.querySelector('h1') as Element).fontFamily,
    body: getComputedStyle(document.body).fontFamily,
  }));
  expect(families.heading).toMatch(/^Oswald/);
  expect(families.body).toMatch(/^Roboto/);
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
