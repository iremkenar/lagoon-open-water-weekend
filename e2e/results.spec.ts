import { expect, test, type Page } from '@playwright/test';
import { expectNoAccessibilityViolations, setThemeCookie, themes } from './helpers';

const locales = ['en', 'tr'] as const;
type Locale = (typeof locales)[number];

const words = {
  en: {
    results: 'Results',
    startLists: 'Start lists',
    note: 'All people on this site are synthetic. No real swimmer, name or result is shown.',
    demo: 'Demo only. This is not a timing or safety system.',
    ageGroup: 'W 14-15',
    relayResults: 'Team results for the relay are not part of this demo.',
    relayStart: 'Team start lists for the relay are not part of this demo.',
    notStarted: 'Results will appear after the start on',
    medal: 'Medal',
    plaque: 'Plaque',
  },
  tr: {
    results: 'Sonuçlar',
    startLists: 'Başlangıç listeleri',
    note: 'Bu sitedeki tüm kişiler kurgusaldır. Gerçek bir yüzücü, isim ya da sonuç gösterilmez.',
    demo: 'Yalnızca demo. Bu bir zamanlama veya güvenlik sistemi değildir.',
    ageGroup: 'K 14-15',
    relayResults: 'Bayrak takım sonuçları bu demonun kapsamı dışındadır.',
    relayStart: 'Bayrak takım başlangıç listeleri bu demonun kapsamı dışındadır.',
    notStarted: 'Sonuçlar parkur başladıktan sonra görünecek.',
    medal: 'Madalya',
    plaque: 'Plaket',
  },
} as const;

const courses = {
  en: ['1.5 km swim', '3 km swim', '6 km swim', '4x500 m relay', "Kids' fun swim"],
  tr: ['1,5 km yüzme', '3 km yüzme', '6 km yüzme', '4x500 m bayrak', 'Çocuk eğlence yüzmesi'],
} as const;

const resultsCaption = (locale: Locale, course: string) =>
  `${locale === 'en' ? 'Results' : 'Sonuçlar'}: ${course}`;
const startCaption = (locale: Locale, course: string) =>
  `${locale === 'en' ? 'Start list' : 'Başlangıç listesi'}: ${course}`;

async function waitForSections(page: Page, locale: Locale) {
  for (const course of courses[locale]) {
    await expect(page.getByRole('heading', { level: 2, name: course })).toBeVisible();
  }
}

for (const locale of locales) {
  const w = words[locale];

  test.describe(`the results page in ${locale}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/${locale}/results`);
      await expect(page.getByRole('heading', { level: 1, name: w.results })).toBeVisible();
      await waitForSections(page, locale);
    });

    test('has the demo notice and the synthetic-people note in the footer, and no page-level note or legend', async ({
      page,
    }) => {
      const footer = page.getByRole('contentinfo');
      await expect(footer.getByText(w.note)).toBeVisible();
      await expect(footer.getByText(w.demo)).toBeVisible();
      await expect(page.locator('main').getByText(w.note)).toHaveCount(0);
      await expect(page.locator('main dl')).toHaveCount(0);
    });

    test('has a section for each of the five courses', async ({ page }) => {
      await expect(page.locator('main section h2')).toContainText([...courses[locale]]);
    });

    test('lists finishers before non-finishers, with the rank, time and time behind', async ({
      page,
    }) => {
      const table = page.getByRole('table', { name: resultsCaption(locale, courses[locale][0]) });
      const rows = table.locator('tbody tr');
      await expect(rows).toHaveCount(17);
      await expect(rows.nth(0).locator('td').nth(1)).toHaveText('104');
      await expect(rows.nth(0).locator('td').nth(3)).toHaveText('24:10');
      await expect(rows.nth(1).locator('td').nth(4)).toHaveText('+0:50');
      const codes = await rows.locator('abbr').allTextContents();
      expect(codes).toEqual(['DNF', 'OTL', 'DSQ', 'DNS']);
      const lastFinisher = await rows.nth(12).locator('td').nth(1).textContent();
      expect(lastFinisher).toBe('111');
    });

    test('shows a shared rank for equal times', async ({ page }) => {
      const table = page.getByRole('table', { name: resultsCaption(locale, courses[locale][0]) });
      const ranks = async (bib: string) =>
        table
          .locator('tbody tr', { has: page.locator(`td:nth-child(2):text-is("${bib}")`) })
          .locator('td')
          .first()
          .textContent();
      expect(await ranks('105')).toBe(await ranks('107'));
    });

    test('marks the plaque and medal winners in words', async ({ page }) => {
      const table = page.getByRole('table', { name: resultsCaption(locale, courses[locale][0]) });
      const winner = table.getByRole('rowheader', { name: /Swimmer 104/ });
      await expect(winner).toContainText(w.plaque);
      await expect(winner).toContainText(w.medal);
    });

    test('hides each visible status code from assistive technology and reads one expansion, with a hover title', async ({
      page,
    }) => {
      const table = page.getByRole('table', { name: resultsCaption(locale, courses[locale][0]) });
      const cell = table.locator('tbody tr', { hasText: 'DNF' }).locator('td').nth(3);
      await expect(cell.locator('abbr')).toHaveAttribute('aria-hidden', 'true');
      await expect(cell.locator('abbr')).toHaveAttribute('title', /.+/);
      await expect(cell.locator('.sr-only')).toHaveCount(1);
      const title = await cell.locator('abbr').getAttribute('title');
      await expect(cell.locator('.sr-only')).toHaveText(title ?? '');
    });

    test('writes the age group in the letters of the language', async ({ page }) => {
      const table = page.getByRole('table', { name: resultsCaption(locale, courses[locale][0]) });
      await expect(table.locator('tbody tr').nth(1).locator('td').nth(2)).toHaveText(
        locale === 'en' ? 'W 14-15' : 'K 14-15',
      );
    });

    test('says the relay has no team results in this demo, without a table', async ({ page }) => {
      const section = page.locator('section', {
        has: page.getByRole('heading', { level: 2, name: courses[locale][3] }),
      });
      await expect(section.getByText(w.relayResults)).toBeVisible();
      await expect(section.getByRole('table')).toHaveCount(0);
    });

    test('holds back the kids list until the course has started', async ({ page }) => {
      const section = page.locator('section', {
        has: page.getByRole('heading', { level: 2, name: courses[locale][4] }),
      });
      await expect(section.getByText(w.notStarted)).toBeVisible();
      await expect(section.getByRole('table')).toHaveCount(0);
    });
  });

  test.describe(`the start lists page in ${locale}`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`/${locale}/start-lists`);
      await expect(page.getByRole('heading', { level: 1, name: w.startLists })).toBeVisible();
      await waitForSections(page, locale);
    });

    test('has the demo notice and the synthetic-people note in the footer', async ({ page }) => {
      const footer = page.getByRole('contentinfo');
      await expect(footer.getByText(w.note)).toBeVisible();
      await expect(footer.getByText(w.demo)).toBeVisible();
      await expect(page.locator('main').getByText(w.note)).toHaveCount(0);
    });

    test('writes the age group in the letters of the language', async ({ page }) => {
      const first = page.getByRole('table', { name: startCaption(locale, courses[locale][0]) });
      await expect(first.locator('tbody tr').first().locator('td').nth(1)).toHaveText(w.ageGroup);
    });

    test('lists the entrants of each individual course by bib', async ({ page }) => {
      const kids = page.getByRole('table', { name: startCaption(locale, courses[locale][4]) });
      await expect(kids.locator('tbody tr')).toHaveCount(8);
      await expect(kids.locator('tbody tr').first().locator('td').first()).toHaveText('401');
      const first = page.getByRole('table', { name: startCaption(locale, courses[locale][0]) });
      await expect(first.locator('tbody tr')).toHaveCount(17);
      await expect(first.getByRole('columnheader')).toHaveCount(3);
    });

    test('says the relay has no team start list in this demo', async ({ page }) => {
      await expect(page.getByText(w.relayStart)).toBeVisible();
    });
  });
}

