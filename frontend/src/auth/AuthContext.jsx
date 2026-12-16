// holds the signed-in user's session and gives the rest of the app
// signIn / signUp / confirm / signOut and getToken (refreshing the token
// shortly before it expires)
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import config from '../config';
import { createCognitoAuth } from './cognitoAuth';
import { createLocalAuth } from './localAuth';

const SESSION_KEY = 'expiration-check.session';
const AuthContext = createContext(null);

// read the claims (email, sub, exp) from a token's payload. works for Cognito JWTs and local tokens
export function decodeToken(token) {
  try {
    const binary = atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0))));
  } catch {
    return {};
  }
}

function defaultProvider() {
  return config.authMode === 'local'
    ? createLocalAuth()
    : createCognitoAuth({ region: config.cognitoRegion, clientId: config.cognitoClientId });
}

function readSession() {
  try {
    return JSON.parse(window.localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function AuthProvider({ children, provider }) {
  const auth = useMemo(() => provider ?? defaultProvider(), [provider]);
  const [session, setSession] = useState(readSession);
  const sessionRef = useRef(session);

  const store = useCallback((next) => {
    sessionRef.current = next;
    setSession(next);
    if (next) window.localStorage.setItem(SESSION_KEY, JSON.stringify(next));
    else window.localStorage.removeItem(SESSION_KEY);
  }, []);

  const signIn = useCallback(async (email, password) => store(await auth.signIn(email.trim(), password)), [auth, store]);

  const signOut = useCallback(async () => {
    const current = sessionRef.current;
    store(null);
    await auth.signOut(current);
  }, [auth, store]);

  const getToken = useCallback(async () => {
    const current = sessionRef.current;
    if (!current) return null;
    if (current.expiresAt - Date.now() > 60_000) return current.idToken;
    try {
      const refreshed = await auth.refresh(current.refreshToken);
      store(refreshed);
      return refreshed.idToken;
    } catch {
      store(null);
      return null;
    }
  }, [auth, store]);

  const value = useMemo(() => {
    const claims = session ? decodeToken(session.idToken) : {};
    return {
      user: session ? { email: claims.email, id: claims.sub } : null,
      signIn,
      signOut,
      getToken,
      signUp: (email, password) => auth.signUp(email.trim(), password),
      confirmSignUp: (email, code) => auth.confirmSignUp(email.trim(), code.trim()),
      resendCode: (email) => auth.resendCode(email.trim()),
      clearSession: () => store(null),
    };
  }, [session, signIn, signOut, getToken, auth, store]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
