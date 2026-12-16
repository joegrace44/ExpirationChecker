const { requireAuth } = require('../../src/middleware/auth');

function run(middleware, header) {
  return new Promise((resolve) => {
    const req = { get: (name) => (name.toLowerCase() === 'authorization' ? header : undefined) };
    middleware(req, {}, (err) => resolve({ err, user: req.user }));
  });
}

describe('requireAuth', () => {
  const verify = jest.fn(async (token) => {
    if (token === 'good') return { sub: 'user-1', email: 'a@example.com' };
    throw new Error('bad token');
  });

  test('puts the verified user on the request', async () => {
    const { err, user } = await run(requireAuth(verify), 'Bearer good');
    expect(err).toBeUndefined();
    expect(user).toEqual({ id: 'user-1', email: 'a@example.com' });
  });

  test('rejects an invalid or expired token with 401', async () => {
    const { err } = await run(requireAuth(verify), 'Bearer bad');
    expect(err).toMatchObject({ status: 401, code: 'unauthorized' });
  });
});
