import { expect, test, type Page } from '@playwright/test';
import { expectNoAccessibilityViolations, setThemeCookie, themes } from './helpers';

const locales = ['en', 'tr'] as const;

const text = {
  en: {
    keyDates: 'Key dates',
    zone: 'Türkiye time, UTC+3',
    finished: 'Finished',
    inProgress: 'In progress',
    upcoming: 'Upcoming',
    notFound: 'Page not found',
  },
  tr: {
    keyDates: 'Önemli tarihler',
    zone: 'Türkiye saati, UTC+3',
    finished: 'Tamamlandı',
    inProgress: 'Devam ediyor',
    upcoming: 'Yaklaşan',
    notFound: 'Sayfa bulunamadı',
  },
} as const;

async function waitForCourses(page: Page) {
  await expect(page.getByRole('listitem').filter({ hasText: '6 km' }).first()).toBeVisible();
}

for (const locale of locales) {
  const words = text[locale];

  test.describe(`the home page in ${locale}`, () => {
    test('shows the hero, two entry tiles and the course cards with their state', async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        /lagoon open water weekend/i,
      );
      const main = page.locator('main');
      await expect(main.locator(`a[href="/${locale}/courses"]`).first()).toBeVisible();
      await expect(main.locator(`a[href="/${locale}/schedule"]`).first()).toBeVisible();

      await waitForCourses(page);
      await expect(
        main.getByRole('listitem').filter({ has: page.getByRole('heading') }),
      ).toHaveCount(5);
      await expect(main.getByText(words.finished, { exact: true })).toHaveCount(3);
      await expect(main.getByText(words.inProgress, { exact: true })).toHaveCount(1);
      await expect(main.getByText(words.upcoming, { exact: true })).toHaveCount(1);
    });

    test('shows the three key dates with the zone named and machine-readable times', async ({
      page,
    }) => {
      await page.goto(`/${locale}`);
      const band = page.getByRole('region', { name: words.keyDates });
      await expect(band.locator('dt')).toHaveCount(3);
      await expect(band.locator('time')).toHaveCount(2);
      await expect(band.locator('time').first()).toHaveAttribute(
        'datetime',
        '2027-05-24T17:00:00+03:00',
      );
      await expect(band).toContainText(words.zone);
      await expect(band).toContainText(locale === 'en' ? '28–30 May 2027' : '28–30 Mayıs 2027');
    });

    test('has no accessibility violations', async ({ page }) => {
      await page.goto(`/${locale}`);
      await waitForCourses(page);
      await expect(page.getByRole('region', { name: words.keyDates })).toBeVisible();
      await expectNoAccessibilityViolations(page);
    });
  });

  test.describe(`the schedule page in ${locale}`, () => {
    test('lists the three race days with local times and the zone named', async ({ page }) => {
      await page.goto(`/${locale}/schedule`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        locale === 'en' ? 'Schedule' : 'Program',
      );
      const days = page.locator('main section');
      await expect(days).toHaveCount(3);
      await expect(days.nth(1).locator('time').first()).toHaveAttribute(
        'datetime',
        '2027-05-29T08:30:00+03:00',
      );
      await expect(days.nth(1)).toContainText('08:30');
      await expect(days.nth(1)).toContainText(words.zone);
      await expect(days.nth(1).locator(`a[href="/${locale}/courses/1500m"]`)).toBeVisible();
    });

    test('has no accessibility violations', async ({ page }) => {
      await page.goto(`/${locale}/schedule`);
      await expect(page.locator('main section')).toHaveCount(3);
      await expectNoAccessibilityViolations(page);
    });
  });

  test.describe(`the course list in ${locale}`, () => {
    test('shows every course and opens one from anywhere on its card', async ({ page }) => {
      await page.goto(`/${locale}/courses`);
      await waitForCourses(page);
      const card = page.getByRole('listitem').filter({ hasText: '3 km' }).first();
      await expect(card).toBeVisible();
      await card.click({ position: { x: 8, y: 8 } });
      await expect(page).toHaveURL(new RegExp(`/${locale}/courses/3km$`));
    });

    test('has no accessibility violations', async ({ page }) => {
      await page.goto(`/${locale}/courses`);
      await waitForCourses(page);
      await expectNoAccessibilityViolations(page);
    });
  });

  test.describe(`a course page in ${locale}`, () => {
    test('shows the course in the page language with its facts and sessions', async ({ page }) => {
      await page.goto(`/${locale}/courses/6km`);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        locale === 'en' ? '6 km swim' : '6 km yüzme',
      );
      await expect(page.getByText(words.inProgress, { exact: true })).toBeVisible();
      const facts = page.locator('dl').first();
      await expect(facts).toContainText('Kelebekler Vadisi');
      await expect(facts).toContainText(locale === 'en' ? '4 h' : '4 sa');
      await expect(page.locator('abbr', { hasText: 'OTL' })).toBeVisible();
      const sessions = page.getByRole('region', {
        name: locale === 'en' ? 'When and where' : 'Ne zaman ve nerede',
      });
      await expect(sessions.locator('time')).toHaveAttribute(
        'datetime',
        '2027-05-30T08:00:00+03:00',
      );
      await expect(sessions).toContainText(words.zone);
      await expect(
        page.getByRole('navigation', { name: locale === 'en' ? 'Breadcrumb' : 'Sayfa yolu' }),
      ).toBeVisible();
    });

    test('shows a course without a time limit and no over-the-limit note', async ({ page }) => {
      await page.goto(`/${locale}/courses/kids`);
      await expect(page.getByText(words.upcoming, { exact: true })).toBeVisible();
      await expect(page.locator('abbr')).toHaveCount(0);
    });

    test('answers 404 in the page language for an unknown course', async ({ page }) => {
      const response = await page.goto(`/${locale}/courses/nope`);
      expect(response?.status()).toBe(404);
      await expect(page.locator('html')).toHaveAttribute('lang', locale);
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(
        new RegExp(words.notFound, 'i'),
      );
      await expectNoAccessibilityViolations(page);
    });

    test('has no accessibility violations', async ({ page }) => {
      await page.goto(`/${locale}/courses/3km`);
      await expect(
        page.getByRole('region', {
          name: locale === 'en' ? 'When and where' : 'Ne zaman ve nerede',
        }),
      ).toBeVisible();
      await expectNoAccessibilityViolations(page);
    });
  });
}

