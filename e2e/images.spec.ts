import { expect, test, type Page } from '@playwright/test';
import {
  expectNoAccessibilityViolations,
  foreignRequests,
  setThemeCookie,
  themes,
} from './helpers';

const locales = ['en', 'tr'] as const;

const heroImage = (page: Page) => page.locator('main [data-slot="background"] img');
const footerImage = (page: Page) => page.locator('footer [data-slot="background"] img');

const optimisedFrom = (id: string) => `url=${encodeURIComponent(`/images/${id}.webp`)}`;

test.describe('the home page hero', () => {
  test('is a decorative image: empty alt, hidden from assistive technology, sized for the screen', async ({
    page,
  }) => {
    await page.goto('/en');
    const image = heroImage(page);
    await expect(image).toHaveCount(1);
    await expect(image).toHaveAttribute('alt', '');
    await expect(image).toHaveAttribute('aria-hidden', 'true');
    await expect(image).toHaveAttribute('sizes', '100vw');
    await expect(image).toHaveAttribute('src', new RegExp(optimisedFrom('hero-a')));
  });

  test('is preloaded, because it is the first thing on the page', async ({ page }) => {
    await page.goto('/en');
    await expect(page.locator('link[rel="preload"][as="image"]').first()).toHaveAttribute(
      'imagesrcset',
      new RegExp(optimisedFrom('hero-a')),
    );
  });

  test('is served by the site itself in a modern format of about 250 KB or less', async ({
    page,
    baseURL,
  }) => {
    const served: { type: string; bytes: number; url: string }[] = [];
    page.on('response', async (response) => {
      if (response.url().includes(optimisedFrom('hero-a'))) {
        served.push({
          type: response.headers()['content-type'] ?? '',
          bytes: (await response.body()).length,
          url: response.url(),
        });
      }
    });
    await page.goto('/en');
    await expect.poll(() => served.length).toBeGreaterThan(0);
    for (const item of served) {
      expect(item.url.startsWith(`${baseURL}/_next/image`)).toBe(true);
      expect(['image/avif', 'image/webp']).toContain(item.type);
      expect(item.bytes).toBeLessThanOrEqual(250 * 1024);
    }
  });

  test('can be switched to the alternative photo with ?hero=b, and ignores other values', async ({
    page,
  }) => {
    await page.goto('/en?hero=b');
    await expect(heroImage(page)).toHaveAttribute('src', new RegExp(optimisedFrom('hero-b')));
    await page.goto('/en?hero=zzz');
    await expect(heroImage(page)).toHaveAttribute('src', new RegExp(optimisedFrom('hero-a')));
  });

  test('sits under a scrim that follows the scrim token', async ({ page }) => {
    await page.goto('/en');
    const scrim = page.locator('main [data-slot="background"] [data-scrim]');
    await expect(scrim).toHaveCount(1);
    expect(await scrim.evaluate((el) => getComputedStyle(el).opacity)).toBe('0.8');
    const heading = page.getByRole('heading', { level: 1 });
    const [scrimBox, headingBox] = await Promise.all([scrim.boundingBox(), heading.boundingBox()]);
    expect(scrimBox && headingBox && scrimBox.y <= headingBox.y).toBe(true);
    expect(
      scrimBox && headingBox && scrimBox.y + scrimBox.height >= headingBox.y + headingBox.height,
    ).toBe(true);
  });
});

const courseImages = [
  ['1500m', 'course-1500m'],
  ['3km', 'course-3km'],
  ['6km', 'course-6km'],
  ['relay', 'course-relay'],
  ['kids', 'course-kids'],
] as const;

test.describe('the course pages', () => {
  for (const [courseId, imageId] of courseImages) {
    test(`/${courseId} has its own decorative photo`, async ({ page }) => {
      await page.goto(`/en/courses/${courseId}`);
      const image = heroImage(page);
      await expect(image).toHaveCount(1);
      await expect(image).toHaveAttribute('alt', '');
      await expect(image).toHaveAttribute('aria-hidden', 'true');
      await expect(image).toHaveAttribute('src', new RegExp(optimisedFrom(imageId)));
    });
  }
});

