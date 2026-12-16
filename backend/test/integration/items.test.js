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

const milk = { name: 'Milk', category: 'dairy', location: 'fridge', quantity: 2, expiryDate: '2026-12-17' };

function create(user, item) {
  return request(app).post('/api/items').set('Authorization', auth(user)).send(item);
}

describe('authentication', () => {
  test('every items route needs a token', async () => {
    const response = await request(app).get('/api/items');
    expect(response.status).toBe(401);
    expect(response.body.error).toEqual({ code: 'unauthorized', message: 'Sign in to continue.' });
  });
});

describe('create and read', () => {
  test('POST creates an item and returns it with its expiry status', async () => {
    const response = await create(ALICE, { ...milk, name: '  Milk ' });
    expect(response.status).toBe(201);
    expect(response.headers.location).toBe(`/api/items/${response.body.id}`);
    expect(response.body).toMatchObject({
      name: 'Milk',
      quantity: 2,
      expiryDate: '2026-12-17',
      notes: null,
      daysUntilExpiry: 2,
      status: 'expiring_soon',
      expiryText: 'Expires in 2 days',
    });

    const fetched = await request(app).get(`/api/items/${response.body.id}`).set('Authorization', auth(ALICE));
    expect(fetched.status).toBe(200);
    expect(fetched.body.name).toBe('Milk');
  });

  test('POST with invalid data returns 400 and a message for every field', async () => {
    const response = await create(ALICE, { name: '', category: 'sweets', expiryDate: '2026-02-30' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('validation_error');
    expect(Object.keys(response.body.error.fields).sort()).toEqual(['category', 'expiryDate', 'location', 'name']);
  });
});

describe('update and delete', () => {
  test('PUT replaces the item and recalculates its status', async () => {
    const { body: created } = await create(ALICE, milk);
    const response = await request(app)
      .put(`/api/items/${created.id}`)
      .set('Authorization', auth(ALICE))
      .send({ ...milk, location: 'freezer', expiryDate: '2027-03-01', notes: 'Frozen on the 15th' });
    expect(response.status).toBe(200);
    expect(response.body).toMatchObject({ location: 'freezer', status: 'fresh', notes: 'Frozen on the 15th' });
  });

  test('DELETE removes the item', async () => {
    const { body: created } = await create(ALICE, milk);
    const url = `/api/items/${created.id}`;
    expect((await request(app).delete(url).set('Authorization', auth(ALICE))).status).toBe(204);
    expect((await request(app).get(url).set('Authorization', auth(ALICE))).status).toBe(404);
    expect((await request(app).delete(url).set('Authorization', auth(ALICE))).status).toBe(404);
  });
});

describe('users only see their own items', () => {
  test('Bob cannot list, read, change or delete Alice’s items', async () => {
    const { body: alicesMilk } = await create(ALICE, milk);
    const url = `/api/items/${alicesMilk.id}`;

    expect((await request(app).get('/api/items').set('Authorization', auth(BOB))).body.items).toEqual([]);
    expect((await request(app).get(url).set('Authorization', auth(BOB))).status).toBe(404);
    expect((await request(app).put(url).set('Authorization', auth(BOB)).send(milk)).status).toBe(404);
    expect((await request(app).delete(url).set('Authorization', auth(BOB))).status).toBe(404);
    expect((await request(app).get(url).set('Authorization', auth(ALICE))).status).toBe(200);
  });
});

describe('listing, filtering and sorting', () => {
  beforeEach(async () => {
    await create(ALICE, milk);
    await create(ALICE, { name: 'Bread', category: 'bakery', location: 'counter', expiryDate: '2026-12-13' });
    await create(ALICE, { name: 'Peas', category: 'vegetables', location: 'freezer', expiryDate: '2027-06-01' });
    await create(ALICE, { name: 'Almond milk', category: 'drinks', location: 'cupboard', expiryDate: '2027-01-20' });
  });

  const list = (query = '') => request(app).get(`/api/items${query}`).set('Authorization', auth(ALICE));

  test('defaults to most urgent first', async () => {
    const { body } = await list();
    expect(body.count).toBe(4);
    expect(body.items.map((item) => item.name)).toEqual(['Bread', 'Milk', 'Almond milk', 'Peas']);
    expect(body.items[0].status).toBe('expired');
  });

  test('NFR2: listing 200 items takes well under 500 ms', async () => {
    const values = Array.from({ length: 200 }, (_, i) => [ALICE.sub, `Item ${i}`, 'other', 'cupboard', 1, '2027-01-01']);
    await pool.query('INSERT INTO items (user_id, name, category, location, quantity, expiry_date) VALUES ?', [values]);
    const started = Date.now();
    const { body } = await list();
    expect(body.count).toBe(204);
    expect(Date.now() - started).toBeLessThan(500);
  });
});
