import { expect, test } from '@playwright/test';
import { pageAndTokenColour, themeCookie, themeCookieName } from './helpers';

test('stores nothing until the visitor uses the theme switch', async ({ page, context }) => {
  await page.goto('/en');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  await expect(page.getByRole('radio', { name: 'System' })).toBeChecked();
  expect(await themeCookie(context)).toBeUndefined();
});

test('the theme switch applies the theme, stores it, and keeps it after a reload', async ({
  page,
  context,
}) => {
  await page.goto('/en');
  const light = await pageAndTokenColour(page, '--lg-color-surface');

  await page.locator('label', { hasText: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect((await themeCookie(context))?.value).toBe('dark');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  const dark = await pageAndTokenColour(page, '--lg-color-surface');
  expect(dark.body).toBe(dark.resolved);
  expect(dark.body).not.toBe(light.body);

  await page.goto('/tr');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('choosing the system setting again removes the attribute and the cookie', async ({
  page,
  context,
}) => {
  await page.goto('/en');
  await page.locator('label', { hasText: 'High contrast' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
  expect((await themeCookie(context))?.value).toBe('high-contrast');

  await page.locator('label', { hasText: 'System' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  expect(await themeCookie(context)).toBeUndefined();

  await page.reload();
  await expect(page.getByRole('radio', { name: 'System' })).toBeChecked();
});

test('the theme switch works with the keyboard alone', async ({ page, context }) => {
  await page.goto('/en');
  await page.getByRole('radio', { name: 'System' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
  expect((await themeCookie(context))?.value).toBe('high-contrast');
});

test('the server renders the stored theme, so there is no flash on first paint', async ({
  request,
}) => {
  const stored = await request.get('/en', {
    headers: { cookie: `${themeCookieName}=high-contrast` },
  });
  const html = await stored.text();
  const root = /<html\b[^>]*>/.exec(html)?.[0] ?? '';
  expect(root).toMatch(/\bdata-theme="high-contrast"/);
  expect(root).toMatch(/\blang="en"/);

  const ignored = await request.get('/en', { headers: { cookie: `${themeCookieName}=purple` } });
  const ignoredRoot = /<html\b[^>]*>/.exec(await ignored.text())?.[0] ?? '';
  expect(ignoredRoot).not.toMatch(/data-theme/);
});

test.describe('with a system preference and no stored choice', () => {
  test.use({ colorScheme: 'dark' });

  test('follows the browser dark setting', async ({ page }) => {
    await page.goto('/en');
    const colours = await pageAndTokenColour(page, '--lg-color-surface');
    expect(colours.body).toBe(colours.resolved);
    expect(colours.body).not.toBe('rgb(255, 255, 255)');
  });
});