test('the language switch keeps the visitor on the same page', async ({ page }) => {
  await page.goto('/en/courses/3km');
  await page
    .getByRole('navigation', { name: 'Language' })
    .getByRole('link', { name: 'Türkçe' })
    .click();
  await expect(page).toHaveURL(/\/tr\/courses\/3km$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('3 km yüzme');
});

test('the navigation marks the current section', async ({ page }) => {
  await page.goto('/en/courses/3km');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link', { name: 'Courses' })).toHaveAttribute('aria-current', 'page');
  await expect(nav.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current', /.*/);
});

test('can be used with the keyboard alone: skip link, navigation, then a course card', async ({
  page,
}) => {
  await page.goto('/en/courses');
  await waitForCourses(page);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(
    page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Home' }),
  ).toBeFocused();

  const link = page.getByRole('link', { name: '1.5 km swim' });
  await link.focus();
  await expect(link).toBeFocused();
  const card = page.getByRole('listitem').filter({ has: link });
  const outline = await card.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/en\/courses\/1500m$/);
});

for (const theme of ['light', 'dark', 'high-contrast'] as const) {
  test.describe(`in the ${theme} theme`, () => {
    for (const path of ['/en', '/tr/schedule', '/en/courses', '/tr/courses/6km']) {
      test(`${path} has no accessibility violations`, async ({ page, context, baseURL }) => {
        expect(themes).toContain(theme);
        await setThemeCookie(context, theme, baseURL ?? '');
        await page.goto(path);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('main').getByRole('listitem').first()).toBeVisible();
        await expectNoAccessibilityViolations(page);
      });
    }
  });
}
