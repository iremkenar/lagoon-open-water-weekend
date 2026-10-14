import { expect, test, type Page } from '@playwright/test';

const banner = (page: Page) => page.getByRole('status').filter({ hasText: 'saved copies' });
const heading = (page: Page) => page.getByRole('heading', { level: 1 });

async function workerControls(page: Page) {
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
}

test('a visited page opens offline with a banner that goes away when the connection returns', async ({
  page,
  context,
}) => {
  await page.goto('/en/schedule');
  const title = await heading(page).textContent();
  await page.reload();
  await workerControls(page);
  await expect(banner(page)).toHaveCount(0);

  await context.setOffline(true);
  await expect(banner(page)).toBeVisible();
  await page.goto('/en/schedule');
  await expect(heading(page)).toHaveText(title ?? '');
  await expect(banner(page)).toBeVisible();

  await context.setOffline(false);
  await expect(banner(page)).toHaveCount(0);
});

test('a fresh visit works, and a page that was never opened is available offline', async ({
  page,
  context,
}) => {
  const response = await page.goto('/tr/results');
  expect(response?.status()).toBe(200);
  await expect(heading(page)).toBeVisible();

  const registration = await page.evaluate(async () => {
    const ready = await navigator.serviceWorker.ready;
    return ready.scope;
  });
  expect(registration).toBe(new URL('/', page.url()).href);
  await page.reload();
  await workerControls(page);
  await expect
    .poll(() => page.evaluate(async () => (await caches.keys()).includes('static-v1')))
    .toBe(true);
  await expect
    .poll(() =>
      page.evaluate(async () =>
        Boolean(await (await caches.open('pages-v1')).match('/tr/courses')),
      ),
    )
    .toBe(true);

  await context.setOffline(true);
  await page.goto('/tr/courses');
  await expect(heading(page)).toBeVisible();
});

test('the worker does not touch the live race WebSocket', async ({ page }) => {
  await page.goto('/en/results');
  await page.reload();
  await workerControls(page);
  const sockets: { url: string; frames: number }[] = [];
  page.on('websocket', (socket) => {
    const entry = { url: socket.url(), frames: 0 };
    sockets.push(entry);
    socket.on('framereceived', () => (entry.frames += 1));
  });

  await page.getByRole('button', { name: 'Watch the demo race' }).click();

  await expect.poll(() => sockets[0]?.frames ?? 0, { timeout: 15_000 }).toBeGreaterThan(1);
  expect(sockets[0]?.url).toMatch(/^ws:\/\/127\.0\.0\.1:\d+\/live\/demo/);
  const savedLiveRequests = await page.evaluate(async () => {
    const names = await caches.keys();
    const lists = await Promise.all(
      names.map(async (name) => (await (await caches.open(name)).keys()).map((r) => r.url)),
    );
    return lists.flat().filter((url) => url.includes('/live/'));
  });
  expect(savedLiveRequests).toEqual([]);
});
