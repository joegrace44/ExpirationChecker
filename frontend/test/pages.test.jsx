// functional tests: render the real app (routes, providers, pages) with a fake API
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../src/api/client';
import { fakeApi, renderApp, sampleItem, signedInAs } from './helpers';

const dashboardData = {
  today: '2026-12-15',
  soonDays: 3,
  summary: {
    total: 3,
    expired: 1,
    expiringSoon: 1,
    fresh: 1,
    byLocation: { fridge: { total: 2, expired: 1, expiringSoon: 1, fresh: 0 } },
    byCategory: {},
    nextToExpire: sampleItem,
  },
  useFirst: [{ ...sampleItem, id: 3, name: 'Bread', status: 'expired', expiryText: 'Expired 2 days ago' }, sampleItem],
  timeline: {
    overdue: 1,
    later: 1,
    days: Array.from({ length: 14 }, (_, offset) => ({
      date: `2026-12-${String(15 + offset).padStart(2, '0')}`,
      offset,
      items: offset === 2 ? [{ id: 7, name: 'Greek yoghurt' }] : [],
    })),
  },
};

describe('signing in', () => {
  test('signed-out visitors are sent to the sign-in page', () => {
    renderApp('/items');
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
  });

  test('sign up, confirm and sign in, then land on the dashboard', async () => {
    const user = userEvent.setup();
    const api = fakeApi({ dashboard: jest.fn(async () => dashboardData) });
    renderApp('/sign-up', { api });

    await user.type(screen.getByLabelText('Email'), 'joe@example.com');
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(await screen.findByRole('heading', { name: 'Check your email' })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Confirmation code'), '123456');
    await user.click(screen.getByRole('button', { name: 'Confirm email' }));

    expect(await screen.findByText('Email confirmed. Sign in to continue.')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Password'), 'Password123');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('heading', { name: '2 things need using up soon.' })).toBeInTheDocument();
    expect(screen.getByText('joe@example.com')).toBeInTheDocument();
  });
});

describe('dashboard', () => {
  beforeEach(() => signedInAs());

  test('shows the headline, runway, use-first list and counts', async () => {
    renderApp('/', { api: fakeApi({ dashboard: jest.fn(async () => dashboardData) }) });
    expect(await screen.findByRole('heading', { name: '2 things need using up soon.' })).toBeInTheDocument();
    expect(screen.getByText(/Tuesday,? 15 December/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'The next two weeks' })).toBeInTheDocument();
    expect(screen.getByText(/Expired 2 days ago/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: '3 items tracked' })).toBeInTheDocument();
  });
});

describe('items', () => {
  beforeEach(() => signedInAs());

  test('deleting asks for confirmation first', async () => {
    const user = userEvent.setup();
    const api = fakeApi({ listItems: jest.fn(async () => ({ items: [sampleItem], count: 1 })) });
    renderApp('/items', { api });
    await user.click(await screen.findByRole('button', { name: 'Delete Greek yoghurt' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('Greek yoghurt')).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Delete item' }));
    expect(api.deleteItem).toHaveBeenCalledWith(7);
    expect(await screen.findByText('Deleted Greek yoghurt.')).toBeInTheDocument();
  });
});

describe('add and edit form', () => {
  beforeEach(() => signedInAs());

  test('shows the API’s validation message under each field', async () => {
    const user = userEvent.setup();
    const api = fakeApi({
      createItem: jest.fn(async () => {
        throw new ApiError(400, 'validation_error', 'Some fields are invalid.', {
          name: 'Name is not allowed to be empty',
          expiryDate: 'Expiry date is required',
        });
      }),
    });
    renderApp('/items/new', { api });
    await user.click(screen.getByRole('button', { name: 'Add item' }));
    expect(await screen.findByText('Name is not allowed to be empty')).toBeInTheDocument();
    expect(screen.getByText('Expiry date is required')).toBeInTheDocument();
    expect(screen.getByText('Some fields are invalid.')).toBeInTheDocument();
  });

  test('“Suggest a date” fills in the date from the library and explains it', async () => {
    const user = userEvent.setup();
    const api = fakeApi({ suggestExpiry: jest.fn(async () => ({ expiryDate: '2026-12-17', days: 2, basis: 'category' })) });
    renderApp('/items/new', { api });
    await user.selectOptions(screen.getByLabelText('Category'), 'fish');
    await user.click(screen.getByRole('button', { name: /Suggest a date/ }));
    expect(api.suggestExpiry).toHaveBeenCalledWith({ category: 'fish', location: 'fridge' });
    expect(screen.getByLabelText('Expiry date')).toHaveValue('2026-12-17');
    expect(await screen.findByText(/about 2 days for fish in the fridge/)).toBeInTheDocument();
  });

  test('a valid item is sent to the API with the chosen location', async () => {
    const user = userEvent.setup();
    const api = fakeApi({ dashboard: jest.fn(async () => dashboardData) });
    renderApp('/items/new', { api });
    await user.type(screen.getByLabelText('What is it?'), 'Peas');
    await user.selectOptions(screen.getByLabelText('Category'), 'vegetables');
    await user.click(screen.getByRole('radio', { name: /Freezer/ }));
    await user.type(screen.getByLabelText('Expiry date'), '2027-06-01');
    expect(screen.getByText(/^Fresh\. Expires in \d+ days$/)).toBeInTheDocument(); // live preview from the library
    await user.click(screen.getByRole('button', { name: 'Add item' }));
    expect(api.createItem).toHaveBeenCalledWith({
      name: 'Peas',
      category: 'vegetables',
      location: 'freezer',
      quantity: 1,
      expiryDate: '2027-06-01',
      notes: '',
    });
  });
});
