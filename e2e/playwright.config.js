// Playwright tests
//
// locally and in CI: starts the API (AUTH_MODE=local, MySQL from TEST_DB_*)
// and a production build of the React app, then drives Chromium through them.
//
// against the deployed site:
//   E2E_BASE_URL=https://dxxxx.cloudfront.net E2E_USER_EMAIL=... E2E_USER_PASSWORD=... npm test -w e2e
const { defineConfig, devices } = require('@playwright/test');

const deployedUrl = process.env.E2E_BASE_URL;
const db = {
  DB_HOST: process.env.TEST_DB_HOST || '127.0.0.1',
  DB_PORT: process.env.TEST_DB_PORT || '3306',
  DB_USER: process.env.TEST_DB_USER || 'root',
  DB_PASSWORD: process.env.TEST_DB_PASSWORD ?? '',
  DB_NAME: process.env.TEST_DB_NAME || 'expirycheck_test',
};

module.exports = defineConfig({
  testDir: './tests',
  timeout: 45_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: deployedUrl || 'http://localhost:4173',
    timezoneId: 'Europe/Dublin',
    locale: 'en-IE',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    ...devices['Desktop Chrome'],
  },
  webServer: deployedUrl
    ? undefined
    : [
        {
          command: 'node backend/src/server.js',
          cwd: '..',
          url: 'http://localhost:3000/api/health',
          env: { ...process.env, ...db, AUTH_MODE: 'local', PORT: '3000', NODE_ENV: 'test' },
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
        },
        {
          command: 'npm run build --workspace frontend && npm run preview --workspace frontend -- --port 4173 --strictPort',
          cwd: '..',
          url: 'http://localhost:4173',
          env: { ...process.env, VITE_AUTH_MODE: 'local' },
          reuseExistingServer: !process.env.CI,
          timeout: 120_000,
        },
      ],
});
