import { createCognitoAuth } from '../src/auth/cognitoAuth';

function cognitoResponse(status, body) {
  return { ok: status === 200, status, json: async () => body };
}

describe('Cognito client', () => {
  const setup = (status, body) => {
    const fetchImpl = jest.fn(async () => cognitoResponse(status, body));
    return { fetchImpl, auth: createCognitoAuth({ region: 'us-east-1', clientId: 'client-1', fetchImpl }) };
  };
  const sent = (fetchImpl) => ({
    target: fetchImpl.mock.calls[0][1].headers['X-Amz-Target'],
    body: JSON.parse(fetchImpl.mock.calls[0][1].body),
    url: fetchImpl.mock.calls[0][0],
  });

  test('sign in uses USER_PASSWORD_AUTH and returns a session', async () => {
    const { fetchImpl, auth } = setup(200, {
      AuthenticationResult: { IdToken: 'id', RefreshToken: 'refresh', ExpiresIn: 3600 },
    });
    const session = await auth.signIn('a@example.com', 'Password1');
    expect(session).toMatchObject({ idToken: 'id', refreshToken: 'refresh' });
    expect(session.expiresAt).toBeGreaterThan(Date.now());
    expect(sent(fetchImpl).body.AuthFlow).toBe('USER_PASSWORD_AUTH');
  });
});
