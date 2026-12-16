// Amazon Cognito sign-up, email confirmation and sign-in (FR1).
//
// the browser talks to the Cognito user pool's public API directly over
// HTTPS. these calls need no AWS credentials, only the app client id, so no
// SDK is needed. Sign-in uses the USER_PASSWORD_AUTH flow, which the
// CloudFormation stack enables on the app client

export class AuthError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

const FRIENDLY = {
  UsernameExistsException: 'An account with this email already exists. Sign in instead.',
  UserNotConfirmedException: 'Confirm your email address first. We sent you a code.',
  NotAuthorizedException: 'Incorrect email or password.',
  UserNotFoundException: 'Incorrect email or password.',
  CodeMismatchException: 'That code isn’t right. Check the email and try again.',
  ExpiredCodeException: 'That code has expired. Send a new one.',
  LimitExceededException: 'Too many attempts. Wait a few minutes and try again.',
  TooManyRequestsException: 'Too many attempts. Wait a few minutes and try again.',
};

export function createCognitoAuth({ region, clientId, fetchImpl = (...args) => fetch(...args) }) {
  const endpoint = `https://cognito-idp.${region}.amazonaws.com/`;

  async function call(action, body) {
    let response;
    try {
      response = await fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-amz-json-1.1',
          'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
        },
        body: JSON.stringify({ ClientId: clientId, ...body }),
      });
    } catch {
      throw new AuthError('NetworkError', 'Can’t reach the sign-in service. Check your connection.');
    }
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const code = String(data.__type ?? 'UnknownError').split('#').pop();
      // Cognito's own message is clearest for password rules
      const message = code === 'InvalidPasswordException' ? data.message : FRIENDLY[code];
      throw new AuthError(code, message ?? data.message ?? 'Something went wrong. Try again.');
    }
    return data;
  }

  function toSession(result, refreshToken) {
    return {
      idToken: result.IdToken,
      refreshToken: result.RefreshToken ?? refreshToken,
      expiresAt: Date.now() + result.ExpiresIn * 1000,
    };
  }

  return {
    async signUp(email, password) {
      const data = await call('SignUp', {
        Username: email,
        Password: password,
        UserAttributes: [{ Name: 'email', Value: email }],
      });
      return { confirmed: Boolean(data.UserConfirmed) };
    },

    async confirmSignUp(email, code) {
      await call('ConfirmSignUp', { Username: email, ConfirmationCode: code });
    },

    async resendCode(email) {
      await call('ResendConfirmationCode', { Username: email });
    },

    async signIn(email, password) {
      const data = await call('InitiateAuth', {
        AuthFlow: 'USER_PASSWORD_AUTH',
        AuthParameters: { USERNAME: email, PASSWORD: password },
      });
      if (!data.AuthenticationResult) {
        throw new AuthError(data.ChallengeName ?? 'Challenge', 'This account needs an extra sign-in step that isn’t supported.');
      }
      return toSession(data.AuthenticationResult);
    },

    async refresh(refreshToken) {
      const data = await call('InitiateAuth', {
        AuthFlow: 'REFRESH_TOKEN_AUTH',
        AuthParameters: { REFRESH_TOKEN: refreshToken },
      });
      return toSession(data.AuthenticationResult, refreshToken);
    },

    async signOut(session) {
      if (!session?.refreshToken) return;
      // revoke the refresh token so it can't be used again. best effort
      await call('RevokeToken', { Token: session.refreshToken }).catch(() => {});
    },
  };
}
