import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { setThemeCookie, targetGeometry } from './helpers';

const names = [
  'Skip to main content',
  'Home',
  'Courses',
  'Schedule',
  'Start lists',
  'Results',
  'TR Türkçe',
  'EN English',
];
const themeButtons = ['Light', 'Dark', 'High contrast'];

async function centreY(locator: Locator): Promise<number> {
  const box = await locator.boundingBox();
  if (!box) throw new Error('not visible');
  return box.y + box.height / 2;
}

function controls(page: Page) {
  return {
    nav: page.getByRole('navigation', { name: 'Main' }),
    language: page.getByRole('navigation', { name: 'Language' }),
    theme: page.getByRole('group', { name: 'Theme' }),
  };
}

for (const width of [1280]) {
  test.describe(`at ${width} px wide`, () => {
    test.use({ viewport: { width, height: 800 } });

    test('has one header row: navigation on the left, language and theme switches at the right end', async ({
      page,
    }) => {
      await page.goto('/en');
      const { nav, language, theme } = controls(page);
      const navY = await centreY(nav.getByRole('link', { name: 'Home' }));
      for (const locator of [
        language.getByRole('link').first(),
        language.getByRole('link').last(),
        theme.getByRole('button').first(),
        theme.getByRole('button').last(),
      ]) {
        expect(Math.abs((await centreY(locator)) - navY)).toBeLessThanOrEqual(4);
      }

      const homeBox = await nav.getByRole('link', { name: 'Home' }).boundingBox();
      const languageBox = await language.boundingBox();
      const themeBox = await theme.boundingBox();
      expect(homeBox?.x).toBeLessThan(languageBox?.x ?? 0);
      expect((languageBox?.x ?? 0) + (languageBox?.width ?? 0)).toBeLessThanOrEqual(
        themeBox?.x ?? 0,
      );
      const container = Math.min(width, 1024);
      const rightEdge = (width + container) / 2 - 16;
      expect((themeBox?.x ?? 0) + (themeBox?.width ?? 0)).toBeGreaterThan(rightEdge - 4);
      expect(themeBox?.x ?? 0).toBeLessThan(rightEdge);

      const header = await page.locator('header').boundingBox();
      expect(header?.height).toBeLessThan(70);
    });
  });
}

test.describe('at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const theme of ['light'] as const) {
    test(`keeps every header control inside the screen in the ${theme} theme`, async ({
      page,
      context,
      baseURL,
    }) => {
      await setThemeCookie(context, theme, baseURL ?? '');
      await page.goto('/en');
      const [scrollWidth, clientWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
      const { nav, language, theme: themeGroup } = controls(page);
      for (const locator of [
        ...(await nav.getByRole('link').all()),
        ...(await language.getByRole('link').all()),
        ...(await themeGroup.getByRole('button').all()),
      ]) {
        const box = await locator.boundingBox();
        expect((box?.x ?? -1) >= 0).toBe(true);
        expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
      }
    });
  }
});

test('puts the skip link first in the tab order, then navigation, language and theme', async ({
  page,
}) => {
  await page.goto('/en');
  const seen: string[] = [];
  for (let step = 0; step < names.length + themeButtons.length; step += 1) {
    await page.keyboard.press('Tab');
    seen.push(
      await page.evaluate(
        () =>
          document.activeElement?.getAttribute('aria-label') ??
          (document.activeElement as HTMLElement | null)?.innerText ??
          '',
      ),
    );
  }
  expect(seen).toEqual([...names, ...themeButtons]);
});

