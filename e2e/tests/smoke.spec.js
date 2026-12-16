// smoke tests (@smoke): quick checks that the deployed system is up and the
// main path works. the pipeline runs these against CloudFront after every deploy
const { expect, test } = require('@playwright/test');
const { addItem, dayFromToday, deleteItem, signIn } = require('./helpers');

test('@smoke the API is healthy through CloudFront and answers quickly (NFR2)', async ({ request }) => {
  const started = Date.now();
  const response = await request.get('/api/health');
  const elapsed = Date.now() - started;
  expect(response.status()).toBe(200);
  const body = await response.json();
  expect(body).toMatchObject({ status: 'ok', database: 'ok' });
  if (process.env.EXPECTED_COMMIT) expect(body.commit).toBe(process.env.EXPECTED_COMMIT);
  expect(elapsed).toBeLessThan(2000); // generous: includes network time to CloudFront
});

test('@smoke the API rejects requests without a valid token', async ({ request }) => {
  const response = await request.get('/api/items');
  expect(response.status()).toBe(401);
});

test('@smoke the app loads and shows the sign-in page', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle('Expiration Check');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('@smoke a user can sign in, add an item, see it and delete it', async ({ page }) => {
  await signIn(page);
  const name = `Smoke test milk ${Date.now() % 100000}`;
  await addItem(page, { name, category: 'dairy', location: 'fridge', expiryDate: dayFromToday(2) });
  await expect(page.getByRole('link', { name }).first()).toBeVisible();
  await deleteItem(page, name);
});
