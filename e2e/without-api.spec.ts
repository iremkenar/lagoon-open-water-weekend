import { expect, test } from '@playwright/test';
import { startApi, type RunningApi } from './helpers';

test.describe.configure({ mode: 'serial' });

test.describe('robots.txt with indexing on', () => {
  test('allows crawling and names the sitemap', async ({ request }) => {
    const body = await (await request.get('/robots.txt')).text();
    expect(body).toMatch(/^Allow: \/$/m);
    expect(body).not.toMatch(/^Disallow:/m);
    expect(body).toContain('Sitemap: https://lagoon.example/sitemap.xml');
  });

  test('keeps the global not-found page out of the index with a single tag', async ({ page }) => {
    for (const path of ['/en/zzz', '/foo.bar', '/xx']) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(404);
      const tags = page.locator('meta[name="robots"]');
      await expect(tags, path).toHaveCount(1);
      await expect(tags, path).toHaveAttribute('content', 'noindex');
    }
  });
});

test.describe('the photo credits page without the API', () => {
  test('does not need the API', async ({ page }) => {
    const response = await page.goto('/en/photo-credits');
    expect(response?.status()).toBe(200);
    await expect(page.locator('main li a')).toHaveCount(12);
  });
});

test.describe('with the API stopped', () => {
  const routes = [
    ['/en', 'Something went wrong', 'Try again'],
    ['/tr', 'Bir sorun oluştu', 'Yeniden dene'],
    ['/en/schedule', 'Something went wrong', 'Try again'],
    ['/en/courses', 'Something went wrong', 'Try again'],
    ['/tr/courses', 'Bir sorun oluştu', 'Yeniden dene'],
    ['/en/courses/3km', 'Something went wrong', 'Try again'],
    ['/en/results', 'Something went wrong', 'Try again'],
    ['/tr/results', 'Bir sorun oluştu', 'Yeniden dene'],
    ['/en/start-lists', 'Something went wrong', 'Try again'],
    ['/tr/start-lists', 'Bir sorun oluştu', 'Yeniden dene'],
    ['/tr/courses/3km', 'Bir sorun oluştu', 'Yeniden dene'],
  ] as const;

  for (const [path, heading, retry] of routes) {
    test(`${path} shows the error page in the page language, with retry`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      await expect(page.getByRole('button', { name: retry })).toBeVisible();
      await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
      await expect(page.getByRole('navigation').first()).toBeVisible();
    });
  }

  test('keeps every error page out of the index with a single noindex tag, though indexing is on', async ({
    page,
  }) => {
    for (const path of ['/en', '/tr/courses', '/en/schedule', '/en/results', '/en/courses/3km']) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      const tags = page.locator('meta[name="robots"]');
      await expect(tags, path).toHaveCount(1);
      await expect(tags, path).toHaveAttribute('content', 'noindex');
    }
  });

  test('answers 500 for a course page, which waits for its data, and keeps 200 for the pages that stream', async ({
    page,
  }) => {
    const course = await page.goto('/en/courses/3km');
    expect(course?.status()).toBe(500);
    for (const path of ['/en', '/en/schedule', '/en/courses', '/en/results', '/en/start-lists']) {
      const response = await page.goto(path);
      expect(response?.status(), path).toBe(200);
    }
  });

  test('never shows the technical error to the visitor', async ({ page }) => {
    await page.goto('/en/courses');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeVisible();
    const text = (await page.locator('main').innerText()).toLowerCase();
    expect(text).not.toMatch(/econnrefused|fetch failed|trpc|stack|127\.0\.0\.1/);
  });
});

test.describe('pages with data while indexing is on', () => {
  let api: RunningApi | undefined;

  test.afterEach(async () => {
    await api?.stop();
    api = undefined;
  });

  test('lets search engines index a page, with no robots tag to override', async ({ page }) => {
    api = await startApi();
    await page.goto('/en/schedule');
    await expect(page.locator('main section').first()).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  });

  test('answers 404 for an unknown course with a single noindex tag', async ({ page }) => {
    api = await startApi();
    const response = await page.goto('/en/courses/nope');
    expect(response?.status()).toBe(404);
    const tags = page.locator('meta[name="robots"]');
    await expect(tags).toHaveCount(1);
    await expect(tags).toHaveAttribute('content', 'noindex');
  });
});

test.describe('retry', () => {
  let api: RunningApi | undefined;

  test.afterEach(async () => {
    await api?.stop();
    api = undefined;
  });

  test('brings the page back once the API is running again, and moves focus to the content', async ({
    page,
  }) => {
    await page.goto('/en/courses');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeVisible();

    api = await startApi();
    await page.getByRole('button', { name: 'Try again' }).click();

    await expect(page.getByRole('listitem').filter({ hasText: '6 km' }).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Something went wrong' })).toHaveCount(0);
    await expect(page.locator('main#main-content')).toBeFocused();
  });

  test('stays on the error page while the API is still down', async ({ page }) => {
    await page.goto('/en/courses');
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Something went wrong' }),
    ).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused();
  });
});

test.describe('loading states', () => {
  let api: RunningApi | undefined;

  test.afterEach(async () => {
    await api?.stop();
    api = undefined;
  });

  test('shows the page and a loading skeleton before the courses arrive', async ({ page }) => {
    api = await startApi({ delayMs: 1500 });
    await page.goto('/en/courses', { waitUntil: 'commit' });

    await expect(page.getByRole('heading', { level: 1, name: 'Courses' })).toBeVisible();
    const skeleton = page.getByRole('status').filter({ hasText: 'Loading courses' });
    await expect(skeleton).toBeVisible();
    await expect(page.getByRole('listitem').filter({ hasText: '6 km' })).toHaveCount(0);

    await expect(page.getByRole('listitem').filter({ hasText: '6 km' }).first()).toBeVisible({
      timeout: 10_000,
    });
    await expect(skeleton).toHaveCount(0);
  });

  test('shows a skeleton for the schedule and for the sessions of a course', async ({ page }) => {
    api = await startApi({ delayMs: 1500 });
    await page.goto('/en/schedule', { waitUntil: 'commit' });
    await expect(
      page.getByRole('status').filter({ hasText: 'Loading the schedule' }),
    ).toBeVisible();
    await expect(page.locator('main section').first()).toBeVisible({ timeout: 10_000 });
  });
});

test.describe('results after every course has started', () => {
  let api: RunningApi | undefined;

  test.afterEach(async () => {
    await api?.stop();
    api = undefined;
  });

  test('lists the untimed kids finishers by bib, without time, rank or status codes', async ({
    page,
  }) => {
    api = await startApi({ now: '2027-05-30T11:00:00+03:00' });
    await page.goto('/en/results');
    const table = page.getByRole('table', { name: "Finishers: Kids' fun swim" });
    await expect(table).toBeVisible();
    await expect(table.getByRole('columnheader')).toHaveText(['Bib', 'Name', 'Age group']);
    await expect(table.locator('tbody tr')).toHaveCount(7);
    await expect(table.locator('abbr')).toHaveCount(0);
    await expect(page.getByText('This course is untimed.')).toBeVisible();
  });
});
