const request = require('supertest');
const { ALICE, auth, buildApp, openTestDb, resetTestDb } = require('../helpers/testApp');

let pool;
let app;
let notifier;

beforeAll(async () => {
  pool = await openTestDb();
});
beforeEach(async () => {
  await resetTestDb(pool);
  ({ app, notifier } = buildApp(pool));
});
afterAll(() => pool.end());

const setAlerts = (user, enabled) =>
  request(app).put('/api/alerts/settings').set('Authorization', auth(user)).send({ enabled });

describe('alert settings', () => {

  test('turning alerts on subscribes the user’s email, turning them off unsubscribes', async () => {
    const on = await setAlerts(ALICE, true);
    expect(on.status).toBe(200);
    expect(on.body).toMatchObject({ enabled: true, status: 'confirmed', email: ALICE.email });
    expect([...notifier.subscriptions.values()]).toEqual([{ userId: ALICE.sub, email: ALICE.email }]);

    // turning on twice doesn't create a second subscription
    await setAlerts(ALICE, true);
    expect(notifier.subscriptions.size).toBe(1);

    const off = await setAlerts(ALICE, false);
    expect(off.body).toMatchObject({ enabled: false, status: 'off' });
    expect(notifier.subscriptions.size).toBe(0);
  });
});

describe('POST /api/jobs/expiry-alerts (daily schedule)', () => {
  const runJob = (secret) => {
    const req = request(app).post('/api/jobs/expiry-alerts');
    return secret ? req.set('x-job-secret', secret) : req;
  };

  test('needs the job secret', async () => {
    expect((await runJob()).status).toBe(401);
    expect((await runJob('wrong')).status).toBe(401);
  });
});
