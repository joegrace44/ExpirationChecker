import { createContext, useContext, useMemo } from 'react';
import { useAuth } from '../auth/AuthContext';
import config from '../config';
import { createApiClient } from './client';

const ApiContext = createContext(null);

// gives components an API client that sends the signed-in user's token
export function ApiProvider({ children, client }) {
  const { getToken, clearSession } = useAuth();
  const value = useMemo(
    () => client ?? createApiClient({ baseUrl: config.apiBaseUrl, getToken, onUnauthorized: clearSession }),
    [client, getToken, clearSession],
  );
  return <ApiContext.Provider value={value}>{children}</ApiContext.Provider>;
}

export function useApi() {
  const value = useContext(ApiContext);
  if (!value) throw new Error('useApi must be used inside <ApiProvider>.');
  return value;
}
