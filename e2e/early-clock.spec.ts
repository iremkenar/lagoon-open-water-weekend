import { expect, test } from '@playwright/test';
import { expectNoAccessibilityViolations, setThemeCookie, themes } from './helpers';

const locales = ['en', 'tr'] as const;

const text = {
  en: {
    startLists: 'Start lists',
    published: 'The start list will be published on',
    results: 'Results',
    notStarted: 'Results will appear after the start on',
    zone: 'Türkiye time, UTC+3',
    publishedAt: '26 May 2027',
    relayStart: 'Team start lists for the relay are not part of this demo.',
  },
  tr: {
    startLists: 'Başlangıç listeleri',
    published: 'Başlangıç listesi şu zamanda yayımlanacak:',
    results: 'Sonuçlar',
    notStarted: 'Sonuçlar parkur başladıktan sonra görünecek.',
    zone: 'Türkiye saati, UTC+3',
    publishedAt: '26 Mayıs 2027',
    relayStart: 'Bayrak takım başlangıç listeleri bu demonun kapsamı dışındadır.',
  },
} as const;

for (const locale of locales) {
  const w = text[locale];

  test(`/${locale}/start-lists before the publication date says when, with the zone, and shows no names`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/start-lists`);
    await expect(page.getByRole('heading', { level: 1, name: w.startLists })).toBeVisible();
    const notices = page.locator('main section').getByText(w.published);
    await expect(notices).toHaveCount(4);
    await expect(notices.first()).toContainText(w.publishedAt);
    await expect(notices.first()).toContainText(w.zone);
    await expect(page.getByText(w.relayStart)).toBeVisible();
    await expect(page.getByRole('table')).toHaveCount(0);
    expect(await page.content()).not.toMatch(/Swimmer \d/);
  });

  test(`/${locale}/results before the courses start says when for every course and shows no names`, async ({
    page,
  }) => {
    await page.goto(`/${locale}/results`);
    await expect(page.getByRole('heading', { level: 1, name: w.results })).toBeVisible();
    await expect(page.locator('main section').getByText(w.notStarted)).toHaveCount(5);
    await expect(page.getByRole('table')).toHaveCount(0);
    expect(await page.content()).not.toMatch(/Swimmer \d/);
  });

  for (const path of ['start-lists', 'results']) {
    for (const theme of themes) {
      test(`/${locale}/${path} before the key date in the ${theme} theme has no accessibility violations`, async ({
        page,
        context,
        baseURL,
      }) => {
        await setThemeCookie(context, theme, baseURL ?? '');
        await page.goto(`/${locale}/${path}`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await expect(page.locator('main section').first()).toBeVisible();
        await expectNoAccessibilityViolations(page);
      });
    }
  }
}
