import { expect, test, type Page } from '@playwright/test';
import { fakeOAuth } from './constants';
import { expectNoAccessibilityViolations } from './helpers';

async function signInAs(page: Page, login: string) {
  await page.goto('/editor');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByRole('link', { name: `Sign in as ${login}` }).click();
}

const rows = (page: Page) => page.locator('tbody tr');
const nameIn = (page: Page, index: number) =>
  rows(page)
    .nth(index)
    .getByRole('textbox', { name: /^Name, bib/ });
const policyOf = async (page: Page) =>
  (await page.request.get('/editor')).headers()['content-security-policy'] ?? '';
const nonceIn = (policy: string) => /'nonce-([^']+)'/.exec(policy)?.[1];

test('the organizer signs in, saves an edit, keeps the session over a reload and signs out', async ({
  page,
  context,
}) => {
  await page.goto('/editor');
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  await expect(page.getByLabel(/token/i)).toHaveCount(0);

  await signInAs(page, fakeOAuth.organizer);
  const name = nameIn(page, 0);
  await expect(name).toBeVisible();
  await expect(page.getByText(`Signed in as ${fakeOAuth.organizer}`)).toBeVisible();
  const row = rows(page).first();
  await name.fill('Edited Entrant');
  await expect(row.getByText('Unsaved')).toBeVisible();
  await row.getByRole('button', { name: 'Save' }).click();
  await expect(row.getByText('Unsaved')).toBeHidden();

  await page.reload();
  await expect(nameIn(page, 0)).toHaveValue('Edited Entrant');
  expect(await page.evaluate(() => window.localStorage.length + window.sessionStorage.length)).toBe(
    0,
  );
  expect(await page.evaluate(() => document.cookie)).not.toContain('lagoon');
  const held = (await context.cookies()).filter((cookie) => cookie.name.startsWith('lagoon'));
  expect(held.map((cookie) => cookie.name).sort()).toEqual(
    expect.arrayContaining(['lagoon.session_token', 'lagoon_access']),
  );
  expect(held.every((cookie) => cookie.httpOnly)).toBe(true);

  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  expect((await context.cookies()).map((cookie) => cookie.name)).not.toContain('lagoon_access');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
});

test('the signed-in editor has no accessibility violations', async ({ page }) => {
  await signInAs(page, fakeOAuth.organizer);
  await expect(nameIn(page, 0)).toBeVisible();
  await expectNoAccessibilityViolations(page);
});

test('a login that is not on the organizer list is turned away', async ({ page, context }) => {
  await signInAs(page, fakeOAuth.visitor);

  await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveText(
    'This account is not on the organizer list.',
  );
  await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible();
  const names = (await context.cookies()).map((cookie) => cookie.name);
  expect(names).not.toContain('lagoon_access');
  expect(names).not.toContain('lagoon.session_token');
});

test('a mutation from another origin is refused even with a valid session cookie', async ({
  page,
}) => {
  await signInAs(page, fakeOAuth.organizer);
  await expect(nameIn(page, 0)).toBeVisible();
  const listed = await page.request.get('/trpc/editor.entrants');
  const before = (await listed.json()) as { result: { data: { name: string }[] } };
  const entrant = before.result.data[2]!;

  const forged = await page.request.post('/trpc/editor.updateEntrant', {
    headers: { origin: 'http://evil.test' },
    data: { ...entrant, name: 'Forged' },
  });
  expect(forged.status()).toBe(403);

  const after = (await (await page.request.get('/trpc/editor.entrants')).json()) as {
    result: { data: { name: string }[] };
  };
  expect(after.result.data[2]?.name).toBe(entrant.name);
});

test('a hostile name stays inert and every request gets its own nonce', async ({ page }) => {
  const violations: string[] = [];
  page.on('console', (message) => {
    if (/content security policy/i.test(message.text())) violations.push(message.text());
  });
  const hostile = '<img src=x onerror="window.__injected=true">';

  await signInAs(page, fakeOAuth.organizer);
  const field = nameIn(page, 1);
  await field.fill(hostile);
  const row = rows(page).nth(1);
  await row.getByRole('button', { name: 'Save' }).click();
  await expect(row.getByText('Unsaved')).toBeHidden();
  await page.reload();

  await expect(nameIn(page, 1)).toHaveValue(hostile);
  await expect(page.locator('img[src="x"]')).toHaveCount(0);
  expect(
    await page.evaluate(() => (window as { __injected?: boolean }).__injected),
  ).toBeUndefined();
  expect(violations).toEqual([]);

  const first = await policyOf(page);
  const second = await policyOf(page);
  expect(nonceIn(first)).toBeDefined();
  expect(nonceIn(first)).not.toBe(nonceIn(second));
  expect(first).not.toContain('unsafe-inline');
});
