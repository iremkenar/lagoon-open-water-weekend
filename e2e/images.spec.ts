import { expect, test, type Page } from '@playwright/test';
import { images } from '../apps/web/src/lib/images';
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
    await expect(image).toHaveAttribute('src', new RegExp(optimisedFrom('home')));
  });

  test('is preloaded, because it is the first thing on the page', async ({ page }) => {
    await page.goto('/en');
    await expect(page.locator('link[rel="preload"][as="image"]').first()).toHaveAttribute(
      'imagesrcset',
      new RegExp(optimisedFrom('home')),
    );
  });

  test('is served by the site itself in a modern format of about 250 KB or less', async ({
    page,
    baseURL,
  }) => {
    const served = page.waitForResponse((response) =>
      response.url().includes(optimisedFrom('home')),
    );
    await page.goto('/en');
    const response = await served;
    expect(response.url().startsWith(`${baseURL}/_next/image`)).toBe(true);
    expect(['image/avif', 'image/webp']).toContain(response.headers()['content-type']);
    expect((await response.body()).length).toBeLessThanOrEqual(250 * 1024);
  });

  test('sits under a scrim that follows the scrim token', async ({ page }) => {
    await page.goto('/en');
    const scrim = page.locator('main div[data-slot="background"] [data-scrim]');
    await expect(scrim).toHaveCount(1);
    expect(await scrim.evaluate((el) => getComputedStyle(el).opacity)).toBe('0.6');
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

  for (const path of [
    '/courses',
    '/courses/kids',
    '/schedule',
    '/start-lists',
    '/results',
    '/photo-credits',
  ]) {
    test(`is on /en${path} too, with the same photo`, async ({ page }) => {
      await page.goto(`/en${path}`);
      await expect(footerImage(page)).toHaveAttribute('src', new RegExp(optimisedFrom('footer')));
    });
  }
});

const bannerPages = [
  ['courses', 'courses'],
  ['schedule', 'schedule'],
  ['start-lists', 'start-lists'],
  ['results', 'results'],
  ['photo-credits', 'photo-credits'],
] as const;

test.describe('every page with a banner has a decorative photo in it', () => {
  for (const locale of locales) {
    for (const [path, imageId] of bannerPages) {
      test(`/${locale}/${path}`, async ({ page }) => {
        await page.goto(`/${locale}/${path}`);
        await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
        const image = heroImage(page);
        await expect(image).toHaveCount(1);
        await expect(image).toHaveAttribute('alt', '');
        await expect(image).toHaveAttribute('aria-hidden', 'true');
        await expect(image).toHaveAttribute('src', new RegExp(optimisedFrom(imageId)));
        await expect(page.locator('main div[data-slot="background"] [data-scrim]')).toHaveCount(1);
      });
    }
  }

  test('the not-found page has no banner and no photo', async ({ page }) => {
    await page.goto('/en/nope');
    await expect(page.locator('[data-slot="background"]')).toHaveCount(0);
    await expect(page.locator('img')).toHaveCount(0);
  });
});

test.describe('the swimmers in the banner', () => {
  const subjects = images.filter((image) => ['course-1500m', 'course-3km'].includes(image.id));

  for (const image of subjects) {
    const courseId = image.id.replace('course-', '');
    for (const width of [360, 800, 1280]) {
      test(`of ${image.id} are right of the headline and near the middle at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/en/courses/${courseId}`);
        const banner = page.locator('main div[data-slot="background"]');
        await expect(banner.locator('img')).toHaveAttribute(
          'src',
          new RegExp(optimisedFrom(image.id)),
        );
        const box = await banner.boundingBox();
        const headline = await page.getByRole('heading', { level: 1 }).evaluate((el) => {
          const range = document.createRange();
          range.selectNodeContents(el);
          const { x, width } = range.getBoundingClientRect();
          return { x, width };
        });
        if (!box || !headline || !image.subject) throw new Error('banner is not visible');

        const scale = Math.max(box.width / image.width, box.height / image.height);
        const shownWidth = image.width * scale;
        const shownHeight = image.height * scale;
        const offsetX = (shownWidth - box.width) * (image.focal.x / 100);
        const offsetY = (shownHeight - box.height) * (image.focal.y / 100);
        const left = image.subject.x * shownWidth - offsetX;
        const right = (image.subject.x + image.subject.width) * shownWidth - offsetX;
        const top = image.subject.y * shownHeight - offsetY;
        const bottom = (image.subject.y + image.subject.height) * shownHeight - offsetY;
        const centreX = (left + right) / 2 / box.width;
        const centreY = (top + bottom) / 2 / box.height;

        expect(centreX).toBeGreaterThanOrEqual(0.5);
        expect(centreX).toBeLessThanOrEqual(0.75);
        expect(centreY).toBeGreaterThanOrEqual(0.4);
        expect(centreY).toBeLessThanOrEqual(0.6);
        expect(left).toBeGreaterThanOrEqual(0);
        expect(right).toBeLessThanOrEqual(box.width);
        expect(left + box.x).toBeGreaterThanOrEqual(headline.x + headline.width - box.width * 0.05);
      });
    }
  }
});

