const request = require('supertest');
const { buildApp, openTestDb } = require('../helpers/testApp');

let pool;
let app;

beforeAll(async () => {
  pool = await openTestDb();
  ({ app } = buildApp(pool));
});
afterAll(() => pool.end());

test('GET /api/health reports the database and the deployed commit', async () => {
  const response = await request(app).get('/api/health');
  expect(response.status).toBe(200);
  expect(response.headers['cache-control']).toBe('no-store');
  expect(response.body).toMatchObject({
    status: 'ok',
    database: 'ok',
    version: '1.0.0',
    libraryVersion: '1.0.0',
    commit: 'test',
  });
});