for (const path of ['results', 'start-lists']) {
  for (const locale of locales) {
    for (const theme of themes) {
      test(`/${locale}/${path} in the ${theme} theme has no accessibility violations`, async ({
        page,
        context,
        baseURL,
      }) => {
        await setThemeCookie(context, theme, baseURL ?? '');
        await page.goto(`/${locale}/${path}`);
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        await waitForSections(page, locale);
        await expect(page.getByRole('table').first()).toBeVisible();
        await expectNoAccessibilityViolations(page);
      });
    }
  }
}

test.describe('the tables at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of ['results', 'start-lists']) {
    for (const locale of locales) {
      test(`/${locale}/${path} has no horizontal scroll`, async ({ page }) => {
        await page.goto(`/${locale}/${path}`);
        await waitForSections(page, locale);
        await expect(page.getByRole('table').first()).toBeVisible();
        const [scrollWidth, clientWidth] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
      });
    }
  }

  for (const locale of locales) {
    const caption = resultsCaption(locale, courses[locale][0]);

    test(`/${locale}/results keeps the wide table inside its own scroll region`, async ({
      page,
    }) => {
      await page.goto(`/${locale}/results`);
      const region = page.getByRole('region', { name: caption });
      await expect(region).toBeVisible();
      const [scrollWidth, clientWidth] = await region.evaluate((el) => [
        el.scrollWidth,
        el.clientWidth,
      ]);
      expect(scrollWidth).toBeGreaterThan(clientWidth ?? Infinity);
    });

    test(`/${locale}/results scrolls the table by keyboard and keeps the header sticky`, async ({
      page,
    }) => {
      await page.goto(`/${locale}/results`);
      const region = page.getByRole('region', { name: caption });
      await expect(region).toBeVisible();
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
  }
});

test('the header row stays at the top of the table region while the rows scroll', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 400 });
  await page.goto('/en/results');
  const region = page.getByRole('region', { name: resultsCaption('en', '1.5 km swim') });
  await expect(region).toBeVisible();
  await region.evaluate((el) => {
    el.scrollTop = 120;
  });
  const [regionTop, headerTop] = await region.evaluate((el) => [
    el.getBoundingClientRect().top,
    el.querySelector('th')?.getBoundingClientRect().top ?? -1,
  ]);
  expect(headerTop - regionTop).toBeGreaterThanOrEqual(0);
  expect(headerTop - regionTop).toBeLessThanOrEqual(2);
});

test('the last table row does not double the outer border of the region', async ({ page }) => {
  await page.goto('/en/results');
  const region = page.getByRole('region', { name: resultsCaption('en', '1.5 km swim') });
  await expect(region).toBeVisible();
  const widths = await region.evaluate((el) => {
    const width = (selector: string) =>
      getComputedStyle(el.querySelector(selector) as Element).borderBottomWidth;
    return {
      region: getComputedStyle(el).borderBottomWidth,
      lastHeader: width('tbody tr:last-child th'),
      lastCell: width('tbody tr:last-child td'),
      previousHeader: width('tbody tr:nth-last-child(2) th'),
      previousCell: width('tbody tr:nth-last-child(2) td'),
    };
  });
  expect(widths).toEqual({
    region: '1px',
    lastHeader: '0px',
    lastCell: '0px',
    previousHeader: '1px',
    previousCell: '1px',
  });
});
