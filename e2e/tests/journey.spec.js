// system test: one person's full journey through the real app, the real API,
// the expiry-utils library and a real MySQL database
const { expect, test } = require('@playwright/test');
const { addItem, dayFromToday, deleteItem, signIn } = require('./helpers');

test('track food from sign-in to throwing it out', async ({ page }) => {
  await signIn(page);
  const id = Date.now() % 100000;
  const milk = `E2E milk ${id}`;
  const bread = `E2E bread ${id}`;

  // add an item using the suggested date from the library (dairy in the fridge: 5 days)
  await page.getByRole('link', { name: 'Add item' }).first().click();
  await page.getByLabel('What is it?').fill(milk);
  await page.getByLabel('Category').selectOption('dairy');
  await page.getByRole('button', { name: /Suggest a date/ }).click();
  await expect(page.getByLabel('Expiry date')).toHaveValue(dayFromToday(5));
  await expect(page.locator('#expiry-preview')).toContainText('Expires in 5 days');
  await page.getByRole('button', { name: 'Add item' }).click();

  // it appears on the 14-day runway
  const runway = page.getByRole('region', { name: 'The next two weeks' });
  await expect(runway.getByRole('link', { name: milk })).toBeVisible();

  // an expired item shows up in "Use these first"
  await addItem(page, { name: bread, category: 'bakery', location: 'counter', expiryDate: dayFromToday(-1) });
  const useFirst = page.getByRole('region', { name: 'Use these first' });
  await expect(useFirst.getByText(bread)).toBeVisible();
  await expect(useFirst.getByText(/Expired yesterday/).first()).toBeVisible();

  // filtering the list by status
  await page.goto('/#/items');
  await page.getByLabel('Status').selectOption('expired');
  await expect(page.getByRole('row', { name: new RegExp(bread) })).toBeVisible();
  await expect(page.getByRole('row', { name: new RegExp(milk) })).toHaveCount(0);
  await page.getByLabel('Status').selectOption('');

  // server-side validation messages appear under the fields
  await page.getByRole('link', { name: 'Add item' }).first().click();
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(page.getByText('Name is not allowed to be empty')).toBeVisible();
  await expect(page.getByText('Expiry date is required')).toBeVisible();

  // editing an item
  await page.goto('/#/items');
  await page.getByRole('link', { name: `Edit ${milk}` }).click();
  await page.getByLabel('Quantity').fill('2');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByRole('row', { name: new RegExp(milk) })).toContainText('×2');

  // deleting through the confirmation dialog, then signing out
  await deleteItem(page, milk);
  await deleteItem(page, bread);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
});

test('users never see each other’s items', async ({ browser }) => {
  test.skip(Boolean(process.env.E2E_BASE_URL), 'Needs two accounts, so it runs locally and in CI only.');
  const alice = await browser.newPage();
  await signIn(alice);
  await addItem(alice, { name: 'Alice’s secret cheese', category: 'dairy', location: 'fridge', expiryDate: dayFromToday(3) });

  const bob = await browser.newPage();
  await signIn(bob);
  await bob.goto('/#/items');
  await expect(bob.getByText('No items yet.')).toBeVisible();
  await expect(bob.getByText('Alice’s secret cheese')).toHaveCount(0);
});
