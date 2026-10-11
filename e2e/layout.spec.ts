import { expect, test } from '@playwright/test';
import { fontsLoaded, foreignRequests, resultsCaption, setThemeCookie, themes } from './helpers';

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
        await setThemeCookie(context, theme, baseURL ?? '');
        await page.goto(`/${locale}`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);

        const [scrollWidth, clientWidth] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
      });
    }

    test(`/${locale} keeps the wide results table inside its own scroll region`, async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      const region = page.getByRole('region', { name: resultsCaption(locale) });
      const [scrollWidth, clientWidth] = await region.evaluate((el) => [
        el.scrollWidth,
        el.clientWidth,
      ]);
      expect(scrollWidth).toBeGreaterThan(clientWidth ?? Infinity);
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

test('the last table row does not double the outer border of the region', async ({ page }) => {
  await page.goto('/en');
  const region = page.getByRole('region', { name: resultsCaption('en') });
  const widths = await region.evaluate((el) => {
    const cell = el.querySelector('tbody tr:last-child th') as Element;
    const previous = el.querySelector('tbody tr:nth-last-child(2) th') as Element;
    return {
      region: getComputedStyle(el).borderBottomWidth,
      last: getComputedStyle(cell).borderBottomWidth,
      previous: getComputedStyle(previous).borderBottomWidth,
    };
  });
  expect(widths).toEqual({ region: '1px', last: '0px', previous: '1px' });
});

test('the results table is a labelled region that scrolls by keyboard and keeps its header', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto('/en');
  const region = page.getByRole('region', { name: resultsCaption('en') });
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
