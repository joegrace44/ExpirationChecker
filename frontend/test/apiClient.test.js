import { ApiError, createApiClient } from '../src/api/client';

function response(status, body) {
  return { status, ok: status >= 200 && status < 300, json: async () => body };
}

test('sends the token and JSON body, and returns the parsed response', async () => {
  const fetchImpl = jest.fn(async () => response(201, { id: 1 }));
  const api = createApiClient({ baseUrl: '/api', getToken: async () => 'token-123', fetchImpl });
  await expect(api.createItem({ name: 'Milk' })).resolves.toEqual({ id: 1 });
  expect(fetchImpl).toHaveBeenCalledWith('/api/items', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', Authorization: 'Bearer token-123' },
    body: '{"name":"Milk"}',
  });
});

test('a 401 calls onUnauthorized so the app can sign the user out', async () => {
  const onUnauthorized = jest.fn();
  const api = createApiClient({ onUnauthorized, fetchImpl: async () => response(401, null) });
  await expect(api.dashboard()).rejects.toBeInstanceOf(ApiError);
  expect(onUnauthorized).toHaveBeenCalled();
});
