// local sign-in for development and automated tests only (VITE_AUTH_MODE=local).
// it behaves like Cognito (sign up, confirm with a code, sign in) but keeps
// accounts in the browser and creates unsigned "local." tokens, which the API
// accepts only when it is also running in local mode. any 6-digit code works
import { AuthError } from './cognitoAuth';

const STORE_KEY = 'expiration-check.local-accounts';

function toBase64Url(text) {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  bytes.forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function createLocalToken(email) {
  return `local.${toBase64Url(JSON.stringify({ sub: `local-${email.toLowerCase()}`, email }))}`;
}

export function createLocalAuth(storage = window.localStorage) {
  const load = () => JSON.parse(storage.getItem(STORE_KEY) ?? '{}');
  const save = (accounts) => storage.setItem(STORE_KEY, JSON.stringify(accounts));
  const session = (email) => ({ idToken: createLocalToken(email), refreshToken: 'local', expiresAt: Date.now() + 3_600_000 });

  return {
    async signUp(email, password) {
      const accounts = load();
      // like cognito, an account needs a real email address
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new AuthError('InvalidParameterException', 'Enter a valid email address.');
      if (accounts[email]) throw new AuthError('UsernameExistsException', 'An account with this email already exists. Sign in instead.');
      if (password.length < 8) throw new AuthError('InvalidPasswordException', 'Password must be at least 8 characters.');
      accounts[email] = { password, confirmed: false };
      save(accounts);
      return { confirmed: false };
    },
    async confirmSignUp(email, code) {
      const accounts = load();
      if (!accounts[email]) throw new AuthError('UserNotFoundException', 'Incorrect email or password.');
      if (!/^\d{6}$/.test(code)) throw new AuthError('CodeMismatchException', 'That code isn’t right. Check the email and try again.');
      accounts[email].confirmed = true;
      save(accounts);
    },
    async resendCode() {},
    async signIn(email, password) {
      const account = load()[email];
      if (!account || account.password !== password) throw new AuthError('NotAuthorizedException', 'Incorrect email or password.');
      if (!account.confirmed) throw new AuthError('UserNotConfirmedException', 'Confirm your email address first. We sent you a code.');
      return session(email);
    },
    async refresh() {
      throw new AuthError('NotAuthorizedException', 'Sign in again.');
    },
    async signOut() {},
  };
}
