import { expect, test } from '@playwright/test';

const cookieName = 'lagoon-theme';

async function themeCookie(context: import('@playwright/test').BrowserContext) {
  return (await context.cookies()).find((cookie) => cookie.name === cookieName);
}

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
  await page.locator('label', { hasText: 'Dark' }).click();

  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect((await themeCookie(context))?.value).toBe('dark');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
    'rgb(28, 31, 35)',
  );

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
  const html = await (
    await request.get('/en', { headers: { cookie: `${cookieName}=high-contrast` } })
  ).text();
  expect(html).toContain('<html lang="en" data-theme="high-contrast">');
  const ignored = await (
    await request.get('/en', { headers: { cookie: `${cookieName}=purple` } })
  ).text();
  expect(ignored).toContain('<html lang="en">');
});

test.describe('with a system preference and no stored choice', () => {
  test.use({ colorScheme: 'dark' });

  test('follows the browser dark setting', async ({ page }) => {
    await page.goto('/en');
    expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe(
      'rgb(28, 31, 35)',
    );
  });
});
