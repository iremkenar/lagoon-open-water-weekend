import { expect, test, type Page } from '@playwright/test';
import { operatorToken } from './constants';
import { expectNoAccessibilityViolations } from './helpers';

async function unlock(page: Page, token: string) {
  await page.getByLabel('Operator token').fill(token);
  await page.getByRole('button', { name: 'Unlock editor' }).click();
}

const firstRow = (page: Page) => page.locator('tbody tr').first();
const firstName = (page: Page) => firstRow(page).getByRole('textbox', { name: /^Name, bib/ });

test('the editor asks for the token, saves an edit and keeps it after a reload', async ({
  page,
}) => {
  await page.goto('/editor');
  await unlock(page, 'wrong-token');
  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText(
    'The operator token was not accepted.',
  );

  await unlock(page, operatorToken);
  const name = firstName(page);
  await expect(name).toBeVisible();
  const row = firstRow(page);
  await name.fill('Edited Entrant');
  await expect(row.getByText('Unsaved')).toBeVisible();
  await row.getByRole('button', { name: 'Save' }).click();
  await expect(row.getByText('Unsaved')).toBeHidden();

  await page.reload();
  await expect(page.getByLabel('Operator token')).toBeVisible();
  expect(await page.evaluate(() => window.localStorage.length + window.sessionStorage.length)).toBe(
    0,
  );
  await unlock(page, operatorToken);
  await expect(firstName(page)).toHaveValue('Edited Entrant');
});

test('the unlocked editor has no accessibility violations', async ({ page }) => {
  await page.goto('/editor');
  await unlock(page, operatorToken);
  await expect(firstName(page)).toBeVisible();
  await expectNoAccessibilityViolations(page);
});
