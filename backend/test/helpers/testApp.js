// integration test helpers: a real MySQL test database, the real Express app,
// local (unsigned) tokens instead of Cognito, an in-memory notifier instead
// of SNS, and a fixed "today" of 15 December 2026
const { createApp } = require('../../src/app');
const { createPool, migrate } = require('../../src/db');
const { createLocalToken, localVerifier } = require('../../src/middleware/auth');
const { createMemoryNotifier } = require('../../src/services/notifier');

const TODAY = '2026-12-15';

function testDbConfig() {
  return {
    host: process.env.TEST_DB_HOST || '127.0.0.1',
    port: Number(process.env.TEST_DB_PORT || 3306),
    user: process.env.TEST_DB_USER || 'root',
    password: process.env.TEST_DB_PASSWORD ?? '',
    database: process.env.TEST_DB_NAME || 'expirycheck_test',
  };
}

async function openTestDb() {
  const pool = createPool(testDbConfig());
  await migrate(pool);
  return pool;
}

async function resetTestDb(pool) {
  await pool.query('DELETE FROM items');
  await pool.query('DELETE FROM alert_settings');
}

function buildApp(pool, configOverrides = {}, { notifier = createMemoryNotifier() } = {}) {
  const config = {
    env: 'test',
    authMode: 'local',
    timeZone: 'Europe/Dublin',
    soonDays: 3,
    jobSecret: 'test-job-secret',
    appUrl: 'https://expiration-check.example',
    commit: 'test',
    ...configOverrides,
  };
  const app = createApp({
    config,
    pool,
    verifyToken: localVerifier(),
    notifier,
    now: () => new Date(`${TODAY}T10:00:00Z`),
  });
  return { app, notifier };
}

const ALICE = { sub: 'user-alice', email: 'alice@example.com' };
const BOB = { sub: 'user-bob', email: 'bob@example.com' };
const auth = (user) => `Bearer ${createLocalToken(user)}`;

module.exports = { ALICE, BOB, TODAY, auth, buildApp, openTestDb, resetTestDb, testDbConfig };
