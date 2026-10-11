import { expect, test } from '@playwright/test';
import { pageAndTokenColour, targetGeometry, themeCookie, themeCookieName } from './helpers';

const themeGroup = (page: import('@playwright/test').Page, name = 'Theme') =>
  page.getByRole('group', { name });

test('stores nothing and presses nothing until the visitor uses the theme switch', async ({
  page,
  context,
}) => {
  await page.goto('/en');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  for (const name of ['Light', 'Dark', 'High contrast']) {
    await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
  }
  expect(await themeCookie(context)).toBeUndefined();
});

test('has no System option and no visible "Theme" label, only three icon buttons', async ({
  page,
}) => {
  await page.goto('/en');
  await expect(page.getByRole('button', { name: /system/i })).toHaveCount(0);
  const legend = themeGroup(page).locator('legend');
  await expect(legend).toHaveText('Theme');
  const box = await legend.boundingBox();
  expect(box?.width).toBeLessThanOrEqual(1);
  expect(box?.height).toBeLessThanOrEqual(1);
  const buttons = themeGroup(page).getByRole('button');
  await expect(buttons).toHaveCount(3);
  for (const button of await buttons.all()) {
    await expect(button.locator('svg')).toHaveCount(1);
    expect((await button.innerText()).trim()).toBe('');
  }
});

test('names the group and the buttons in the page language', async ({ page }) => {
  await page.goto('/tr');
  const group = themeGroup(page, 'Tema');
  await expect(group.getByRole('button', { name: 'Açık' })).toBeVisible();
  await expect(group.getByRole('button', { name: 'Koyu' })).toBeVisible();
  await expect(group.getByRole('button', { name: 'Yüksek karşıtlık' })).toBeVisible();
});