test.describe('the language switch', () => {
  test('is small text without boxes, "TR" and "EN", and marks the current language', async ({
    page,
  }) => {
    await page.goto('/en');
    const links = controls(page).language.getByRole('link');
    await expect(links).toHaveText(['TR', 'EN']);
    await expect(links.nth(1)).toHaveAttribute('aria-current', 'true');
    await expect(links.nth(0)).not.toHaveAttribute('aria-current', /.*/);
    for (const link of await links.all()) {
      const style = await link.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          border: s.borderTopWidth,
          background: s.backgroundColor,
          size: s.fontSize,
        };
      });
      expect(style.border).toBe('0px');
      expect(style.background).toBe('rgba(0, 0, 0, 0)');
      expect(style.size).toBe('16px');
    }
  });

  test('draws both links the same compact 32 px size with a 44 px hit area, and its own lang and hreflang on each link', async ({
    page,
  }) => {
    await page.goto('/en');
    const links = controls(page).language.getByRole('link');
    for (const link of await links.all()) {
      const target = await targetGeometry(link);
      expect(target.visual.width).toBe(32);
      expect(target.visual.height).toBe(32);
      expect(target.hit.width).toBeGreaterThanOrEqual(44);
      expect(target.hit.height).toBeGreaterThanOrEqual(44);
      expect(target.hit.width).toBeLessThanOrEqual(44.5);
      expect(target.hit.height).toBeLessThanOrEqual(44.5);
      expect(target.cornersHitTheControl).toBe(true);
    }
    await expect(links.nth(0)).toHaveAttribute('lang', 'tr');
    await expect(links.nth(0)).toHaveAttribute('hreflang', 'tr');
    await expect(links.nth(1)).toHaveAttribute('lang', 'en');
    await expect(links.nth(1)).toHaveAttribute('hreflang', 'en');
  });

  test('has an accessible name that contains the visible text and the language name', async ({
    page,
  }) => {
    await page.goto('/en');
    await expect(page.getByRole('link', { name: 'TR Türkçe' })).toHaveText('TR');
    await expect(page.getByRole('link', { name: 'EN English' })).toHaveText('EN');
    const results = await new AxeBuilder({ page })
      .withRules(['label-content-name-mismatch'])
      .analyze();
    expect(results.violations).toEqual([]);
  });

  test('switches the language and stays on the same page', async ({ page }) => {
    await page.goto('/en/schedule');
    await page.getByRole('link', { name: 'TR Türkçe' }).click();
    await expect(page).toHaveURL(/\/tr\/schedule$/);
    await expect(page.getByRole('link', { name: 'TR Türkçe' })).toHaveAttribute(
      'aria-current',
      'true',
    );
  });
});

const navLabels = {
  en: ['Home', 'Courses', 'Schedule', 'Start lists', 'Results'],
  tr: ['Ana sayfa', 'Parkurlar', 'Program', 'Başlangıç listeleri', 'Sonuçlar'],
} as const;

function localControls(page: Page) {
  return {
    nav: page.locator('header nav').first(),
    language: page.locator('header nav').nth(1),
    theme: page.locator('header [role="group"]'),
  };
}

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.width - 0.5 &&
    b.x < a.x + a.width - 0.5 &&
    a.y < b.y + b.height - 0.5 &&
    b.y < a.y + a.height - 0.5
  );
}

for (const locale of ['en'] as const) {
  for (const width of [360]) {
    test.describe(`the five navigation links in ${locale} at ${width} px wide`, () => {
      test.use({ viewport: { width, height: 800 } });

      test('are all visible inside the screen, wrap instead of scrolling, and never overlap other controls', async ({
        page,
      }) => {
        await page.goto(`/${locale}/results`);
        const { nav, language, theme } = localControls(page);
        const links = nav.getByRole('link');
        await expect(links).toHaveText([...navLabels[locale]]);

        const boxes: Box[] = [];
        for (const locator of [
          ...(await links.all()),
          ...(await language.getByRole('link').all()),
          ...(await theme.getByRole('button').all()),
        ]) {
          const box = await locator.boundingBox();
          if (!box) throw new Error('control is not visible');
          expect(box.x).toBeGreaterThanOrEqual(0);
          expect(box.x + box.width).toBeLessThanOrEqual(width);
          boxes.push(box);
        }
        for (const [index, box] of boxes.entries()) {
          for (const other of boxes.slice(index + 1)) expect(overlaps(box, other)).toBe(false);
        }

        const [scrollWidth, clientWidth] = await page.evaluate(() => [
          document.documentElement.scrollWidth,
          document.documentElement.clientWidth,
        ]);
        expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
      });

      test('mark the current page and keep every link a full touch target high', async ({
        page,
      }) => {
        await page.goto(`/${locale}/results`);
        const links = localControls(page).nav.getByRole('link');
        await expect(links.nth(4)).toHaveAttribute('aria-current', 'page');
        for (const link of await links.all()) {
          expect((await link.boundingBox())?.height).toBeGreaterThanOrEqual(44);
        }
      });
    });
  }
}

test('keeps the English header at one row from 800 px, the Turkish one at two rows at most, and both at three rows at most at 360 px', async ({
  page,
}) => {
  await page.setViewportSize({ width: 800, height: 800 });
  await page.goto('/en');
  expect((await page.locator('header').boundingBox())?.height).toBeLessThan(70);
  await page.goto('/tr');
  expect((await page.locator('header').boundingBox())?.height).toBeLessThan(2 * 44 + 24);
  await page.setViewportSize({ width: 360, height: 800 });
  for (const locale of ['en', 'tr']) {
    await page.goto(`/${locale}`);
    expect((await page.locator('header').boundingBox())?.height).toBeLessThan(3 * 44 + 24);
  }
});