test.describe('the footer photo', () => {
  for (const locale of locales) {
    test(`is decorative and under a scrim on /${locale}`, async ({ page }) => {
      await page.goto(`/${locale}`);
      const image = footerImage(page);
      await expect(image).toHaveAttribute('alt', '');
      await expect(image).toHaveAttribute('aria-hidden', 'true');
      await expect(image).toHaveAttribute('src', new RegExp(optimisedFrom('footer')));
      await expect(page.locator('footer [data-scrim]')).toHaveCount(1);
    });
  }
});

test.describe('the pages without a hero photo', () => {
  for (const path of ['results', 'start-lists', 'courses', 'schedule', 'photo-credits']) {
    test(`/${path} has none in its header`, async ({ page }) => {
      await page.goto(`/en/${path}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expect(heroImage(page)).toHaveCount(0);
    });
  }
});

test.describe('the high-contrast theme', () => {
  for (const path of ['', '/courses/6km']) {
    test(`shows no photo at all on /en${path}, only the solid band`, async ({
      page,
      context,
      baseURL,
    }) => {
      await setThemeCookie(context, 'high-contrast', baseURL ?? '');
      await page.goto(`/en${path}`);
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
      for (const slot of await page.locator('[data-slot="background"]').all()) {
        expect(await slot.evaluate((el) => getComputedStyle(el).display)).toBe('none');
      }
      await expect(heroImage(page)).toBeHidden();
      await expect(footerImage(page)).toBeHidden();
      const band = await page
        .getByRole('heading', { level: 1 })
        .evaluate(
          (el) => getComputedStyle(el.closest('.bg-surface-inverse') as Element).backgroundColor,
        );
      expect(band).toBe('rgb(0, 0, 0)');
    });
  }

  for (const theme of ['light', 'dark'] as const) {
    test(`shows the photos in the ${theme} theme`, async ({ page, context, baseURL }) => {
      await setThemeCookie(context, theme, baseURL ?? '');
      await page.goto('/en');
      await expect(heroImage(page)).toBeVisible();
    });
  }
});

test.describe('the photo credits page', () => {
  test('lists every photo with its photographer, its site and a link to the source', async ({
    page,
  }) => {
    await page.goto('/en/photo-credits');
    await expect(page.getByRole('heading', { level: 1, name: 'Photo credits' })).toBeVisible();
    const links = page.locator('main li a');
    await expect(links).toHaveCount(8);
    await expect(links.first()).toHaveText('Photo by Artem Bryzgalov on Unsplash');
    await expect(links.first()).toHaveAttribute('href', 'https://unsplash.com/photos/c9XeS3QGhJg');
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(link).toHaveAttribute('href', /^https:\/\/(www\.)?(unsplash|pexels)\.com\//);
    }
    await expect(page.locator('main li', { hasText: 'Footer' })).toHaveCount(1);
  });

  test('is reachable from the footer in both languages', async ({ page }) => {
    await page.goto('/tr');
    await page.getByRole('contentinfo').getByRole('link', { name: 'Fotoğraf kaynakları' }).click();
    await expect(page).toHaveURL(/\/tr\/photo-credits$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'Fotoğraf kaynakları' }),
    ).toBeVisible();
  });
});

test.describe('photos and accessibility', () => {
  for (const locale of locales) {
    for (const path of ['', '/courses/6km', '/courses/kids', '/photo-credits']) {
      for (const theme of themes) {
        test(`/${locale}${path} in the ${theme} theme has no accessibility violations`, async ({
          page,
          context,
          baseURL,
        }) => {
          await setThemeCookie(context, theme, baseURL ?? '');
          await page.goto(`/${locale}${path}`);
          await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
          await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
          await expectNoAccessibilityViolations(page);
        });
      }
    }
  }
});

test.describe('photos at 360 px wide', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  for (const path of ['', '/courses/3km', '/photo-credits']) {
    test(`/en${path} has no horizontal scroll`, async ({ page }) => {
      await page.goto(`/en${path}`);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const [scrollWidth, clientWidth] = await page.evaluate(() => [
        document.documentElement.scrollWidth,
        document.documentElement.clientWidth,
      ]);
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth ?? 0);
    });
  }
});

test('requests nothing from another host on any page with photos', async ({ page, baseURL }) => {
  const origin = new URL(baseURL ?? '').origin;
  const requested: string[] = [];
  page.on('request', (request) => requested.push(request.url()));
  for (const path of ['/en', '/tr/courses/6km', '/en/courses/kids', '/en/photo-credits']) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForFunction(() => document.readyState === 'complete');
  }
  expect(foreignRequests(requested, origin)).toEqual([]);
});
