import { expect, test } from '@playwright/test';
import {
  fontsLoaded,
  foreignRequests,
  pageAndTokenColour,
  setThemeCookie,
  themeCookie,
} from './helpers';

test('is an English document with a title and one heading', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Lagoon CMS');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Lagoon CMS');
});

test('sets no cookie and no theme attribute until the visitor uses the theme switch', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  expect(await themeCookie(context)).toBeUndefined();
});

test('a stored theme cookie sets data-theme and the matching surface colour', async ({
  page,
  context,
  baseURL,
}) => {
  await setThemeCookie(context, 'light', baseURL ?? '');
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  const light = await pageAndTokenColour(page, '--lg-color-surface');
  expect(light.body).toBe(light.resolved);

  await setThemeCookie(context, 'dark', baseURL ?? '');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const dark = await pageAndTokenColour(page, '--lg-color-surface');
  expect(dark.body).toBe(dark.resolved);
  expect(dark.body).not.toBe(light.body);
});

test('the server renders the stored theme in the first response', async ({ request }) => {
  const stored = await request.get('/', { headers: { cookie: 'lagoon-theme=dark' } });
  const root = /<html\b[^>]*>/.exec(await stored.text())?.[0] ?? '';
  expect(root).toMatch(/\bdata-theme="dark"/);
  expect(root).toMatch(/\blang="en"/);
});

test('pressing the pressed theme button again removes the attribute and the cookie', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  expect((await themeCookie(context))?.value).toBe('dark');

  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  expect(await themeCookie(context)).toBeUndefined();
});

test('ignores a cookie that is not a theme', async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: 'lagoon-theme', value: 'purple', url: baseURL ?? '' }]);
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
});

test('the theme switch applies, stores and keeps the theme after a reload', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'High contrast' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
  expect((await themeCookie(context))?.value).toBe('high-contrast');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
  await expect(page.getByRole('button', { name: 'High contrast' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('the skip link appears on the first Tab and moves focus to the main content', async ({
  page,
}) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(page.locator('main#main-content')).toBeFocused();
});

test('requests nothing from a third-party host and serves its fonts itself', async ({
  page,
  baseURL,
}) => {
  const origin = new URL(baseURL ?? '').origin;
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));

  await page.goto('/');
  await expect.poll(() => fontsLoaded(page)).toEqual(expect.arrayContaining(['Oswald', 'Roboto']));

  expect(foreignRequests(requested, origin)).toEqual([]);
  expect(
    requested.some((url) => url.includes('/_next/static/media/') && url.endsWith('.woff2')),
  ).toBe(true);
});

test.describe('at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('has no horizontal scroll', async ({ page }) => {
    await page.goto('/');
    const [scrollWidth, clientWidth] = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.clientWidth,
    ]);
    expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
  });
});
