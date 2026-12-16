const request = require('supertest');
const { ALICE, BOB, auth, buildApp, openTestDb, resetTestDb } = require('../helpers/testApp');

let pool;
let app;

beforeAll(async () => {
  pool = await openTestDb();
  ({ app } = buildApp(pool));
});
beforeEach(() => resetTestDb(pool));
afterAll(() => pool.end());

async function add(user, item) {
  const response = await request(app).post('/api/items').set('Authorization', auth(user)).send(item);
  expect(response.status).toBe(201);
}

describe('GET /api/dashboard', () => {
  test('summarises the user’s items using the expiry library', async () => {
    await add(ALICE, { name: 'Bread', category: 'bakery', location: 'counter', expiryDate: '2026-12-13' });
    await add(ALICE, { name: 'Ham', category: 'meat', location: 'fridge', expiryDate: '2026-12-15' });
    await add(ALICE, { name: 'Milk', category: 'dairy', location: 'fridge', expiryDate: '2026-12-18' });
    await add(ALICE, { name: 'Peas', category: 'vegetables', location: 'freezer', expiryDate: '2027-06-01' });
    await add(BOB, { name: 'Bob’s cheese', category: 'dairy', location: 'fridge', expiryDate: '2026-12-15' });

    const { status, body } = await request(app).get('/api/dashboard').set('Authorization', auth(ALICE));
    expect(status).toBe(200);
    expect(body.today).toBe('2026-12-15');
    expect(body.summary).toMatchObject({ total: 4, expired: 1, expiringSoon: 2, fresh: 1 });
    expect(body.summary.byLocation.fridge).toEqual({ total: 2, expired: 0, expiringSoon: 2, fresh: 0 });
    expect(body.summary.nextToExpire).toMatchObject({ name: 'Ham', expiryText: 'Expires today' });
    expect(body.useFirst.map((item) => item.name)).toEqual(['Bread', 'Ham', 'Milk']);
    expect(body.timeline.overdue).toBe(1);
    expect(body.timeline.later).toBe(1);
    expect(body.timeline.days).toHaveLength(14);
    expect(body.timeline.days[0].items.map((item) => item.name)).toEqual(['Ham']);
    expect(body.timeline.days[3].items.map((item) => item.name)).toEqual(['Milk']);
  });
});