test.describe('the focal point', () => {
  for (const [path, imageId, position] of [
    ['/en/results', 'results', '50% 45%'],
    ['/en/courses/kids', 'course-kids', '50% 45%'],
    ['/en/courses/6km', 'course-6km', '50% 50%'],
  ] as const) {
    test(`of ${imageId} is applied as its object position`, async ({ page }) => {
      await page.goto(path);
      const image = heroImage(page);
      await expect(image).toHaveAttribute('src', new RegExp(optimisedFrom(imageId)));
      expect(await image.evaluate((el) => getComputedStyle(el).objectPosition)).toBe(position);
    });
  }

  for (const [courseId, imageId] of [
    ['1500m', 'course-1500m'],
    ['3km', 'course-3km'],
  ] as const) {
    for (const width of [360, 1280]) {
      test(`of the ${courseId} photo is the middle of the banner at ${width} px`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(`/en/courses/${courseId}`);
        const image = heroImage(page);
        await expect(image).toHaveAttribute('src', new RegExp(optimisedFrom(imageId)));
        expect(await image.evaluate((el) => getComputedStyle(el).objectPosition)).toBe('50% 50%');
        expect(await image.evaluate((el) => getComputedStyle(el).objectFit)).toBe('cover');
        const [imageBox, bannerBox] = await Promise.all([
          image.boundingBox(),
          page.locator('main div[data-slot="background"]').boundingBox(),
        ]);
        expect(imageBox?.width).toBeCloseTo(width, 0);
        expect(imageBox?.width).toBeCloseTo(bannerBox?.width ?? 0, 0);
        expect(imageBox?.height).toBeCloseTo(bannerBox?.height ?? 0, 0);
      });
    }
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
    await expect(links).toHaveCount(12);
    await expect(links.first()).toHaveText('Photo by Artem Bryzgalov on Unsplash');
    await expect(links.first()).toHaveAttribute('href', 'https://unsplash.com/photos/c9XeS3QGhJg');
    for (const link of await links.all()) {
      await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      await expect(link).toHaveAttribute('href', /^https:\/\/(www\.)?(unsplash|pexels)\.com\//);
    }
    await expect(page.locator('main li', { hasText: 'Footer on every page' })).toHaveCount(1);
    await expect(page.locator('main li', { hasText: 'Results page banner' })).toHaveCount(1);
  });

  for (const [locale, sentence, link, heading] of [
    ['en', 'Photos come from these sources.', 'these sources', 'Photo credits'],
    ['tr', 'Fotoğraflar bu kaynaklardan alınmıştır.', 'bu kaynaklardan', 'Fotoğraf kaynakları'],
  ] as const) {
    test(`is reachable from the footer sentence in ${locale}`, async ({ page }) => {
      await page.goto(`/${locale}`);
      const footer = page.getByRole('contentinfo');
      await expect(footer.getByText(sentence)).toBeVisible();
      await footer.getByRole('link', { name: link }).click();
      await expect(page).toHaveURL(new RegExp(`/${locale}/photo-credits$`));
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    });
  }

  test('is no longer in the footer link list', async ({ page }) => {
    await page.goto('/en');
    const links = page.getByRole('contentinfo').getByRole('navigation').getByRole('link');
    await expect(links).toHaveText(['Home', 'Courses', 'Schedule', 'Start lists', 'Results']);
  });
});

test.describe('photos and accessibility', () => {
  for (const locale of locales) {
    for (const path of [
      '',
      '/courses',
      '/schedule',
      '/courses/6km',
      '/courses/kids',
      '/photo-credits',
    ]) {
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

  for (const path of ['', '/courses', '/courses/3km', '/schedule', '/photo-credits']) {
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
  for (const path of [
    '/en',
    '/tr/courses/6km',
    '/en/courses/1500m',
    '/en/courses/3km',
    '/tr/courses/relay',
    '/en/courses/kids',
    '/en/courses',
    '/en/schedule',
    '/en/start-lists',
    '/en/results',
    '/en/photo-credits',
  ]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForFunction(() => document.readyState === 'complete');
  }
  expect(foreignRequests(requested, origin)).toEqual([]);
});
