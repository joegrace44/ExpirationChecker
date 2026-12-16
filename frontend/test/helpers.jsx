import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ApiProvider } from '../src/api/ApiContext';
import { AppRoutes } from '../src/App';
import { AuthProvider } from '../src/auth/AuthContext';
import { createLocalAuth, createLocalToken } from '../src/auth/localAuth';

// a fake API client: every method is a jest.fn you can set up per test
export function fakeApi(overrides = {}) {
  return {
    health: jest.fn(),
    listItems: jest.fn(async () => ({ items: [], count: 0 })),
    getItem: jest.fn(),
    createItem: jest.fn(async (item) => ({ id: 1, ...item })),
    updateItem: jest.fn(async (id, item) => ({ id, ...item })),
    deleteItem: jest.fn(async () => null),
    dashboard: jest.fn(),
    suggestExpiry: jest.fn(),
    alertSettings: jest.fn(async () => ({ enabled: false, status: 'off', email: 'joe@example.com', available: true })),
    setAlerts: jest.fn(),
    sendAlertNow: jest.fn(),
    ...overrides,
  };
}

export function signedInAs(email = 'joe@example.com') {
  window.localStorage.setItem(
    'expiration-check.session',
    JSON.stringify({ idToken: createLocalToken(email), refreshToken: 'local', expiresAt: Date.now() + 3_600_000 }),
  );
}

// render the whole app at a route, with local auth and a fake API
export function renderApp(route = '/', { api = fakeApi() } = {}) {
  const utils = render(
    <AuthProvider provider={createLocalAuth()}>
      <ApiProvider client={api}>
        <MemoryRouter initialEntries={[route]}>
          <AppRoutes />
        </MemoryRouter>
      </ApiProvider>
    </AuthProvider>,
  );
  return { ...utils, api };
}

export const sampleItem = {
  id: 7,
  name: 'Greek yoghurt',
  category: 'dairy',
  location: 'fridge',
  quantity: 2,
  expiryDate: '2026-12-17',
  notes: null,
  daysUntilExpiry: 2,
  status: 'expiring_soon',
  statusLabel: 'Expiring soon',
  expiryText: 'Expires in 2 days',
};
