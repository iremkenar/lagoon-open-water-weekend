import { expect, test, type Page } from '@playwright/test';

const watch = 'Watch the demo race';
const boardName = 'Demo race: 1.5 km swim';

const board = (page: Page) => page.getByRole('table', { name: boardName });
const progressOf = (page: Page, swimmer: string) =>
  board(page).locator('tbody tr', { hasText: swimmer }).locator('td').nth(1);

test('pressing the button shows a board that moves while the results stay on the page', async ({
  page,
}) => {
  await page.goto('/en/results');
  await expect(board(page)).toHaveCount(0);

  await page.getByRole('button', { name: watch }).click();

  await expect(board(page).locator('tbody tr')).toHaveCount(13);
  await expect(progressOf(page, 'Swimmer 104')).not.toHaveText('0%', { timeout: 10_000 });
  await expect(page.getByRole('table', { name: 'Results: 1.5 km swim' })).toBeVisible();
});

test('a dropped connection resumes from the last update', async ({ page }) => {
  const addresses: string[] = [];
  let dropped = false;
  await page.routeWebSocket(/\/live\/demo/, (route) => {
    addresses.push(route.url());
    const server = route.connectToServer();
    if (!dropped) {
      dropped = true;
      setTimeout(() => {
        void server.close();
        void route.close();
      }, 2500);
    }
  });

  await page.goto('/en/results');
  await page.getByRole('button', { name: watch }).click();

  await expect.poll(() => addresses.length, { timeout: 15_000 }).toBeGreaterThanOrEqual(2);
  expect(addresses[0]).not.toContain('run=');
  expect(addresses[1]).toMatch(/[?&]run=[\w-]{8,}&after=[1-9]\d*$/);
  await expect(page.getByRole('main').getByRole('status')).toHaveText('Live');
  await expect(progressOf(page, 'Swimmer 104')).not.toHaveText('0%');
});

test('without WebSocket the page keeps the server-rendered results and offers no button', async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'WebSocket', { value: undefined, configurable: true });
  });

  await page.goto('/en/results');

  await expect(page.getByRole('table', { name: 'Results: 1.5 km swim' })).toBeVisible();
  await expect(page.getByRole('button', { name: watch })).toHaveCount(0);
  await expect(board(page)).toHaveCount(0);
});
