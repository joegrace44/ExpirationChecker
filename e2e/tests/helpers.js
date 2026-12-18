const { expect } = require('@playwright/test');
const { addDays, todayIn } = require('@expiration-check/expiry-utils');

const deployed = Boolean(process.env.E2E_BASE_URL);

// dates relative to today in Ireland, the same "today" the API uses
function dayFromToday(offset) {
  return addDays(todayIn('Europe/Dublin'), offset);
}

// sign in. against the deployed site this uses the Cognito smoke-test user
// (E2E_USER_EMAIL / E2E_USER_PASSWORD). locally it signs up a brand-new user
// through the real sign-up and confirmation pages (local auth accepts any
// 6-digit code), so every run starts with an empty kitchen
async function signIn(page) {
  let email = process.env.E2E_USER_EMAIL;
  const password = process.env.E2E_USER_PASSWORD || 'Password123';
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();

  if (!email) {
    email = `e2e-${Date.now()}@example.com`;
    await page.getByRole('link', { name: 'Create an account' }).click();
    // wait for the sign-up page, or the email can land in the sign-in form as it goes away
    await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.getByRole('heading', { name: 'Check your email' })).toBeVisible();
    await page.getByLabel('Confirmation code').fill('123456');
    await page.getByRole('button', { name: 'Confirm email' }).click();
    await expect(page.getByText('Email confirmed. Sign in to continue.')).toBeVisible();
  } else {
    await page.getByLabel('Email').fill(email);
  }
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByRole('link', { name: 'Dashboard' })).toBeVisible();
  return email;
}

async function addItem(page, { name, category, location, expiryDate, quantity }) {
  await page.getByRole('link', { name: 'Add item' }).first().click();
  await expect(page.getByRole('heading', { name: 'Add an item' })).toBeVisible();
  await page.getByLabel('What is it?').fill(name);
  if (category) await page.getByLabel('Category').selectOption(category);
  if (quantity) await page.getByLabel('Quantity').fill(String(quantity));
  if (location) await page.locator(`label[for=location-${location}]`).click();
  if (expiryDate) await page.getByLabel('Expiry date').fill(expiryDate);
  await page.getByRole('button', { name: 'Add item' }).click();
  await expect(page.getByRole('heading', { name: 'The next two weeks' })).toBeVisible();
}

async function deleteItem(page, name) {
  await page.goto('/#/items');
  await page.getByRole('button', { name: `Delete ${name}` }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Delete item' }).click();
  await expect(page.getByText(`Deleted ${name}.`)).toBeVisible();
}

module.exports = { addItem, dayFromToday, deleteItem, deployed, signIn };
