import { expect, test } from '@playwright/test';

const browserLanguages = [
  { locale: 'tr-TR', expected: 'tr' },
  { locale: 'en-US', expected: 'en' },
  { locale: 'de-DE', expected: 'en' },
];

for (const { locale, expected } of browserLanguages) {
  test.describe(`a browser set to ${locale}`, () => {
    test.use({ locale });

    test(`is redirected from / to /${expected} and gets lang="${expected}"`, async ({ page }) => {
      await page.goto('/');
      await expect(page).toHaveURL(new RegExp(`/${expected}$`));
      await expect(page.locator('html')).toHaveAttribute('lang', expected);
    });
  });
}

test('sets no cookie when a visitor arrives, is redirected or switches language', async ({
  page,
  context,
}) => {
  await page.goto('/');
  expect(await context.cookies()).toEqual([]);
  await page
    .getByRole('navigation', { name: /language|dil/i })
    .getByRole('link', { name: 'Türkçe' })
    .click();
  await expect(page).toHaveURL(/\/tr$/);
  expect(await context.cookies()).toEqual([]);
});

test('the language switch changes the URL, the lang attribute and the text', async ({ page }) => {
  await page.goto('/en');
  await expect(page.getByText('Pick a course or check the schedule.')).toBeVisible();

  const english = page.getByRole('navigation', { name: 'Language' });
  await expect(english.getByRole('link', { name: 'English' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await english.getByRole('link', { name: 'Türkçe' }).click();

  await expect(page).toHaveURL(/\/tr$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'tr');
  await expect(page.getByText('Bir parkur seçin ya da programa göz atın.')).toBeVisible();

  const turkish = page.getByRole('navigation', { name: 'Dil' });
  await expect(turkish.getByRole('link', { name: 'Türkçe' })).toHaveAttribute(
    'aria-current',
    'true',
  );
  await expect(turkish.getByRole('link', { name: 'English' })).toHaveAttribute('lang', 'en');
  await expect(turkish.getByRole('link', { name: 'Türkçe' })).toHaveAttribute('lang', 'tr');

  await turkish.getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('reads the status code on a course page as its expansion in the page language', async ({
  page,
}) => {
  await page.goto('/tr/courses/3km');
  await expect(page.locator('abbr', { hasText: 'OTL' })).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('main .sr-only', { hasText: 'Süre sınırı aşıldı' })).toHaveCount(1);
  await page.goto('/en/courses/3km');
  await expect(page.locator('main .sr-only', { hasText: 'Over the time limit' })).toHaveCount(1);
});

for (const path of ['/en/nope', '/tr/nope', '/de']) {
  test(`${path} is a 404 with a title, one h1 and a lang attribute`, async ({ page }) => {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page).toHaveTitle(/Page not found/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
    await expect(page.getByRole('heading', { level: 2 })).toHaveCount(1);
  });
}

test('/de is treated as a path under the default locale', async ({ page }) => {
  await page.goto('/de');
  await expect(page).toHaveURL(/\/en\/de$/);
});