test('draws each button 32 px square with an 18 px icon and a 1 px border', async ({ page }) => {
  await page.goto('/en');
  for (const button of await themeGroup(page).getByRole('button').all()) {
    const box = await button.boundingBox();
    expect(box?.width).toBe(32);
    expect(box?.height).toBe(32);
    const icon = await button.locator('svg').boundingBox();
    expect(icon?.width).toBe(18);
    expect(icon?.height).toBe(18);
    expect(await button.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px');
  }
});

test('gives each button a hit area of at least 44 px, and the areas do not overlap', async ({
  page,
}) => {
  await page.goto('/en');
  const buttons = await themeGroup(page).getByRole('button').all();
  const geometry = [];
  for (const button of buttons) geometry.push(await targetGeometry(button));
  for (const [index, target] of geometry.entries()) {
    expect(target.hit.width, `button ${index}`).toBeGreaterThanOrEqual(44);
    expect(target.hit.height, `button ${index}`).toBeGreaterThanOrEqual(44);
    expect(target.hit.width, `button ${index} not larger`).toBeLessThanOrEqual(44.5);
    expect(target.hit.height, `button ${index} not larger`).toBeLessThanOrEqual(44.5);
    expect(target.cornersHitTheControl, `button ${index} corners`).toBe(true);
    expect(target.justOutsideHitsSomethingElse, `button ${index} outside`).toBe(true);
    const next = geometry[index + 1];
    if (next) {
      expect(next.visual.centreX - target.visual.centreX).toBeGreaterThanOrEqual(44);
      expect(target.hit.right).toBeLessThanOrEqual(next.hit.left + 0.01);
    }
  }
});

test('presses and clears a button by clicking outside the drawn square, inside its hit area', async ({
  page,
}) => {
  await page.goto('/en');
  const dark = page.getByRole('button', { name: 'Dark' });
  const box = await dark.boundingBox();
  if (!box) throw new Error('not visible');
  await page.mouse.click(box.x + box.width + 4, box.y + box.height / 2);
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.mouse.click(box.x - 4, box.y - 4);
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
});

test('the theme switch applies the theme, stores it, and keeps it after a reload', async ({
  page,
  context,
}) => {
  await page.goto('/en');
  const light = await pageAndTokenColour(page, '--lg-color-surface');

  await page.getByRole('button', { name: 'Dark' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  expect((await themeCookie(context))?.value).toBe('dark');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('button', { name: 'Light' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  const dark = await pageAndTokenColour(page, '--lg-color-surface');
  expect(dark.body).toBe(dark.resolved);
  expect(dark.body).not.toBe(light.body);

  await page.goto('/tr');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('moves the choice from one theme to another with one pressed button at a time', async ({
  page,
  context,
}) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'Light' }).click();
  await page.getByRole('button', { name: 'High contrast' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
  await expect(page.getByRole('button', { name: 'Light' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );
  await expect(page.getByRole('button', { name: 'High contrast' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  expect((await themeCookie(context))?.value).toBe('high-contrast');
});

test('pressing the pressed button again clears the choice: attribute and cookie are removed', async ({
  page,
  context,
}) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'High contrast' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
  expect((await themeCookie(context))?.value).toBe('high-contrast');

  await page.getByRole('button', { name: 'High contrast' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  expect(await themeCookie(context)).toBeUndefined();
  await expect(page.getByRole('button', { name: 'High contrast' })).toHaveAttribute(
    'aria-pressed',
    'false',
  );

  await page.reload();
  for (const name of ['Light', 'Dark', 'High contrast']) {
    await expect(page.getByRole('button', { name })).toHaveAttribute('aria-pressed', 'false');
  }
});

test('the theme switch works with the keyboard alone', async ({ page, context }) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'Light' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Dark' })).toBeFocused();
  await page.keyboard.press('Space');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'high-contrast');
  expect((await themeCookie(context))?.value).toBe('high-contrast');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', /.*/);
  expect(await themeCookie(context)).toBeUndefined();
});

test('shows a visible two-pixel focus ring with a two-pixel gap on a focused button', async ({
  page,
}) => {
  await page.goto('/en');
  await page.getByRole('button', { name: 'Dark' }).focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  const ring = await page.getByRole('button', { name: 'Dark' }).evaluate((el) => {
    const style = getComputedStyle(el);
    return { style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset };
  });
  expect(ring).toEqual({ style: 'solid', width: '2px', offset: '2px' });
});

test('the server renders the stored theme, so there is no flash on first paint', async ({
  request,
}) => {
  const stored = await request.get('/en', {
    headers: { cookie: `${themeCookieName}=high-contrast` },
  });
  const html = await stored.text();
  const root = /<html\b[^>]*>/.exec(html)?.[0] ?? '';
  expect(root).toMatch(/\bdata-theme="high-contrast"/);
  expect(root).toMatch(/\blang="en"/);
  expect(html).toMatch(/aria-label="High contrast"[^>]*aria-pressed="true"/);

  const ignored = await request.get('/en', { headers: { cookie: `${themeCookieName}=purple` } });
  const ignoredRoot = /<html\b[^>]*>/.exec(await ignored.text())?.[0] ?? '';
  expect(ignoredRoot).not.toMatch(/data-theme/);
});

test.describe('with a system preference and no stored choice', () => {
  test.use({ colorScheme: 'dark' });

  test('follows the browser dark setting', async ({ page }) => {
    await page.goto('/en');
    const colours = await pageAndTokenColour(page, '--lg-color-surface');
    expect(colours.body).toBe(colours.resolved);
    expect(colours.body).not.toBe('rgb(255, 255, 255)');
  });

  test('lets a visitor override the device setting, and clearing the choice returns to it', async ({
    page,
  }) => {
    await page.goto('/en');
    const device = await pageAndTokenColour(page, '--lg-color-surface');
    await page.getByRole('button', { name: 'Light' }).click();
    const chosen = await pageAndTokenColour(page, '--lg-color-surface');
    expect(chosen.body).toBe('rgb(255, 255, 255)');
    await page.getByRole('button', { name: 'Light' }).click();
    expect((await pageAndTokenColour(page, '--lg-color-surface')).body).toBe(device.body);
  });
});
